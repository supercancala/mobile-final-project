export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  canvas: string;
  glass: string;
  glassStrong: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  accent: string;
  primarySoft: string;
  onPrimary: string;
  success: string;
  successText: string;
  successSoft: string;
  warning: string;
  warningText: string;
  warningSoft: string;
  danger: string;
  dangerText: string;
  dangerSoft: string;
  tabBar: string;
  overlay: string;
  shadow: string;
  glowA: string;
  glowB: string;
  paper: string;
  ink: string;
}

/** "Noche Managua" — obsidian-plum canvas with frosted violet glass. */
export const darkColors: ThemeColors = {
  canvas: '#090714',
  glass: 'rgba(24, 19, 44, 0.72)',
  glassStrong: 'rgba(38, 30, 68, 0.86)',
  border: 'rgba(192, 132, 252, 0.22)',
  text: '#F8FAFC',
  textMuted: '#A5A1B8',
  primary: '#9333EA',
  accent: '#A855F7',
  primarySoft: 'rgba(168, 85, 247, 0.18)',
  onPrimary: '#FFFFFF',
  success: '#10B981',
  successText: '#34D399',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#F59E0B',
  warningText: '#FBBF24',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#EF4444',
  dangerText: '#F87171',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  tabBar: 'rgba(13, 10, 27, 0.97)',
  overlay: 'rgba(5, 3, 12, 0.72)',
  shadow: '#000000',
  glowA: '#7C3AED',
  glowB: '#C026D3',
  paper: '#FFFFFF',
  ink: '#141124',
};

/** "Día Claro" — alabaster-lavender canvas with frosted white glass. */
export const lightColors: ThemeColors = {
  canvas: '#F6F5FA',
  glass: 'rgba(255, 255, 255, 0.82)',
  glassStrong: 'rgba(255, 255, 255, 0.95)',
  border: 'rgba(124, 58, 237, 0.14)',
  text: '#141124',
  textMuted: '#5B5675',
  primary: '#7C3AED',
  accent: '#7C3AED',
  primarySoft: '#EDE9FE',
  onPrimary: '#FFFFFF',
  success: '#10B981',
  successText: '#047857',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  warning: '#F59E0B',
  warningText: '#B45309',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#EF4444',
  dangerText: '#B91C1C',
  dangerSoft: 'rgba(239, 68, 68, 0.12)',
  tabBar: 'rgba(255, 255, 255, 0.97)',
  overlay: 'rgba(20, 17, 36, 0.45)',
  shadow: '#4C1D95',
  glowA: '#8B5CF6',
  glowB: '#D946EF',
  paper: '#FFFFFF',
  ink: '#141124',
};

export const MIN_TOUCH_TARGET = 48;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;
