import { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { validatePassDeepLinkId } from '../../src/utils/deepLinkGuard';
import { usePassViewModel } from '../../src/viewmodels/usePassViewModel';

export default function PassScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const validatedId = validatePassDeepLinkId(params.id);

  useEffect(() => {
    if (!validatedId) {
      router.replace('/(tabs)');
    }
  }, [validatedId, router]);

  const { state, cancelPass } = usePassViewModel(validatedId);

  if (!validatedId) {
    return null;
  }

  if (state.status === 'LOADING') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text>Decrypting parking pass...</Text>
      </View>
    );
  }

  if (state.status === 'ERROR' || !state.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>
          {state.error || 'Reservation pass not found.'}
        </Text>
        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/(tabs)')}
        >
          <Text style={styles.backButtonText}>Back to Explore</Text>
        </Pressable>
      </View>
    );
  }

  const reservation = state.data;

  return (
    <View style={styles.container}>
      <Text style={styles.venueName}>{reservation.venueName}</Text>
      <Text style={styles.zoneName}>{reservation.zoneName}</Text>

      <View style={styles.qrBox}>
        <QRCode value={reservation.qrToken} size={180} />
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.detailRow}>Plate: {reservation.licensePlate}</Text>
        <Text style={styles.detailRow}>Duration: {reservation.hours} hr(s)</Text>
        <Text style={styles.detailRow}>Total: C${reservation.totalNio}</Text>
        <Text style={styles.detailRow}>Status: {reservation.status}</Text>
        <Text style={styles.detailRow}>Sync: {reservation.syncStatus}</Text>
        <Text style={styles.tokenText} numberOfLines={1}>
          Pass Token: {reservation.qrToken}
        </Text>
      </View>

      {reservation.status === 'ACTIVE' && (
        <Pressable style={styles.cancelButton} onPress={cancelPass}>
          <Text style={styles.cancelButtonText}>Cancel Reservation</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  venueName: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  zoneName: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
  },
  qrBox: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    marginVertical: 8,
  },
  detailsCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    padding: 14,
    gap: 6,
  },
  detailRow: {
    fontSize: 14,
    color: '#111827',
  },
  tokenText: {
    fontSize: 12,
    color: '#6B7280',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#DC2626',
    fontWeight: '600',
  },
  backButton: {
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
