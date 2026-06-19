/**
 * Vault screen — filterable document grid with FAB.
 */
import React, { useState } from 'react';
import {
  StyleSheet, Text, TouchableOpacity, View, FlatList, Alert, Modal,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDocuments } from '../../hooks/useDocuments';
import { DocCard } from '../../components/ui/DocCard';
import { CATEGORIES } from '../../constants/categories';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import type { DocumentRecord } from '../../lib/db/queries';

type FilterId = 'all' | string;

function CategoryFilter({ selected, onSelect }: {
  selected: FilterId;
  onSelect: (id: FilterId) => void;
}) {
  const all = [{ id: 'all', label: 'All', color: Colors.primary }, ...CATEGORIES];
  return (
    <FlatList
      data={all}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Spacing.lg }}
      renderItem={({ item }) => {
        const active = selected === item.id;
        return (
          <TouchableOpacity
            style={[styles.filterPill, active && { backgroundColor: item.color, borderColor: item.color }]}
            onPress={() => onSelect(item.id)}
          >
            <Text style={[styles.filterText, active && styles.filterTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

function ActionSheet({ doc, visible, onClose, onDelete }: {
  doc: DocumentRecord | null;
  visible: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>{doc?.name}</Text>
        <TouchableOpacity style={styles.sheetAction} onPress={() => {
          onClose();
          if (doc) router.push(`/document/${doc.id}` as any);
        }}>
          <Ionicons name="eye-outline" size={20} color={Colors.textPrimary} />
          <Text style={styles.sheetActionText}>View Document</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sheetAction} onPress={() => {
          onClose();
          onDelete();
        }}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
          <Text style={[styles.sheetActionText, { color: Colors.danger }]}>Delete Document</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.sheetAction, styles.sheetCancel]} onPress={onClose}>
          <Text style={[styles.sheetActionText, { textAlign: 'center' }]}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const { documents, isLoading, deleteDoc } = useDocuments();
  const [filter, setFilter] = useState<FilterId>('all');
  const [selectedDoc, setSelectedDoc] = useState<DocumentRecord | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  const filtered = filter === 'all'
    ? documents
    : documents.filter((d) => d.category === filter);

  const handleLongPress = (doc: DocumentRecord) => {
    setSelectedDoc(doc);
    setSheetVisible(true);
  };

  const handleDelete = () => {
    if (!selectedDoc) return;
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${selectedDoc.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteDoc(selectedDoc.id);
            setSelectedDoc(null);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
        <Text style={styles.title}>Vault</Text>
        <Text style={styles.count}>{documents.length} document{documents.length !== 1 ? 's' : ''}</Text>
      </Animated.View>

      {/* Category filter */}
      <Animated.View entering={FadeInDown.delay(60).springify()}>
        <CategoryFilter selected={filter} onSelect={setFilter} />
      </Animated.View>

      {/* Document grid */}
      {isLoading ? (
        <View style={styles.grid}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={[styles.gridItem, styles.skeleton]} />
          ))}
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="shield-outline" size={64} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>
            {filter === 'all' ? 'Your vault is empty' : `No ${filter} documents`}
          </Text>
          <Text style={styles.emptyBody}>
            Tap + to scan and add your first document
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          numColumns={2}
          keyExtractor={(d) => d.id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <View style={styles.gridItem}>
              <DocCard
                doc={item}
                index={index}
                onPress={() => router.push(`/document/${item.id}` as any)}
                onLongPress={() => handleLongPress(item)}
              />
            </View>
          )}
        />
      )}

      {/* FAB */}
      <Animated.View entering={FadeInDown.delay(200).springify()} style={[styles.fab, { bottom: 90 + insets.bottom }]}>
        <TouchableOpacity
          style={styles.fabButton}
          onPress={() => router.push('/(tabs)/scan' as any)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      {/* Action sheet */}
      <ActionSheet
        doc={selectedDoc}
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onDelete={handleDelete}
      />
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
  count: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  filterTextActive: { color: '#fff' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  listContent: { padding: Spacing.lg, paddingBottom: 160, gap: Spacing.md },
  row: { gap: Spacing.md },
  gridItem: { flex: 1 },
  skeleton: {
    height: 130,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  sheetCancel: {
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  sheetActionText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
});
