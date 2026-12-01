import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBookingViewModel } from '../../src/viewmodels/useBookingViewModel';

export default function VenueDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const venueId = typeof params.id === 'string' ? params.id : undefined;

  const {
    state,
    selectedZone,
    selectedZoneId,
    setSelectedZoneId,
    hours,
    incrementHours,
    decrementHours,
    licensePlate,
    setLicensePlate,
    totalNio,
    validationError,
    isSubmitting,
    confirmBooking,
  } = useBookingViewModel(venueId);

  const handleConfirm = async () => {
    const created = await confirmBooking();
    if (created) {
      router.replace(`/pass/${created.id}`);
    }
  };

  if (state.status === 'LOADING') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text>Loading venue zones...</Text>
      </View>
    );
  }

  if (state.status === 'ERROR' || !state.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {state.error || 'Venue could not be loaded.'}
        </Text>
      </View>
    );
  }

  const venue = state.data;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.venueName}>{venue.name}</Text>
      <Text style={styles.venueAddress}>{venue.address}</Text>

      <Text style={styles.sectionLabel}>Select Parking Zone</Text>
      <View style={styles.zoneList}>
        {venue.zones.map((zone) => {
          const isSelected = zone.id === selectedZoneId;
          const rateText = zone.priceLabel ?? `C$${zone.hourlyRateNio}/hr`;
          return (
            <Pressable
              key={zone.id}
              style={[styles.zoneCard, isSelected && styles.zoneCardSelected]}
              onPress={() => setSelectedZoneId(zone.id)}
            >
              <View style={styles.zoneHeader}>
                <Text style={styles.zoneName}>{zone.name}</Text>
                <Text style={styles.zoneRate}>{rateText}</Text>
              </View>
              <Text style={styles.zoneSpots}>
                {zone.availableSpots} spots available
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Duration (Hours)</Text>
      <View style={styles.stepperRow}>
        <Pressable style={styles.stepperButton} onPress={decrementHours}>
          <Text style={styles.stepperButtonText}>-</Text>
        </Pressable>
        <Text style={styles.hoursValue}>{hours} hr(s)</Text>
        <Pressable style={styles.stepperButton} onPress={incrementHours}>
          <Text style={styles.stepperButtonText}>+</Text>
        </Pressable>
        {selectedZone?.pricingUnit === 'flat' && (
          <Text style={styles.flatNote}>Flat event rate</Text>
        )}
      </View>

      <Text style={styles.sectionLabel}>License Plate</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. M 123-456"
        value={licensePlate}
        onChangeText={setLicensePlate}
        autoCapitalize="characters"
      />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalAmount}>C${totalNio}</Text>
      </View>

      {validationError ? (
        <Text style={styles.errorText}>{validationError}</Text>
      ) : null}

      <Pressable
        style={[styles.confirmButton, isSubmitting && styles.buttonDisabled]}
        onPress={handleConfirm}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.confirmButtonText}>Confirmar Reserva</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  venueName: {
    fontSize: 20,
    fontWeight: '700',
  },
  venueAddress: {
    fontSize: 14,
    color: '#555555',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  zoneList: {
    gap: 8,
  },
  zoneCard: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    gap: 4,
  },
  zoneCardSelected: {
    borderColor: '#111827',
    borderWidth: 2,
    backgroundColor: '#F3F4F6',
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoneName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  zoneRate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  zoneSpots: {
    fontSize: 12,
    color: '#4B5563',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 4,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  hoursValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  flatNote: {
    fontSize: 12,
    color: '#6B7280',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
  },
  confirmButton: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
