import { calculateUnitEconomics, calculateCartTotals, validateOrderInput, slugify } from "./pricing.js";
import { runTavilyResearch, runFirecrawlScrape, trackTinybirdEvent } from "./integrations.js";
import { SCHEMA_STATEMENTS, SEED_STATEMENTS } from "./sql.js";

const VERSION = "2.1.0";

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store"
    }
  });
}

// ---------------------------------------------------------------------------
// Guard: DB binding bisa tidak ada (mis. preview statis / Pages tanpa D1).
// Tanpa guard ini semua /api/* melempar TypeError 500 yang tidak informatif.
// ---------------------------------------------------------------------------
function requireDb(env) {
  return env && env.DB ? env.DB : null;
}

const DB_MISSING_MESSAGE =
  "Database D1 belum ter-bind ke Worker. Pastikan binding 'DB' ada di wrangler.jsonc dan database sudah dibuat.";

// ---------------------------------------------------------------------------
// Auto-bootstrap: schema + seed idempoten, dijalankan sekali per isolate.
// Dulu repo ini mewajibkan `npm run db:init:local` manual; lupa satu langkah
// membuat seluruh API 500 "no such table". Sekarang self-healing.
// ---------------------------------------------------------------------------
const READY = { promise: null };

const REQUIRED_TABLES = [
  "brands",
  "categories",
  "products",
  "orders",
  "order_items",
  "partner_leads",
  "onboarding_profiles",
  "integration_logs"
];

async function tableCount(db) {
  const row = await db
    .prepare("SELECT COUNT(*) AS total FROM sqlite_master WHERE type = 'table' AND name IN (?,?,?,?,?,?,?,?)")
    .bind(...REQUIRED_TABLES)
    .first();
  return Number(row?.total || 0);
}

async function bootstrapSchema(db, { force = false } = {}) {
  if (!force && (await tableCount(db)) === REQUIRED_TABLES.length) return false;

  for (const statement of SCHEMA_STATEMENTS) {
    try {
      await db.prepare(statement).run();
    } catch (err) {
      const msg = String(err?.message || err);
      // Index pada tabel yang baru dibuat bisa balapan; selain itu naikkan.
      if (!/already exists/i.test(msg)) throw err;
    }
  }
  return true;
}

async function seedIfEmpty(db) {
  const row = await db.prepare("SELECT COUNT(*) AS total FROM products").first();
  if (Number(row?.total || 0) > 0) return false;
  for (const statement of SEED_STATEMENTS) {
    try {
      await db.prepare(statement).run();
    } catch (err) {
      if (!/UNIQUE constraint failed/i.test(String(err?.message || err))) throw err;
    }
  }
  return true;
}

async function ensureDatabase(env) {
  const db = requireDb(env);
  if (!db) throw new Error(DB_MISSING_MESSAGE);

  if (!READY.promise) {
    READY.promise = (async () => {
      await bootstrapSchema(db);
      await seedIfEmpty(db);
    })().catch((err) => {
      READY.promise = null; // izinkan retry pada request berikutnya
      throw err;
    });
  }
  return READY.promise;
}

async function logIntegration(env, provider, action, summary, status) {
  try {
    const db = requireDb(env);
    if (!db) return;
    await db
      .prepare("INSERT INTO integration_logs (provider, action, payload_summary, status) VALUES (?, ?, ?, ?)")
      .bind(provider, action, String(summary).slice(0, 240), status)
      .run();
  } catch {
    // Audit log bersifat non-blocking.
  }
}

// Cache KV bersifat opsional: BYOK boleh punya KV, hosted deploy tidak.
async function cacheGet(env, key) {
  try {
    if (!env.CACHE) return null;
    return await env.CACHE.get(key, "json");
  } catch {
    return null;
  }
}

async function cachePut(ctx, env, key, value, ttl = 300) {
  try {
    if (!env.CACHE) return;
    ctx.waitUntil(env.CACHE.put(key, JSON.stringify(value), { expirationTtl: ttl }).catch(() => {}));
  } catch {
    // abaikan; cache hanya optimasi
  }
}

function invalidateBrandCache(env) {
  try {
    if (env.CACHE) env.CACHE.delete("brands:all").catch(() => {});
  } catch {
    // ignore
  }
}

async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return null;
  }
}

function euroNum(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const CHANNELS = new Set(["web_direct", "b2b_partner", "lynk_id", "shopee"]);
const PRODUCT_TYPES = new Set(["physical", "digital", "bundling"]);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    try {
      if (request.method === "OPTIONS") {
        return jsonResponse({ ok: true }, 204);
      }

      // --- Health (tidak menyentuh DB agar tetap hidup walau DB bermasalah) ---
      if (pathname === "/api/health") {
        let dbStatus = "unbound";
        if (requireDb(env)) {
          try {
            await ensureDatabase(env);
            dbStatus = "ready";
          } catch (err) {
            dbStatus = `error: ${String(err?.message || err).slice(0, 160)}`;
          }
        }
        return jsonResponse({
          status: dbStatus === "ready" ? "ok" : "degraded",
          version: VERSION,
          db: dbStatus,
          bindings: {
            d1: Boolean(env.DB),
            r2: Boolean(env.MEDIA),
            kv: Boolean(env.CACHE),
            assets: Boolean(env.ASSETS)
          },
          stack: "Cloudflare Workers + D1 + R2 + KV + Tavily + Firecrawl + Tinybird",
          timestamp: new Date().toISOString()
        });
      }

      if (!pathname.startsWith("/api/")) {
        if (env.ASSETS) return env.ASSETS.fetch(request);
        return jsonResponse({ error: "Not found" }, 404);
      }

      const db = requireDb(env);

      if (pathname === "/api/brands" && request.method === "GET") {
        const cached = await cacheGet(env, "brands:all");
        if (cached) return jsonResponse({ brands: cached, cached: true });
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);

        await ensureDatabase(env);
        const { results } = await db
          .prepare(
            "SELECT id, slug, name, tagline, description, category_focus, accent_color, badge_label FROM brands ORDER BY id ASC"
          )
          .all();
        await cachePut(ctx, env, "brands:all", results, 300);
        return jsonResponse({ brands: results, cached: false });
      }

      if (pathname === "/api/categories" && request.method === "GET") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        await ensureDatabase(env);
        const { results } = await db
          .prepare("SELECT id, slug, name, description FROM categories ORDER BY id ASC")
          .all();
        return jsonResponse({ categories: results });
      }

      if (pathname === "/api/products" && request.method === "GET") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        await ensureDatabase(env);

        const category = searchParams.get("category") || "";
        const brand = searchParams.get("brand") || "";
        const type = searchParams.get("type") || "";
        const q = (searchParams.get("q") || "").trim().toLowerCase();

        let sql = `
          SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, b.accent_color,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          JOIN brands b ON p.brand_id = b.id
          JOIN categories c ON p.category_id = c.id
          WHERE 1=1
        `;
        const bindings = [];

        if (category) {
          sql += " AND c.slug = ?";
          bindings.push(category);
        }
        if (brand) {
          sql += " AND b.slug = ?";
          bindings.push(brand);
        }
        if (type) {
          sql += " AND p.product_type = ?";
          bindings.push(type);
        }
        if (q) {
          sql += " AND (LOWER(p.name) LIKE ? OR LOWER(p.short_desc) LIKE ? OR LOWER(p.sku) LIKE ?)";
          const like = `%${q}%`;
          bindings.push(like, like, like);
        }

        sql += " ORDER BY p.is_featured DESC, p.id DESC";
        const { results } = await db.prepare(sql).bind(...bindings).all();

        const enriched = results.map((item) => ({
          ...item,
          economics: calculateUnitEconomics(item.price_retail, item.price_wholesale, item.hpp_estimate)
        }));
        return jsonResponse({ products: enriched });
      }

      if (pathname === "/api/products" && request.method === "POST") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        const body = await readJson(request);
        if (!body) return jsonResponse({ error: "Body JSON tidak valid" }, 400);

        const missing = ["sku", "name", "brand_id", "category_id"].filter((k) => !body[k]);
        if (missing.length) {
          return jsonResponse({ error: `${missing.join(", ")} wajib diisi` }, 400);
        }

        await ensureDatabase(env);

        const productType = PRODUCT_TYPES.has(body.product_type) ? body.product_type : "physical";
        const priceRetail = euroNum(body.price_retail);
        const priceWholesale = euroNum(body.price_wholesale, priceRetail);
        if (priceRetail <= 0 || priceWholesale <= 0) {
          return jsonResponse({ error: "Harga ritel dan harga mitra harus lebih dari 0" }, 400);
        }

        const sku = String(body.sku).trim().toUpperCase();
        const baseSlug = slugify(body.slug || body.name);

        const brandExists = await db.prepare("SELECT id FROM brands WHERE id = ?").bind(euroNum(body.brand_id)).first();
        if (!brandExists) return jsonResponse({ error: `Brand ID ${body.brand_id} tidak ditemukan` }, 400);
        const categoryExists = await db
          .prepare("SELECT id FROM categories WHERE id = ?")
          .bind(euroNum(body.category_id))
          .first();
        if (!categoryExists) return jsonResponse({ error: `Kategori ID ${body.category_id} tidak ditemukan` }, 400);

        // Bug lama: sku/slug duplikat melempar UNIQUE constraint -> 500 tanpa pesan.
        const dupe = await db.prepare("SELECT id, sku, slug FROM products WHERE sku = ? OR slug = ?").bind(sku, baseSlug).first();
        if (dupe) {
          if (dupe.sku === sku) return jsonResponse({ error: `SKU ${sku} sudah terdaftar` }, 409);
          let slug = baseSlug;
          let n = 2;
          while (await db.prepare("SELECT id FROM products WHERE slug = ?").bind(slug).first()) {
            slug = `${baseSlug}-${n++}`;
            if (n > 50) return jsonResponse({ error: "Gagal membuat slug unik" }, 409);
          }
          return jsonResponse({ error: "Slug produk sudah dipakai", suggested_slug: slug }, 409);
        }

        try {
          const result = await db
            .prepare(
              `INSERT INTO products (
                sku, brand_id, category_id, name, slug, short_desc, full_desc,
                product_type, price_retail, price_wholesale, hpp_estimate, min_wholesale_qty, stock,
                image_url, lynk_url, shopee_url, linkaja_enabled, is_featured
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              sku,
              euroNum(body.brand_id),
              euroNum(body.category_id),
              String(body.name).trim(),
              baseSlug,
              String(body.short_desc || "").trim(),
              String(body.full_desc || body.short_desc || "").trim(),
              productType,
              priceRetail,
              priceWholesale,
              euroNum(body.hpp_estimate),
              Math.max(1, euroNum(body.min_wholesale_qty, 6)),
              Math.max(0, euroNum(body.stock, 50)),
              String(body.image_url || ""),
              String(body.lynk_url || ""),
              String(body.shopee_url || ""),
              body.linkaja_enabled === false ? 0 : 1,
              body.is_featured ? 1 : 0
            )
            .run();

          ctx.waitUntil(trackTinybirdEvent("sku_created", { sku, type: productType }, env));
          invalidateBrandCache(env);
          return jsonResponse({ ok: true, id: result.meta.last_row_id, slug: baseSlug }, 201);
        } catch (err) {
          const msg = String(err?.message || err);
          if (/UNIQUE constraint failed/i.test(msg)) {
            return jsonResponse({ error: "SKU atau slug sudah dipakai" }, 409);
          }
          throw err;
        }
      }

      if (pathname === "/api/orders" && request.method === "POST") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        const body = await readJson(request);
        if (!body) return jsonResponse({ error: "Body JSON tidak valid" }, 400);

        const check = validateOrderInput(body);
        if (!check.valid) return jsonResponse({ error: check.errors.join(", ") }, 400);

        await ensureDatabase(env);

        const requestedItems =
          Array.isArray(body.items) && body.items.length > 0
            ? body.items
            : [{ product_id: body.product_id, quantity: body.quantity || 1 }];

        const dbItems = [];
        for (const reqItem of requestedItems) {
          const productId = euroNum(reqItem.product_id);
          const prod = await db.prepare("SELECT * FROM products WHERE id = ?").bind(productId).first();
          if (!prod) return jsonResponse({ error: `Produk ID ${reqItem.product_id} tidak ditemukan` }, 404);
          dbItems.push({ ...prod, quantity: Math.max(1, euroNum(reqItem.quantity, 1)) });
        }

        const channel = CHANNELS.has(body.channel) ? body.channel : "web_direct";
        const totals = calculateCartTotals(dbItems, channel);

        // Bug lama: min_wholesale_qty diabaikan sehingga partner bisa membeli 1 pcs harga grosir.
        if (totals.errors.length) {
          return jsonResponse({ error: totals.errors.join(", "), code: "MIN_ORDER_NOT_MET" }, 422);
        }

        // Cek stok agar pesanan tidak melebihi persediaan yang tercatat.
        const overStock = dbItems.filter(
          (item) => item.product_type !== "digital" && Number(item.stock || 0) < item.quantity
        );
        if (overStock.length) {
          return jsonResponse(
            {
              error: overStock
                .map((i) => `Stok ${i.name} hanya ${i.stock} unit (diminta ${i.quantity})`)
                .join(", "),
              code: "INSUFFICIENT_STOCK"
            },
            409
          );
        }

        const orderCode = `LVR-${Date.now().toString(36).toUpperCase()}`;

        const orderRes = await db
          .prepare(
            `INSERT INTO orders (
              order_code, total_amount, customer_name, customer_contact,
              channel, payment_method, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            orderCode,
            totals.totalAmount,
            String(body.customer_name).trim(),
            String(body.customer_contact).trim(),
            channel,
            String(body.payment_method || "linkaja_qris"),
            "awaiting_payment"
          )
          .run();

        const orderId = orderRes.meta.last_row_id;
        for (const li of totals.lineItems) {
          await db
            .prepare(
              "INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)"
            )
            .bind(orderId, li.product_id, li.quantity, li.unit_price, li.subtotal)
            .run();
        }

        // Kurangi stok produk non-digital (digital stok tak terbatas).
        for (const item of dbItems) {
          if (item.product_type === "digital") continue;
          await db
            .prepare("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?")
            .bind(item.quantity, item.id)
            .run();
        }

        ctx.waitUntil(
          trackTinybirdEvent(
            "order_created",
            { order_code: orderCode, total_amount: totals.totalAmount, channel },
            env
          )
        );

        return jsonResponse(
          {
            ok: true,
            order_code: orderCode,
            total_amount: totals.totalAmount,
            total_items: totals.totalItems,
            channel,
            payment_method: body.payment_method || "linkaja_qris",
            status: "awaiting_payment"
          },
          201
        );
      }

      if (pathname === "/api/onboarding" && request.method === "POST") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        const body = await readJson(request);
        if (!body) return jsonResponse({ error: "Body JSON tidak valid" }, 400);
        await ensureDatabase(env);

        const role = ["retail", "partner", "creator"].includes(body.role) ? body.role : "retail";
        const goal = String(body.goal || "Eksplorasi produk").slice(0, 200);
        const sessionId = String(body.session_id || `sess-${Date.now()}`).slice(0, 100);

        await db
          .prepare("INSERT INTO onboarding_profiles (session_id, role, goal, preferred_brand) VALUES (?, ?, ?, ?)")
          .bind(sessionId, role, goal, String(body.preferred_brand || "all"))
          .run();

        ctx.waitUntil(trackTinybirdEvent("onboarding_completed", { role, goal }, env));
        return jsonResponse(
          {
            ok: true,
            session_id: sessionId,
            role,
            goal,
            recommended_view: role === "partner" ? "wholesale" : "retail"
          },
          201
        );
      }

      if (pathname === "/api/partners" && request.method === "POST") {
        if (!db) return jsonResponse({ error: DB_MISSING_MESSAGE }, 503);
        const body = await readJson(request);
        if (!body) return jsonResponse({ error: "Body JSON tidak valid" }, 400);

        const missing = ["business_name", "owner_name", "whatsapp", "city"].filter(
          (k) => !body[k] || !String(body[k]).trim()
        );
        if (missing.length) return jsonResponse({ error: `Data wajib: ${missing.join(", ")}` }, 400);

        await ensureDatabase(env);

        await db
          .prepare(
            `INSERT INTO partner_leads (business_name, owner_name, whatsapp, city, interest_brand, monthly_volume)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .bind(
            String(body.business_name).trim(),
            String(body.owner_name).trim(),
            String(body.whatsapp).trim(),
            String(body.city).trim(),
            String(body.interest_brand || "Semua Brand"),
            String(body.monthly_volume || "1-5 Juta")
          )
          .run();

        ctx.waitUntil(trackTinybirdEvent("partner_lead_submitted", { city: String(body.city).trim() }, env));
        return jsonResponse(
          { ok: true, message: "Pengajuan mitra prioritas berhasil disimpan ke Cloudflare D1." },
          201
        );
      }

      if (pathname === "/api/integrations/research" && request.method === "POST") {
        const body = (await readJson(request)) || {};
        const query = String(body.query || "tren produk FMCG UMKM Indonesia").slice(0, 300);
        const result = await runTavilyResearch(query, env);
        ctx.waitUntil(logIntegration(env, "tavily", "market_research", query, result.mode));
        return jsonResponse(result);
      }

      if (pathname === "/api/integrations/scrape" && request.method === "POST") {
        const body = (await readJson(request)) || {};
        const targetUrl = String(body.url || "https://lynk.id");
        if (!/^https?:\/\//i.test(targetUrl)) {
          return jsonResponse({ error: "URL harus diawali http:// atau https://" }, 400);
        }
        const result = await runFirecrawlScrape(targetUrl, env);
        ctx.waitUntil(logIntegration(env, "firecrawl", "catalog_scrape", targetUrl, result.mode));
        return jsonResponse(result);
      }

      if (pathname === "/api/analytics/event" && request.method === "POST") {
        const body = (await readJson(request)) || {};
        const eventName = String(body.event || "page_view").slice(0, 80);
        const result = await trackTinybirdEvent(eventName, body.payload || {}, env);
        ctx.waitUntil(logIntegration(env, "tinybird", eventName, JSON.stringify(body.payload || {}), result.mode));
        return jsonResponse(result);
      }

      if (pathname.startsWith("/api/media/") && request.method === "GET") {
        if (!env.MEDIA) return jsonResponse({ error: "Binding R2 'MEDIA' tidak tersedia" }, 503);
        const key = decodeURIComponent(pathname.slice("/api/media/".length));
        if (!key) return jsonResponse({ error: "Key media kosong" }, 400);
        const obj = await env.MEDIA.get(key);
        if (!obj) return jsonResponse({ error: "Media tidak ditemukan" }, 404);
        const headers = new Headers();
        obj.writeHttpMetadata(headers);
        headers.set("etag", obj.httpEtag);
        headers.set("Cache-Control", "public, max-age=86400");
        return new Response(obj.body, { headers });
      }

      // Fallback SPA / aset statis
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status !== 404) return assetRes;
      }
      return jsonResponse({ error: `Endpoint ${pathname} tidak ditemukan` }, 404);
    } catch (err) {
      const message = String(err?.message || err);
      const isDbError = /no such table|D1_ERROR|database|SQLITE/i.test(message);
      return jsonResponse(
        {
          error: isDbError ? `Kesalahan database: ${message.slice(0, 200)}` : `Kesalahan server: ${message.slice(0, 200)}`,
          version: VERSION
        },
        500
      );
    }
  }
};
