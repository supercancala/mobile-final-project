import { ReactNode } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { radius, Theme, useThemedStyles, useTheme } from '../theme';

interface GlassCardProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** Apply default inner padding. Disable to lay out edge-to-edge sections. */
  padded?: boolean;
  intensity?: number;
  borderRadius?: number;
  /** Highlight the border with the primary accent (selected states). */
  highlighted?: boolean;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    shadow: {
      backgroundColor: theme.isDark ? 'transparent' : theme.colors.paper,
      shadowColor: theme.colors.shadow,
      shadowOpacity: theme.isDark ? 0.5 : 0.12,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: theme.isDark ? 0 : 3,
    },
    clip: {
      overflow: 'hidden',
      borderWidth: StyleSheet.hairlineWidth > 0 ? 1 : 1,
      borderColor: theme.colors.border,
    },
    clipHighlighted: {
      borderColor: theme.colors.accent,
      borderWidth: 1.5,
    },
    tint: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.glass,
    },
    padded: {
      padding: 16,
    },
  });

/**
 * Frosted-glass surface: real blur on iOS, layered translucent glass on
 * Android (expo-blur on Android needs a BlurTargetView, so we use the clean
 * fallback there), plus a 1px specular border and soft ambient elevation.
 */
export function GlassCard({
  children,
  style,
  contentStyle,
  padded = true,
  intensity = 40,
  borderRadius = radius.lg,
  highlighted = false,
}: GlassCardProps) {
  const { mode } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.shadow, { borderRadius }, style]}>
      <View
        style={[
          styles.clip,
          { borderRadius },
          highlighted && styles.clipHighlighted,
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={intensity}
            tint={mode === 'dark' ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={styles.tint} pointerEvents="none" />
        <View style={[padded && styles.padded, contentStyle]}>{children}</View>
      </View>
    </View>
  );
}
