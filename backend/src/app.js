require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const imapRoutes = require('./routes/imap.routes');
const emailRoutes = require('./routes/email.routes');
const notificationRoutes = require('./routes/notifications.routes');

const { startEmailSyncCron } = require('./cron/emailSync.cron');
const { initSocket } = require('./socket');
const { initFirebase } = require('./services/firebase.service');

const app = express();
const httpServer = http.createServer(app); // ← must use http.Server for Socket.IO

// ── Security middleware ───────────────────────────────────────────────────────
app.use(cors());
// app.use(helmet());
// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL || 'http://localhost:5173',
//     credentials: true,
//   })
// );

// ── Rate limiting ─────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/imap-accounts', imapRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/notifications', notificationRoutes); // ← NEW

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/upwork-tracker');
    console.log('✅ MongoDB connected');

    // Initialize Socket.IO on the http server
    initSocket(httpServer);

    // Initialize Firebase Admin (push notifications)
    initFirebase();

    // startEmailSyncCron();

    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  } catch (err) {
    console.error('❌ Startup error:', err);
    process.exit(1);
  }
}

start();

module.exports = app;
