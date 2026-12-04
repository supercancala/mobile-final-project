import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MIN_TOUCH_TARGET, radius, Theme, useTheme, useThemedStyles } from '../theme';
import { useChrome } from './ChromeContext';
import { GlassCard } from './GlassCard';
import { PressableScale } from './PressableScale';

const PILL_HEIGHT = 64;
const FLOAT_GAP = 10;

/** Space a scrolling screen must leave at its bottom so the floating pill never covers content. */
export function useTabBarClearance(): number {
  const insets = useSafeAreaInsets();
  const { bottomConsumed } = useChrome();
  return (bottomConsumed ? 0 : insets.bottom) + FLOAT_GAP + PILL_HEIGHT + 16;
}

/** Ready-made bottom padding style for list/scroll content under the pill. */
export function useTabBarPadding() {
  const clearance = useTabBarClearance();
  return useMemo(() => StyleSheet.create({ pad: { paddingBottom: clearance } }).pad, [clearance]);
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      padding: 8,
      height: PILL_HEIGHT,
    },
    item: {
      minHeight: MIN_TOUCH_TARGET,
      minWidth: MIN_TOUCH_TARGET + 8,
      paddingHorizontal: 16,
      borderRadius: radius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    itemActive: {
      backgroundColor: theme.colors.primary,
      shadowColor: theme.colors.primary,
      shadowOpacity: 0.4,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.onPrimary,
    },
  });

/** Floating, pill-shaped glass tab bar. Active tab expands to icon + label. */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { bottomConsumed } = useChrome();

  const position = useMemo(
    () =>
      StyleSheet.create({
        bottom: { bottom: (bottomConsumed ? 0 : insets.bottom) + FLOAT_GAP },
      }).bottom,
    [bottomConsumed, insets.bottom]
  );

  return (
    <View style={[styles.wrap, position]} pointerEvents="box-none">
      <GlassCard borderRadius={radius.pill} padded={false} intensity={70} contentStyle={styles.pill}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const color = focused ? colors.onPrimary : colors.textMuted;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <PressableScale
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={[styles.item, focused && styles.itemActive]}
            >
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              {focused ? <Text style={styles.label}>{label}</Text> : null}
            </PressableScale>
          );
        })}
      </GlassCard>
    </View>
  );
}
