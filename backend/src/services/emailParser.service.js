const { simpleParser } = require('mailparser');

async function parseEmail(rawEmail) {
  try {
    const parsed = await simpleParser(rawEmail);
    return parsed;
  } catch (err) {
    console.error('Email parse error:', err.message);
    throw err;
  }
}

module.exports = { parseEmail };
