import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Theme, useThemedStyles } from '../theme';
import { GlassCard } from './GlassCard';

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 14,
    },
    lineTitle: {
      height: 18,
      width: '60%',
      borderRadius: 9,
      backgroundColor: theme.colors.primarySoft,
    },
    lineAddress: {
      marginTop: 10,
      height: 12,
      width: '80%',
      borderRadius: 6,
      backgroundColor: theme.colors.primarySoft,
    },
    footer: {
      marginTop: 18,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    chipLeft: {
      height: 16,
      width: '35%',
      borderRadius: 8,
      backgroundColor: theme.colors.primarySoft,
    },
    chipRight: {
      height: 24,
      width: 88,
      borderRadius: 12,
      backgroundColor: theme.colors.primarySoft,
    },
  });

/** Pulsing glass placeholder shown while venues are LOADING. */
export function VenueCardSkeleton() {
  const styles = useThemedStyles(createStyles);
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulse]);

  return (
    <Animated.View style={[styles.wrap, { opacity: pulse }]}>
      <GlassCard>
        <View style={styles.lineTitle} />
        <View style={styles.lineAddress} />
        <View style={styles.footer}>
          <View style={styles.chipLeft} />
          <View style={styles.chipRight} />
        </View>
      </GlassCard>
    </Animated.View>
  );
}
