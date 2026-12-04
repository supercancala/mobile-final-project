import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { es } from '../i18n/es';
import { Theme, useThemedStyles } from '../theme';
import { Button } from './Button';
import { GlassCard } from './GlassCard';

interface TermsModalProps {
  visible: boolean;
  onClose: () => void;
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: theme.colors.overlay,
      justifyContent: 'flex-end',
    },
    sheetBody: {
      maxHeight: '86%',
    },
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: theme.colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: theme.colors.textMuted,
      marginTop: 2,
      marginBottom: 12,
    },
    scroll: {
      flexGrow: 0,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.colors.accent,
      marginTop: 10,
    },
    sectionBody: {
      fontSize: 14,
      lineHeight: 21,
      color: theme.colors.text,
      marginTop: 4,
    },
    footer: {
      marginTop: 16,
    },
  });

/** Bottom-sheet summary of the Parkiate terms (platform intermediary, no bailment). */
export function TermsModal({ visible, onClose }: TermsModalProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={styles.backdrop}>
        <View style={[styles.sheetBody, { paddingBottom: insets.bottom + 8, paddingHorizontal: 8 }]}>
          <GlassCard borderRadius={28}>
            <Text style={styles.title} accessibilityRole="header">
              {es.terms.title}
            </Text>
            <Text style={styles.subtitle}>{es.terms.updated}</Text>
            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
              {es.terms.sections.map((section) => (
                <View key={section.title}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={styles.sectionBody}>{section.body}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={styles.footer}>
              <Button label={es.common.accept} onPress={onClose} />
            </View>
          </GlassCard>
        </View>
      </View>
    </Modal>
  );
}
