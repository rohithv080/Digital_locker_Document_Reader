/**
 * useReminders — SQLite-backed reminder CRUD with notification scheduling.
 */
import { useCallback, useEffect, useState } from 'react';
import { getAllReminders, insertReminder, deleteReminder, updateReminder, type ReminderRecord } from '../lib/db/queries';
import { scheduleExpiryReminder, cancelReminder } from '../lib/reminders';
import * as Crypto from 'expo-crypto';

export function useReminders() {
  const [reminders, setReminders] = useState<(ReminderRecord & { doc_name?: string })[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const rows = await getAllReminders();
      setReminders(rows as any);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const addReminder = useCallback(async (params: {
    documentId: string;
    docName: string;
    expiryDate: Date;
    daysBefore?: number;
  }) => {
    const { documentId, docName, expiryDate, daysBefore = 30 } = params;

    const notifId = await scheduleExpiryReminder({
      docId: documentId,
      docName,
      expiryDate,
      daysBefore,
    });

    const now = new Date().toISOString();
    const reminder: ReminderRecord = {
      id: Crypto.randomUUID(),
      document_id: documentId,
      remind_at: new Date(expiryDate.getTime() - daysBefore * 86400000).toISOString(),
      days_before: daysBefore,
      notification_id: notifId,
      sent: 0,
      created_at: now,
    };

    await insertReminder(reminder);
    await load();
    return reminder;
  }, [load]);

  const removeReminder = useCallback(async (id: string, notifId?: string | null) => {
    if (notifId) await cancelReminder(notifId);
    await deleteReminder(id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return { reminders, isLoading, load, addReminder, removeReminder };
}
