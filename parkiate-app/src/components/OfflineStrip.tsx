import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme, useThemedStyles } from '../theme';
import { StripContent } from '../utils/connectivityStrip';

interface OfflineStripProps {
  content: StripContent;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    strip: {
      alignItems: 'center',
      paddingTop: 7,
      paddingHorizontal: 16,
    },
    offline: {
      backgroundColor: theme.colors.ink,
    },
    syncing: {
      backgroundColor: theme.colors.primary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingBottom: 7,
    },
    label: {
      fontSize: 12.5,
      fontWeight: '600',
      color: theme.colors.onPrimary,
    },
  });

/** Slim status strip pinned to the very bottom, Spotify-style. */
export function OfflineStrip({ content }: OfflineStripProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.strip, content.tone === 'offline' ? styles.offline : styles.syncing, { paddingBottom: insets.bottom }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.row}>
        <Ionicons
          name={content.tone === 'offline' ? 'cloud-offline-outline' : 'sync'}
          size={14}
          color="#FFFFFF"
        />
        <Text style={styles.label}>{content.label}</Text>
      </View>
    </View>
  );
}
