import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { BACKGROUND_FETCH_TASK } from '../constants';
import { scheduleLocalNotification } from './notifications';

// Define the background task
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    const accessToken = await SecureStore.getItemAsync('accessToken');
    if (!accessToken) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

    // Fetch latest emails (page 1, unread only)
    const response = await axios.get(`${API_URL}/emails`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: { isRead: 'false', page: 1 },
      timeout: 10000,
    });

    const { emails, pagination } = response.data;
    const unreadCount = pagination?.total || 0;

    if (unreadCount > 0 && emails.length > 0) {
      const latest = emails[0];
      await scheduleLocalNotification(
        `📬 ${unreadCount} Upwork Email${unreadCount > 1 ? 's' : ''}`,
        `${latest.subject || '(no subject)'}`,
        { emailId: latest._id }
      );
      return BackgroundFetch.BackgroundFetchResult.NewData;
    }

    return BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (err: any) {
    console.error('[BackgroundSync] Error:', err.message);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundSync() {
  try {
    const status = await BackgroundFetch.getStatusAsync();
    if (
      status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
      status === BackgroundFetch.BackgroundFetchStatus.Denied
    ) {
      console.warn('[BackgroundSync] Background fetch is not available');
      return;
    }

    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
    if (!isRegistered) {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 15 * 60, // 15 minutes (iOS minimum)
        stopOnTerminate: false,
        startOnBoot: true,
      });
      console.log('[BackgroundSync] Task registered');
    }
  } catch (err: any) {
    console.error('[BackgroundSync] Registration failed:', err.message);
  }
}

export async function unregisterBackgroundSync() {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
      console.log('[BackgroundSync] Task unregistered');
    }
  } catch (err: any) {
    console.error('[BackgroundSync] Unregistration failed:', err.message);
  }
}
