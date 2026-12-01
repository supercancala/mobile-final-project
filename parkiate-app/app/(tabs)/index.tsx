import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ParkingVenue, VenueCategory } from '../../src/models';
import { useExploreViewModel } from '../../src/viewmodels/useExploreViewModel';

const CATEGORIES: VenueCategory[] = ['ALL', 'MALL', 'EVENT', 'UNIVERSITY'];

function getLowestRateLabel(venue: ParkingVenue): string {
  if (venue.zones.length === 0) return 'N/A';
  const sorted = [...venue.zones].sort(
    (a, b) => a.hourlyRateNio - b.hourlyRateNio
  );
  const lowest = sorted[0];
  return lowest.priceLabel ?? `C$${lowest.hourlyRateNio}/hr`;
}

export default function ExploreScreen() {
  const router = useRouter();
  const {
    state,
    filteredVenues,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isRefreshing,
    refetch,
  } = useExploreViewModel();

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search Managua venues or zones..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <View style={styles.filterRow}>
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {category}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {state.status === 'LOADING' && filteredVenues.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          <Text>Loading parking venues...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredVenues}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refetch} />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>
                {state.error || 'No venues match your filter.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/venue/${item.id}`)}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.venueName}>{item.name}</Text>
                <Text style={styles.rateText}>
                  From {getLowestRateLabel(item)}
                </Text>
              </View>
              <Text style={styles.addressText}>{item.address}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.metaText}>{item.category}</Text>
                <Text style={styles.metaText}>
                  {item.distanceKm !== undefined
                    ? `${item.distanceKm.toFixed(1)} km`
                    : '-- km'}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  filterChipText: {
    fontSize: 12,
    color: '#111827',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    color: '#666666',
  },
  card: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    padding: 12,
    marginBottom: 10,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  venueName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  rateText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },
  addressText: {
    fontSize: 13,
    color: '#555555',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
});
