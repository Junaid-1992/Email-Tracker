/**
 * backend/src/services/imap.service.js  (UPDATED)
 *
 * Changes from original:
 *  - After Email.create() → emit Socket.IO 'new-email' event to that user's room
 *  - After emit → send FCM push notification to all user's device tokens
 *  - Invalid FCM tokens are cleaned from DB automatically
 */

const Imap = require('imap');
const { simpleParser } = require('mailparser');
const { decrypt } = require('./encryption.service');
const { getIO } = require('../socket');
const { sendPushToMany } = require('./firebase.service');
const ImapAccount = require('../models/ImapAccount');
const Email = require('../models/Email');
const User = require('../models/User');

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

// ── Helpers ───────────────────────────────────────────────────────────────────

function extractEmailAddress(from) {
  if (!from) return '';
  if (typeof from === 'string') {
    const match = from.match(/<([^>]+)>/);
    return (match ? match[1] : from).trim().toLowerCase();
  }
  if (typeof from === 'object') {
    if (Array.isArray(from.value) && from.value.length > 0) {
      return (from.value[0].address || '').trim().toLowerCase();
    }
    if (from.text) {
      const match = from.text.match(/<([^>]+)>/);
      return (match ? match[1] : from.text).trim().toLowerCase();
    }
  }
  return '';
}

function isUpworkEmail(address) {
  if (!address) return false;
  const lower = address.toLowerCase();
  return lower.endsWith('@email.upwork.com') || lower.endsWith('@upwork.com');
}

function categorizeEmail(subject = '') {
  const lower = subject.toLowerCase();
  if (/interview/.test(lower)) return 'interview';
  if (/offer|hired|contract/.test(lower)) return 'payment';
  if (/proposal|job|invitation/.test(lower)) return 'job';
  if (/payment|paid|invoice|billing/.test(lower)) return 'payment';
  return 'message';
}

// ── Promisified imap primitives ───────────────────────────────────────────────

function createConnection(account) {
  const password = decrypt(account.password);
  return new Imap({
    user: account.email,
    password,
    host: account.host,
    port: account.port,
    tls: account.tls,
    tlsOptions: { rejectUnauthorized: false },
    authTimeout: 15000,
    connTimeout: 20000,
  });
}

function connect(imap) {
  return new Promise((resolve, reject) => {
    imap.once('ready', resolve);
    imap.once('error', reject);
    imap.connect();
  });
}

function getBoxes(imap) {
  return new Promise((resolve, reject) => {
    imap.getBoxes((err, boxes) => (err ? reject(err) : resolve(boxes)));
  });
}

function openBox(imap, name) {
  return new Promise((resolve, reject) => {
    imap.openBox(name, true, (err, box) => (err ? reject(err) : resolve(box)));
  });
}

function searchUIDs(imap, criteria) {
  return new Promise((resolve, reject) => {
    imap.search(criteria, (err, uids) => (err ? reject(err) : resolve(uids || [])));
  });
}

function fetchBodies(imap, uids) {
  return new Promise((resolve, reject) => {
    if (!uids || uids.length === 0) return resolve([]);

    const results = [];
    let fetch;
    try {
      fetch = imap.fetch(uids, { bodies: '', struct: false });
    } catch (err) {
      return reject(err);
    }

    fetch.on('message', (msg) => {
      let rawBody = '';
      let uid = null;
      msg.on('attributes', (attrs) => { uid = attrs.uid; });
      msg.on('body', (stream) => {
        stream.on('data', (chunk) => { rawBody += chunk.toString('utf8'); });
      });
      msg.once('end', () => results.push({ uid, rawBody }));
    });

    fetch.once('error', reject);
    fetch.once('end', () => resolve(results));
  });
}

async function resolveMailbox(imap) {
  const boxes = await getBoxes(imap);
  if (boxes['[Gmail]']?.children) {
    const children = boxes['[Gmail]'].children;
    for (const name of ['All Mail', 'Tous les messages', 'Alle Nachrichten', 'Tutti i messaggi']) {
      if (children[name]) return `[Gmail]/${name}`;
    }
    const first = Object.keys(children)[0];
    if (first) return `[Gmail]/${first}`;
  }
  return 'INBOX';
}

// ── Notify helpers ────────────────────────────────────────────────────────────

/**
 * Emit Socket.IO event + send FCM push to all user devices.
 * Called after every new email is saved.
 */
async function notifyUser(userId, savedEmail) {
  // 1. Real-time Socket.IO (user is online)
  try {
    const io = getIO();
    io.to(`user:${userId}`).emit('new-email', {
      _id: savedEmail._id,
      from: savedEmail.from,
      subject: savedEmail.subject,
      date: savedEmail.date,
      type: savedEmail.type,
      isRead: savedEmail.isRead,
      imapAccountId: savedEmail.imapAccountId,
    });
  } catch (err) {
    // getIO() throws if socket not initialized — not fatal
    console.warn('[Socket] Could not emit new-email:', err.message);
  }

  // 2. FCM push (user is offline / app closed)
  try {
    const user = await User.findById(userId).select('fcmTokens');
    if (!user?.fcmTokens?.length) return;

    const invalidTokens = await sendPushToMany({
      tokens: user.fcmTokens,
      title: '📬 New Upwork Message',
      body: savedEmail.subject || 'You have a new Upwork email',
      data: { emailId: savedEmail._id.toString() },
    });

    // Clean up invalid/expired tokens
    if (invalidTokens.length > 0) {
      await User.findByIdAndUpdate(userId, {
        $pull: { fcmTokens: { $in: invalidTokens } },
      });
      console.log(`[FCM] Removed ${invalidTokens.length} invalid token(s) for user ${userId}`);
    }
  } catch (err) {
    console.error('[FCM] Push notification error:', err.message);
  }
}

// ── Main sync ─────────────────────────────────────────────────────────────────

async function syncAccount(account) {
  const imap = createConnection(account);

  try {
    console.log(`[IMAP] Connecting to ${account.host} as ${account.email}...`);
    await connect(imap);
    console.log(`[IMAP] Connected OK`);

    const mailbox = await resolveMailbox(imap);
    const box = await openBox(imap, mailbox);
    console.log(`[IMAP] Opened "${mailbox}" — ${box.messages.total} total messages`);

    if (box.messages.total === 0) {
      imap.end();
      return;
    }

    console.log(`[IMAP] Searching for @upwork.com emails...`);
    const uids1 = await searchUIDs(imap, [['FROM', '@upwork.com']]);
    console.log(`[IMAP]   @upwork.com: ${uids1.length} UIDs`);

    console.log(`[IMAP] Searching for @email.upwork.com emails...`);
    const uids2 = await searchUIDs(imap, [['FROM', '@email.upwork.com']]);
    console.log(`[IMAP]   @email.upwork.com: ${uids2.length} UIDs`);

    const allUpworkUids = [...new Set([...uids1, ...uids2])].sort((a, b) => a - b);
    console.log(`[IMAP] Total unique Upwork UIDs: ${allUpworkUids.length}`);

    const newUids = account.lastSyncUid > 0
      ? allUpworkUids.filter(uid => uid > account.lastSyncUid)
      : allUpworkUids;

    console.log(`[IMAP] New UIDs since lastSyncUid=${account.lastSyncUid}: ${newUids.length}`);

    if (newUids.length === 0) {
      await ImapAccount.findByIdAndUpdate(account._id, { lastSyncAt: new Date(), syncError: null });
      imap.end();
      return;
    }

    const BATCH = 20;
    let synced = 0;
    let skipped = 0;
    let newMaxUid = account.lastSyncUid;

    // Get the userId for this account (needed for notifications)
    const userId = account.userId;

    for (let i = 0; i < newUids.length; i += BATCH) {
      const batch = newUids.slice(i, i + BATCH);
      const batchNum = Math.floor(i / BATCH) + 1;
      const totalBatches = Math.ceil(newUids.length / BATCH);
      console.log(`[IMAP] Fetching batch ${batchNum}/${totalBatches} (UIDs ${batch[0]}–${batch[batch.length - 1]})...`);

      let messages;
      try {
        messages = await fetchBodies(imap, batch);
      } catch (fetchErr) {
        console.error(`[IMAP] Batch ${batchNum} fetch error:`, fetchErr.message);
        continue;
      }

      for (const { uid, rawBody } of messages) {
        try {
          if (uid > newMaxUid) newMaxUid = uid;

          if (!rawBody || !rawBody.trim()) {
            console.log(`[IMAP] UID ${uid}: empty body, skip`);
            continue;
          }

          const parsed = await simpleParser(rawBody);
          const fromAddress = extractEmailAddress(parsed.from);

          console.log(`[IMAP] UID ${uid} | from="${fromAddress}" | subject="${parsed.subject || '(none)'}"`);

          if (!isUpworkEmail(fromAddress)) {
            skipped++;
            continue;
          }

          const messageId = parsed.messageId || `uid-${uid}-${account._id}`;
          const exists = await Email.findOne({ messageId });
          if (exists) {
            skipped++;
            continue;
          }

          const attachments = (parsed.attachments || [])
            .filter(a => !a.size || a.size <= MAX_ATTACHMENT_SIZE)
            .map(a => ({
              filename: a.filename || 'attachment',
              contentType: a.contentType || 'application/octet-stream',
              size: a.size || 0,
              content: a.content,
            }));

          const savedEmail = await Email.create({
            imapAccountId: account._id,
            messageId,
            from: fromAddress,
            to: parsed.to?.text || account.email,
            subject: parsed.subject || '(no subject)',
            text: parsed.text,
            html: parsed.html,
            attachments,
            date: parsed.date || new Date(),
            type: categorizeEmail(parsed.subject),
          });

          console.log(`[IMAP] UID ${uid}: ✅ SAVED — "${parsed.subject}"`);
          synced++;

          // ── NOTIFY USER (Socket.IO + FCM push) ──────────────────────
          // Fire and forget — don't let notification errors block sync
          notifyUser(userId, savedEmail).catch(err =>
            console.error('[Notify] Error:', err.message)
          );

        } catch (msgErr) {
          console.error(`[IMAP] UID ${uid} error:`, msgErr.message);
        }
      }

      // Save progress after every batch
      if (newMaxUid > account.lastSyncUid) {
        await ImapAccount.findByIdAndUpdate(account._id, { lastSyncUid: newMaxUid });
      }
    }

    await ImapAccount.findByIdAndUpdate(account._id, {
      lastSyncUid: newMaxUid,
      lastSyncAt: new Date(),
      syncError: null,
    });

    console.log(`[IMAP] ${account.email}: ✅ Done — saved=${synced} skipped=${skipped} newMaxUid=${newMaxUid}`);
  } catch (err) {
    console.error(`[IMAP] ❌ Sync failed for ${account.email}:`, err.message);
    await ImapAccount.findByIdAndUpdate(account._id, {
      syncError: err.message,
      lastSyncAt: new Date(),
    });
  } finally {
    try { imap.end(); } catch (_) {}
  }
}

async function syncAllAccounts() {
  try {
    const accounts = await ImapAccount.find({ isActive: true });
    console.log(`[Cron] Syncing ${accounts.length} IMAP accounts`);
    await Promise.allSettled(accounts.map(acc => syncAccount(acc)));
  } catch (err) {
    console.error('[Cron] syncAllAccounts error:', err.message);
  }
}

module.exports = { syncAccount, syncAllAccounts };
