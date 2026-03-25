/**
 * backend/src/socket.js
 *
 * Initializes Socket.IO on the Express HTTP server.
 * Exports:
 *   - initSocket(httpServer)  → call once in app.js
 *   - getIO()                 → call anywhere to emit events
 */

const { Server } = require('socket.io');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Client sends their userId after login so we can target them
    socket.on('join', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`[Socket.IO] Socket ${socket.id} joined room user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  console.log('[Socket.IO] Initialized');
  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.IO not initialized — call initSocket() first');
  return io;
}

module.exports = { initSocket, getIO };
