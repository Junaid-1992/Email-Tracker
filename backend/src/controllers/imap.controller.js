const ImapAccount = require('../models/ImapAccount');
const { encrypt, decrypt } = require('../services/encryption.service');
const { syncAccount } = require('../services/imap.service');

async function createAccount(req, res) {
  try {
    const { email, password, host, port, tls } = req.body;

    const existing = await ImapAccount.findOne({ userId: req.user._id, email });
    if (existing) {
      return res.status(409).json({ error: 'Account already added' });
    }

    const encryptedPassword = encrypt(password);
    const account = await ImapAccount.create({
      userId: req.user._id,
      email,
      password: encryptedPassword,
      host,
      port,
      tls: tls !== undefined ? tls : true,
    });

    // Kick off initial sync in background
    syncAccount(account).catch((err) =>
      console.error(`Initial sync error for ${email}:`, err.message)
    );

    const safe = account.toObject();
    delete safe.password;
    res.status(201).json(safe);
  } catch (err) {
    console.error('Create IMAP account error:', err);
    res.status(500).json({ error: 'Failed to add account' });
  }
}

async function getAccounts(req, res) {
  try {
    const accounts = await ImapAccount.find({ userId: req.user._id }).lean();
    const safe = accounts.map(({ password, ...rest }) => rest);
    res.json(safe);
  } catch (err) {
    console.error('Get accounts error:', err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
}

async function updateAccount(req, res) {
  try {
    const account = await ImapAccount.findOne({ _id: req.params.id, userId: req.user._id });
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const { password, ...rest } = req.body;
    Object.assign(account, rest);
    if (password) {
      account.password = encrypt(password);
    }

    await account.save();
    const safe = account.toObject();
    delete safe.password;
    res.json(safe);
  } catch (err) {
    console.error('Update account error:', err);
    res.status(500).json({ error: 'Failed to update account' });
  }
}

async function deleteAccount(req, res) {
  try {
    const result = await ImapAccount.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!result) return res.status(404).json({ error: 'Account not found' });
    res.json({ message: 'Account deleted' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
}

async function triggerSync(req, res) {
  try {
    const account = await ImapAccount.findOne({ _id: req.params.id, userId: req.user._id });
    if (!account) return res.status(404).json({ error: 'Account not found' });

    syncAccount(account).catch((err) =>
      console.error(`Manual sync error for ${account.email}:`, err.message)
    );

    res.json({ message: 'Sync triggered' });
  } catch (err) {
    res.status(500).json({ error: 'Sync trigger failed' });
  }
}

module.exports = { createAccount, getAccounts, updateAccount, deleteAccount, triggerSync };
