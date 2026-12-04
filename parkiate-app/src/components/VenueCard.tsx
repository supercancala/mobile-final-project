import { memo, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { es } from '../i18n/es';
import { ParkingVenue } from '../models';
import { Theme, useThemedStyles, useTheme } from '../theme';
import {
  formatDistance,
  getStartingRateLabel,
  getTotalAvailableSpots,
} from '../utils/venueDisplay';
import { Badge } from './Badge';
import { GlassCard } from './GlassCard';
import { PressableScale } from './PressableScale';
import { VenueImage } from './VenueImage';

interface VenueCardProps {
  venue: ParkingVenue;
  onPress: (venueId: string) => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 14,
    },
    body: {
      padding: 16,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    name: {
      flex: 1,
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.text,
    },
    distance: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    distanceText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.accent,
    },
    address: {
      marginTop: 4,
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    footer: {
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    rate: {
      fontSize: 15,
      fontWeight: '800',
      color: theme.colors.text,
    },
  });

function VenueCardBase({ venue, onPress }: VenueCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const spots = getTotalAvailableSpots(venue);

  const handlePress = useCallback(() => onPress(venue.id), [onPress, venue.id]);

  return (
    <PressableScale
      containerStyle={styles.wrap}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${venue.name}. ${getStartingRateLabel(venue)}`}
    >
      <GlassCard padded={false}>
        <VenueImage venueId={venue.id} height={130} />
        <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={2}>
            {venue.name}
          </Text>
          <View style={styles.distance}>
            <Ionicons name="navigate-outline" size={14} color={colors.accent} />
            <Text style={styles.distanceText}>{formatDistance(venue.distanceKm)}</Text>
          </View>
        </View>
        <Text style={styles.address} numberOfLines={1}>
          {venue.address}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.rate}>{getStartingRateLabel(venue)}</Text>
          <Badge
            label={spots > 0 ? es.explore.spotsAvailable(spots) : es.explore.full}
            tone={spots > 0 ? 'success' : 'danger'}
            icon={spots > 0 ? 'checkmark-circle' : 'close-circle'}
          />
        </View>
        </View>
      </GlassCard>
    </PressableScale>
  );
}

export const VenueCard = memo(VenueCardBase);
