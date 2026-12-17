const mongoose = require('mongoose');

const STATUSES = [
  'placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled',
  'return_requested', 'return_approved', 'return_rejected', 'returned',
];

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        name: String,
        image: String,
        price: Number,
        quantity: Number,
        variant: String,
      },
    ],
    shippingAddress: {
      name: String,
      phone: { type: String, required: true, match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'] },
      line1: String,
      city: String,
      state: String,
      pincode: { type: String, required: true, match: [/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian pincode'] },
    },
    paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
    itemsTotal: Number,
    discountTotal: { type: Number, default: 0 },
    coupon: {
      couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
      code: String,
      scope: { type: String, enum: ['platform', 'seller'] },
      seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      eligibleAmount: Number,
      discountAmount: Number,
    },
    shippingFee: Number,
    total: Number,
    status: { type: String, enum: STATUSES, default: 'placed', index: true },
    statusHistory: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    deliveryOtp: String,
    returnOtp: String,
    returnReason: String,
    deliveredAt: Date,
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Order', orderSchema);
