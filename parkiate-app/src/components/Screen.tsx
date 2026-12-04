import { ReactNode, useMemo } from 'react';
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChrome } from './ChromeContext';
import { ScreenBackground } from './ScreenBackground';

interface ScreenProps {
  children: ReactNode;
  /** Pad for the status bar / notch. Off for screens that draw edge-to-edge (e.g. the map). */
  topInset?: boolean;
  /** Pad for the home indicator. Off for tab screens (the tab bar handles it). */
  bottomInset?: boolean;
  /** Center content and cap its width in landscape / tablets. */
  constrain?: boolean;
  style?: StyleProp<ViewStyle>;
}

const MAX_CONTENT_WIDTH = 640;

const baseStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  constrained: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
});

/**
 * Safe-area aware screen shell. Re-reads insets and window size on every
 * rotation so portrait and landscape both respect notches and side cutouts.
 */
export function Screen({
  children,
  topInset = false,
  bottomInset = false,
  constrain = true,
  style,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { bottomConsumed } = useChrome();
  const { width, height } = useWindowDimensions();
  const isWide = constrain && width > MAX_CONTENT_WIDTH && width > height * 0.9;

  const dynamic = useMemo(
    () =>
      StyleSheet.create({
        padding: {
          paddingTop: topInset ? insets.top : 0,
          paddingBottom: bottomInset && !bottomConsumed ? insets.bottom : 0,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      }),
    [topInset, bottomInset, bottomConsumed, insets.top, insets.bottom, insets.left, insets.right]
  );

  return (
    <View style={baseStyles.root}>
      <ScreenBackground />
      <View style={[baseStyles.root, dynamic.padding, style]}>
        <View style={isWide ? baseStyles.constrained : baseStyles.root}>{children}</View>
      </View>
    </View>
  );
}
