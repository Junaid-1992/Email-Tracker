import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import {
  addNotificationReceivedListener,
  addNotificationResponseListener,
  registerForPushNotifications,
  setBadgeCount,
} from '../services/notifications';
import { connectSocket, onNewEmail, disconnectSocket } from '../services/socket';
import { registerBackgroundSync } from '../services/backgroundSync';

export function useNotifications(userId: string | undefined) {
  const qc = useQueryClient();
  const navigation = useNavigation<any>();
  const tokenRegistered = useRef(false);

  useEffect(() => {
    if (!userId) return;

    // 1. Connect Socket.IO
    connectSocket(userId);

    // 2. Listen for real-time new emails
    const unsubSocket = onNewEmail((email) => {
      console.log('[Socket] New email:', email.subject);
      qc.invalidateQueries({ queryKey: ['emails'] });
    });

    // 3. Register push notifications
    if (!tokenRegistered.current) {
      tokenRegistered.current = true;
      registerForPushNotifications().catch(console.error);
    }

    // 4. Register background sync
    registerBackgroundSync().catch(console.error);

    // 5. Handle foreground notifications
    const foregroundSub = addNotificationReceivedListener((notification) => {
      console.log('[Notification] Received:', notification.request.content.title);
      qc.invalidateQueries({ queryKey: ['emails'] });
    });

    // 6. Handle notification tap
    const responseSub = addNotificationResponseListener((response) => {
      const emailId = response.notification.request.content.data?.emailId as string;
      if (emailId) {
        navigation.navigate('EmailDetail', { emailId });
      }
      setBadgeCount(0);
    });

    return () => {
      unsubSocket();
      disconnectSocket();
      foregroundSub.remove();
      responseSub.remove();
    };
  }, [userId, qc, navigation]);
}
