/**
 * Card — glassmorphism card base component.
 */
import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Colors, Radius, Shadows } from '../../constants/theme';

interface CardProps extends ViewProps {
  elevated?: boolean;
  noPadding?: boolean;
}

export function Card({ style, children, elevated = false, noPadding = false, ...props }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        elevated && styles.elevated,
        noPadding && styles.noPadding,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    ...Shadows.sm,
  },
  elevated: {
    backgroundColor: Colors.bgCardHover,
    ...Shadows.md,
  },
  noPadding: {
    padding: 0,
  },
});
