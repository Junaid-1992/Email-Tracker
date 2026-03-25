const cron = require('node-cron');
const { syncAllAccounts } = require('../services/imap.service');

function startEmailSyncCron() {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log(`[Cron] ${new Date().toISOString()} - Starting email sync`);
    await syncAllAccounts();
  });

  console.log('[Cron] Email sync cron started (every 5 minutes)');
}

module.exports = { startEmailSyncCron };
