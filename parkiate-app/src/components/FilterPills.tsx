import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { radius, Theme, useThemedStyles } from '../theme';

interface PillOption<T extends string> {
  id: T;
  label: string;
}

interface FilterPillsProps<T extends string> {
  options: PillOption<T>[];
  activeId: T;
  onSelect: (id: T) => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: 16,
      gap: 8,
      paddingVertical: 4,
    },
    pill: {
      minHeight: 44,
      paddingHorizontal: 16,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.glass,
    },
    pillActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.text,
    },
    labelActive: {
      color: theme.colors.onPrimary,
      fontWeight: '700',
    },
  });

export function FilterPills<T extends string>({ options, activeId, onSelect }: FilterPillsProps<T>) {
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((option) => {
        const active = option.id === activeId;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            hitSlop={{ top: 2, bottom: 2 }}
            style={[styles.pill, active && styles.pillActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
