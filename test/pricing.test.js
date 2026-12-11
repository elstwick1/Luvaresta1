import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateUnitEconomics,
  calculateCartTotals,
  validateOrderInput,
  slugify
} from "../src/pricing.js";

test("calculateUnitEconomics computes retail and wholesale profit", () => {
  const result = calculateUnitEconomics(32000, 23500, 15000);
  assert.equal(result.retailProfit, 17000);
  assert.equal(result.wholesaleProfit, 8500);
  assert.equal(result.retailMarginPct, 53.1);
  assert.equal(result.partnerDiscountPct, 26.6);
});

test("calculateUnitEconomics tidak membagi nol saat harga 0", () => {
  const result = calculateUnitEconomics(0, 0, 5000);
  assert.equal(result.retailMarginPct, 0);
  assert.equal(result.partnerDiscountPct, 0);
});

test("calculateCartTotals switches cleanly between retail and b2b_partner", () => {
  const items = [
    { id: 1, quantity: 12, price_retail: 32000, price_wholesale: 23500, min_wholesale_qty: 12 },
    { id: 2, quantity: 5, price_retail: 59000, price_wholesale: 39000, min_wholesale_qty: 5 }
  ];
  const retail = calculateCartTotals(items, "web_direct");
  const partner = calculateCartTotals(items, "b2b_partner");
  assert.equal(retail.totalAmount, 679000);
  assert.equal(retail.totalItems, 17);
  assert.equal(partner.totalAmount, 477000);
  assert.deepEqual(partner.errors, []);
});

test("calculateCartTotals menolak harga grosir di bawah minimum order (bug lama)", () => {
  const items = [{ id: 1, name: "Sambal", quantity: 1, price_retail: 32000, price_wholesale: 23500, min_wholesale_qty: 12 }];
  const partner = calculateCartTotals(items, "b2b_partner");
  assert.equal(partner.errors.length, 1);
  assert.match(partner.errors[0], /minimal 12 unit/);
});

test("calculateCartTotals aman untuk keranjang kosong", () => {
  const empty = calculateCartTotals([], "web_direct");
  assert.equal(empty.totalAmount, 0);
  assert.equal(empty.lineItems.length, 0);
  assert.ok(empty.errors.length > 0);
});

test("validateOrderInput supports multi-item cart and rejects empty customer", () => {
  const bad = validateOrderInput({ items: [], customer_name: "A", customer_contact: "12" });
  const good = validateOrderInput({
    items: [{ product_id: 1, quantity: 2 }],
    customer_name: "Budi",
    customer_contact: "0812345678"
  });
  assert.equal(bad.valid, false);
  assert.equal(good.valid, true);
});

test("slugify menghasilkan slug aman untuk nama dengan karakter aneh", () => {
  assert.equal(slugify("Sambal Bawang <script>alert(1)</script>"), "sambal-bawang-script-alert-1-script");
  assert.equal(slugify("  --Produk Baru--  "), "produk-baru");
});
