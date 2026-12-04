import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { es } from '../i18n/es';
import { useConnectivityViewModel } from '../viewmodels/useConnectivityViewModel';
import { radius, Theme, useThemedStyles } from '../theme';
import { GlassCard } from './GlassCard';
import { ThemeToggle } from './ThemeToggle';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 12,
      paddingBottom: 6,
    },
    pillWrap: {
      flex: 1,
    },
    pillContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      minHeight: 48,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: radius.pill,
    },
    dotOnline: {
      backgroundColor: theme.colors.success,
      shadowColor: theme.colors.success,
      shadowOpacity: 0.9,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 0 },
      elevation: 4,
    },
    dotOffline: {
      backgroundColor: theme.colors.warning,
    },
    dotSyncing: {
      backgroundColor: theme.colors.accent,
    },
    label: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
    },
    labelOnline: {
      color: theme.colors.successText,
    },
    labelOffline: {
      color: theme.colors.warningText,
    },
    labelSyncing: {
      color: theme.colors.accent,
    },
  });

/** Floating glass pill with connection status and the theme toggle. */
export function ConnectivityBanner() {
  const insets = useSafeAreaInsets();
  const connectivity = useConnectivityViewModel();
  const styles = useThemedStyles(createStyles);

  const isOnline = connectivity.data.isOnline;
  const pending = connectivity.pendingSyncCount;

  let label: string = es.banner.online;
  let dotStyle: StyleProp<ViewStyle> = styles.dotOnline;
  let labelStyle: StyleProp<TextStyle> = styles.labelOnline;
  if (!isOnline) {
    label = es.banner.offline;
    dotStyle = styles.dotOffline;
    labelStyle = styles.labelOffline;
  } else if (pending > 0) {
    label = es.banner.syncing(pending);
    dotStyle = styles.dotSyncing;
    labelStyle = styles.labelSyncing;
  }

  return (
    <View
      style={[
        styles.row,
        { paddingTop: insets.top + 6, paddingLeft: insets.left + 12, paddingRight: insets.right + 12 },
      ]}
    >
      <GlassCard
        borderRadius={radius.pill}
        padded={false}
        style={styles.pillWrap}
        contentStyle={styles.pillContent}
      >
        <View style={[styles.dot, dotStyle]} />
        <Text
          style={[styles.label, labelStyle]}
          numberOfLines={2}
          accessibilityLiveRegion="polite"
        >
          {label}
        </Text>
      </GlassCard>
      <ThemeToggle />
    </View>
  );
}
