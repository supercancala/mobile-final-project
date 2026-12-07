import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale } from './PressableScale';
import { es, formatDayMonth, formatTime, formatWeekday } from '../i18n/es';
import { MIN_TOUCH_TARGET, radius, Theme, useTheme, useThemedStyles } from '../theme';
import { getDayOptions, isSameDay } from '../utils/startTime';

interface StartTimePickerProps {
  value: Date;
  onSelectDay: (day: Date) => void;
  onShift: (slots: number) => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    days: {
      gap: 8,
      paddingVertical: 2,
    },
    day: {
      minWidth: 64,
      minHeight: 64,
      paddingHorizontal: 10,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.glass,
    },
    dayActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    dayTop: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.textMuted,
      textTransform: 'capitalize',
    },
    dayBottom: {
      fontSize: 15,
      fontWeight: '800',
      color: theme.colors.text,
      marginTop: 2,
    },
    dayTextActive: {
      color: theme.colors.onPrimary,
    },
    timeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginTop: 14,
    },
    stepperButton: {
      width: MIN_TOUCH_TARGET + 4,
      height: MIN_TOUCH_TARGET + 4,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primarySoft,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    timeValue: {
      flex: 1,
      textAlign: 'center',
      fontSize: 24,
      fontWeight: '800',
      color: theme.colors.text,
    },
  });

/** Pure presentation: day chips plus a 15-minute time stepper. All rules live in the ViewModel. */
export function StartTimePicker({ value, onSelectDay, onShift }: StartTimePickerProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const days = getDayOptions();

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.days}
        keyboardShouldPersistTaps="handled"
      >
        {days.map((day, index) => {
          const active = isSameDay(day, value);
          const top = index === 0 ? es.venue.today : index === 1 ? es.venue.tomorrow : formatWeekday(day);
          return (
            <PressableScale
              key={day.toISOString()}
              onPress={() => onSelectDay(day)}
              style={[styles.day, active && styles.dayActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${top} ${formatDayMonth(day)}`}
            >
              <Text style={[styles.dayTop, active && styles.dayTextActive]}>{top}</Text>
              <Text style={[styles.dayBottom, active && styles.dayTextActive]}>{formatDayMonth(day)}</Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={styles.timeRow}>
        <PressableScale
          onPress={() => onShift(-1)}
          style={styles.stepperButton}
          accessibilityRole="button"
          accessibilityLabel={es.venue.earlier}
        >
          <Ionicons name="remove" size={24} color={theme.colors.accent} />
        </PressableScale>
        <Text style={styles.timeValue} accessibilityLiveRegion="polite">
          {formatTime(value)}
        </Text>
        <PressableScale
          onPress={() => onShift(1)}
          style={styles.stepperButton}
          accessibilityRole="button"
          accessibilityLabel={es.venue.later}
        >
          <Ionicons name="add" size={24} color={theme.colors.accent} />
        </PressableScale>
      </View>
    </View>
  );
}
