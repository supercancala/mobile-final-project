import { useCallback } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { GlassCard } from '../../src/components/GlassCard';
import { PerforatedDivider } from '../../src/components/PerforatedDivider';
import { PressableScale } from '../../src/components/PressableScale';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { useTabBarPadding } from '../../src/components/FloatingTabBar';
import { VenueCardSkeleton } from '../../src/components/VenueCardSkeleton';
import { es, formatCordobas, formatDateTime, translateMessage } from '../../src/i18n/es';
import { Reservation } from '../../src/models';
import { Theme, useTheme, useThemedStyles } from '../../src/theme';
import {
  ReservationViewMode,
  useReservationsViewModel,
} from '../../src/viewmodels/useReservationsViewModel';

const MODE_OPTIONS: { id: ReservationViewMode; label: string }[] = [
  { id: 'ACTIVE', label: es.reservations.active },
  { id: 'HISTORY', label: es.reservations.history },
];

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    controls: {
      paddingHorizontal: 16,
      paddingBottom: 10,
      gap: 10,
    },
    queued: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.warningText,
    },
    list: {
      paddingHorizontal: 16,
      paddingBottom: 24,
    },
    ticketWrap: {
      marginBottom: 14,
    },
    top: {
      padding: 16,
      gap: 4,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    venue: {
      flex: 1,
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.text,
    },
    zone: {
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    bottom: {
      padding: 16,
      paddingTop: 4,
      gap: 10,
    },
    meta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
    },
    metaItem: {
      fontSize: 13,
      color: theme.colors.text,
    },
    metaStrong: {
      fontWeight: '800',
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    cancelButton: {
      minHeight: 48,
      paddingHorizontal: 14,
    },
    viewPass: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    viewPassText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.accent,
    },
    empty: {
      alignItems: 'center',
      gap: 10,
      paddingVertical: 24,
    },
    emptyText: {
      fontSize: 14,
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
  });

export default function ReservationsScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const tabPadding = useTabBarPadding();
  const { colors } = useTheme();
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

  const handleOpenMenu = useCallback(() => router.push('/menu-modal'), [router]);
  const handleRefresh = useCallback(() => {
    void refetch().catch(() => undefined);
  }, [refetch]);

  const confirmCancel = useCallback(
    (id: string) => {
      Alert.alert(es.reservations.cancelTitle, es.reservations.cancelBody, [
        { text: es.common.keep, style: 'cancel' },
        {
          text: es.reservations.cancelConfirm,
          style: 'destructive',
          onPress: () => {
            cancelReservation(id).catch(() => {
              Alert.alert(es.reservations.cancelFailed);
            });
          },
        },
      ]);
    },
    [cancelReservation]
  );

  const renderItem = useCallback(
    ({ item }: { item: Reservation }) => {
      const synced = item.syncStatus === 'SYNCED';
      const statusTone =
        item.status === 'ACTIVE' ? 'success' : item.status === 'CANCELLED' ? 'danger' : 'neutral';
      return (
        <View style={styles.ticketWrap}>
          <GlassCard padded={false}>
            <PressableScale
              onPress={() => router.push(`/pass/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${es.reservations.openPass}: ${item.venueName}`}
              style={styles.top}
            >
              <View style={styles.topRow}>
                <Text style={styles.venue} numberOfLines={2}>
                  {item.venueName}
                </Text>
                <Badge
                  label={es.status.sync[item.syncStatus]}
                  tone={synced ? 'success' : 'warning'}
                  icon={synced ? 'cloud-done-outline' : 'time-outline'}
                />
              </View>
              <Text style={styles.zone}>{item.zoneName}</Text>
            </PressableScale>

            <PerforatedDivider />

            <View style={styles.bottom}>
              <View style={styles.meta}>
                <Text style={styles.metaItem}>
                  {es.reservations.plate}: <Text style={styles.metaStrong}>{item.licensePlate}</Text>
                </Text>
                <Text style={styles.metaItem}>{es.venue.hoursUnit(item.hours)}</Text>
                <Text style={[styles.metaItem, styles.metaStrong]}>
                  {formatCordobas(item.totalNio)}
                </Text>
              </View>
              <Text style={styles.zone}>{formatDateTime(item.startTime)}</Text>

              <View style={styles.actions}>
                <Badge label={es.status.reservation[item.status]} tone={statusTone} />
                {item.status === 'ACTIVE' ? (
                  <Button
                    variant="danger"
                    label={es.reservations.cancel}
                    onPress={() => confirmCancel(item.id)}
                    style={styles.cancelButton}
                  />
                ) : (
                  <PressableScale
                    onPress={() => router.push(`/pass/${item.id}`)}
                    accessibilityRole="button"
                    style={styles.viewPass}
                  >
                    <Text style={styles.viewPassText}>{es.reservations.openPass}</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.accent} />
                  </PressableScale>
                )}
              </View>
            </View>
          </GlassCard>
        </View>
      );
    },
    [styles, router, confirmCancel, colors.accent]
  );

  const isLoading = state.status === 'LOADING' && reservations.length === 0;
  const hasError = state.status === 'ERROR' && reservations.length === 0;

  return (
    <Screen topInset>
      <ScreenHeader
        onMenu={handleOpenMenu}
        title={es.reservations.title}
        subtitle={es.reservations.subtitle}
      />

      <View style={styles.controls}>
        <SegmentedControl options={MODE_OPTIONS} value={viewMode} onChange={setViewMode} />
        {pendingSyncCount > 0 ? (
          <Text style={styles.queued}>{es.reservations.queued(pendingSyncCount)}</Text>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.list}>
          <VenueCardSkeleton />
          <VenueCardSkeleton />
        </View>
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, tabPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <GlassCard>
              <View style={styles.empty}>
                <Ionicons
                  name={hasError ? 'alert-circle-outline' : 'ticket-outline'}
                  size={32}
                  color={colors.accent}
                />
                <Text style={styles.emptyText}>
                  {hasError
                    ? translateMessage(state.error)
                    : viewMode === 'ACTIVE'
                      ? es.reservations.emptyActive
                      : es.reservations.emptyHistory}
                </Text>
              </View>
            </GlassCard>
          }
        />
      )}
    </Screen>
  );
}
