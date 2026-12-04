import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { es } from '../i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useTheme, useThemedStyles } from '../theme';
import { GlassCard } from './GlassCard';
import { PressableScale } from './PressableScale';

interface PlateDropdownProps {
  plates: string[];
  selected: string;
  onSelect: (plate: string) => void;
  onRemove: (plate: string) => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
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
    headerOpen: {
      borderColor: theme.colors.accent,
    },
    headerText: {
      flex: 1,
      fontSize: 15,
      color: theme.colors.textMuted,
    },
    headerTextSelected: {
      color: theme.colors.text,
      fontWeight: '700',
    },
    list: {
      marginTop: 8,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    rowMain: {
      flex: 1,
      minHeight: MIN_TOUCH_TARGET,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    plate: {
      flex: 1,
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 1,
      color: theme.colors.text,
    },
    trash: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    divider: {
      height: 1,
      marginHorizontal: 14,
      backgroundColor: theme.colors.border,
    },
  });

/** Expandable list of the driver's saved plates. Tap to fill the plate field. */
export function PlateDropdown({ plates, selected, onSelect, onRemove }: PlateDropdownProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const isSelectedSaved = plates.includes(selected.trim().toUpperCase());

  const confirmRemove = (plate: string) => {
    Alert.alert(es.plates.removeTitle, `${plate}\n${es.plates.removeBody}`, [
      { text: es.common.keep, style: 'cancel' },
      { text: es.plates.removeConfirm, style: 'destructive', onPress: () => onRemove(plate) },
    ]);
  };

  return (
    <View>
      <PressableScale
        onPress={() => setOpen((prev) => !prev)}
        style={[styles.header, open && styles.headerOpen]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={es.plates.pick}
      >
        <Ionicons name="bookmark-outline" size={18} color={colors.accent} />
        <Text style={[styles.headerText, isSelectedSaved && styles.headerTextSelected]}>
          {isSelectedSaved ? selected : es.plates.pick}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </PressableScale>

      {open ? (
        <GlassCard padded={false} style={styles.list} borderRadius={radius.md}>
          {plates.map((plate, index) => (
            <View key={plate}>
              {index > 0 ? <View style={styles.divider} /> : null}
              <View style={styles.row}>
                <PressableScale
                  containerStyle={styles.rowMain}
                  style={styles.rowMain}
                  onPress={() => {
                    onSelect(plate);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={plate}
                >
                  <Ionicons name="car-outline" size={18} color={colors.accent} />
                  <Text style={styles.plate}>{plate}</Text>
                  {plate === selected ? (
                    <Ionicons name="checkmark-circle" size={18} color={colors.successText} />
                  ) : null}
                </PressableScale>
                <PressableScale
                  onPress={() => confirmRemove(plate)}
                  style={styles.trash}
                  accessibilityRole="button"
                  accessibilityLabel={`${es.plates.removeLabel} ${plate}`}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.dangerText} />
                </PressableScale>
              </View>
            </View>
          ))}
        </GlassCard>
      ) : null}
    </View>
  );
}
