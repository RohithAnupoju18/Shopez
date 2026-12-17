const mongoose = require('mongoose');

const stockLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    change: { type: Number, required: true },
    previousStock: Number,
    newStock: Number,
    reason: {
      type: String,
      enum: ['initial', 'restock', 'adjustment', 'order', 'cancel', 'return'],
      required: true,
    },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('StockLog', stockLogSchema);
