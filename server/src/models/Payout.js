const mongoose = require('mongoose');

const payoutSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    gross: Number,
    commissionRate: Number,
    commission: Number,
    amount: Number, // net amount payable to the seller
    status: { type: String, enum: ['pending', 'paid', 'reversed'], default: 'pending' },
    paidAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payout', payoutSchema);
