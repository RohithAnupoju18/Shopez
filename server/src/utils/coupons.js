const Coupon = require('../models/Coupon');
const httpError = require('./httpError');

async function quoteCoupon(code, items) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) throw httpError(400, 'Enter a coupon code.');

  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon || !coupon.isActive) throw httpError(400, 'This coupon is invalid or inactive.');

  const now = new Date();
  if (coupon.startsAt > now) throw httpError(400, 'This coupon is not active yet.');
  if (coupon.expiresAt <= now) throw httpError(400, 'This coupon has expired.');
  if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) {
    throw httpError(400, 'This coupon has reached its usage limit.');
  }

  const eligibleItems = coupon.scope === 'seller'
    ? items.filter((item) => String(item.seller) === String(coupon.seller))
    : items;
  const eligibleAmount = eligibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!eligibleAmount) throw httpError(400, 'This seller coupon does not apply to items in your cart.');
  if (eligibleAmount < coupon.minimumOrder) {
    throw httpError(400, `Add at least ₹${coupon.minimumOrder} of eligible items to use this coupon.`);
  }

  let discountAmount = coupon.discountType === 'percentage'
    ? eligibleAmount * coupon.discountValue / 100
    : coupon.discountValue;
  if (coupon.maxDiscount != null) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
  discountAmount = Number(Math.min(discountAmount, eligibleAmount).toFixed(2));

  return { coupon, eligibleAmount, discountAmount };
}

async function claimCoupon(couponId) {
  const now = new Date();
  return Coupon.findOneAndUpdate(
    {
      _id: couponId,
      isActive: true,
      startsAt: { $lte: now },
      expiresAt: { $gt: now },
      $or: [
        { usageLimit: null },
        { $expr: { $lt: ['$usageCount', '$usageLimit'] } },
      ],
    },
    { $inc: { usageCount: 1 } },
    { new: true }
  );
}

module.exports = { quoteCoupon, claimCoupon };
