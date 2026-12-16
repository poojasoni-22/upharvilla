import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";

// Mirrors convex/checkout.ts verifyRazorpaySignature
function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(signature, "utf8"),
  );
}

// Mirrors convex/checkout.ts authoritative total + coupon math
function calculateCheckoutTotalRupees(items, coupon) {
  const PLATFORM_FEE = 9;
  const totalPrice = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  let couponDiscount = 0;

  if (coupon) {
    let calculated = 0;
    if (coupon.discountType === "percentage") {
      const pct = Math.min(Math.max(coupon.discountValue, 0), 100);
      calculated = Math.round((totalPrice * pct) / 100);
      if (coupon.maxDiscount !== undefined && calculated > coupon.maxDiscount) {
        calculated = coupon.maxDiscount;
      }
    } else if (coupon.discountType === "flat") {
      calculated = Math.min(Math.max(coupon.discountValue, 0), totalPrice);
    }
    couponDiscount = Math.min(calculated, totalPrice);
  }

  const finalAmount = Math.max(0, totalPrice - couponDiscount) + PLATFORM_FEE;
  return {
    totalPrice,
    couponDiscount,
    finalAmount,
    paise: Math.round(finalAmount * 100),
  };
}

// Mirrors convex/products.ts toOccasionSlug
function toOccasionSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

test("Razorpay HMAC-SHA256 verification accepts valid signature and rejects tampering", () => {
  const secret = "test_secret_key_123";
  const orderId = "order_Test12345";
  const paymentId = "pay_Test67890";
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpaySignature(orderId, paymentId, validSig, secret),
    true,
  );
  assert.equal(
    verifyRazorpaySignature(orderId, "pay_Tampered", validSig, secret),
    false,
  );
  assert.equal(
    verifyRazorpaySignature(orderId, paymentId, "bad_sig", secret),
    false,
  );
  assert.equal(
    verifyRazorpaySignature(orderId, paymentId, validSig, "wrong_secret"),
    false,
  );
});

test("Checkout total calculation enforces server platform fee and coupon caps", () => {
  const items = [
    { price: 499, quantity: 2 },
    { price: 299, quantity: 1 },
  ];

  // No coupon: 998 + 299 + 9 = 1306
  const base = calculateCheckoutTotalRupees(items, null);
  assert.equal(base.finalAmount, 1306);
  assert.equal(base.paise, 130600);

  // Percentage coupon with maxDiscount cap
  const pct = calculateCheckoutTotalRupees(items, {
    discountType: "percentage",
    discountValue: 20,
    maxDiscount: 150,
  });
  assert.equal(pct.couponDiscount, 150);
  assert.equal(pct.finalAmount, 1156);

  // Flat coupon cannot make subtotal negative
  const flat = calculateCheckoutTotalRupees([{ price: 100, quantity: 1 }], {
    discountType: "flat",
    discountValue: 500,
  });
  assert.equal(flat.couponDiscount, 100);
  assert.equal(flat.finalAmount, 9);
});

test("Occasion slug normalization matches admin labels to storefront slugs", () => {
  assert.equal(toOccasionSlug("Anniversary"), "anniversary");
  assert.equal(toOccasionSlug("Mother's Day"), "mothers-day");
  assert.equal(
    toOccasionSlug("Gratitude & Appreciation"),
    "gratitude-appreciation",
  );
  assert.equal(toOccasionSlug("  Baby Shower  "), "baby-shower");
});
