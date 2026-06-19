/**
 * Home / Dashboard screen.
 */
import React, { useEffect, useState } from 'react';
import {
  ScrollView, StyleSheet, Text, TouchableOpacity, View, FlatList,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../stores/authStore';
import { useDocuments } from '../../hooks/useDocuments';
import { DocCard } from '../../components/ui/DocCard';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import type { DocumentRecord } from '../../lib/db/queries';
import { getExpiryLabel, getExpiryVariant } from '../../components/ui/Pill';

function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonIcon} />
      <View style={styles.skeletonLine} />
      <View style={[styles.skeletonLine, { width: '60%' }]} />
    </View>
  );
}

function ExpiringCard({ doc }: { doc: DocumentRecord }) {
  const variant = getExpiryVariant(doc.expiry_date);
  const label = getExpiryLabel(doc.expiry_date);
  const borderColor = variant === 'expired' ? Colors.danger : Colors.warning;

  return (
    <TouchableOpacity
      style={[styles.expiringCard, { borderColor }]}
      onPress={() => router.push(`/document/${doc.id}` as any)}
      activeOpacity={0.8}
    >
      <Ionicons
        name="time-outline"
        size={16}
        color={variant === 'expired' ? Colors.danger : Colors.warning}
      />
      <Text style={styles.expiringName} numberOfLines={1}>{doc.name}</Text>
      <Text style={[styles.expiringLabel, { color: borderColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { documents, isLoading, getExpiringDocs } = useDocuments();
  const { recordActivity } = useAuthStore();
  const [expiring, setExpiring] = useState<DocumentRecord[]>([]);

  useEffect(() => {
    recordActivity();
    (async () => {
      const docs = await getExpiringDocs(60);
      setExpiring(docs);
    })();
  }, [documents]);

  const recentDocs = documents.slice(0, 6);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting} 👋</Text>
            <Text style={styles.appName}>DocVault</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push('/(tabs)/profile' as any)}>
            <Ionicons name="person" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </Animated.View>

        {/* Stats row */}
        <Animated.View entering={FadeInDown.delay(80).springify()} style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{documents.length}</Text>
            <Text style={styles.statLabel}>Documents</Text>
          </View>
          <View style={[styles.statCard, styles.statDivider]}>
            <Text style={[styles.statNum, { color: Colors.warning }]}>{expiring.filter(d => getExpiryVariant(d.expiry_date) === 'expiring').length}</Text>
            <Text style={styles.statLabel}>Expiring</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNum, { color: Colors.danger }]}>{expiring.filter(d => getExpiryVariant(d.expiry_date) === 'expired').length}</Text>
            <Text style={styles.statLabel}>Expired</Text>
          </View>
        </Animated.View>

        {/* Expiring soon */}
        {expiring.length > 0 && (
          <Animated.View entering={FadeInDown.delay(160).springify()}>
            <Text style={styles.sectionTitle}>⚠️ Expiring Soon</Text>
            <FlatList
              data={expiring}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(d) => d.id}
              contentContainerStyle={styles.expiringList}
              renderItem={({ item }) => <ExpiringCard doc={item} />}
            />
          </Animated.View>
        )}

        {/* Quick Scan CTA */}
        <Animated.View entering={FadeInDown.delay(240).springify()}>
          <TouchableOpacity
            style={styles.scanCta}
            onPress={() => router.push('/(tabs)/scan' as any)}
            activeOpacity={0.85}
          >
            <View style={styles.scanCtaIcon}>
              <Ionicons name="scan" size={28} color="#fff" />
            </View>
            <View style={styles.scanCtaText}>
              <Text style={styles.scanCtaTitle}>Quick Scan</Text>
              <Text style={styles.scanCtaBody}>Add a new document to your vault</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color={Colors.primaryLight} />
          </TouchableOpacity>
        </Animated.View>

        {/* Recent documents */}
        <Text style={styles.sectionTitle}>Recent Documents</Text>

        {isLoading ? (
          <View style={styles.grid}>
            {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </View>
        ) : recentDocs.length === 0 ? (
          <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={56} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No documents yet</Text>
            <Text style={styles.emptyBody}>Tap "Quick Scan" to add your first document</Text>
          </Animated.View>
        ) : (
          <View style={styles.grid}>
            {recentDocs.map((doc, i) => (
              <View key={doc.id} style={styles.gridItem}>
                <DocCard
                  doc={doc}
                  index={i}
                  onPress={() => router.push(`/document/${doc.id}` as any)}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 120 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  appName: {
    fontFamily: Fonts.display,
    fontSize: FontSize.xxxl,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primary + '40',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: 2,
  },
  statDivider: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.border,
  },
  statNum: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    marginBottom: -4,
  },
  expiringList: {
    gap: Spacing.sm,
  },
  expiringCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    maxWidth: 200,
  },
  expiringName: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  expiringLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.xs,
  },
  scanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.primary + '40',
    padding: Spacing.lg,
    ...Shadows.glow,
  },
  scanCtaIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCtaText: { flex: 1 },
  scanCtaTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
  },
  scanCtaBody: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: { width: '47%' },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textSecondary,
  },
  emptyBody: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  skeletonCard: {
    width: '47%',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    height: 130,
  },
  skeletonIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgSurface,
  },
  skeletonLine: {
    width: '80%',
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.bgSurface,
  },
});
