import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MIN_TOUCH_TARGET, Theme, useTheme, useThemedStyles } from '../theme';
import { PressableScale } from './PressableScale';

interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: MIN_TOUCH_TARGET,
    },
    box: {
      width: 26,
      height: 26,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxChecked: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    label: {
      flex: 1,
      fontSize: 14,
      color: theme.colors.text,
    },
  });

export function Checkbox({ checked, onToggle, label }: CheckboxProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onToggle}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </PressableScale>
  );
}
