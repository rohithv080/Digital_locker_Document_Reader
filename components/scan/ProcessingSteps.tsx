/**
 * ProcessingSteps — animated processing steps for document upload pipeline.
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue, withTiming, useAnimatedStyle, withDelay, FadeInDown,
} from 'react-native-reanimated';
import { Colors, Fonts, FontSize, Spacing } from '../../constants/theme';

export type ProcessingStep = 'encrypting' | 'ocr' | 'categorising' | 'saving' | 'done' | 'error';

const STEPS: { id: ProcessingStep; label: string; icon: string }[] = [
  { id: 'encrypting', label: 'Encrypting document…', icon: 'lock-closed-outline' },
  { id: 'ocr', label: 'Reading text on-device…', icon: 'scan-outline' },
  { id: 'categorising', label: 'Categorising…', icon: 'folder-outline' },
  { id: 'saving', label: 'Saving to vault…', icon: 'cloud-outline' },
  { id: 'done', label: 'Saved ✓', icon: 'checkmark-circle-outline' },
];

interface ProcessingStepsProps {
  currentStep: ProcessingStep;
}

export function ProcessingSteps({ currentStep }: ProcessingStepsProps) {
  const currentIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <View style={styles.container}>
      {STEPS.map((step, i) => {
        const isDone = i < currentIdx || currentStep === 'done';
        const isActive = i === currentIdx && currentStep !== 'done';
        const isError = currentStep === 'error' && isActive;

        return (
          <Animated.View
            key={step.id}
            entering={FadeInDown.delay(i * 80).springify()}
            style={styles.step}
          >
            <View
              style={[
                styles.iconWrap,
                isDone && styles.iconDone,
                isActive && styles.iconActive,
                isError && styles.iconError,
              ]}
            >
              <Ionicons
                name={isDone ? 'checkmark' : (step.icon as any)}
                size={16}
                color={isDone ? Colors.success : isActive ? Colors.primary : Colors.textMuted}
              />
            </View>
            <Text
              style={[
                styles.label,
                isDone && styles.labelDone,
                isActive && styles.labelActive,
              ]}
            >
              {step.label}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconDone: {
    backgroundColor: Colors.successMuted,
    borderColor: Colors.success + '40',
  },
  iconActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary + '60',
  },
  iconError: {
    backgroundColor: Colors.dangerMuted,
    borderColor: Colors.danger + '60',
  },
  label: {
    fontFamily: Fonts.body,
    fontSize: FontSize.md,
    color: Colors.textMuted,
  },
  labelActive: {
    color: Colors.textPrimary,
    fontFamily: Fonts.bodyMedium,
  },
  labelDone: {
    color: Colors.textSecondary,
  },
});
