import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, Theme, useThemedStyles, useTheme } from '../theme';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'primary' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: keyof typeof Ionicons.glyphMap;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.pill,
    },
    success: { backgroundColor: theme.colors.successSoft },
    warning: { backgroundColor: theme.colors.warningSoft },
    danger: { backgroundColor: theme.colors.dangerSoft },
    primary: { backgroundColor: theme.colors.primarySoft },
    neutral: { backgroundColor: theme.colors.primarySoft },
    text: { fontSize: 12, fontWeight: '700' },
    textSuccess: { color: theme.colors.successText },
    textWarning: { color: theme.colors.warningText },
    textDanger: { color: theme.colors.dangerText },
    textPrimary: { color: theme.colors.accent },
    textNeutral: { color: theme.colors.textMuted },
  });

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  const textStyle = {
    success: styles.textSuccess,
    warning: styles.textWarning,
    danger: styles.textDanger,
    primary: styles.textPrimary,
    neutral: styles.textNeutral,
  }[tone];
  const iconColor = {
    success: colors.successText,
    warning: colors.warningText,
    danger: colors.dangerText,
    primary: colors.accent,
    neutral: colors.textMuted,
  }[tone];

  return (
    <View style={[styles.base, styles[tone]]}>
      {icon ? <Ionicons name={icon} size={12} color={iconColor} /> : null}
      <Text style={[styles.text, textStyle]}>{label}</Text>
    </View>
  );
}
