/**
 * Onboarding — 3-slide illustrated intro with swipe and progress dots.
 */
import React, { useRef, useState } from 'react';
import {
  Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, interpolateColor, FadeInDown,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { setSetting } from '../../lib/db/queries';
import { getDb } from '../../lib/db/schema';
import { Colors, Fonts, FontSize, Radius, Spacing } from '../../constants/theme';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: 'shield-checkmark',
    iconColor: '#6C63FF',
    heading: 'Your documents,\nalways with you',
    body: 'Securely store Aadhaar, PAN, passport, and every document that matters — encrypted on your device.',
    bg: '#6C63FF',
  },
  {
    id: '2',
    icon: 'scan',
    iconColor: '#00C896',
    heading: 'Scan once,\nnever search again',
    body: 'Point your camera at any document. AI reads the text on-device and categorises it automatically — no internet needed.',
    bg: '#00C896',
  },
  {
    id: '3',
    icon: 'notifications',
    iconColor: '#FFB347',
    heading: 'We remind you\nbefore it\'s too late',
    body: 'Set expiry reminders for licences, policies, and passports. Notifications fire locally — no server, just your phone.',
    bg: '#FFB347',
  },
];

function SlideIllustration({ slide }: { slide: typeof SLIDES[0] }) {
  return (
    <View style={styles.illustrationContainer}>
      <View style={[styles.illustrationOrb, { backgroundColor: slide.bg + '18' }]}>
        <View style={[styles.illustrationInner, { backgroundColor: slide.bg + '30' }]}>
          <Ionicons name={slide.icon as any} size={72} color={slide.iconColor} />
        </View>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleNext = async () => {
    if (currentIndex < SLIDES.length - 1) {
      const next = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrentIndex(next);
    } else {
      await getDb();
      await setSetting('onboarded', '1');
      router.replace('/(auth)/pin');
    }
  };

  const handleSkip = async () => {
    await getDb();
    await setSetting('onboarded', '1');
    router.replace('/(auth)/pin');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Skip */}
      <View style={styles.header}>
        <View style={styles.logoBadge}>
          <Ionicons name="shield" size={20} color={Colors.primary} />
          <Text style={styles.logoText}>DocVault</Text>
        </View>
        {currentIndex < SLIDES.length - 1 && (
          <TouchableOpacity onPress={handleSkip}>
            <Text style={styles.skip}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <SlideIllustration slide={item} />
            <Animated.View entering={FadeInDown.delay(100).springify()}>
              <Text style={styles.heading}>{item.heading}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </Animated.View>
          </View>
        )}
      />

      {/* Bottom */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + Spacing.lg }]}>
        {/* Progress dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex && styles.dotActive]}
            />
          ))}
        </View>

        {/* CTA */}
        <TouchableOpacity onPress={handleNext} style={styles.cta} activeOpacity={0.85}>
          <Text style={styles.ctaText}>
            {currentIndex < SLIDES.length - 1 ? 'Continue' : 'Get Started'}
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoText: {
    fontFamily: Fonts.heading,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
  },
  skip: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  slide: {
    width,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.xl,
  },
  illustrationContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  illustrationOrb: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationInner: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontFamily: Fonts.display,
    fontSize: FontSize.xxxl,
    color: Colors.textPrimary,
    lineHeight: 40,
    marginBottom: Spacing.md,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: FontSize.lg,
    color: Colors.textSecondary,
    lineHeight: 26,
  },
  bottom: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 18,
    paddingHorizontal: Spacing.xl,
  },
  ctaText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSize.lg,
    color: '#fff',
  },
});
