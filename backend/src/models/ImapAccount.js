const mongoose = require('mongoose');

const imapAccountSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  email: { type: String, required: true, trim: true },
  password: { type: String, required: true }, // AES-256 encrypted
  host: { type: String, required: true },
  port: { type: Number, required: true },
  tls: { type: Boolean, default: true },
  lastSyncUid: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  lastSyncAt: { type: Date },
  syncError: { type: String },
  createdAt: { type: Date, default: Date.now },
});

imapAccountSchema.index({ userId: 1 });
imapAccountSchema.index({ isActive: 1 });

module.exports = mongoose.model('ImapAccount', imapAccountSchema);
