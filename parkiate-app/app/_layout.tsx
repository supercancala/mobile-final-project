import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConnectivityBanner } from '../src/components/ConnectivityBanner';
import { Screen } from '../src/components/Screen';
import { es } from '../src/i18n/es';
import { Theme, ThemeProvider, useTheme, useThemedStyles } from '../src/theme';
import { useAuthViewModel } from '../src/viewmodels/useAuthViewModel';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.canvas,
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
  const { isDark, colors } = useTheme();
  const styles = useThemedStyles(createStyles);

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
      <Screen topInset bottomInset>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>{es.loadingSession}</Text>
        </View>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </Screen>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isAuthenticated ? <ConnectivityBanner /> : null}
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
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
