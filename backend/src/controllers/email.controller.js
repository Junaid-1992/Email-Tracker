const Email = require('../models/Email');
const ImapAccount = require('../models/ImapAccount');
const { sendEmail } = require('../services/mailer.service');

const PAGE_SIZE = 25;
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024; // 10MB

async function getEmails(req, res) {
  try {
    const { accountId, type, isRead, search, page = 1 } = req.query;

    // Verify account belongs to user
    const userAccounts = await ImapAccount.find({ userId: req.user._id }).select('_id');
    const userAccountIds = userAccounts.map((a) => a._id.toString());

    const filter = {};

    if (accountId) {
      if (!userAccountIds.includes(accountId)) {
        return res.status(403).json({ error: 'Access denied' });
      }
      filter.imapAccountId = accountId;
    } else {
      filter.imapAccountId = { $in: userAccountIds };
    }

    if (type) filter.type = type;
    if (isRead !== undefined) filter.isRead = isRead === 'true';
    if (search) {
      filter.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { from: { $regex: search, $options: 'i' } },
        { text: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * PAGE_SIZE;
    const [emails, total] = await Promise.all([
      Email.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(PAGE_SIZE)
        .select('-html -text -attachments.content')
        .lean(),
      Email.countDocuments(filter),
    ]);

    res.json({
      emails,
      pagination: {
        page: parseInt(page),
        pageSize: PAGE_SIZE,
        total,
        pages: Math.ceil(total / PAGE_SIZE),
      },
    });
  } catch (err) {
    console.error('Get emails error:', err);
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
}

async function getEmailById(req, res) {
  try {
    const email = await Email.findById(req.params.id).populate('imapAccountId', 'email userId');
    if (!email) return res.status(404).json({ error: 'Email not found' });

    // Security check
    if (email.imapAccountId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Strip attachment content for security; send metadata only
    const emailObj = email.toObject();
    emailObj.attachments = emailObj.attachments.map(({ content, ...meta }) => meta);

    res.json(emailObj);
  } catch (err) {
    console.error('Get email error:', err);
    res.status(500).json({ error: 'Failed to fetch email' });
  }
}

async function sendEmailRoute(req, res) {
  try {
    const { imapAccountId, to, subject, text, html } = req.body;

    const account = await ImapAccount.findOne({ _id: imapAccountId, userId: req.user._id });
    if (!account) return res.status(404).json({ error: 'Account not found' });

    await sendEmail(account, { to, subject, text, html });
    res.json({ message: 'Email sent' });
  } catch (err) {
    console.error('Send email error:', err);
    res.status(500).json({ error: 'Failed to send email' });
  }
}

async function createManualEmail(req, res) {
  try {
    const { imapAccountId, from, to, subject, text, html, date, type, tags } = req.body;

    const account = await ImapAccount.findOne({ _id: imapAccountId, userId: req.user._id });
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const messageId = `manual-${Date.now()}-${Math.random().toString(36).slice(2)}@upwork-tracker`;
    const email = await Email.create({
      imapAccountId,
      messageId,
      from,
      to,
      subject: subject || '(no subject)',
      text,
      html,
      date: date ? new Date(date) : new Date(),
      type: type || 'other',
      tags: tags || [],
    });

    res.status(201).json(email);
  } catch (err) {
    console.error('Create manual email error:', err);
    res.status(500).json({ error: 'Failed to create email' });
  }
}

async function markRead(req, res) {
  try {
    const email = await Email.findById(req.params.id).populate('imapAccountId', 'userId');
    if (!email) return res.status(404).json({ error: 'Email not found' });
    if (email.imapAccountId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    email.isRead = req.body.isRead !== undefined ? req.body.isRead : true;
    await email.save();
    res.json({ isRead: email.isRead });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update read status' });
  }
}

async function updateTags(req, res) {
  try {
    const email = await Email.findById(req.params.id).populate('imapAccountId', 'userId');
    if (!email) return res.status(404).json({ error: 'Email not found' });
    if (email.imapAccountId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    email.tags = req.body.tags;
    await email.save();
    res.json({ tags: email.tags });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tags' });
  }
}

async function deleteEmail(req, res) {
  try {
    const email = await Email.findById(req.params.id).populate('imapAccountId', 'userId');
    if (!email) return res.status(404).json({ error: 'Email not found' });
    if (email.imapAccountId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await email.deleteOne();
    res.json({ message: 'Email deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete email' });
  }
}

async function getAttachment(req, res) {
  try {
    const { id, attachmentIndex } = req.params;
    const email = await Email.findById(id).populate('imapAccountId', 'userId');
    if (!email) return res.status(404).json({ error: 'Email not found' });
    if (email.imapAccountId.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const attachment = email.attachments[parseInt(attachmentIndex)];
    if (!attachment) return res.status(404).json({ error: 'Attachment not found' });

    res.setHeader('Content-Type', attachment.contentType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${attachment.filename || 'attachment'}"`
    );
    res.send(attachment.content);
  } catch (err) {
    res.status(500).json({ error: 'Failed to download attachment' });
  }
}

module.exports = {
  getEmails,
  getEmailById,
  sendEmailRoute,
  createManualEmail,
  markRead,
  updateTags,
  deleteEmail,
  getAttachment,
};
