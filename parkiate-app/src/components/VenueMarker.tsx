import { memo, useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { ParkingVenue } from '../models';
import { radius, Theme, useThemedStyles, useTheme } from '../theme';
import { getBasePriceTag } from '../utils/venueDisplay';

interface VenueMarkerProps {
  venue: ParkingVenue;
  selected: boolean;
  onSelect: (venueId: string) => void;
}

const SELECTED_PURPLE = '#7C3AED';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pad: {
      padding: 8,
    },
    pill: {
      minWidth: 58,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: radius.pill,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: theme.colors.primary,
      backgroundColor: theme.isDark ? 'rgba(24, 19, 44, 0.92)' : 'rgba(255, 255, 255, 0.96)',
    },
    pillSelected: {
      backgroundColor: SELECTED_PURPLE,
      borderColor: '#C4B5FD',
      transform: [{ scale: 1.14 }],
      shadowColor: SELECTED_PURPLE,
      shadowOpacity: 0.9,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 0 },
      elevation: 8,
    },
    price: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.text,
    },
    priceSelected: {
      color: '#FFFFFF',
    },
  });

/** Rounded price-pill map marker. Stops re-rendering its bitmap once settled. */
function VenueMarkerBase({ venue, selected, onSelect }: VenueMarkerProps) {
  const styles = useThemedStyles(createStyles);
  const { mode } = useTheme();
  const price = getBasePriceTag(venue);
  const [tracksViewChanges, setTracksViewChanges] = useState(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const timer = setTimeout(() => setTracksViewChanges(false), 450);
    return () => clearTimeout(timer);
  }, [selected, mode, price]);

  const handlePress = useCallback(() => onSelect(venue.id), [onSelect, venue.id]);

  return (
    <Marker
      coordinate={{ latitude: venue.lat, longitude: venue.lng }}
      tracksViewChanges={tracksViewChanges}
      onPress={handlePress}
      anchor={{ x: 0.5, y: 0.5 }}
      zIndex={selected ? 10 : 1}
      accessibilityLabel={`${venue.name}, ${price}`}
    >
      <View style={styles.pad}>
        <View style={[styles.pill, selected && styles.pillSelected]}>
          <Text style={[styles.price, selected && styles.priceSelected]}>{price}</Text>
        </View>
      </View>
    </Marker>
  );
}

export const VenueMarker = memo(VenueMarkerBase);
