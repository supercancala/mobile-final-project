import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

/** Canvas color plus two soft purple radial glows (ambient backdrop). */
export function ScreenBackground() {
  const { colors, isDark } = useTheme();
  const strengthA = isDark ? 0.34 : 0.2;
  const strengthB = isDark ? 0.2 : 0.12;

  return (
    <View style={[styles.fill, { backgroundColor: colors.canvas }]} pointerEvents="none">
      <Svg width="100%" height="100%" style={styles.fill}>
        <Defs>
          <RadialGradient id="glowTop" cx="0.15" cy="0" rx="0.9" ry="0.55" fx="0.15" fy="0">
            <Stop offset="0" stopColor={colors.glowA} stopOpacity={strengthA} />
            <Stop offset="1" stopColor={colors.glowA} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glowBottom" cx="1" cy="1" rx="0.9" ry="0.5" fx="1" fy="1">
            <Stop offset="0" stopColor={colors.glowB} stopOpacity={strengthB} />
            <Stop offset="1" stopColor={colors.glowB} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glowTop)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glowBottom)" />
      </Svg>
    </View>
  );
}
