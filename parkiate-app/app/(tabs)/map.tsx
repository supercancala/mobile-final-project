import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import MapView from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { useTabBarClearance } from '../../src/components/FloatingTabBar';
import { GlassCard } from '../../src/components/GlassCard';
import { PressableScale } from '../../src/components/PressableScale';
import { Screen } from '../../src/components/Screen';
import { VenueImage } from '../../src/components/VenueImage';
import { VenueMarker } from '../../src/components/VenueMarker';
import { es } from '../../src/i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useTheme, useThemedStyles } from '../../src/theme';
import {
  formatDistance,
  getStartingRateLabel,
  getTotalAvailableSpots,
} from '../../src/utils/venueDisplay';
import { useExploreViewModel } from '../../src/viewmodels/useExploreViewModel';

const MANAGUA_REGION = {
  latitude: 12.1265,
  longitude: -86.265,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    mapWrap: {
      flex: 1,
    },
    map: {
      flex: 1,
    },
    // Overlays must out-rank the native map view on both platforms.
    overlay: {
      position: 'absolute',
      left: 16,
      right: 16,
      zIndex: 20,
      elevation: 20,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    menuButton: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hamburger: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    offlineContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      minHeight: 36,
    },
    offlineText: {
      flexShrink: 1,
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.warningText,
    },
    summaryTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    summaryTitles: {
      flex: 1,
    },
    summaryName: {
      fontSize: 18,
      fontWeight: '800',
      color: theme.colors.text,
    },
    summaryAddress: {
      marginTop: 2,
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    closeButton: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      marginTop: -8,
      marginRight: -8,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 10,
    },
    price: {
      marginTop: 12,
      fontSize: 20,
      fontWeight: '900',
      color: theme.colors.text,
    },
    cta: {
      marginTop: 12,
    },
  });

export default function MapScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { filteredVenues, isOffline } = useExploreViewModel();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedVenue = useMemo(
    () => filteredVenues.find((venue) => venue.id === selectedId) ?? null,
    [filteredVenues, selectedId]
  );

  const placement = useMemo(
    () =>
      StyleSheet.create({
        top: { top: insets.top + 10 },
        bottom: { bottom: clearance - 6 },
      }),
    [insets.top, clearance]
  );

  const handleSelect = useCallback((id: string) => setSelectedId(id), []);
  const handleClear = useCallback(() => setSelectedId(null), []);
  const handleOpenMenu = useCallback(() => router.push('/menu-modal'), [router]);
  const handleReserve = useCallback(() => {
    if (selectedVenue) router.push(`/venue/${selectedVenue.id}`);
  }, [router, selectedVenue]);

  const spots = selectedVenue ? getTotalAvailableSpots(selectedVenue) : 0;

  return (
    <Screen constrain={false}>
      <View style={styles.mapWrap}>
        <MapView
          style={styles.map}
          initialRegion={MANAGUA_REGION}
          userInterfaceStyle="light"
          toolbarEnabled={false}
          onPress={handleClear}
        >
          {filteredVenues.map((venue) => (
            <VenueMarker
              key={venue.id}
              venue={venue}
              selected={venue.id === selectedId}
              onSelect={handleSelect}
            />
          ))}
        </MapView>

        <View style={[styles.overlay, styles.topRow, placement.top]} pointerEvents="box-none">
          <GlassCard borderRadius={radius.pill} padded={false}>
            <PressableScale
              onPress={handleOpenMenu}
              style={styles.menuButton}
              accessibilityRole="button"
              accessibilityLabel={es.common.openMenu}
            >
              <Text style={styles.hamburger}>☰</Text>
            </PressableScale>
          </GlassCard>

          {isOffline ? (
            <GlassCard
              borderRadius={radius.pill}
              padded={false}
              contentStyle={styles.offlineContent}
            >
              <Ionicons name="cloud-offline-outline" size={14} color={colors.warningText} />
              <Text style={styles.offlineText} numberOfLines={1}>
                {es.map.offlinePill}
              </Text>
            </GlassCard>
          ) : null}
        </View>

        {selectedVenue ? (
          <View style={[styles.overlay, placement.bottom]} pointerEvents="box-none">
            <GlassCard borderRadius={26}>
              <View style={styles.summaryTop}>
                <VenueImage venueId={selectedVenue.id} width={64} height={64} borderRadius={14} />
                <View style={styles.summaryTitles}>
                  <Text style={styles.summaryName} numberOfLines={2}>
                    {selectedVenue.name}
                  </Text>
                  <Text style={styles.summaryAddress} numberOfLines={1}>
                    {selectedVenue.address}
                  </Text>
                </View>
                <PressableScale
                  onPress={handleClear}
                  style={styles.closeButton}
                  accessibilityRole="button"
                  accessibilityLabel={es.map.closeSummary}
                >
                  <Ionicons name="close" size={22} color={colors.textMuted} />
                </PressableScale>
              </View>

              <View style={styles.badges}>
                <Badge
                  label={formatDistance(selectedVenue.distanceKm)}
                  tone="primary"
                  icon="navigate-outline"
                />
                <Badge
                  label={spots > 0 ? es.map.spotsLive(spots) : es.explore.full}
                  tone={spots > 0 ? 'success' : 'danger'}
                  icon={spots > 0 ? 'checkmark-circle' : 'close-circle'}
                />
              </View>

              <Text style={styles.price}>{getStartingRateLabel(selectedVenue)}</Text>

              <Button
                style={styles.cta}
                label={es.map.cta}
                icon="arrow-forward"
                onPress={handleReserve}
              />
            </GlassCard>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
