import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Checkbox } from '../../src/components/Checkbox';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassInput } from '../../src/components/GlassInput';
import { VenueImage } from '../../src/components/VenueImage';
import { PlateDropdown } from '../../src/components/PlateDropdown';
import { PressableScale } from '../../src/components/PressableScale';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { StartTimePicker } from '../../src/components/StartTimePicker';
import { es, formatCordobas, formatDateTime, translateMessage } from '../../src/i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useTheme, useThemedStyles } from '../../src/theme';
import { formatDistance, formatZoneRate } from '../../src/utils/venueDisplay';
import { validatePassDeepLinkId } from '../../src/utils/deepLinkGuard';
import { useBookingViewModel } from '../../src/viewmodels/useBookingViewModel';
import { useSavedPlatesViewModel } from '../../src/viewmodels/useSavedPlatesViewModel';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    content: {
      padding: 16,
      paddingBottom: 32,
      gap: 14,
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 12,
    },
    centeredText: {
      fontSize: 14,
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
    heroBody: {
      padding: 16,
    },
    venueName: {
      fontSize: 22,
      fontWeight: '900',
      color: theme.colors.text,
    },
    venueAddress: {
      marginTop: 4,
      fontSize: 14,
      color: theme.colors.textMuted,
    },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 12,
    },
    sectionLabel: {
      fontSize: 15,
      fontWeight: '800',
      color: theme.colors.text,
      marginTop: 4,
    },
    zoneList: {
      gap: 10,
    },
    zoneHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    zoneName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
    },
    zoneRate: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.accent,
    },
    zoneBadges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 10,
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    stepperButton: {
      width: MIN_TOUCH_TARGET + 4,
      height: MIN_TOUCH_TARGET + 4,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primarySoft,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    stepperSymbol: {
      fontSize: 26,
      fontWeight: '700',
      color: theme.colors.accent,
    },
    hoursValue: {
      minWidth: 90,
      textAlign: 'center',
      fontSize: 20,
      fontWeight: '800',
      color: theme.colors.text,
    },
    flatNote: {
      flex: 1,
      fontSize: 12,
      color: theme.colors.textMuted,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      paddingVertical: 6,
    },
    summaryLabel: {
      fontSize: 14,
      color: theme.colors.textMuted,
    },
    summaryValue: {
      flexShrink: 1,
      textAlign: 'right',
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.text,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    totalLabel: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
    },
    totalAmount: {
      fontSize: 26,
      fontWeight: '900',
      color: theme.colors.accent,
    },
    error: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.dangerText,
    },
  });

export default function VenueDetailScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  // Deep links can carry anything: only allowlisted ids ever reach the repository.
  const venueId = validatePassDeepLinkId(params.id) ?? undefined;

  const {
    state,
    selectedZone,
    selectedZoneId,
    setSelectedZoneId,
    hours,
    startTime,
    endTime,
    selectStartDay,
    shiftStartTime,
    incrementHours,
    decrementHours,
    licensePlate,
    setLicensePlate,
    totalNio,
    validationError,
    isSubmitting,
    confirmBooking,
  } = useBookingViewModel(venueId);

  const { plates, savePlate, removePlate, canSave } = useSavedPlatesViewModel();
  const [saveForLater, setSaveForLater] = useState(true);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const handleConfirm = async () => {
    try {
      const created = await confirmBooking();
      if (!created) return;

      if (saveForLater && canSave(licensePlate)) {
        await savePlate(licensePlate);
      }

      const savedOffline = state.status === 'OFFLINE';
      Alert.alert(
        savedOffline ? es.venue.savedOfflineTitle : es.venue.confirmedTitle,
        savedOffline ? es.venue.savedOfflineBody : es.venue.confirmedBody,
        [{ text: es.venue.viewPass, onPress: () => router.replace(`/pass/${created.id}`) }],
        { cancelable: false }
      );
    } catch {
      Alert.alert(es.errors.generic);
    }
  };

  if (state.status === 'LOADING') {
    return (
      <Screen topInset>
        <ScreenHeader onBack={handleBack} title={es.venue.screenTitle} />
        <View style={styles.centered}>
          <Ionicons name="car-sport-outline" size={32} color={colors.accent} />
          <Text style={styles.centeredText}>{es.venue.loading}</Text>
        </View>
      </Screen>
    );
  }

  if (state.status === 'ERROR' || !state.data) {
    return (
      <Screen topInset>
        <ScreenHeader onBack={handleBack} title={es.venue.screenTitle} />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={36} color={colors.dangerText} />
          <Text style={styles.centeredText}>{translateMessage(state.error)}</Text>
          <Button variant="ghost" label={es.common.back} onPress={handleBack} />
        </View>
      </Screen>
    );
  }

  const venue = state.data;
  const isFlat = selectedZone?.pricingUnit === 'flat';

  return (
    <Screen topInset bottomInset>
      <ScreenHeader onBack={handleBack} title={es.venue.screenTitle} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <GlassCard padded={false}>
            <VenueImage venueId={venue.id} height={180} />
            <View style={styles.heroBody}>
              <Text style={styles.venueName}>{venue.name}</Text>
              <Text style={styles.venueAddress}>{venue.address}</Text>
              <View style={styles.badges}>
                <Badge label={es.status.category[venue.category]} tone="primary" />
                <Badge
                  label={formatDistance(venue.distanceKm)}
                  tone="neutral"
                  icon="navigate-outline"
                />
              </View>
            </View>
          </GlassCard>

          <Text style={styles.sectionLabel}>{es.venue.zones}</Text>
          <View style={styles.zoneList}>
            {venue.zones.map((zone) => {
              const isSelected = zone.id === selectedZoneId;
              const hasSpots = zone.availableSpots > 0;
              return (
                <PressableScale
                  key={zone.id}
                  onPress={() => setSelectedZoneId(zone.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${zone.name}, ${formatZoneRate(zone)}`}
                >
                  <GlassCard highlighted={isSelected}>
                    <View style={styles.zoneHeader}>
                      <Text style={styles.zoneName}>{zone.name}</Text>
                      <Text style={styles.zoneRate}>{formatZoneRate(zone)}</Text>
                    </View>
                    <View style={styles.zoneBadges}>
                      <Badge
                        label={
                          hasSpots ? es.explore.spotsAvailable(zone.availableSpots) : es.explore.full
                        }
                        tone={hasSpots ? 'success' : 'danger'}
                        icon={hasSpots ? 'checkmark-circle' : 'close-circle'}
                      />
                      {zone.isCovered ? (
                        <Badge label={es.venue.covered} tone="primary" icon="umbrella-outline" />
                      ) : null}
                    </View>
                  </GlassCard>
                </PressableScale>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>{es.venue.when}</Text>
          <GlassCard>
            <StartTimePicker value={startTime} onSelectDay={selectStartDay} onShift={shiftStartTime} />
          </GlassCard>

          <Text style={styles.sectionLabel}>{es.venue.duration}</Text>
          <GlassCard>
            <View style={styles.stepperRow}>
              <PressableScale
                onPress={decrementHours}
                style={styles.stepperButton}
                accessibilityRole="button"
                accessibilityLabel={es.venue.decrease}
              >
                <Text style={styles.stepperSymbol}>-</Text>
              </PressableScale>
              <Text style={styles.hoursValue}>{es.venue.hoursUnit(hours)}</Text>
              <PressableScale
                onPress={incrementHours}
                style={styles.stepperButton}
                accessibilityRole="button"
                accessibilityLabel={es.venue.increase}
              >
                <Text style={styles.stepperSymbol}>+</Text>
              </PressableScale>
              {isFlat ? <Text style={styles.flatNote}>{es.venue.flatNote}</Text> : null}
            </View>
          </GlassCard>

          <Text style={styles.sectionLabel}>{es.venue.plate}</Text>
          {plates.length > 0 ? (
            <PlateDropdown
              plates={plates}
              selected={licensePlate}
              onSelect={setLicensePlate}
              onRemove={removePlate}
            />
          ) : null}
          <GlassInput
            icon="car-outline"
            placeholder={es.venue.platePlaceholder}
            value={licensePlate}
            onChangeText={setLicensePlate}
            autoCapitalize="characters"
            autoCorrect={false}
            accessibilityLabel={es.venue.plate}
          />
          {canSave(licensePlate) ? (
            <Checkbox
              checked={saveForLater}
              onToggle={() => setSaveForLater((prev) => !prev)}
              label={es.plates.save}
            />
          ) : null}

          <Text style={styles.sectionLabel}>{es.venue.summary}</Text>
          <GlassCard>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{es.venue.zone}</Text>
              <Text style={styles.summaryValue}>{selectedZone?.name ?? '—'}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{es.venue.rate}</Text>
              <Text style={styles.summaryValue}>
                {selectedZone ? formatZoneRate(selectedZone) : '—'}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{es.venue.startsAt}</Text>
              <Text style={styles.summaryValue}>{formatDateTime(startTime.toISOString())}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{es.venue.endsAt}</Text>
              <Text style={styles.summaryValue}>{formatDateTime(endTime.toISOString())}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{es.venue.duration}</Text>
              <Text style={styles.summaryValue}>
                {isFlat ? es.venue.flatNote : es.venue.hoursUnit(hours)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{es.venue.total}</Text>
              <Text style={styles.totalAmount}>{formatCordobas(totalNio)}</Text>
            </View>
          </GlassCard>

          {validationError ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {translateMessage(validationError)}
            </Text>
          ) : null}

          <Button label={es.venue.confirm} onPress={handleConfirm} loading={isSubmitting} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
