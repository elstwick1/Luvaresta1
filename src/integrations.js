// Adapter terpusat untuk Tavily (Riset Pasar), Firecrawl (Scrape Kompetitor/Katalog),
// Tinybird (Real-Time Analytics Events), dan LinkAja QRIS Intent.
// Semua adapter WAJIB punya jalur fallback agar UI tetap berfungsi tanpa secret.

const TIMEOUT_MS = 12_000;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function runTavilyResearch(query, env) {
  const q = String(query || "").slice(0, 300);

  if (!env.TAVILY_API_KEY) {
    return {
      mode: "sandbox_fallback",
      query: q,
      summary: "Mode simulasi aktif (set TAVILY_API_KEY di .dev.vars / Wrangler secrets untuk data live).",
      insights: [
        {
          title: "Tren FMCG & Snack UMKM Indonesia",
          url: "https://lynk.id",
          snippet: "Permintaan paket bundling UMKM dan produk kuliner tahan lama meningkat di kanal sosial."
        },
        {
          title: "Optimasi Distribusi Shopee & QRIS",
          url: "https://shopee.co.id",
          snippet: "Produk dengan harga psikologis Rp20rb-Rp35rb memiliki konversi tertinggi."
        }
      ]
    };
  }

  try {
    const res = await fetchWithTimeout("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: env.TAVILY_API_KEY,
        query: q,
        search_depth: "basic",
        max_results: 4
      })
    });

    if (!res.ok) {
      return {
        mode: "live_error",
        query: q,
        status: res.status,
        summary: `Tavily menolak permintaan (HTTP ${res.status}). Periksa kuota/kunci API.`
      };
    }

    const data = await res.json();
    return { mode: "live", query: q, results: data.results || [] };
  } catch (err) {
    return {
      mode: "live_error",
      query: q,
      summary: `Gagal menghubungi Tavily: ${String(err?.message || err).slice(0, 160)}`
    };
  }
}

export async function runFirecrawlScrape(targetUrl, env) {
  const url = String(targetUrl || "").slice(0, 500);

  if (!env.FIRECRAWL_API_KEY) {
    return {
      mode: "sandbox_fallback",
      url,
      summary: "Mode simulasi aktif (set FIRECRAWL_API_KEY untuk ekstraksi halaman live).",
      extracted: {
        title: "Referensi Katalog Produk",
        suggested_price_range: "Rp22.000 - Rp59.000",
        notes: "Gunakan Genspark AI untuk menulis ulang deskripsi unik agar terhindar dari duplikasi SEO."
      }
    };
  }

  try {
    const res = await fetchWithTimeout("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.FIRECRAWL_API_KEY}`
      },
      body: JSON.stringify({ url, formats: ["markdown"] })
    });

    if (!res.ok) {
      return {
        mode: "live_error",
        url,
        status: res.status,
        summary: `Firecrawl menolak permintaan (HTTP ${res.status}).`
      };
    }

    const data = await res.json();
    return { mode: "live", url, data };
  } catch (err) {
    return {
      mode: "live_error",
      url,
      summary: `Gagal menghubungi Firecrawl: ${String(err?.message || err).slice(0, 160)}`
    };
  }
}

export async function trackTinybirdEvent(eventName, payload, env) {
  const eventRecord = {
    event: String(eventName || "page_view").slice(0, 80),
    timestamp: new Date().toISOString(),
    ...payload
  };

  if (!env.TINYBIRD_TOKEN) {
    return { mode: "sandbox_fallback", ingested: true, eventRecord };
  }

  const host = env.TINYBIRD_HOST || "https://api.tinybird.co";

  try {
    const res = await fetchWithTimeout(`${host}/v0/events?name=luvaresta_events`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.TINYBIRD_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(eventRecord)
    });
    return { mode: "live", ok: res.ok, status: res.status };
  } catch (err) {
    return { mode: "live_error", ok: false, summary: String(err?.message || err).slice(0, 160) };
  }
}
