import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button } from '../../src/components/Button';
import { FilterPills } from '../../src/components/FilterPills';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassInput } from '../../src/components/GlassInput';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { VenueCard } from '../../src/components/VenueCard';
import { useTabBarPadding } from '../../src/components/FloatingTabBar';
import { VenueCardSkeleton } from '../../src/components/VenueCardSkeleton';
import { es, getGreeting, translateMessage } from '../../src/i18n/es';
import { ParkingVenue, VenueCategory } from '../../src/models';
import { Theme, useTheme, useThemedStyles } from '../../src/theme';
import { applyQuickFilter, QuickFilter } from '../../src/utils/venueDisplay';
import { useAuthViewModel } from '../../src/viewmodels/useAuthViewModel';
import { useExploreViewModel } from '../../src/viewmodels/useExploreViewModel';

type PillId = 'ALL' | 'AVAILABLE' | 'NEAREST' | 'MALL' | 'EVENT' | 'UNIVERSITY';

const PILL_OPTIONS: { id: PillId; label: string }[] = [
  { id: 'ALL', label: es.explore.filterAll },
  { id: 'AVAILABLE', label: es.explore.filterAvailable },
  { id: 'NEAREST', label: es.explore.filterNearest },
  { id: 'MALL', label: es.explore.categoryMall },
  { id: 'EVENT', label: es.explore.categoryEvent },
  { id: 'UNIVERSITY', label: es.explore.categoryUniversity },
];

const SKELETON_KEYS = ['sk-1', 'sk-2', 'sk-3'];

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    search: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 10,
    },
    pills: {
      paddingBottom: 8,
    },
    list: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 24,
    },
    cached: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    cachedText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.warningText,
    },
    empty: {
      alignItems: 'center',
      gap: 12,
      paddingVertical: 24,
    },
    emptyText: {
      fontSize: 14,
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
  });

export default function ExploreScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const tabPadding = useTabBarPadding();
  const { colors } = useTheme();
  const { authState } = useAuthViewModel();
  const {
    state,
    filteredVenues,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    isRefreshing,
    isOffline,
    refetch,
  } = useExploreViewModel();

  const [activePill, setActivePill] = useState<PillId>('ALL');

  const quickFilter: QuickFilter =
    activePill === 'AVAILABLE' || activePill === 'NEAREST' ? activePill : 'ALL';

  const handleSelectPill = useCallback(
    (id: PillId) => {
      setActivePill(id);
      const category: VenueCategory =
        id === 'MALL' || id === 'EVENT' || id === 'UNIVERSITY' ? id : 'ALL';
      setSelectedCategory(category);
    },
    [setSelectedCategory]
  );

  const venues = useMemo(
    () => applyQuickFilter(filteredVenues, quickFilter),
    [filteredVenues, quickFilter]
  );

  const handleOpenVenue = useCallback(
    (venueId: string) => router.push(`/venue/${venueId}`),
    [router]
  );
  const handleOpenMenu = useCallback(() => router.push('/menu-modal'), [router]);
  const handleRefresh = useCallback(() => {
    void refetch().catch(() => undefined);
  }, [refetch]);

  const renderVenue = useCallback(
    ({ item }: { item: ParkingVenue }) => <VenueCard venue={item} onPress={handleOpenVenue} />,
    [handleOpenVenue]
  );
  const keyExtractor = useCallback((item: ParkingVenue) => item.id, []);

  const firstName = authState.data.user?.name.trim().split(/\s+/)[0] || es.explore.driver;
  const isLoading = state.status === 'LOADING' && venues.length === 0;
  const hasError = state.status === 'ERROR' && venues.length === 0;

  const listHeader = isOffline && venues.length > 0 ? (
    <View style={styles.cached}>
      <Ionicons name="cloud-offline-outline" size={16} color={colors.warningText} />
      <Text style={styles.cachedText}>{es.explore.cachedFallback}</Text>
    </View>
  ) : undefined;

  return (
    <Screen topInset>
      <ScreenHeader
        onMenu={handleOpenMenu}
        title={`${getGreeting(new Date().getHours())}, ${firstName}`}
        subtitle={es.tagline}
      />

      <View style={styles.search}>
        <GlassInput
          icon="search"
          placeholder={es.explore.searchPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={es.explore.searchLabel}
        />
      </View>

      <View style={styles.pills}>
        <FilterPills options={PILL_OPTIONS} activeId={activePill} onSelect={handleSelectPill} />
      </View>

      {isLoading ? (
        <View style={styles.list}>
          {SKELETON_KEYS.map((key) => (
            <VenueCardSkeleton key={key} />
          ))}
        </View>
      ) : (
        <FlatList
          data={venues}
          keyExtractor={keyExtractor}
          renderItem={renderVenue}
          contentContainerStyle={[styles.list, tabPadding]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={listHeader}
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
                  name={hasError ? 'alert-circle-outline' : 'search-outline'}
                  size={32}
                  color={colors.accent}
                />
                <Text style={styles.emptyText}>
                  {hasError ? translateMessage(state.error) : es.explore.empty}
                </Text>
                {hasError ? (
                  <Button variant="ghost" label={es.common.retry} onPress={handleRefresh} />
                ) : null}
              </View>
            </GlassCard>
          }
        />
      )}
    </Screen>
  );
}
