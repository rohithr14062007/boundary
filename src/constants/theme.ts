export interface ThemeColors {
  isLight: boolean;
  background: string;
  outerBackdrop: string;
  surface: string;
  card: string;
  cardElevated: string;
  cardBorder: string;
  cardBorderHighlight: string;
  cardBorderAccent: string;

  primary: string;
  primaryDark: string;
  primaryMuted: string;
  primaryGlow: string;

  secondary: string;
  secondaryMuted: string;

  gold: string;
  goldMuted: string;
  orange: string;
  purple: string;
  purpleMuted: string;

  wicketRed: string;
  wicketRedMuted: string;
  boundaryPurple: string;
  fourYellow: string;
  extraOrange: string;

  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;

  liveRed: string;
  success: string;
  warning: string;
  syncGreen: string;
  syncPending: string;
  syncOffline: string;
}

export type ThemeId = 'ICC_NIGHT' | 'WORLD_CUP' | 'ASHES_DARK' | 'DAYLIGHT';

export const THEMES: Record<ThemeId, { name: string; subtitle: string; colors: ThemeColors }> = {
  ICC_NIGHT: {
    name: 'ICC Stadium Midnight',
    subtitle: 'International broadcast obsidian, emerald pitch & tournament gold',
    colors: {
      isLight: false,
      background: '#070B14',
      outerBackdrop: '#04070E',
      surface: '#101726',
      card: '#162033',
      cardElevated: '#1D2940',
      cardBorder: '#24324B',
      cardBorderHighlight: '#35496B',
      cardBorderAccent: 'rgba(16, 185, 129, 0.45)',

      primary: '#10B981',
      primaryDark: '#059669',
      primaryMuted: 'rgba(16, 185, 129, 0.14)',
      primaryGlow: 'rgba(16, 185, 129, 0.28)',

      secondary: '#38BDF8',
      secondaryMuted: 'rgba(56, 189, 248, 0.14)',

      gold: '#FBBF24',
      goldMuted: 'rgba(251, 191, 36, 0.16)',
      orange: '#FB923C',
      purple: '#A855F7',
      purpleMuted: 'rgba(168, 85, 247, 0.16)',

      wicketRed: '#F43F5E',
      wicketRedMuted: 'rgba(244, 63, 94, 0.18)',
      boundaryPurple: '#A855F7',
      fourYellow: '#FBBF24',
      extraOrange: '#FB923C',

      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textTertiary: '#64748B',
      textInverse: '#032016',

      liveRed: '#F43F5E',
      success: '#10B981',
      warning: '#FBBF24',
      syncGreen: '#10B981',
      syncPending: '#FBBF24',
      syncOffline: '#64748B',
    },
  },
  WORLD_CUP: {
    name: 'World Cup Sapphire',
    subtitle: 'Deep royal sapphire with electric cyan & gold broadcast strips',
    colors: {
      isLight: false,
      background: '#060B1E',
      outerBackdrop: '#030614',
      surface: '#0E1736',
      card: '#142048',
      cardElevated: '#1B2B5E',
      cardBorder: '#26386E',
      cardBorderHighlight: '#3A539B',
      cardBorderAccent: 'rgba(34, 211, 238, 0.45)',

      primary: '#22D3EE',
      primaryDark: '#06B6D4',
      primaryMuted: 'rgba(34, 211, 238, 0.15)',
      primaryGlow: 'rgba(34, 211, 238, 0.28)',

      secondary: '#818CF8',
      secondaryMuted: 'rgba(129, 140, 248, 0.15)',

      gold: '#F59E0B',
      goldMuted: 'rgba(245, 158, 11, 0.16)',
      orange: '#FB923C',
      purple: '#C084FC',
      purpleMuted: 'rgba(192, 132, 252, 0.16)',

      wicketRed: '#F43F5E',
      wicketRedMuted: 'rgba(244, 63, 94, 0.18)',
      boundaryPurple: '#818CF8',
      fourYellow: '#FBBF24',
      extraOrange: '#FB923C',

      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textTertiary: '#64748B',
      textInverse: '#04252B',

      liveRed: '#F43F5E',
      success: '#10B981',
      warning: '#F59E0B',
      syncGreen: '#10B981',
      syncPending: '#F59E0B',
      syncOffline: '#64748B',
    },
  },
  ASHES_DARK: {
    name: 'Test Heritage Crimson',
    subtitle: 'Charcoal stadium night with heritage crimson & championship gold',
    colors: {
      isLight: false,
      background: '#0C0D12',
      outerBackdrop: '#06070A',
      surface: '#151722',
      card: '#1D202E',
      cardElevated: '#262A3C',
      cardBorder: '#2D3246',
      cardBorderHighlight: '#414865',
      cardBorderAccent: 'rgba(251, 191, 36, 0.45)',

      primary: '#FBBF24',
      primaryDark: '#D97706',
      primaryMuted: 'rgba(251, 191, 36, 0.15)',
      primaryGlow: 'rgba(251, 191, 36, 0.28)',

      secondary: '#38BDF8',
      secondaryMuted: 'rgba(56, 189, 248, 0.14)',

      gold: '#F59E0B',
      goldMuted: 'rgba(245, 158, 11, 0.16)',
      orange: '#FB923C',
      purple: '#A855F7',
      purpleMuted: 'rgba(168, 85, 247, 0.16)',

      wicketRed: '#E11D48',
      wicketRedMuted: 'rgba(225, 29, 72, 0.18)',
      boundaryPurple: '#A855F7',
      fourYellow: '#38BDF8',
      extraOrange: '#FB923C',

      textPrimary: '#F8FAFC',
      textSecondary: '#A1A1AA',
      textTertiary: '#71717A',
      textInverse: '#1F1400',

      liveRed: '#E11D48',
      success: '#10B981',
      warning: '#FBBF24',
      syncGreen: '#10B981',
      syncPending: '#FBBF24',
      syncOffline: '#71717A',
    },
  },
  DAYLIGHT: {
    name: 'Daylight Broadcast',
    subtitle: 'Crisp stadium daylight white with deep navy & pitch emerald',
    colors: {
      isLight: true,
      background: '#F1F5F9',
      outerBackdrop: '#E2E8F0',
      surface: '#F8FAFC',
      card: '#FFFFFF',
      cardElevated: '#F1F5F9',
      cardBorder: '#CBD5E1',
      cardBorderHighlight: '#94A3B8',
      cardBorderAccent: 'rgba(5, 150, 105, 0.4)',

      primary: '#059669',
      primaryDark: '#047857',
      primaryMuted: 'rgba(5, 150, 105, 0.12)',
      primaryGlow: 'rgba(5, 150, 105, 0.22)',

      secondary: '#0284C7',
      secondaryMuted: 'rgba(2, 132, 199, 0.12)',

      gold: '#D97706',
      goldMuted: 'rgba(217, 119, 6, 0.14)',
      orange: '#EA580C',
      purple: '#7C3AED',
      purpleMuted: 'rgba(124, 58, 237, 0.12)',

      wicketRed: '#DC2626',
      wicketRedMuted: 'rgba(220, 38, 38, 0.12)',
      boundaryPurple: '#7C3AED',
      fourYellow: '#F59E0B',
      extraOrange: '#EA580C',

      textPrimary: '#0F172A',
      textSecondary: '#475569',
      textTertiary: '#64748B',
      textInverse: '#FFFFFF',

      liveRed: '#DC2626',
      success: '#059669',
      warning: '#D97706',
      syncGreen: '#059669',
      syncPending: '#D97706',
      syncOffline: '#64748B',
    },
  },
};

export const COLORS: ThemeColors = THEMES.ICC_NIGHT.colors;

export const TEAM_PRESET_COLORS = [
  '#10B981', // Pitch Emerald
  '#38BDF8', // Sky Cyan
  '#FBBF24', // Championship Gold
  '#EF4444', // Crimson Red
  '#8B5CF6', // Royal Violet
  '#FB923C', // Flame Orange
  '#06B6D4', // Teal Cyan
  '#EC4899', // Magenta
  '#3B82F6', // Sapphire Blue
  '#F8FAFC', // Test Whites
];

export const TEAM_EMOJIS = ['🏏', '🦁', '⚡', '👑', '🔥', '🦅', '🐯', '⚔️', '⭐', '🛡️', '🐺', '🌪️'];

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  glowLime: {
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  glowRed: {
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
};
