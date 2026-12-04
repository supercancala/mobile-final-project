import { useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { GlassCard } from '../../src/components/GlassCard';
import { PerforatedDivider } from '../../src/components/PerforatedDivider';
import { Screen } from '../../src/components/Screen';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { es, formatCordobas, formatDateTime, translateMessage } from '../../src/i18n/es';
import { radius, Theme, useTheme, useThemedStyles } from '../../src/theme';
import { validatePassDeepLinkId } from '../../src/utils/deepLinkGuard';
import { usePassViewModel } from '../../src/viewmodels/usePassViewModel';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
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
    head: {
      padding: 20,
      gap: 4,
    },
    headRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    venue: {
      flex: 1,
      fontSize: 20,
      fontWeight: '900',
      color: theme.colors.text,
    },
    zone: {
      fontSize: 14,
      color: theme.colors.textMuted,
    },
    qrSection: {
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 20,
      gap: 12,
    },
    qrBox: {
      padding: 16,
      borderRadius: radius.lg,
      backgroundColor: theme.colors.paper,
    },
    scanHint: {
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    plateBadge: {
      paddingHorizontal: 22,
      paddingVertical: 8,
      borderRadius: radius.sm,
      borderWidth: 2,
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.primarySoft,
    },
    plateText: {
      fontSize: 24,
      fontWeight: '900',
      letterSpacing: 2,
      color: theme.colors.text,
    },
    details: {
      padding: 20,
      paddingTop: 8,
      gap: 8,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    detailLabel: {
      fontSize: 14,
      color: theme.colors.textMuted,
    },
    detailValue: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
    },
    security: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    securityText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.successText,
    },
  });

export default function PassScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const validatedId = validatePassDeepLinkId(params.id);

  useEffect(() => {
    if (!validatedId) {
      router.replace('/(tabs)');
    }
  }, [validatedId, router]);

  const { state, cancelPass } = usePassViewModel(validatedId);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const confirmCancel = () => {
    Alert.alert(es.reservations.cancelTitle, es.reservations.cancelBody, [
      { text: es.common.keep, style: 'cancel' },
      {
        text: es.reservations.cancelConfirm,
        style: 'destructive',
        onPress: () => {
          cancelPass().catch(() => {
            Alert.alert(es.reservations.cancelFailed);
          });
        },
      },
    ]);
  };

  if (!validatedId) {
    return null;
  }

  if (state.status === 'LOADING') {
    return (
      <Screen topInset>
        <ScreenHeader onBack={handleBack} title={es.pass.title} />
        <View style={styles.centered}>
          <Ionicons name="lock-closed-outline" size={32} color={colors.accent} />
          <Text style={styles.centeredText}>{es.pass.loading}</Text>
        </View>
      </Screen>
    );
  }

  if (state.status === 'ERROR' || !state.data) {
    return (
      <Screen topInset>
        <ScreenHeader onBack={handleBack} title={es.pass.title} />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={36} color={colors.dangerText} />
          <Text style={styles.centeredText}>
            {state.error ? translateMessage(state.error) : es.pass.notFound}
          </Text>
          <Button
            variant="ghost"
            label={es.pass.backToExplore}
            onPress={() => router.replace('/(tabs)')}
          />
        </View>
      </Screen>
    );
  }

  const reservation = state.data;
  const synced = reservation.syncStatus === 'SYNCED';
  const statusTone =
    reservation.status === 'ACTIVE' ? 'success' : reservation.status === 'CANCELLED' ? 'danger' : 'neutral';

  return (
    <Screen topInset bottomInset>
      <ScreenHeader onBack={handleBack} title={es.pass.title} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassCard padded={false} borderRadius={28}>
          <View style={styles.head}>
            <View style={styles.headRow}>
              <Text style={styles.venue}>{reservation.venueName}</Text>
              <Badge label={es.status.reservation[reservation.status]} tone={statusTone} />
            </View>
            <Text style={styles.zone}>{reservation.zoneName}</Text>
          </View>

          <PerforatedDivider />

          <View style={styles.qrSection}>
            <View style={styles.qrBox}>
              <QRCode value={reservation.qrToken} size={188} backgroundColor="#FFFFFF" color="#141124" />
            </View>
            <Text style={styles.scanHint}>{es.pass.scanHint}</Text>
            <View style={styles.plateBadge}>
              <Text style={styles.plateText}>{reservation.licensePlate}</Text>
            </View>
          </View>

          <PerforatedDivider />

          <View style={styles.details}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{es.pass.start}</Text>
              <Text style={styles.detailValue}>{formatDateTime(reservation.startTime)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{es.pass.duration}</Text>
              <Text style={styles.detailValue}>{es.venue.hoursUnit(reservation.hours)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{es.pass.total}</Text>
              <Text style={styles.detailValue}>{formatCordobas(reservation.totalNio)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{es.pass.sync}</Text>
              <Badge
                label={es.status.sync[reservation.syncStatus]}
                tone={synced ? 'success' : 'warning'}
                icon={synced ? 'cloud-done-outline' : 'time-outline'}
              />
            </View>
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.security}>
            <Ionicons name="shield-checkmark" size={26} color={colors.successText} />
            <Text style={styles.securityText}>{es.pass.security}</Text>
          </View>
        </GlassCard>

        {reservation.status === 'ACTIVE' ? (
          <Button variant="danger" label={es.pass.cancel} onPress={confirmCancel} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
