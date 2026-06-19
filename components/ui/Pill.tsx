/**
 * Pill — status indicator pill component.
 */
import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Colors, Fonts, FontSize, Radius } from '../../constants/theme';

type PillVariant = 'valid' | 'expiring' | 'expired' | 'primary' | 'muted';

const PILL_CONFIG: Record<PillVariant, { bg: string; color: string; label?: string }> = {
  valid: { bg: Colors.successMuted, color: Colors.success },
  expiring: { bg: Colors.warningMuted, color: Colors.warning },
  expired: { bg: Colors.dangerMuted, color: Colors.danger },
  primary: { bg: Colors.primaryMuted, color: Colors.primary },
  muted: { bg: Colors.glass, color: Colors.textSecondary },
};

interface PillProps {
  label: string;
  variant?: PillVariant;
  style?: ViewStyle;
  icon?: React.ReactNode;
}

export function Pill({ label, variant = 'muted', style, icon }: PillProps) {
  const config = PILL_CONFIG[variant];
  return (
    <View style={[styles.pill, { backgroundColor: config.bg }, style]}>
      {icon}
      <Text style={[styles.text, { color: config.color }]}>{label}</Text>
    </View>
  );
}

export function getExpiryVariant(expiryDateStr: string | null): PillVariant {
  if (!expiryDateStr) return 'muted';
  const expiry = new Date(expiryDateStr);
  const now = new Date();
  const daysLeft = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (daysLeft < 0) return 'expired';
  if (daysLeft < 30) return 'expiring';
  return 'valid';
}

export function getExpiryLabel(expiryDateStr: string | null): string {
  if (!expiryDateStr) return 'No expiry';
  const expiry = new Date(expiryDateStr);
  const now = new Date();
  const daysLeft = Math.round((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return `Expired ${Math.abs(daysLeft)}d ago`;
  if (daysLeft === 0) return 'Expires today';
  if (daysLeft < 30) return `${daysLeft}d left`;
  return expiry.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  text: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.xs,
    letterSpacing: 0.2,
  },
});
