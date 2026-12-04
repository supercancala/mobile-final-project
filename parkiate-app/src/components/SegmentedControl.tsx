import { StyleSheet, Text, View } from 'react-native';
import { MIN_TOUCH_TARGET, radius, Theme, useThemedStyles } from '../theme';
import { PressableScale } from './PressableScale';

interface SegmentOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (id: T) => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.glass,
    },
    segmentWrap: {
      flex: 1,
    },
    segment: {
      minHeight: MIN_TOUCH_TARGET - 8,
      borderRadius: radius.sm + 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentActive: {
      backgroundColor: theme.colors.primary,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.textMuted,
    },
    labelActive: {
      color: theme.colors.onPrimary,
      fontWeight: '700',
    },
  });

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <PressableScale
            key={option.id}
            containerStyle={styles.segmentWrap}
            style={[styles.segment, active && styles.segmentActive]}
            onPress={() => onChange(option.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
