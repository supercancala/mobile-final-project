import { StyleSheet, View } from 'react-native';
import { Theme, useThemedStyles } from '../theme';

const NOTCH = 22;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      height: NOTCH,
      justifyContent: 'center',
    },
    line: {
      marginHorizontal: NOTCH,
      borderTopWidth: 2,
      borderStyle: 'dashed',
      borderColor: theme.colors.border,
    },
    notchLeft: {
      position: 'absolute',
      left: -NOTCH / 2,
      width: NOTCH,
      height: NOTCH,
      borderRadius: NOTCH / 2,
      backgroundColor: theme.colors.canvas,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    notchRight: {
      position: 'absolute',
      right: -NOTCH / 2,
      width: NOTCH,
      height: NOTCH,
      borderRadius: NOTCH / 2,
      backgroundColor: theme.colors.canvas,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
  });

/** Ticket perforation: dashed line with half-moon cut-outs on both edges. */
export function PerforatedDivider() {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.wrap}>
      <View style={styles.line} />
      <View style={styles.notchLeft} />
      <View style={styles.notchRight} />
    </View>
  );
}
