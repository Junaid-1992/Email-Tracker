const nodemailer = require('nodemailer');
const { decrypt } = require('./encryption.service');

async function createTransport(account) {
  const password = decrypt(account.password);

  // Determine SMTP host from IMAP host
  const smtpHost = account.host.replace(/^imap\./, 'smtp.');

  return nodemailer.createTransport({
    host: smtpHost,
    port: account.tls ? 465 : 587,
    secure: account.tls,
    auth: {
      user: account.email,
      pass: password,
    },
  });
}

async function sendEmail(account, { to, subject, text, html }) {
  const transport = await createTransport(account);

  const info = await transport.sendMail({
    from: account.email,
    to,
    subject,
    text,
    html,
  });

  console.log(`[Mailer] Email sent: ${info.messageId}`);
  return info;
}

module.exports = { sendEmail };
