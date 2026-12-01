import { useEffect } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useAuthViewModel } from '../src/viewmodels/useAuthViewModel';
import { useConnectivityViewModel } from '../src/viewmodels/useConnectivityViewModel';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const { authState } = useAuthViewModel();
  const connectivity = useConnectivityViewModel();

  const isLoading = authState.status === 'LOADING';
  const isAuthenticated = authState.data.isAuthenticated;

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isLoading, isAuthenticated, segments, router]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Verifying secure session...</Text>
      </SafeAreaView>
    );
  }

  const isOnline = connectivity.data.isOnline;
  const pendingCount = connectivity.pendingSyncCount;

  let bannerLabel = 'Online';
  let bannerStyle = styles.bannerOnline;
  if (!isOnline && pendingCount > 0) {
    bannerLabel = `Offline Mode • Pending Sync (${pendingCount})`;
    bannerStyle = styles.bannerOffline;
  } else if (!isOnline) {
    bannerLabel = 'Offline Mode';
    bannerStyle = styles.bannerOffline;
  } else if (pendingCount > 0) {
    bannerLabel = `Pending Sync (${pendingCount})`;
    bannerStyle = styles.bannerPending;
  }

  return (
    <SafeAreaView style={styles.container}>
      {isAuthenticated && (
        <View style={[styles.statusBanner, bannerStyle]}>
          <Text style={styles.statusBannerText}>{bannerLabel}</Text>
        </View>
      )}
      <Stack>
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="venue/[id]" options={{ title: 'Reserve Parking' }} />
        <Stack.Screen name="pass/[id]" options={{ title: 'Parking Pass' }} />
        <Stack.Screen
          name="menu-modal"
          options={{ presentation: 'modal', title: 'Driver & Security' }}
        />
      </Stack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    fontSize: 14,
    color: '#333333',
  },
  statusBanner: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bannerOnline: {
    backgroundColor: '#166534',
  },
  bannerOffline: {
    backgroundColor: '#991B1B',
  },
  bannerPending: {
    backgroundColor: '#B45309',
  },
  statusBannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
