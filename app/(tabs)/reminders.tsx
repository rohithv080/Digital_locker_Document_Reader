/**
 * Reminders screen — timeline of upcoming expiry reminders.
 */
import React from 'react';
import {
  FlatList, StyleSheet, Text, TouchableOpacity, View, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useReminders } from '../../hooks/useReminders';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import type { ReminderRecord } from '../../lib/db/queries';

function UrgencyPill({ date }: { date: string }) {
  const daysLeft = Math.round(
    (new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  let color = Colors.success;
  let label = `${daysLeft}d left`;
  if (daysLeft < 0) { color = Colors.danger; label = `${Math.abs(daysLeft)}d overdue`; }
  else if (daysLeft <= 7) { color = Colors.danger; }
  else if (daysLeft <= 30) { color = Colors.warning; }

  return (
    <View style={[styles.urgencyPill, { backgroundColor: color + '22' }]}>
      <View style={[styles.urgencyDot, { backgroundColor: color }]} />
      <Text style={[styles.urgencyText, { color }]}>{label}</Text>
    </View>
  );
}

function ReminderItem({
  item,
  index,
  onDelete,
}: {
  item: ReminderRecord & { doc_name?: string };
  index: number;
  onDelete: (id: string, notifId?: string | null) => void;
}) {
  const remindDate = new Date(item.remind_at);
  const formatted = remindDate.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <View style={styles.item}>
        <View style={styles.itemIcon}>
          <Ionicons name="notifications" size={20} color={Colors.primary} />
        </View>
        <View style={styles.itemContent}>
          <Text style={styles.itemName} numberOfLines={1}>
            {(item as any).doc_name ?? 'Document'}
          </Text>
          <Text style={styles.itemDate}>Remind on {formatted}</Text>
        </View>
        <UrgencyPill date={item.remind_at} />
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => onDelete(item.id, item.notification_id)}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default function RemindersScreen() {
  const insets = useSafeAreaInsets();
  const { reminders, isLoading, removeReminder } = useReminders();

  const handleDelete = (id: string, notifId?: string | null) => {
    Alert.alert('Remove Reminder', 'Cancel this expiry reminder?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeReminder(id, notifId),
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <Text style={styles.title}>Reminders</Text>
        <Text style={styles.subtitle}>
          {reminders.length} active reminder{reminders.length !== 1 ? 's' : ''}
        </Text>
      </Animated.View>

      {reminders.length === 0 && !isLoading ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
          </View>
          <Text style={styles.emptyTitle}>All clear! 🎉</Text>
          <Text style={styles.emptyBody}>
            No upcoming reminders. Documents with expiry dates will show up here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reminders}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <ReminderItem item={item as any} index={index} onDelete={handleDelete} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSize.xxxl,
    color: Colors.textPrimary,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  list: {
    padding: Spacing.lg,
    paddingBottom: 120,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: { flex: 1, gap: 2 },
  itemName: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  itemDate: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  urgencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  urgencyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  urgencyText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.xs,
  },
  deleteBtn: {
    padding: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.successMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
