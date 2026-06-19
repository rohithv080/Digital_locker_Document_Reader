/**
 * Document detail screen — full metadata, version history, reminder toggle.
 */
import React, { useEffect, useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { getDocumentById, getDocumentVersions, type DocumentRecord, type DocumentVersionRecord } from '../../lib/db/queries';
import { deleteDocument } from '../../lib/db/queries';
import { useDocumentsStore } from '../../stores/documentsStore';
import { useReminders } from '../../hooks/useReminders';
import { getCategoryById } from '../../constants/categories';
import { Pill, getExpiryLabel, getExpiryVariant } from '../../components/ui/Pill';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import * as FileSystem from 'expo-file-system/legacy';

type Tab = 'details' | 'history';

function MetaCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.metaCard}>
      <View style={styles.metaIcon}>
        <Ionicons name={icon as any} size={18} color={Colors.primary} />
      </View>
      <View style={styles.metaContent}>
        <Text style={styles.metaLabel}>{label}</Text>
        <Text style={styles.metaValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { removeDocument } = useDocumentsStore();
  const { reminders, addReminder, removeReminder } = useReminders();

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [versions, setVersions] = useState<DocumentVersionRecord[]>([]);
  const [tab, setTab] = useState<Tab>('details');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const d = await getDocumentById(id);
      setDoc(d);
      if (d) {
        const v = await getDocumentVersions(d.id);
        setVersions(v);
      }
      setLoading(false);
    })();
  }, [id]);

  const docReminder = reminders.find((r) => r.document_id === id);
  const category = doc ? getCategoryById(doc.category) : null;

  const handleDelete = () => {
    Alert.alert('Delete Document', `Delete "${doc?.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (!doc) return;
          try {
            await FileSystem.deleteAsync(doc.file_path, { idempotent: true });
          } catch {}
          await deleteDocument(doc.id);
          removeDocument(doc.id);
          router.back();
        },
      },
    ]);
  };

  const handleReminderToggle = async () => {
    if (docReminder) {
      await removeReminder(docReminder.id, docReminder.notification_id);
    } else if (doc?.expiry_date) {
      await addReminder({
        documentId: doc.id,
        docName: doc.name,
        expiryDate: new Date(doc.expiry_date),
        daysBefore: 30,
      });
    } else {
      Alert.alert('No expiry date', 'Add an expiry date to this document to set a reminder.');
    }
  };

  if (loading || !doc) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.skeleton} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-down" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{doc.name}</Text>
        <TouchableOpacity onPress={handleDelete}>
          <Ionicons name="trash-outline" size={22} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      {/* Doc preview area */}
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.previewCard}>
        <View style={[styles.docIconLarge, { backgroundColor: (category?.color ?? Colors.primary) + '22' }]}>
          <Ionicons name={(category?.icon ?? 'document-outline') as any} size={48} color={category?.color ?? Colors.primary} />
        </View>
        <Text style={styles.docType}>{doc.doc_type}</Text>
        <Pill
          label={getExpiryLabel(doc.expiry_date)}
          variant={getExpiryVariant(doc.expiry_date)}
        />
      </Animated.View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['details', 'history'] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'details' ? 'Details' : `History (${versions.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'details' ? (
          <Animated.View entering={FadeInDown.springify()} style={styles.detailsContent}>
            {doc.doc_number && <MetaCard icon="barcode-outline" label="Document Number" value={doc.doc_number} />}
            {doc.expiry_date && <MetaCard icon="calendar-outline" label="Expiry Date" value={new Date(doc.expiry_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />}
            {doc.issue_date && <MetaCard icon="calendar-clear-outline" label="Issue Date" value={new Date(doc.issue_date).toLocaleDateString('en-IN')} />}
            {doc.issued_by && <MetaCard icon="business-outline" label="Issued By" value={doc.issued_by} />}
            <MetaCard icon="folder-outline" label="Category" value={category?.label ?? 'Other'} />
            <MetaCard icon="time-outline" label="Added" value={new Date(doc.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
            {doc.synced === 1 && <MetaCard icon="cloud-done-outline" label="Drive Sync" value="Synced to Google Drive" />}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.springify()} style={styles.historyContent}>
            {versions.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No version history</Text>
              </View>
            ) : (
              versions.map((v, i) => (
                <View key={v.id} style={styles.versionItem}>
                  <View style={styles.versionLine} />
                  <View style={styles.versionDot} />
                  <View style={styles.versionContent}>
                    <Text style={styles.versionNote}>{v.note ?? 'Upload'}</Text>
                    <Text style={styles.versionDate}>
                      {new Date(v.created_at).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* Action bar */}
      <View style={[styles.actionBar, { paddingBottom: insets.bottom + Spacing.sm }]}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleReminderToggle}>
          <Ionicons
            name={docReminder ? 'notifications' : 'notifications-outline'}
            size={20}
            color={docReminder ? Colors.primary : Colors.textSecondary}
          />
          <Text style={[styles.actionText, docReminder && { color: Colors.primary }]}>
            {docReminder ? 'Reminder set' : 'Set reminder'}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionDivider} />

        <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
          <Text style={[styles.actionText, { color: Colors.danger }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  skeleton: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    margin: Spacing.lg,
    borderRadius: Radius.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    flex: 1,
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
  },
  previewCard: {
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    marginHorizontal: Spacing.lg,
    borderRadius: Radius.xxl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.sm,
    ...Shadows.md,
  },
  docIconLarge: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docType: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: Radius.full,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  tabTextActive: { color: '#fff' },
  scroll: { padding: Spacing.lg, paddingBottom: 100 },
  detailsContent: { gap: Spacing.sm },
  metaCard: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  metaIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaContent: { flex: 1 },
  metaLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  metaValue: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  historyContent: { gap: Spacing.sm },
  versionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    position: 'relative',
  },
  versionLine: {
    position: 'absolute',
    left: 11,
    top: 24,
    width: 2,
    height: '100%',
    backgroundColor: Colors.border,
  },
  versionDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryMuted,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  versionContent: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  versionNote: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  versionDate: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  empty: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyText: { fontFamily: Fonts.body, fontSize: FontSize.md, color: Colors.textMuted },
  actionBar: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  actionText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  actionDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
});
