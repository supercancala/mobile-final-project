import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ChromeContext } from '../src/components/ChromeContext';
import { OfflineStrip } from '../src/components/OfflineStrip';
import { Screen } from '../src/components/Screen';
import { es } from '../src/i18n/es';
import { Theme, useTheme, useThemedStyles } from '../src/theme';
import { getConnectivityStrip } from '../src/utils/connectivityStrip';
import { useAuthViewModel } from '../src/viewmodels/useAuthViewModel';
import { useConnectivityViewModel } from '../src/viewmodels/useConnectivityViewModel';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.canvas,
    },
    stack: {
      flex: 1,
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textMuted,
    },
  });

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { authState } = useAuthViewModel();
  const connectivity = useConnectivityViewModel();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const isLoading = authState.status === 'LOADING';
  const isAuthenticated = authState.data.isAuthenticated;

  const strip = isAuthenticated
    ? getConnectivityStrip(connectivity.data.isOnline, connectivity.pendingSyncCount)
    : null;
  const chrome = useMemo(() => ({ bottomConsumed: strip !== null }), [strip]);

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
      <Screen topInset bottomInset>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>{es.loadingSession}</Text>
        </View>
        <StatusBar style="dark" />
      </Screen>
    );
  }

  return (
    <ChromeContext.Provider value={chrome}>
      <View style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.stack}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.canvas },
              animation: 'fade_from_bottom',
            }}
          >
            <Stack.Screen name="(auth)/login" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="venue/[id]" />
            <Stack.Screen name="pass/[id]" />
            <Stack.Screen name="menu-modal" options={{ presentation: 'modal' }} />
          </Stack>
        </View>
        {strip ? <OfflineStrip content={strip} /> : null}
      </View>
    </ChromeContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <RootNavigator />
    </SafeAreaProvider>
  );
}
