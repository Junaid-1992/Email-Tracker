/**
 * backend/src/routes/notifications.routes.js
 */

const express = require('express');
const router = express.Router();
const { registerToken, removeToken, test } = require('../controllers/notifications.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.post('/register-token', registerToken);
router.post('/test', test);
router.delete('/remove-token', removeToken);

module.exports = router;
