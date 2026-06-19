/**
 * CameraOverlay — animated corner guides for document scanning.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, withRepeat, withSequence, withTiming, Easing, useAnimatedStyle } from 'react-native-reanimated';
import { Colors } from '../../constants/theme';

interface CameraOverlayProps {
  width: number;
  height: number;
}

function Corner({ style }: { style: any }) {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 800, easing: Easing.ease }),
        withTiming(1, { duration: 800, easing: Easing.ease })
      ),
      -1,
      false
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[style, animStyle]} />;
}

export function CameraOverlay({ width, height }: CameraOverlayProps) {
  const CORNER_SIZE = 24;
  const CORNER_THICK = 3;
  const color = Colors.primary;
  const margin = 32;

  const boxW = width - margin * 2;
  const boxH = height * 0.65;

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]}>
      {/* Dark overlay regions */}
      <View style={[styles.darkRegion, { height: (height - boxH) / 2 }]} />
      <View style={styles.middleRow}>
        <View style={[styles.darkRegion, { width: margin }]} />
        <View style={{ width: boxW, height: boxH }} />
        <View style={[styles.darkRegion, { width: margin }]} />
      </View>
      <View style={[styles.darkRegion, { height: (height - boxH) / 2 }]} />

      {/* Corner guides positioned over the scan box */}
      <View
        style={[
          styles.cornerContainer,
          { top: (height - boxH) / 2, left: margin, width: boxW, height: boxH },
        ]}
      >
        {/* TL */}
        <Corner style={{ position: 'absolute', top: 0, left: 0,
          borderTopWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK,
          borderTopColor: color, borderLeftColor: color,
          width: CORNER_SIZE, height: CORNER_SIZE }} />
        {/* TR */}
        <Corner style={{ position: 'absolute', top: 0, right: 0,
          borderTopWidth: CORNER_THICK, borderRightWidth: CORNER_THICK,
          borderTopColor: color, borderRightColor: color,
          width: CORNER_SIZE, height: CORNER_SIZE }} />
        {/* BL */}
        <Corner style={{ position: 'absolute', bottom: 0, left: 0,
          borderBottomWidth: CORNER_THICK, borderLeftWidth: CORNER_THICK,
          borderBottomColor: color, borderLeftColor: color,
          width: CORNER_SIZE, height: CORNER_SIZE }} />
        {/* BR */}
        <Corner style={{ position: 'absolute', bottom: 0, right: 0,
          borderBottomWidth: CORNER_THICK, borderRightWidth: CORNER_THICK,
          borderBottomColor: color, borderRightColor: color,
          width: CORNER_SIZE, height: CORNER_SIZE }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  darkRegion: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  middleRow: {
    flexDirection: 'row',
    flex: 1,
  },
  cornerContainer: {
    position: 'absolute',
  },
});
