import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';

export default function TabsLayout() {
  const router = useRouter();

  const renderMenuButton = () => (
    <Pressable
      onPress={() => router.push('/menu-modal')}
      style={styles.menuButton}
      accessibilityLabel="Open driver and security menu"
    >
      <Text style={styles.menuButtonText}>☰</Text>
    </Pressable>
  );

  return (
    <Tabs
      screenOptions={{
        headerLeft: renderMenuButton,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="search"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="map-outline"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="reservations"
        options={{
          title: 'My Reservations',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="qr-code-outline"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  menuButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  menuButtonText: {
    fontSize: 20,
    fontWeight: '600',
  },
});
