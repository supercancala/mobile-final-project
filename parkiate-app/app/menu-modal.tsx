import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { EncryptedAuditSnapshot } from '../src/models';
import { useAuthViewModel } from '../src/viewmodels/useAuthViewModel';
import { useReservationsViewModel } from '../src/viewmodels/useReservationsViewModel';

export default function MenuModalScreen() {
  const { authState, logout } = useAuthViewModel();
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

  const [auditSnapshot, setAuditSnapshot] =
    useState<EncryptedAuditSnapshot | null>(null);

  const loadSnapshot = useCallback(async () => {
    const snap = await getEncryptedAuditSnapshot();
    setAuditSnapshot(snap);
  }, [getEncryptedAuditSnapshot]);

  useEffect(() => {
    let active = true;
    void getEncryptedAuditSnapshot().then((snap) => {
      if (active) {
        setAuditSnapshot(snap);
      }
    });
    return () => {
      active = false;
    };
  }, [getEncryptedAuditSnapshot, allReservations.length, pendingSyncCount]);

  const handleForceSync = async () => {
    await triggerManualSync();
    await loadSnapshot();
  };

  const user = authState.data.user;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Driver Profile</Text>
        <Text style={styles.rowText}>Name: {user?.name ?? 'Unknown'}</Text>
        <Text style={styles.rowText}>Email: {user?.email ?? 'Unknown'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Network & Sync Controls</Text>
        <View style={styles.switchRow}>
          <Text style={styles.rowText}>Simulate Network Drop</Text>
          <Switch value={forceOffline} onValueChange={toggleSimulateOffline} />
        </View>
        <Text style={styles.metaText}>
          Effective Link: {isOffline ? 'OFFLINE' : 'ONLINE'} • Pending Queue:{' '}
          {pendingSyncCount}
        </Text>

        <Pressable
          style={[styles.primaryButton, isSyncing && styles.buttonDisabled]}
          onPress={handleForceSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Force Sync Now</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Security & SQLite Audit (Encrypted vs Decrypted)
        </Text>
        {auditSnapshot ? (
          <View style={styles.auditBox}>
            <Text style={styles.metaText}>
              Keystore Available: {String(auditSnapshot.keystoreAvailable)} |
              JWT Stored: {String(auditSnapshot.hasJwtToken)} | AES Key:{' '}
              {String(auditSnapshot.hasAesKey)}
            </Text>
            <Text style={styles.metaText}>
              Cipher: {auditSnapshot.aesAlgorithm}
            </Text>

            <Text style={styles.subHeading}>
              Raw SQLite Ciphertext ({auditSnapshot.rawReservations.length})
            </Text>
            {auditSnapshot.rawReservations.slice(0, 3).map((raw) => (
              <View key={`raw-${raw.id}`} style={styles.auditRow}>
                <Text style={styles.monoText} numberOfLines={1}>
                  Plate (DB): {raw.rawLicensePlate}
                </Text>
                <Text style={styles.monoText} numberOfLines={1}>
                  QR (DB): {raw.rawQrToken}
                </Text>
              </View>
            ))}

            <Text style={styles.subHeading}>
              Decrypted ViewModel State ({allReservations.length})
            </Text>
            {allReservations.slice(0, 3).map((dec) => (
              <View key={`dec-${dec.id}`} style={styles.auditRow}>
                <Text style={styles.monoText}>
                  Plate (VM): {dec.licensePlate} | Status: {dec.status} (
                  {dec.syncStatus})
                </Text>
                <Text style={styles.monoText} numberOfLines={1}>
                  QR (VM): {dec.qrToken}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.metaText}>Loading DB audit snapshot...</Text>
        )}
      </View>

      <Pressable style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    backgroundColor: '#FFFFFF',
  },
  section: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    padding: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowText: {
    fontSize: 14,
    color: '#111827',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#4B5563',
  },
  primaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  auditBox: {
    gap: 6,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
    color: '#1F2937',
  },
  auditRow: {
    backgroundColor: '#F9FAFB',
    padding: 6,
    borderRadius: 4,
    gap: 2,
  },
  monoText: {
    fontSize: 11,
    color: '#111827',
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#DC2626',
    fontWeight: '700',
  },
});
