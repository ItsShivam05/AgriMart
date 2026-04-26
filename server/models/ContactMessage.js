const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, default: '' },
  subject: { type: String, default: 'General Inquiry' },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  isArchived: { type: Boolean, default: false },
  repliedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ isRead: 1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);