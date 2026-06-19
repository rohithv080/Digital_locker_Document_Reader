/**
 * DocCard — document grid card with category icon, name, and expiry pill.
 */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';
import { getCategoryById } from '../../constants/categories';
import { Pill, getExpiryLabel, getExpiryVariant } from './Pill';
import type { DocumentRecord } from '../../lib/db/queries';

interface DocCardProps {
  doc: DocumentRecord;
  index?: number;
  onPress?: () => void;
  onLongPress?: () => void;
}

export function DocCard({ doc, index = 0, onPress, onLongPress }: DocCardProps) {
  const category = getCategoryById(doc.category);
  const expiryVariant = getExpiryVariant(doc.expiry_date);
  const expiryLabel = getExpiryLabel(doc.expiry_date);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 20, stiffness: 300 });
  };
  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 20, stiffness: 300 });
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).springify().damping(16)}
      style={animatedStyle}
    >
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={styles.card}>
          {/* Category icon */}
          <View style={[styles.iconWrapper, { backgroundColor: category.color + '22' }]}>
            <Ionicons name={category.icon as any} size={22} color={category.color} />
          </View>

          {/* Doc name */}
          <Text style={styles.name} numberOfLines={2}>{doc.name}</Text>

          {/* Type label */}
          <Text style={styles.type} numberOfLines={1}>{doc.doc_type}</Text>

          {/* Expiry pill */}
          <View style={styles.footer}>
            <Pill label={expiryLabel} variant={expiryVariant} />
            {doc.synced === 1 && (
              <Ionicons name="cloud-done-outline" size={13} color={Colors.success} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
    ...Shadows.sm,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  name: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  type: {
    fontFamily: Fonts.body,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
