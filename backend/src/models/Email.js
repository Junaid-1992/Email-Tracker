const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  imapAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'ImapAccount', required: true },
  messageId: { type: String, unique: true, required: true },
  from: { type: String, required: true },
  to: { type: String, required: true },
  subject: { type: String, default: '(no subject)' },
  text: { type: String },
  html: { type: String },
  attachments: [
    {
      filename: String,
      contentType: String,
      size: Number,
      content: Buffer,
    },
  ],
  date: { type: Date, required: true },
  type: {
    type: String,
    enum: ['job', 'interview', 'message', 'payment', 'other'],
    default: 'other',
  },
  isRead: { type: Boolean, default: false },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

emailSchema.index({ messageId: 1 });
emailSchema.index({ date: -1 });
emailSchema.index({ imapAccountId: 1, date: -1 });
emailSchema.index({ imapAccountId: 1, type: 1 });
emailSchema.index({ imapAccountId: 1, isRead: 1 });

module.exports = mongoose.model('Email', emailSchema);
