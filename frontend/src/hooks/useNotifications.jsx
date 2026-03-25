/**
 * frontend/src/hooks/useNotifications.jsx
 *
 * Call this hook once at the top level (inside App.jsx or Dashboard).
 * It:
 *  1. Connects socket and joins user room
 *  2. Listens for 'new-email' events → invalidates TanStack Query cache
 *  3. Requests FCM permission → registers token with backend
 *  4. Shows toast for foreground FCM messages
 */

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { socket } from '../services/socket';
import { requestNotificationPermission, onForegroundMessage } from '../services/firebase';
import api from '../services/api';

export function useNotifications(user) {
  const queryClient = useQueryClient();
  const fcmRegistered = useRef(false);
  const unsubForeground = useRef(null);

  useEffect(() => {
    if (!user?._id) return;

    // ── 1. Socket.IO ────────────────────────────────────────────────────────
    socket.connect();

    // Tell the server which user room to join
    socket.emit('join', user._id);

    // When a new email arrives via socket
    socket.on('new-email', (email) => {
      console.log('[Socket.IO] new-email received:', email.subject);

      // Invalidate all email queries → list auto-refreshes
      queryClient.invalidateQueries({ queryKey: ['emails'] });

      // Show in-app toast with subject
      toast.custom((t) => (
        <div
          className={`flex items-start gap-3 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 shadow-xl max-w-sm transition-all ${
            t.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          }`}
        >
          <div className="w-2 h-2 rounded-full bg-upwork-green mt-1.5 flex-shrink-0 animate-pulse" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-upwork-green">New Upwork Email</p>
            <p className="text-sm text-white truncate">{email.subject || '(no subject)'}</p>
            <p className="text-xs text-gray-400 truncate">{email.from}</p>
          </div>
        </div>
      ), { duration: 5000, position: 'bottom-right' });
    });

    // ── 2. FCM Push Notifications ────────────────────────────────────────────
    if (!fcmRegistered.current) {
      fcmRegistered.current = true;

      requestNotificationPermission()
        .then(async (token) => {
          if (!token) return;

          // Register token with backend
          try {
            await api.post('/notifications/register-token', { token });
            console.log('[FCM] Token registered with backend');
          } catch (err) {
            console.error('[FCM] Token registration failed:', err.message);
          }

          // Handle foreground messages (app is open — FCM doesn't show system notification)
          unsubForeground.current = onForegroundMessage(({ title, body, data }) => {
            console.log('[FCM] Foreground message:', title);
            // Socket.IO already handles this when online, but just in case:
            queryClient.invalidateQueries({ queryKey: ['emails'] });
          });
        })
        .catch((err) => console.error('[FCM] Permission error:', err.message));
    }

    // ── Cleanup ──────────────────────────────────────────────────────────────
    return () => {
      socket.off('new-email');
      socket.disconnect();
      if (unsubForeground.current) unsubForeground.current();
    };
  }, [user?._id, queryClient]);
}
