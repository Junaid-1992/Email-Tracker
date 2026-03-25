/**
 * frontend/src/services/socket.js
 *
 * Socket.IO client singleton.
 * Import { socket } anywhere in the app.
 */

import { io } from 'socket.io-client';

const BACKEND_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

export const socket = io(BACKEND_URL, {
  autoConnect: false,     // we connect manually after login
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 2000,
  transports: ['websocket', 'polling'],
});

socket.on('connect', () => {
  console.log('[Socket.IO] Connected:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('[Socket.IO] Disconnected:', reason);
});

socket.on('connect_error', (err) => {
  console.warn('[Socket.IO] Connection error:', err.message);
});
