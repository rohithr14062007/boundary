export interface ThemeColors {
  background: string;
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

export type ThemeId = 'EMERALD' | 'ROYAL' | 'CRIMSON';

export const THEMES: Record<ThemeId, { name: string; subtitle: string; colors: ThemeColors }> = {
  EMERALD: {
    name: 'Championship Emerald',
    subtitle: 'Obsidian dark with emerald pitch & gold accents',
    colors: {
      background: '#0B0F17',
      surface: '#121926',
      card: '#182132',
      cardElevated: '#202C42',
      cardBorder: '#263449',
      cardBorderHighlight: '#364A68',
      cardBorderAccent: 'rgba(34, 197, 94, 0.45)',

      primary: '#22C55E',
      primaryDark: '#16A34A',
      primaryMuted: 'rgba(34, 197, 94, 0.14)',
      primaryGlow: 'rgba(34, 197, 94, 0.28)',

      secondary: '#38BDF8',
      secondaryMuted: 'rgba(56, 189, 248, 0.14)',

      gold: '#F59E0B',
      goldMuted: 'rgba(245, 158, 11, 0.16)',
      orange: '#FB923C',
      purple: '#A855F7',
      purpleMuted: 'rgba(168, 85, 247, 0.16)',

      wicketRed: '#EF4444',
      wicketRedMuted: 'rgba(239, 68, 68, 0.18)',
      boundaryPurple: '#A855F7',
      fourYellow: '#F59E0B',
      extraOrange: '#FB923C',

      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textTertiary: '#64748B',
      textInverse: '#052E16',

      liveRed: '#EF4444',
      success: '#22C55E',
      warning: '#F59E0B',
      syncGreen: '#22C55E',
      syncPending: '#F59E0B',
      syncOffline: '#64748B',
    },
  },
  ROYAL: {
    name: 'Royal Broadcast Cyan',
    subtitle: 'Midnight indigo with electric sky & gold',
    colors: {
      background: '#090D1A',
      surface: '#10172A',
      card: '#162038',
      cardElevated: '#1E2C4D',
      cardBorder: '#263558',
      cardBorderHighlight: '#374C7C',
      cardBorderAccent: 'rgba(6, 182, 212, 0.45)',

      primary: '#06B6D4',
      primaryDark: '#0891B2',
      primaryMuted: 'rgba(6, 182, 212, 0.15)',
      primaryGlow: 'rgba(6, 182, 212, 0.28)',

      secondary: '#818CF8',
      secondaryMuted: 'rgba(129, 140, 248, 0.14)',

      gold: '#FBBF24',
      goldMuted: 'rgba(251, 191, 36, 0.16)',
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
      textInverse: '#042F2E',

      liveRed: '#F43F5E',
      success: '#10B981',
      warning: '#FBBF24',
      syncGreen: '#10B981',
      syncPending: '#FBBF24',
      syncOffline: '#64748B',
    },
  },
  CRIMSON: {
    name: 'Championship Gold & Blaze',
    subtitle: 'Deep charcoal with warm tournament gold',
    colors: {
      background: '#0F1117',
      surface: '#171B24',
      card: '#1F2430',
      cardElevated: '#282F3E',
      cardBorder: '#2E3648',
      cardBorderHighlight: '#414C64',
      cardBorderAccent: 'rgba(245, 158, 11, 0.45)',

      primary: '#F59E0B',
      primaryDark: '#D97706',
      primaryMuted: 'rgba(245, 158, 11, 0.15)',
      primaryGlow: 'rgba(245, 158, 11, 0.28)',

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
      fourYellow: '#38BDF8',
      extraOrange: '#FB923C',

      textPrimary: '#F8FAFC',
      textSecondary: '#9CA3AF',
      textTertiary: '#6B7280',
      textInverse: '#1A1200',

      liveRed: '#F43F5E',
      success: '#22C55E',
      warning: '#F59E0B',
      syncGreen: '#22C55E',
      syncPending: '#F59E0B',
      syncOffline: '#6B7280',
    },
  },
};

export const COLORS: ThemeColors = THEMES.EMERALD.colors;

export const TEAM_PRESET_COLORS = [
  '#22C55E', // Championship Emerald
  '#38BDF8', // Sky Cyan
  '#F59E0B', // Tournament Gold
  '#EF4444', // Crimson Red
  '#A855F7', // Royal Purple
  '#FB923C', // Flame Orange
  '#06B6D4', // Teal Cyan
  '#EC4899', // Magenta
  '#3B82F6', // Cobalt Blue
  '#F8FAFC', // Crisp Ivory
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
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  glowLime: {
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  glowRed: {
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
};
