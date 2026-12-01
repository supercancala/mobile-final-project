import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { ParkingVenue } from '../../src/models';
import { useExploreViewModel } from '../../src/viewmodels/useExploreViewModel';

const MANAGUA_REGION = {
  latitude: 12.1265,
  longitude: -86.265,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

function getBaselinePrice(venue: ParkingVenue): string {
  if (venue.zones.length === 0) return 'C$--';
  const minRate = Math.min(...venue.zones.map((z) => z.hourlyRateNio));
  return `C$${minRate}`;
}

export default function MapScreen() {
  const router = useRouter();
  const { filteredVenues, isOffline } = useExploreViewModel();

  return (
    <View style={styles.container}>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            Offline: Showing Cached Pins
          </Text>
        </View>
      )}

      <MapView style={styles.map} initialRegion={MANAGUA_REGION}>
        {filteredVenues.map((venue) => {
          const priceLabel = getBaselinePrice(venue);
          return (
            <Marker
              key={venue.id}
              coordinate={{ latitude: venue.lat, longitude: venue.lng }}
              title={`${venue.name} (${priceLabel})`}
              description={`${venue.address} • Tap to reserve`}
              onCalloutPress={() => router.push(`/venue/${venue.id}`)}
            />
          );
        })}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  offlineBanner: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F59E0B',
  },
  offlineBannerText: {
    color: '#92400E',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  map: {
    flex: 1,
  },
});
