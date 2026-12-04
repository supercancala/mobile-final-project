import { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MIN_TOUCH_TARGET, radius, Theme, useThemedStyles, useTheme } from '../theme';

interface GlassInputProps extends TextInputProps {
  icon?: keyof typeof Ionicons.glyphMap;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.glassStrong,
    },
    wrapFocused: {
      borderColor: theme.colors.accent,
    },
    input: {
      flex: 1,
      minHeight: MIN_TOUCH_TARGET,
      fontSize: 15,
      color: theme.colors.text,
      paddingVertical: 10,
    },
  });

export function GlassInput({ icon, style, onFocus, onBlur, ...rest }: GlassInputProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrap, focused && styles.wrapFocused]}>
      {icon ? (
        <Ionicons name={icon} size={18} color={focused ? colors.accent : colors.textMuted} />
      ) : null}
      <TextInput
        {...rest}
        style={[styles.input, style]}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.accent}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
      />
    </View>
  );
}
