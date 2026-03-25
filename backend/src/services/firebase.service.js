/**
 * backend/src/services/firebase.service.js
 *
 * Firebase Admin SDK — handles push notifications via FCM.
 *
 * Setup:
 *   1. Go to Firebase Console → Project Settings → Service Accounts
 *   2. Click "Generate new private key" → download JSON
 *   3. Either:
 *      a) Set FIREBASE_SERVICE_ACCOUNT env var to the JSON string (recommended for Railway)
 *      b) OR place the file at backend/firebase-service-account.json
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

let initialized = false;

function initFirebase() {
  if (initialized) return;

  try {
    let serviceAccount;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      // Parse from environment variable (best for Railway / production)
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } else {
      // Fall back to file (local dev)
      const filePath = path.join(__dirname, '../../firebase-service-account.json');
      if (!fs.existsSync(filePath)) {
        console.warn('[Firebase] No service account found — push notifications disabled');
        return;
      }
      serviceAccount = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    initialized = true;
    console.log('[Firebase] Admin SDK initialized ✅');
  } catch (err) {
    console.error('[Firebase] Init failed:', err.message);
  }
}

/**
 * Send push notification to a single FCM token.
 * Returns true on success, false on failure.
 */
async function sendPushNotification({ token, title, body, data = {} }) {
  if (!initialized) return false;

  try {
    const message = {
      token,
      notification: { title, body },
      data: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, String(v)])
      ),
      webpush: {
        notification: {
          title,
          body,
          icon: 'https://res.cloudinary.com/dbo6gzqgj/image/upload/v1774254552/logo_stuj42.png',
          badge: 'https://res.cloudinary.com/dbo6gzqgj/image/upload/v1774254552/logo_stuj42.png',
          requireInteraction: false,
        },
        fcmOptions: {
          link: data.emailId ? `/dashboard/email/${data.emailId}` : '/',
        },
      },
    };

    await admin.messaging().send(message);
    return true;
  } catch (err) {
    // Token is expired or invalid — caller should remove it
    if (
      err.code === 'messaging/registration-token-not-registered' ||
      err.code === 'messaging/invalid-registration-token'
    ) {
      return 'invalid-token';
    }
    console.error('[Firebase] Send failed:', err.message);
    return false;
  }
}

/**
 * Send push notification to multiple FCM tokens.
 * Automatically filters out invalid/expired tokens.
 * Returns array of invalid tokens so caller can clean them from DB.
 */
async function sendPushToMany({ tokens, title, body, data = {} }) {
  if (!initialized || !tokens?.length) return [];

  const invalidTokens = [];

  await Promise.allSettled(
    tokens.map(async (token) => {
      const result = await sendPushNotification({ token, title, body, data });
      if (result === 'invalid-token') {
        invalidTokens.push(token);
      }
    })
  );

  return invalidTokens;
}

module.exports = { initFirebase, sendPushNotification, sendPushToMany };
