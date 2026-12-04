import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../src/components/Button';
import { GlassCard } from '../src/components/GlassCard';
import { Screen } from '../src/components/Screen';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { SegmentedControl } from '../src/components/SegmentedControl';
import { es } from '../src/i18n/es';
import { EncryptedAuditSnapshot } from '../src/models';
import { radius, Theme, ThemeMode, useTheme, useThemedStyles } from '../src/theme';
import { useAuthViewModel } from '../src/viewmodels/useAuthViewModel';
import { useReservationsViewModel } from '../src/viewmodels/useReservationsViewModel';

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'light', label: es.theme.light },
  { id: 'dark', label: es.theme.dark },
];

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      padding: 16,
      paddingBottom: 32,
      gap: 14,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
      marginBottom: 10,
    },
    cardSubtitle: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: -6,
      marginBottom: 10,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primary,
    },
    avatarText: {
      fontSize: 24,
      fontWeight: '900',
      color: theme.colors.onPrimary,
    },
    profileTexts: {
      flex: 1,
    },
    profileName: {
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.text,
    },
    profileEmail: {
      fontSize: 13,
      color: theme.colors.textMuted,
      marginTop: 2,
    },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      minHeight: 56,
    },
    switchTexts: {
      flex: 1,
    },
    switchLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.text,
    },
    switchHint: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: 2,
    },
    statusLine: {
      fontSize: 13,
      color: theme.colors.textMuted,
      marginVertical: 10,
    },
    statusStrong: {
      fontWeight: '800',
      color: theme.colors.text,
    },
    flags: {
      fontSize: 12,
      color: theme.colors.textMuted,
      lineHeight: 18,
      marginBottom: 10,
    },
    split: {
      gap: 10,
    },
    panel: {
      borderRadius: radius.md,
      padding: 12,
      gap: 6,
      borderWidth: 1,
    },
    panelCipher: {
      backgroundColor: theme.colors.warningSoft,
      borderColor: theme.colors.warning,
    },
    panelPlain: {
      backgroundColor: theme.colors.successSoft,
      borderColor: theme.colors.success,
    },
    panelTitleCipher: {
      fontSize: 12,
      fontWeight: '800',
      color: theme.colors.warningText,
    },
    panelTitlePlain: {
      fontSize: 12,
      fontWeight: '800',
      color: theme.colors.successText,
    },
    mono: {
      fontSize: 11,
      fontFamily: 'monospace',
      color: theme.colors.text,
    },
    muted: {
      fontSize: 12,
      color: theme.colors.textMuted,
    },
  });

export default function MenuModalScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { mode, setMode, colors } = useTheme();
  const { authState, logout, isSubmitting } = useAuthViewModel();
  const {
    allReservations,
    pendingSyncCount,
    isOffline,
    forceOffline,
    toggleSimulateOffline,
    triggerManualSync,
    getEncryptedAuditSnapshot,
    isSyncing,
  } = useReservationsViewModel();

  const [auditSnapshot, setAuditSnapshot] = useState<EncryptedAuditSnapshot | null>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      setAuditSnapshot(await getEncryptedAuditSnapshot());
    } catch {
      setAuditSnapshot(null);
    }
  }, [getEncryptedAuditSnapshot]);

  useEffect(() => {
    let active = true;
    getEncryptedAuditSnapshot()
      .then((snap) => {
        if (active) setAuditSnapshot(snap);
      })
      .catch(() => {
        if (active) setAuditSnapshot(null);
      });
    return () => {
      active = false;
    };
  }, [getEncryptedAuditSnapshot, allReservations.length, pendingSyncCount]);

  const handleForceSync = async () => {
    try {
      await triggerManualSync();
      await loadSnapshot();
    } catch {
      // Sync failures are reflected by the connectivity banner.
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Session state is re-verified by the root layout.
    }
  };

  const handleClose = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const user = authState.data.user;
  const initial = (user?.name?.trim().charAt(0) || 'P').toUpperCase();
  const yesNo = (value: boolean) => (value ? es.menu.yes : es.menu.no);

  return (
    <Screen>
      <ScreenHeader onBack={handleClose} backIcon="close" title={es.menu.title} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GlassCard>
          <Text style={styles.cardTitle}>{es.menu.profile}</Text>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <View style={styles.profileTexts}>
              <Text style={styles.profileName}>{user?.name ?? es.menu.unknown}</Text>
              <Text style={styles.profileEmail}>{user?.email ?? es.menu.unknown}</Text>
            </View>
          </View>
        </GlassCard>

        <GlassCard>
          <Text style={styles.cardTitle}>{es.theme.appearance}</Text>
          <SegmentedControl options={THEME_OPTIONS} value={mode} onChange={setMode} />
        </GlassCard>

        <GlassCard>
          <Text style={styles.cardTitle}>{es.menu.network}</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchTexts}>
              <Text style={styles.switchLabel}>{es.menu.simulateOffline}</Text>
              <Text style={styles.switchHint}>{es.menu.simulateHint}</Text>
            </View>
            <Switch
              value={forceOffline}
              onValueChange={toggleSimulateOffline}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.paper}
              accessibilityLabel={es.menu.simulateOffline}
            />
          </View>
          <Text style={styles.statusLine}>
            {es.menu.linkStatus}:{' '}
            <Text style={styles.statusStrong}>
              {isOffline ? es.menu.linkOffline : es.menu.linkOnline}
            </Text>
            {'  •  '}
            {es.menu.queue}: <Text style={styles.statusStrong}>{pendingSyncCount}</Text>
          </Text>
          <Button
            variant="ghost"
            icon="sync"
            label={isSyncing ? es.menu.syncing : es.menu.syncNow}
            onPress={handleForceSync}
            loading={isSyncing}
          />
        </GlassCard>

        <GlassCard>
          <Text style={styles.cardTitle}>{es.menu.security}</Text>
          <Text style={styles.cardSubtitle}>{es.menu.securitySubtitle}</Text>
          {auditSnapshot ? (
            <View>
              <Text style={styles.flags}>
                {es.menu.keystore}: {yesNo(auditSnapshot.keystoreAvailable)} • {es.menu.jwt}:{' '}
                {yesNo(auditSnapshot.hasJwtToken)} • {es.menu.aesKey}:{' '}
                {yesNo(auditSnapshot.hasAesKey)}
                {'\n'}
                {es.menu.cipher}: {auditSnapshot.aesAlgorithm}
              </Text>

              <View style={styles.split}>
                <View style={[styles.panel, styles.panelCipher]}>
                  <Text style={styles.panelTitleCipher}>
                    {es.menu.rawDb} ({auditSnapshot.rawReservations.length})
                  </Text>
                  {auditSnapshot.rawReservations.length === 0 ? (
                    <Text style={styles.muted}>{es.menu.noRecords}</Text>
                  ) : (
                    auditSnapshot.rawReservations.slice(0, 3).map((raw) => (
                      <View key={`raw-${raw.id}`}>
                        <Text style={styles.mono} numberOfLines={1}>
                          {es.menu.plateDb}: {raw.rawLicensePlate}
                        </Text>
                        <Text style={styles.mono} numberOfLines={1}>
                          {es.menu.qrDb}: {raw.rawQrToken}
                        </Text>
                      </View>
                    ))
                  )}
                </View>

                <View style={[styles.panel, styles.panelPlain]}>
                  <Text style={styles.panelTitlePlain}>
                    {es.menu.decrypted} ({allReservations.length})
                  </Text>
                  {allReservations.length === 0 ? (
                    <Text style={styles.muted}>{es.menu.noRecords}</Text>
                  ) : (
                    allReservations.slice(0, 3).map((dec) => (
                      <View key={`dec-${dec.id}`}>
                        <Text style={styles.mono}>
                          {es.menu.plateDb}: {dec.licensePlate} • {es.status.reservation[dec.status]} (
                          {es.status.sync[dec.syncStatus]})
                        </Text>
                        <Text style={styles.mono} numberOfLines={1}>
                          {es.menu.qrDb}: {dec.qrToken}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
            </View>
          ) : (
            <Text style={styles.muted}>{es.menu.auditLoading}</Text>
          )}
        </GlassCard>

        <Button
          variant="danger"
          icon="log-out-outline"
          label={es.menu.logout}
          onPress={handleLogout}
          loading={isSubmitting}
        />
      </ScrollView>
    </Screen>
  );
}
