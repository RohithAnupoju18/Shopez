const mongoose = require('mongoose');

const sellerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    shopName: { type: String, required: true, trim: true },
    description: String,
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    commissionRate: { type: Number, default: null }, // overrides global rate when set
    bankAccount: { holder: String, number: String, ifsc: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Seller', sellerSchema);
