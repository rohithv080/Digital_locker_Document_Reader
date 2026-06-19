/**
 * PinPad — secure PIN entry with haptic feedback.
 */
import React, { useCallback, useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue, useAnimatedStyle, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'del'],
];

interface PinPadProps {
  pin: string;
  onPinChange: (pin: string) => void;
  onSubmit?: (pin: string) => void;
  maxLength?: number;
  error?: boolean;
}

export function PinPad({ pin, onPinChange, onSubmit, maxLength = 6, error = false }: PinPadProps) {
  const shake = useSharedValue(0);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  useEffect(() => {
    if (error) {
      shake.value = withSequence(
        withSpring(-8, { damping: 2, stiffness: 500 }),
        withSpring(8, { damping: 2, stiffness: 500 }),
        withSpring(-6, { damping: 2, stiffness: 500 }),
        withSpring(6, { damping: 2, stiffness: 500 }),
        withSpring(0, { damping: 20 })
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [error]);

  const handleKey = useCallback((key: string) => {
    if (key === 'del') {
      onPinChange(pin.slice(0, -1));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (key !== '' && pin.length < maxLength) {
      const newPin = pin + key;
      onPinChange(newPin);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (newPin.length === maxLength && onSubmit) {
        setTimeout(() => onSubmit(newPin), 100);
      }
    }
  }, [pin, maxLength, onPinChange, onSubmit]);

  return (
    <View style={styles.container}>
      {/* PIN dots */}
      <Animated.View style={[styles.dotsRow, dotStyle]}>
        {Array.from({ length: maxLength }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFilled,
              error && i < pin.length && styles.dotError,
            ]}
          />
        ))}
      </Animated.View>

      {/* Keypad */}
      <View style={styles.keypad}>
        {KEYS.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((key, ki) => (
              <TouchableOpacity
                key={ki}
                style={[styles.key, key === '' && styles.keyEmpty]}
                onPress={() => handleKey(key)}
                disabled={key === ''}
                activeOpacity={0.7}
              >
                {key === 'del' ? (
                  <Ionicons name="backspace-outline" size={24} color={Colors.textSecondary} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dotError: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  keypad: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  keyEmpty: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    ...({} as any),
  },
  keyText: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
  },
});
