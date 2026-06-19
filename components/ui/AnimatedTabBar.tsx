import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, interpolate,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, FontSize, Radius, Shadows, Spacing } from '../../constants/theme';


const TAB_CONFIG = [
  { route: 'index', label: 'Home', icon: 'home', activeIcon: 'home' },
  { route: 'vault', label: 'Vault', icon: 'shield-outline', activeIcon: 'shield' },
  { route: 'scan', label: 'Scan', icon: 'scan-outline', activeIcon: 'scan', primary: true },
  { route: 'reminders', label: 'Remind', icon: 'notifications-outline', activeIcon: 'notifications' },
  { route: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

function TabItem({
  config,
  isFocused,
  onPress,
}: {
  config: typeof TAB_CONFIG[0];
  isFocused: boolean;
  onPress: () => void;
}) {
  const anim = useSharedValue(isFocused ? 1 : 0);

  React.useEffect(() => {
    anim.value = withSpring(isFocused ? 1 : 0, { damping: 15, stiffness: 200 });
  }, [isFocused]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: anim.value,
    transform: [{ scaleX: interpolate(anim.value, [0, 1], [0.5, 1]) }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(anim.value, [0, 1], [0, -2]) }],
  }));

  if (config.primary) {
    return (
      <TouchableOpacity onPress={onPress} style={styles.scanTab} activeOpacity={0.85}>
        <View style={styles.scanButton}>
          <Ionicons name="scan" size={24} color="#fff" />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} style={styles.tab} activeOpacity={0.8}>
      <Animated.View style={iconStyle}>
        <Ionicons
          name={(isFocused ? config.activeIcon : config.icon) as any}
          size={22}
          color={isFocused ? Colors.primary : Colors.textMuted}
        />
      </Animated.View>
      <Text style={[styles.label, isFocused && styles.labelActive]}>
        {config.label}
      </Text>
      <Animated.View style={[styles.indicator, indicatorStyle]} />
    </TouchableOpacity>
  );
}

export function AnimatedTabBar({ state, navigation }: { state: any; navigation: any; descriptors?: any }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || Spacing.sm }]}>
      {state.routes.map((route: any, index: number) => {
        const config = TAB_CONFIG.find((t) => t.route === route.name) ?? TAB_CONFIG[0];
        const isFocused = state.index === index;

        return (
          <TabItem
            key={route.key}
            config={config}
            isFocused={isFocused}
            onPress={() => {
              if (!isFocused) {
                navigation.navigate(route.name);
              }
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    ...Shadows.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    position: 'relative',
    paddingBottom: 2,
  },
  label: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  labelActive: {
    color: Colors.primary,
  },
  indicator: {
    position: 'absolute',
    bottom: -8,
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  scanTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
  },
  scanButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
    borderWidth: 3,
    borderColor: Colors.bg,
  },
});
