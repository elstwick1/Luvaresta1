// ---------------------------------------------------------------------------
// Luvaresta frontend — vanilla ES module, tanpa build step.
// Catatan keamanan: SEMUA nilai dari API di-escape sebelum masuk template HTML.
// Versi sebelumnya menyisipkan `p.name`/`p.short_desc` mentah ke innerHTML,
// sehingga SKU baru (POST /api/products) bisa menjalankan script (stored XSS).
// ---------------------------------------------------------------------------

const DEMO_BRANDS = [
  { id: 1, slug: "rasanusantara", name: "RasaNusantara", tagline: "Otentik di Setiap Sajian", description: "Lini kuliner & bumbu kemasan premium.", category_focus: "Kuliner & Bumbu", accent_color: "#b45309" },
  { id: 2, slug: "camilia", name: "Camilia", tagline: "Teman Santai Berkelas", description: "Lini snack artisanal & kit digital UMKM.", category_focus: "Snack & Digital", accent_color: "#0f5c4d" },
  { id: 3, slug: "bersihharian", name: "BersihHarian", tagline: "Perlindungan Rumah Modern", description: "Lini kebersihan harian dengan margin stabil.", category_focus: "Home Care", accent_color: "#1e3a8a" }
];

const DEMO_CATEGORIES = [
  { id: 1, slug: "kuliner-bumbu", name: "Kuliner & Bumbu" },
  { id: 2, slug: "snack-minuman", name: "Snack & Minuman" },
  { id: 3, slug: "produk-digital", name: "Produk Digital & Panduan" }
];

const DEMO_PRODUCTS = [
  {
    id: 1, sku: "RN-SMB-001", brand_name: "RasaNusantara", brand_slug: "rasanusantara",
    category_name: "Kuliner & Bumbu", category_slug: "kuliner-bumbu",
    name: "Sambal Bawang Nusantara Reserve 180g", short_desc: "Sambal bawang botol kaca higienis, tahan 6 bulan suhu ruang.",
    full_desc: "Diracik dari cabai pilihan dengan sterilisasi modern. Siap jual di Shopee & jaringan mitra LinkAja.",
    product_type: "physical", price_retail: 32000, price_wholesale: 23500, hpp_estimate: 15000, min_wholesale_qty: 12, stock: 240,
    lynk_url: "https://lynk.id/luvaresta-group", shopee_url: "https://shopee.co.id/",
    economics: { retailProfit: 17000, wholesaleProfit: 8500, retailMarginPct: 53.1, partnerDiscountPct: 26.6 }
  },
  {
    id: 2, sku: "LV-DIG-004", brand_name: "Camilia", brand_slug: "camilia",
    category_name: "Produk Digital & Panduan", category_slug: "produk-digital",
    name: "Kit Kalkulator HPP & SOP UMKM Kuliner Pro", short_desc: "Template spreadsheet HPP, margin marketplace & SOP produksi.",
    full_desc: "Produk digital instan yang didistribusikan melalui Lynk.id untuk membantu mitra menghitung harga jual aman.",
    product_type: "digital", price_retail: 59000, price_wholesale: 39000, hpp_estimate: 5000, min_wholesale_qty: 5, stock: 9999,
    lynk_url: "https://lynk.id/luvaresta-group", shopee_url: "",
    economics: { retailProfit: 54000, wholesaleProfit: 34000, retailMarginPct: 91.5, partnerDiscountPct: 33.9 }
  },
  {
    id: 3, sku: "LV-BND-005", brand_name: "RasaNusantara", brand_slug: "rasanusantara",
    category_name: "Snack & Minuman", category_slug: "snack-minuman",
    name: "Paket Usaha Starter UMKM (12 SKU + Kit Digital)", short_desc: "Bundling 12 produk fisik terlaris + panduan jualan digital.",
    full_desc: "Paket kombinasi fisik dan digital untuk calon reseller. Produk fisik dikirim dari gudang, panduan via Lynk.id.",
    product_type: "bundling", price_retail: 269000, price_wholesale: 225000, hpp_estimate: 150000, min_wholesale_qty: 3, stock: 65,
    lynk_url: "https://lynk.id/luvaresta-group", shopee_url: "https://shopee.co.id/",
    economics: { retailProfit: 119000, wholesaleProfit: 75000, retailMarginPct: 44.2, partnerDiscountPct: 16.4 }
  }
];

const state = { brands: [], categories: [], products: [], cart: [], tier: "retail", live: false };

// --- helpers ---------------------------------------------------------------
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const safeUrl = (value) => {
  const raw = String(value || "").trim();
  return /^https?:\/\//i.test(raw) ? raw : "";
};

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n) || 0);

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data ?? {};
}

const $ = (id) => document.getElementById(id);

function setStatus(text, tone = "ok") {
  const el = $("stack-status");
  if (!el) return;
  el.textContent = text;
  el.dataset.tone = tone;
}

// --- data load -------------------------------------------------------------
async function init() {
  try {
    const [b, c, p] = await Promise.all([
      fetchJson("/api/brands"),
      fetchJson("/api/categories"),
      fetchJson("/api/products")
    ]);
    state.brands = b.brands || [];
    state.categories = c.categories || [];
    state.products = p.products || [];
    state.live = true;
    setStatus("Live · Cloudflare D1", "ok");
  } catch (err) {
    state.brands = DEMO_BRANDS;
    state.categories = DEMO_CATEGORIES;
    state.products = DEMO_PRODUCTS;
    state.live = false;
    setStatus(err?.status === 503 ? "D1 belum ter-bind · mode demo" : "Mode demo (data lokal)", "warn");
  }
  renderBrands();
  populateFilters();
  renderProducts();
}

function renderBrands() {
  const grid = $("brand-grid");
  if (!grid) return;
  grid.innerHTML = state.brands
    .map(
      (b) => `
      <article class="brand-card" style="border-left-color:${esc(b.accent_color || "#0f5c4d")}">
        <small>${esc(b.category_focus)}</small>
        <h3>${esc(b.name)} &mdash; ${esc(b.tagline)}</h3>
        <p>${esc(b.description)}</p>
      </article>`
    )
    .join("");
}

function populateFilters() {
  const brandSel = $("brand-filter");
  const catSel = $("category-filter");
  if (!brandSel || !catSel) return;
  brandSel.innerHTML = `<option value="">Semua Sub-Brand</option>`;
  catSel.innerHTML = `<option value="">Semua Kategori</option>`;
  state.brands.forEach((b) =>
    brandSel.insertAdjacentHTML("beforeend", `<option value="${esc(b.slug)}">${esc(b.name)}</option>`)
  );
  state.categories.forEach((c) =>
    catSel.insertAdjacentHTML("beforeend", `<option value="${esc(c.slug)}">${esc(c.name)}</option>`)
  );
}

// --- product grid ----------------------------------------------------------
function renderProducts() {
  const grid = $("product-grid");
  if (!grid) return;

  const q = ($("search-input")?.value || "").toLowerCase();
  const brand = $("brand-filter")?.value || "";
  const cat = $("category-filter")?.value || "";
  const type = $("type-filter")?.value || "";

  const filtered = state.products.filter((p) => {
    if (brand && p.brand_slug !== brand) return false;
    if (cat && p.category_slug !== cat) return false;
    if (type && p.product_type !== type) return false;
    if (q && !`${p.name} ${p.short_desc} ${p.sku}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `<p class="muted">Tidak ada produk yang sesuai filter.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((p) => {
      const activePrice = state.tier === "wholesale" ? p.price_wholesale : p.price_retail;
      const minQty = Number(p.min_wholesale_qty) || 1;
      const subLabel =
        state.tier === "wholesale"
          ? `Min. ${esc(minQty)} unit &bull; Hemat ${esc(p.economics?.partnerDiscountPct ?? 0)}%`
          : `Harga Mitra: ${esc(rupiah(p.price_wholesale))}`;

      return `
      <article class="product-card">
        <div>
          <div class="product-meta">
            <span class="pill">${esc(p.product_type)}</span>
            <small class="muted">${esc(p.brand_name)}</small>
          </div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.short_desc)}</p>
        </div>
        <div class="price-box">
          <div class="price-retail">${esc(rupiah(activePrice))}</div>
          <div class="price-wholesale">${subLabel}</div>
          <div class="card-actions">
            <button class="btn btn-primary" data-detail="${esc(p.id)}">Detail &amp; Distribusi</button>
            <button class="btn btn-outline" data-add="${esc(p.id)}" aria-label="Tambah ${esc(p.name)} ke tas">+ Tas</button>
          </div>
        </div>
      </article>`;
    })
    .join("");

  grid.querySelectorAll("button[data-detail]").forEach((btn) =>
    btn.addEventListener("click", () => openProductModal(Number(btn.dataset.detail)))
  );
  grid.querySelectorAll("button[data-add]").forEach((btn) =>
    btn.addEventListener("click", () => addToCart(Number(btn.dataset.add)))
  );
}

// --- cart ------------------------------------------------------------------
function cartCount() {
  return state.cart.reduce((s, i) => s + i.quantity, 0);
}

function syncCartBadge() {
  const badge = $("cart-count");
  if (badge) badge.textContent = String(cartCount());
}

function addToCart(productId) {
  const prod = state.products.find((p) => p.id === productId);
  if (!prod) return;
  const existing = state.cart.find((c) => c.id === productId);
  if (existing) existing.quantity += 1;
  else state.cart.push({ ...prod, quantity: 1 });
  syncCartBadge();
  if (!state.live) toast("Mode demo: keranjang tidak tersimpan ke D1.");
}

function renderCartModal() {
  const container = $("cart-items");
  if (!container) return;

  if (!state.cart.length) {
    container.innerHTML = `<p class="muted">Tas belanja masih kosong.</p>`;
  } else {
    const isPartner = state.tier === "wholesale";
    let total = 0;
    container.innerHTML =
      state.cart
        .map((item) => {
          const price = isPartner ? item.price_wholesale : item.price_retail;
          const sub = (Number(price) || 0) * item.quantity;
          total += sub;
          const belowMin = isPartner && item.quantity < (Number(item.min_wholesale_qty) || 1);
          return `<div class="cart-row">
            <span>${esc(item.name)} &times; ${esc(item.quantity)}${
            belowMin ? ` <small class="warn-inline">min ${esc(item.min_wholesale_qty)}</small>` : ""
          }</span>
            <strong>${esc(rupiah(sub))}</strong>
          </div>`;
        })
        .join("") +
      `<div class="cart-row" style="border-bottom:none"><strong>Total Estimasi</strong><strong>${esc(rupiah(total))}</strong></div>`;
  }
  const modal = $("cart-modal");
  if (modal && !modal.open) modal.showModal();
}

// --- product detail --------------------------------------------------------
function openProductModal(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;

  const lynk = safeUrl(p.lynk_url);
  const shopee = safeUrl(p.shopee_url);

  const content = $("modal-content");
  if (!content) return;
  content.innerHTML = `
    <span class="pill">${esc(p.sku)} &bull; ${esc(p.product_type)}</span>
    <h3 style="margin:10px 0 6px">${esc(p.name)}</h3>
    <p class="muted">${esc(p.full_desc || p.short_desc)}</p>
    <p><strong>Ritel:</strong> ${esc(rupiah(p.price_retail))} &bull; <strong>Mitra:</strong> ${esc(rupiah(p.price_wholesale))}
       &bull; <strong>Min. grosir:</strong> ${esc(p.min_wholesale_qty || 1)} unit</p>
    <div class="channel-actions">
      ${lynk ? `<a class="btn btn-outline" href="${esc(lynk)}" target="_blank" rel="noopener noreferrer">Distribusi via Lynk.id</a>` : ""}
      ${shopee ? `<a class="btn btn-outline" href="${esc(shopee)}" target="_blank" rel="noopener noreferrer">Beli via Shopee</a>` : ""}
      <button class="btn btn-primary" id="modal-add-cart">Tambah ke Tas Checkout</button>
    </div>
  `;

  $("modal-add-cart").addEventListener("click", () => {
    addToCart(p.id);
    $("product-modal").close();
    renderCartModal();
  });

  const modal = $("product-modal");
  if (modal && !modal.open) modal.showModal();
}

function toast(message) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 3200);
}

// --- events ----------------------------------------------------------------
function bindEvents() {
  document.querySelectorAll(".tier-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tier-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.tier = btn.dataset.tier === "wholesale" ? "wholesale" : "retail";
      renderProducts();
    });
  });

  ["search-input", "brand-filter", "category-filter", "type-filter"].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener(id === "search-input" ? "input" : "change", renderProducts);
  });

  const onboardingModal = $("onboarding-modal");
  ["open-onboarding-btn", "hero-onboarding-btn"].forEach((id) =>
    $(id)?.addEventListener("click", () => onboardingModal?.showModal())
  );
  $("close-onboarding-btn")?.addEventListener("click", () => onboardingModal?.close());

  $("onboarding-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    state.tier = payload.role === "partner" ? "wholesale" : "retail";
    document.querySelectorAll(".tier-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.tier === state.tier)
    );
    renderProducts();
    try {
      await fetchJson("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch {
      /* mode demo: profil tidak disimpan */
    }
    onboardingModal?.close();
    $("marketplace")?.scrollIntoView({ behavior: "smooth" });
  });

  $("open-cart-btn")?.addEventListener("click", renderCartModal);
  $("close-cart-btn")?.addEventListener("click", () => $("cart-modal")?.close());
  $("close-modal-btn")?.addEventListener("click", () => $("product-modal")?.close());

  $("cart-checkout-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fb = $("cart-feedback");
    if (!state.cart.length) {
      if (fb) fb.textContent = "Tambahkan minimal 1 produk ke tas.";
      return;
    }
    const form = Object.fromEntries(new FormData(e.target).entries());
    const payload = {
      ...form,
      channel: state.tier === "wholesale" ? "b2b_partner" : "web_direct",
      items: state.cart.map((c) => ({ product_id: c.id, quantity: c.quantity }))
    };
    try {
      const data = await fetchJson("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (fb) {
        fb.textContent = `Order ${data.order_code} berhasil! Total ${rupiah(data.total_amount)} (${data.payment_method}).`;
      }
      state.cart = [];
      syncCartBadge();
      await init();
    } catch (err) {
      if (!fb) return;
      const code = err?.data?.code;
      if (code === "MIN_ORDER_NOT_MET") fb.textContent = `Minimum order mitra belum terpenuhi: ${err.message}`;
      else if (code === "INSUFFICIENT_STOCK") fb.textContent = `Stok tidak cukup: ${err.message}`;
      else if (err.status === 503) fb.textContent = "Database D1 belum ter-bind: checkout tidak tersedia.";
      else fb.textContent = err.message || "Checkout gagal, coba lagi.";
    }
  });

  // Intelligence console
  const runIntegration = async (btnId, outId, url, bodyFn, pending) => {
    const btn = $(btnId);
    const out = $(outId);
    btn?.addEventListener("click", async () => {
      if (out) out.textContent = pending;
      if (btn) btn.disabled = true;
      try {
        const data = await fetchJson(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyFn())
        });
        if (out) out.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        if (out) out.textContent = `Gagal: ${err.message}`;
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  };

  runIntegration(
    "run-tavily-btn",
    "tavily-output",
    "/api/integrations/research",
    () => ({ query: $("tavily-query")?.value || "" }),
    "Memanggil Tavily API..."
  );
  runIntegration(
    "run-firecrawl-btn",
    "firecrawl-output",
    "/api/integrations/scrape",
    () => ({ url: $("firecrawl-url")?.value || "" }),
    "Memanggil Firecrawl API..."
  );
  runIntegration(
    "run-tinybird-btn",
    "tinybird-output",
    "/api/analytics/event",
    () => ({ event: "distribution_click", payload: { channel: "lynk_id", tier: state.tier } }),
    "Mengirim event ke Tinybird..."
  );

  const importerModal = $("importer-modal");
  $("open-importer-btn")?.addEventListener("click", () => importerModal?.showModal());
  $("close-importer-btn")?.addEventListener("click", () => importerModal?.close());

  $("sku-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const fb = $("sku-feedback");
    try {
      await fetchJson("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (fb) fb.textContent = "SKU berhasil disimpan ke Cloudflare D1!";
      await init();
      setTimeout(() => importerModal?.close(), 900);
    } catch (err) {
      if (!fb) return;
      fb.textContent =
        err.status === 409
          ? `Ditolak: ${err.message}`
          : err.status === 503
            ? "Database D1 belum ter-bind."
            : err.message || "Gagal menyimpan SKU.";
    }
  });

  $("partner-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const fb = $("partner-feedback");
    try {
      const data = await fetchJson("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (fb) fb.textContent = data.message || "Pengajuan terkirim.";
      e.target.reset();
    } catch (err) {
      if (fb) fb.textContent = err.message || "Gagal mengirim pengajuan mitra.";
    }
  });
}

bindEvents();
init();
