import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { es } from '../i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useThemedStyles, useTheme } from '../theme';
import { PressableScale } from './PressableScale';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.glassStrong,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
  });

/** Instant light/dark switch. */
export function ThemeToggle() {
  const { isDark, toggleMode, colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <PressableScale
      onPress={toggleMode}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={isDark ? es.theme.toLight : es.theme.toDark}
    >
      <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={colors.accent} />
    </PressableScale>
  );
}
