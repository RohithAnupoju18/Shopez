const router = require('express').Router();
const Coupon = require('../models/Coupon');
const Cart = require('../models/Cart');
const Seller = require('../models/Seller');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { protect, authorize } = require('../middleware/auth');
const { quoteCoupon } = require('../utils/coupons');

router.post('/validate', protect, authorize('customer'), asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || !cart.items.length) throw httpError(400, 'Your cart is empty.');
  const items = cart.items.map((item) => ({
    seller: item.product?.seller,
    price: item.product?.price || 0,
    quantity: item.quantity,
  })).filter((item) => item.seller);
  const { coupon, eligibleAmount, discountAmount } = await quoteCoupon(req.body.code, items);
  res.json({
    code: coupon.code,
    scope: coupon.scope,
    eligibleAmount,
    discountAmount,
  });
}));

router.use(protect, authorize('admin', 'seller'));

router.get('/manage', asyncHandler(async (req, res) => {
  const filter = req.user.role === 'seller'
    ? { seller: req.user._id, scope: 'seller' }
    : { scope: 'platform' };
  res.json(await Coupon.find(filter).sort('-createdAt').populate('issuer', 'name').populate('seller', 'name'));
}));

router.post('/manage', asyncHandler(async (req, res) => {
  const {
    code, discountType, discountValue, minimumOrder = 0, maxDiscount,
    startsAt, expiresAt, usageLimit,
  } = req.body;

  const normalizedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(normalizedCode)) {
    throw httpError(400, 'Coupon code must be 3–32 characters using letters, numbers, hyphens, or underscores.');
  }
  if (!['percentage', 'fixed'].includes(discountType)) throw httpError(400, 'Choose percentage or fixed discount.');
  if (typeof discountValue !== 'number' || !Number.isFinite(discountValue) || discountValue <= 0) {
    throw httpError(400, 'Discount value must be a positive number.');
  }
  if (discountType === 'percentage' && discountValue > 100) throw httpError(400, 'Percentage discount cannot exceed 100%.');
  if (typeof minimumOrder !== 'number' || !Number.isFinite(minimumOrder) || minimumOrder < 0) {
    throw httpError(400, 'Minimum order must be a non-negative number.');
  }
  if (maxDiscount !== undefined && maxDiscount !== null && (!Number.isFinite(maxDiscount) || maxDiscount <= 0)) {
    throw httpError(400, 'Maximum discount must be a positive number.');
  }
  if (maxDiscount != null && discountType !== 'percentage') throw httpError(400, 'Maximum discount applies only to percentage coupons.');
  if (usageLimit !== undefined && usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) {
    throw httpError(400, 'Usage limit must be a positive whole number.');
  }
  const start = startsAt ? new Date(startsAt) : new Date();
  const expiry = new Date(expiresAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(expiry.getTime()) || expiry <= start) {
    throw httpError(400, 'Enter a valid expiry time after the start time.');
  }

  let scope = 'platform';
  let seller = null;
  if (req.user.role === 'seller') {
    const profile = await Seller.findOne({ user: req.user._id, status: 'approved' });
    if (!profile) throw httpError(403, 'Only approved sellers can issue coupons.');
    scope = 'seller';
    seller = req.user._id;
  }

  const coupon = await Coupon.create({
    code: normalizedCode,
    issuer: req.user._id,
    scope,
    seller,
    discountType,
    discountValue,
    minimumOrder,
    maxDiscount: maxDiscount ?? null,
    startsAt: start,
    expiresAt: expiry,
    usageLimit: usageLimit ?? null,
  });
  res.status(201).json(coupon);
}));

router.put('/manage/:id/active', asyncHandler(async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') throw httpError(400, 'isActive must be true or false.');
  const filter = req.user.role === 'seller'
    ? { _id: req.params.id, seller: req.user._id, scope: 'seller' }
    : { _id: req.params.id, scope: 'platform' };
  const coupon = await Coupon.findOneAndUpdate(filter, { isActive: req.body.isActive }, { new: true });
  if (!coupon) throw httpError(404, 'Coupon not found.');
  res.json(coupon);
}));

module.exports = router;
