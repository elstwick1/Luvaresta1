export function calculateUnitEconomics(priceRetail, priceWholesale, hppEstimate) {
  const retail = Number(priceRetail) || 0;
  const wholesale = Number(priceWholesale) || 0;
  const hpp = Number(hppEstimate) || 0;

  const retailProfit = retail - hpp;
  const wholesaleProfit = wholesale - hpp;
  const retailMarginPct = retail > 0 ? Math.round((retailProfit / retail) * 1000) / 10 : 0;
  const partnerDiscountPct = retail > 0 ? Math.round(((retail - wholesale) / retail) * 1000) / 10 : 0;

  return {
    retailProfit,
    wholesaleProfit,
    retailMarginPct,
    partnerDiscountPct
  };
}

/**
 * Hitung total keranjang.
 * - channel "b2b_partner" memakai price_wholesale dan menegakkan min_wholesale_qty.
 * - Hasil selalu menyertakan `errors` (array) agar caller bisa menolak pesanan
 *   yang melanggar minimum order grosir, bukan diam-diam menghitung harga grosir
 *   untuk kuantitas eceran.
 */
export function calculateCartTotals(items, channel = "web_direct") {
  if (!Array.isArray(items) || items.length === 0) {
    return { totalAmount: 0, totalItems: 0, lineItems: [], errors: ["Keranjang kosong"] };
  }

  let totalAmount = 0;
  let totalItems = 0;
  const errors = [];
  const isPartner = channel === "b2b_partner";

  const lineItems = items.map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = isPartner ? Number(item.price_wholesale) : Number(item.price_retail);
    const minQty = Math.max(1, Number(item.min_wholesale_qty) || 1);

    if (isPartner && qty < minQty) {
      errors.push(`${item.name || "Produk"} minimal ${minQty} unit untuk harga mitra`);
    }

    const subtotal = unitPrice * qty;
    totalAmount += subtotal;
    totalItems += qty;
    return {
      product_id: Number(item.product_id || item.id),
      quantity: qty,
      unit_price: unitPrice,
      subtotal
    };
  });

  return { totalAmount, totalItems, lineItems, errors };
}

export function validateOrderInput(body) {
  const errors = [];
  const hasItems = Array.isArray(body?.items) && body.items.length > 0;
  if (!hasItems && !body?.product_id) {
    errors.push("items atau product_id wajib diisi");
  }
  if (!body?.customer_name || String(body.customer_name).trim().length < 2) {
    errors.push("customer_name wajib diisi");
  }
  if (!body?.customer_contact || String(body.customer_contact).trim().length < 5) {
    errors.push("customer_contact wajib diisi");
  }
  if (Array.isArray(body?.items) && body.items.length > 50) {
    errors.push("Maksimal 50 jenis item per pesanan");
  }
  return { valid: errors.length === 0, errors };
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
