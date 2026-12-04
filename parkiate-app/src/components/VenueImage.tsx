import { useMemo } from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getVenueImage } from '../assets/venueImages';
import { Theme, useTheme, useThemedStyles } from '../theme';

interface VenueImageProps {
  venueId: string;
  height?: number;
  /** Set for square thumbnails; the image then uses this fixed width. */
  width?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    fill: {
      width: '100%',
      height: '100%',
    },
    fallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primarySoft,
    },
  });

/** Venue photo with a soft purple placeholder when no photo is registered for the venue. */
export function VenueImage({
  venueId,
  height = 120,
  width,
  borderRadius = 0,
  style,
}: VenueImageProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const source = getVenueImage(venueId);

  const size = useBoxStyle(height, width, borderRadius);

  return (
    <View style={[size, style]}>
      {source ? (
        <Image source={source} style={styles.fill} resizeMode="cover" accessible={false} />
      ) : (
        <View style={styles.fallback}>
          <Ionicons name="car-sport-outline" size={28} color={colors.accent} />
        </View>
      )}
    </View>
  );
}

function useBoxStyle(height: number, width: number | undefined, borderRadius: number) {
  return useMemo(
    () =>
      StyleSheet.create({
        box: {
          height,
          width: width ?? '100%',
          borderRadius,
          overflow: 'hidden',
        },
      }).box,
    [height, width, borderRadius]
  );
}
