/**
 * frontend/src/services/firebase.js
 *
 * Firebase CLIENT SDK setup.
 *
 * Fill in your Firebase project config below.
 * Get it from: Firebase Console → Project Settings → General → Your apps → SDK setup
 */

import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

// ── Replace with your Firebase project config ─────────────────────────────────
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
// ─────────────────────────────────────────────────────────────────────────────

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

/**
 * Request notification permission and get FCM token.
 * Returns the token string, or null if permission denied / not supported.
 */
export async function requestNotificationPermission() {
  try {
    if (!('Notification' in window)) {
      console.warn('[FCM] Notifications not supported in this browser');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('[FCM] Notification permission denied');
      return null;
    }

    // VAPID key from Firebase Console → Project Settings → Cloud Messaging → Web Push certificates
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
      console.warn('[FCM] VITE_FIREBASE_VAPID_KEY not set');
      return null;
    }

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: await navigator.serviceWorker.register('/firebase-messaging-sw.js'),
    });

    console.log('[FCM] Token obtained:', token.slice(0, 20) + '...');
    return token;
  } catch (err) {
    console.error('[FCM] Error getting token:', err.message);
    return null;
  }
}

/**
 * Listen for foreground messages (app is open).
 * Pass a callback that receives { title, body, data }.
 */
export function onForegroundMessage(callback) {
  return onMessage(messaging, (payload) => {
    const { title, body } = payload.notification || {};
    const data = payload.data || {};
    callback({ title, body, data });
  });
}

export { messaging };
