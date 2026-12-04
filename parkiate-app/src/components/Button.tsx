import { ActivityIndicator, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, Theme, useThemedStyles, useTheme } from '../theme';
import { PressableScale } from './PressableScale';

type ButtonVariant = 'primary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    base: {
      minHeight: 52,
      borderRadius: radius.md,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    primary: {
      backgroundColor: theme.colors.primary,
      shadowColor: theme.colors.primary,
      shadowOpacity: 0.45,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    ghost: {
      backgroundColor: theme.colors.primarySoft,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    danger: {
      backgroundColor: theme.colors.dangerSoft,
      borderWidth: 1,
      borderColor: theme.colors.danger,
    },
    disabled: {
      opacity: 0.55,
    },
    labelPrimary: {
      color: theme.colors.onPrimary,
      fontSize: 16,
      fontWeight: '700',
    },
    labelGhost: {
      color: theme.colors.accent,
      fontSize: 15,
      fontWeight: '700',
    },
    labelDanger: {
      color: theme.colors.dangerText,
      fontSize: 15,
      fontWeight: '700',
    },
  });

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const labelStyle =
    variant === 'primary'
      ? styles.labelPrimary
      : variant === 'ghost'
        ? styles.labelGhost
        : styles.labelDanger;
  const iconColor =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'ghost'
        ? colors.accent
        : colors.dangerText;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[styles.base, styles[variant], isDisabled && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={iconColor} /> : null}
          <Text style={labelStyle}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}
