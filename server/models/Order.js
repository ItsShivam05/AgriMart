const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerDetails: {
    fullName: String, email: String, phone: String,
    address: { street: String, city: String, state: String, pincode: String, country: String }
  },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: String, productImage: String,
    quantity: Number, price: Number,
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  subtotal: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  shippingCharge: { type: Number, default: 0 },
  paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'placed'
  },
  shippingAddress: {
    fullName: String, phone: String, street: String,
    city: String, state: String, pincode: String,
    country: { type: String, default: 'India' }, landmark: String
  },
  notes: { type: String, default: '' },
  estimatedDelivery: { type: Date },
  deliveredAt: { type: Date },
  cancelledAt: { type: Date },
  cancelReason: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ 'items.supplier': 1 });
orderSchema.index({ orderStatus: 1 });

module.exports = mongoose.model('Order', orderSchema);