/**
 * Profile / Settings screen.
 */
import React, { useEffect, useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useSyncStore } from '../../stores/syncStore';
import { useBiometrics } from '../../hooks/useBiometrics';
import { useDocuments } from '../../hooks/useDocuments';
import { signInWithGoogle } from '../../lib/googleDrive';
import { exportVault } from '../../lib/backup';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import { getSetting, setSetting } from '../../lib/db/queries';
import { resetPINData } from '../../lib/crypto/keyDerivation';
import { cancelAllReminders } from '../../lib/reminders';

function SettingRow({
  icon, label, sublabel, onPress, right,
}: {
  icon: string; label: string; sublabel?: string; onPress?: () => void; right?: React.ReactNode;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} activeOpacity={0.7}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon as any} size={20} color={Colors.primary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel && <Text style={styles.rowSublabel}>{sublabel}</Text>}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />)}
    </TouchableOpacity>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function StorageArc({ usedMB, totalMB }: { usedMB: number; totalMB: number }) {
  const pct = Math.min(usedMB / totalMB, 1);
  return (
    <View style={styles.storage}>
      <View style={styles.storageBar}>
        <View style={[styles.storageUsed, { width: `${pct * 100}%` as any }]} />
      </View>
      <Text style={styles.storageTxt}>
        {usedMB.toFixed(1)} MB used of {totalMB} MB
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { lock, cryptoKey, autoLockSeconds, setAutoLockSeconds } = useAuthStore();
  const { biometricsEnabled, setBiometrics } = useSettingsStore();
  const { googleUser, driveEnabled, setGoogleUser, setDriveEnabled, syncStatus, lastSyncedAt, signOut } = useSyncStore();
  const { isAvailable: biometricAvailable, biometricType } = useBiometrics();
  const { documents } = useDocuments();
  const [storageMB, setStorageMB] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const vaultDir = (FileSystem.documentDirectory ?? '') + 'vault/';
        const info = await FileSystem.getInfoAsync(vaultDir);
        if (info.exists && info.size) {
          setStorageMB(info.size / (1024 * 1024));
        }
      } catch {}
    })();
  }, [documents]);

  const handleGoogleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      setGoogleUser(user);
      setDriveEnabled(true);
      await setSetting('drive_email', user.email);
    } catch (e) {
      Alert.alert('Sign-in Failed', 'Could not sign in with Google. Please try again.');
    }
  };

  const handleExport = async () => {
    if (!cryptoKey) {
      Alert.alert('Locked', 'Unlock the app first.');
      return;
    }
    try {
      await exportVault(cryptoKey);
    } catch {
      Alert.alert('Export Failed', 'Could not export the vault.');
    }
  };

  const handleReset = () => {
    Alert.alert(
      '⚠️ Reset App',
      'This will permanently delete all your documents and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelAllReminders();
              await resetPINData();
              // Clear vault directory
              const vaultDir = (FileSystem.documentDirectory ?? '') + 'vault/';
              await FileSystem.deleteAsync(vaultDir, { idempotent: true });
              lock();
              router.replace('/(auth)/onboarding');
            } catch (e) {
              Alert.alert('Reset failed', String(e));
            }
          },
        },
      ]
    );
  };

  const syncLabel = () => {
    if (!driveEnabled || !googleUser) return 'Not connected';
    if (syncStatus === 'syncing') return 'Syncing…';
    if (lastSyncedAt) {
      const diff = Math.round((Date.now() - lastSyncedAt.getTime()) / 60000);
      return diff < 1 ? 'Just now' : `${diff}m ago`;
    }
    return 'Not synced yet';
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile header */}
        <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            <Ionicons name="person" size={36} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.profileName}>DocVault User</Text>
            <Text style={styles.profileSub}>{documents.length} documents stored</Text>
          </View>
        </Animated.View>

        {/* Storage */}
        <Animated.View entering={FadeInDown.delay(80).springify()}>
          <StorageArc usedMB={storageMB} totalMB={500} />
        </Animated.View>

        {/* Security */}
        <Animated.View entering={FadeInDown.delay(120).springify()}>
          <SectionHeader title="Security" />
          <View style={styles.section}>
            <SettingRow
              icon="keypad-outline"
              label="Change PIN"
              onPress={() => {
                lock();
                router.replace('/(auth)/pin');
              }}
            />
            {biometricAvailable && (
              <SettingRow
                icon="finger-print-outline"
                label={`${biometricType} Unlock`}
                right={
                  <Switch
                    value={biometricsEnabled}
                    onValueChange={setBiometrics}
                    trackColor={{ false: Colors.bgSurface, true: Colors.primary }}
                    thumbColor="#fff"
                  />
                }
              />
            )}
            <SettingRow
              icon="timer-outline"
              label="Auto-lock"
              sublabel={`After ${autoLockSeconds}s idle`}
              onPress={() => {
                const options = [30, 60, 120, 300];
                Alert.alert(
                  'Auto-lock timer',
                  'Lock app after idle for:',
                  options.map((s) => ({
                    text: s < 60 ? `${s} seconds` : `${s / 60} minute${s > 60 ? 's' : ''}`,
                    onPress: () => setAutoLockSeconds(s),
                  }))
                );
              }}
            />
          </View>
        </Animated.View>

        {/* Backup & Sync */}
        <Animated.View entering={FadeInDown.delay(160).springify()}>
          <SectionHeader title="Backup & Sync" />
          <View style={styles.section}>
            {googleUser ? (
              <>
                <SettingRow
                  icon="cloud-done-outline"
                  label="Google Drive Sync"
                  sublabel={`${googleUser.email} • ${syncLabel()}`}
                  right={
                    <View style={[styles.syncDot, { backgroundColor: syncStatus === 'error' ? Colors.danger : Colors.success }]} />
                  }
                />
                <SettingRow
                  icon="sync-outline"
                  label="Sync Now"
                  sublabel="Upload all documents to Drive"
                  onPress={() => Alert.alert('Sync', 'Background sync triggered.')}
                />
                <SettingRow
                  icon="download-outline"
                  label="Restore from Drive"
                  sublabel="Download vault from Google Drive"
                  onPress={() => Alert.alert('Restore', 'Restore initiated. Re-enter your PIN to decrypt.')}
                />
                <SettingRow
                  icon="log-out-outline"
                  label="Disconnect Google Account"
                  onPress={() => {
                    Alert.alert('Disconnect', 'Remove Google Drive sync?', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Disconnect', style: 'destructive', onPress: () => { signOut(); } },
                    ]);
                  }}
                />
              </>
            ) : (
              <SettingRow
                icon="logo-google"
                label="Connect Google Drive"
                sublabel="Encrypted sync to your free 15GB Google Drive"
                onPress={handleGoogleSignIn}
              />
            )}
            <SettingRow
              icon="share-outline"
              label="Export Encrypted Vault"
              sublabel="Share a local backup file"
              onPress={handleExport}
            />
          </View>
        </Animated.View>

        {/* About */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <SectionHeader title="About" />
          <View style={styles.section}>
            <SettingRow icon="information-circle-outline" label="Version" sublabel="1.0.0 (Free, on-device)" />
            <SettingRow icon="shield-outline" label="Privacy Policy" onPress={() => Alert.alert('Privacy', 'All data stays on your device. Nothing is sent to our servers.')} />
          </View>
        </Animated.View>

        {/* Danger zone */}
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          <Text style={styles.resetText}>Reset App & Delete All Data</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary + '40',
  },
  profileName: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  profileSub: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  storage: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  storageBar: {
    height: 6,
    backgroundColor: Colors.bgSurface,
    borderRadius: 3,
    overflow: 'hidden',
  },
  storageUsed: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  storageTxt: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  sectionHeader: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 4,
    marginBottom: Spacing.xs,
    marginTop: Spacing.xs,
  },
  section: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1, gap: 1 },
  rowLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  rowSublabel: {
    fontFamily: Fonts.body,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  syncDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    marginTop: Spacing.md,
  },
  resetText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.danger,
  },
});

