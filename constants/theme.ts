// ─── DocVault Design System ───────────────────────────────────────────────────

export const Colors = {
  // Backgrounds
  bg: '#0D0F14',
  bgCard: '#141820',
  bgCardHover: '#1C2230',
  bgSurface: '#1A1F2E',

  // Brand
  primary: '#6C63FF',
  primaryLight: '#8B84FF',
  primaryDark: '#4B44CC',
  primaryMuted: 'rgba(108,99,255,0.15)',

  // Semantic
  success: '#00C896',
  successMuted: 'rgba(0,200,150,0.15)',
  warning: '#FFB347',
  warningMuted: 'rgba(255,179,71,0.15)',
  danger: '#FF6B6B',
  dangerMuted: 'rgba(255,107,107,0.15)',
  info: '#64B5F6',

  // Text
  textPrimary: '#F2F4F8',
  textSecondary: '#8A94A6',
  textMuted: '#4A5568',
  textInverse: '#0D0F14',

  // Borders / Glass
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.16)',
  glass: 'rgba(255,255,255,0.04)',
  glassMedium: 'rgba(255,255,255,0.07)',

  // Category colors
  identity: '#6C63FF',
  finance: '#00C896',
  vehicle: '#FF6B6B',
  medical: '#FFB347',
  other: '#8E8E93',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  display: 40,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const Fonts = {
  // DM Sans for body/UI
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemiBold: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
  // Syne for display/headings
  heading: 'Syne_700Bold',
  headingMedium: 'Syne_600SemiBold',
  display: 'Syne_800ExtraBold',
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  glow: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  glowSuccess: {
    shadowColor: '#00C896',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
};
