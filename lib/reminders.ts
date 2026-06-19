/**
 * Local notification scheduling for document expiry reminders.
 * Uses expo-notifications — no server, no FCM.
 */
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Device.isDevice) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('expiry-reminders', {
      name: 'Document Expiry Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6C63FF',
    });
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export interface ReminderSchedule {
  docId: string;
  docName: string;
  expiryDate: Date;
  daysBefore?: number;
}

/**
 * Schedule a local notification for a document expiry.
 * Returns the expo-notifications identifier.
 */
export async function scheduleExpiryReminder(
  schedule: ReminderSchedule
): Promise<string | null> {
  const { docId, docName, expiryDate, daysBefore = 30 } = schedule;

  const triggerDate = new Date(expiryDate);
  triggerDate.setDate(triggerDate.getDate() - daysBefore);

  // Don't schedule if the reminder date is in the past
  if (triggerDate <= new Date()) return null;

  const daysLeft = Math.round(
    (expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  const notifId = await Notifications.scheduleNotificationAsync({
    content: {
      title: '📄 Document Expiring Soon',
      body: `${docName} expires in ${daysLeft} days. Open DocVault to renew.`,
      data: { docId },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return notifId;
}

/**
 * Cancel a previously scheduled notification.
 */
export async function cancelReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Cancel all scheduled notifications (e.g. on reset).
 */
export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Get all currently scheduled notifications.
 */
export async function getAllScheduledNotifications() {
  return Notifications.getAllScheduledNotificationsAsync();
}
