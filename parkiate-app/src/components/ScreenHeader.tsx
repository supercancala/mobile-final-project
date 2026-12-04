import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { es } from '../i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useThemedStyles, useTheme } from '../theme';
import { PressableScale } from './PressableScale';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onMenu?: () => void;
  onBack?: () => void;
  backIcon?: 'chevron-back' | 'close';
  right?: ReactNode;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    iconButton: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.glassStrong,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    hamburger: {
      fontSize: 20,
      color: theme.colors.text,
      fontWeight: '600',
    },
    titles: {
      flex: 1,
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: theme.colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: theme.colors.textMuted,
      marginTop: 2,
    },
  });

export function ScreenHeader({
  title,
  subtitle,
  onMenu,
  onBack,
  backIcon = 'chevron-back',
  right,
}: ScreenHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {onBack ? (
        <PressableScale
          onPress={onBack}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={es.common.back}
        >
          <Ionicons name={backIcon} size={22} color={colors.text} />
        </PressableScale>
      ) : null}
      {onMenu ? (
        <PressableScale
          onPress={onMenu}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={es.common.openMenu}
        >
          <Text style={styles.hamburger}>☰</Text>
        </PressableScale>
      ) : null}
      <View style={styles.titles}>
        <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
