import { useMemo } from 'react';
import { colors, ThemeColors } from './colors';

export interface Theme {
  colors: ThemeColors;
}

const theme: Theme = { colors };

/** Parkiate ships a single light theme. */
export function useTheme(): Theme {
  return theme;
}

/** Builds a StyleSheet once. Pass a module-level factory (stable identity). */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  return useMemo(() => factory(theme), [factory]);
}
