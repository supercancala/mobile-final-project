import { StyleSheet } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { FloatingTabBar } from '../../src/components/FloatingTabBar';
import { es } from '../../src/i18n/es';
import { Theme, useThemedStyles } from '../../src/theme';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    scene: {
      backgroundColor: theme.colors.canvas,
    },
  });

export default function TabsLayout() {
  const styles = useThemedStyles(createStyles);

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: styles.scene,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: es.tabs.explore,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: es.tabs.map,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
      <Tabs.Screen
        name="reservations"
        options={{
          title: es.tabs.reservations,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="qr-code-outline" size={size} color={typeof color === 'string' ? color : undefined} />
          ),
        }}
      />
    </Tabs>
  );
}
