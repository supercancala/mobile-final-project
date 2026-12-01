import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useReservationsViewModel } from '../../src/viewmodels/useReservationsViewModel';

export default function ReservationsScreen() {
  const router = useRouter();
  const {
    state,
    reservations,
    viewMode,
    setViewMode,
    pendingSyncCount,
    cancelReservation,
    refetch,
    isRefreshing,
  } = useReservationsViewModel();

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>
          {viewMode === 'ACTIVE' ? 'Activas' : 'Historial'}
        </Text>
        <View style={styles.toggleGroup}>
          <Pressable
            style={[
              styles.toggleButton,
              viewMode === 'ACTIVE' && styles.toggleButtonActive,
            ]}
            onPress={() => setViewMode('ACTIVE')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'ACTIVE' && styles.toggleTextActive,
              ]}
            >
              Activas
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.toggleButton,
              viewMode === 'HISTORY' && styles.toggleButtonActive,
            ]}
            onPress={() => setViewMode('HISTORY')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'HISTORY' && styles.toggleTextActive,
              ]}
            >
              Historial
            </Text>
          </Pressable>
        </View>
      </View>

      {pendingSyncCount > 0 && (
        <Text style={styles.syncNote}>
          {pendingSyncCount} reservation change(s) queued for sync.
        </Text>
      )}

      {state.status === 'LOADING' && reservations.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          <Text>Loading reservations...</Text>
        </View>
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={refetch} />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>
                {viewMode === 'ACTIVE'
                  ? 'No active parking reservations.'
                  : 'No past or cancelled reservations.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/pass/${item.id}`)}
            >
              <View style={styles.cardTop}>
                <Text style={styles.venueName}>{item.venueName}</Text>
                <Text
                  style={[
                    styles.syncBadge,
                    item.syncStatus === 'SYNCED'
                      ? styles.badgeSynced
                      : styles.badgePending,
                  ]}
                >
                  {item.syncStatus}
                </Text>
              </View>

              <Text style={styles.zoneText}>{item.zoneName}</Text>
              <Text style={styles.metaText}>
                Plate: {item.licensePlate} • {item.hours}h • C${item.totalNio}
              </Text>

              <View style={styles.cardActions}>
                <Text style={styles.statusText}>Status: {item.status}</Text>
                {item.status === 'ACTIVE' && (
                  <Pressable
                    style={styles.cancelButton}
                    onPress={() => void cancelReservation(item.id)}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>
                )}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  toggleButton: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  toggleButtonActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  toggleText: {
    fontSize: 13,
    color: '#111827',
  },
  toggleTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  syncNote: {
    fontSize: 12,
    color: '#B45309',
    marginBottom: 8,
  },
  centered: {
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
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  venueName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  syncBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  badgeSynced: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  zoneText: {
    fontSize: 13,
    color: '#374151',
  },
  metaText: {
    fontSize: 13,
    color: '#4B5563',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cancelButtonText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
});
