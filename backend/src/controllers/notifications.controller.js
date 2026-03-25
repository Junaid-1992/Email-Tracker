/**
 * backend/src/controllers/notifications.controller.js
 */

const User = require('../models/User');
const { sendPushNotification } = require('../services/firebase.service');

/**
 * POST /api/notifications/register-token
 * Body: { token: "fcm_device_token" }
 *
 * Saves FCM token for the authenticated user.
 * Handles duplicates (won't add same token twice).
 */
async function registerToken(req, res) {
  try {
    const { token } = req.body;

    if (!token || typeof token !== 'string' || token.trim().length < 10) {
      return res.status(400).json({ error: 'Valid FCM token required' });
    }

    const cleanToken = token.trim();

    // $addToSet prevents duplicates atomically
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { fcmTokens: cleanToken },
    });

    res.json({ message: 'Token registered' });
  } catch (err) {
    console.error('Register token error:', err);
    res.status(500).json({ error: 'Failed to register token' });
  }
}

/**
 * DELETE /api/notifications/remove-token
 * Body: { token: "fcm_device_token" }
 *
 * Removes a specific token (e.g. on logout or token refresh).
 */
async function removeToken(req, res) {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token required' });

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { fcmTokens: token },
    });

    res.json({ message: 'Token removed' });
  } catch (err) {
    console.error('Remove token error:', err);
    res.status(500).json({ error: 'Failed to remove token' });
  }
}

// POST /api/notifications/test
// Body: { token: "fcm_device_token" }
async function test(req, res) {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token required' });

    await sendPushNotification({
  token,
  title: "Test from Backend",
  body: "This is working 🚀",
  data: {
    emailId: "123"
  }
});
    res.json({ message: 'Notification sent' });
  } catch (err) {
    console.error('Notification token error:', err);
    res.status(500).json({ error: 'Failed to send Notification' });
  }
}

module.exports = { registerToken, removeToken, test };
