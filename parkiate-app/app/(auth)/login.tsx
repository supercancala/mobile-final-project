import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../src/components/Button';
import { GlassCard } from '../../src/components/GlassCard';
import { GlassInput } from '../../src/components/GlassInput';
import { ParkiateLogo } from '../../src/components/ParkiateLogo';
import { Screen } from '../../src/components/Screen';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { TermsModal } from '../../src/components/TermsModal';
import { ThemeToggle } from '../../src/components/ThemeToggle';
import { es, translateMessage } from '../../src/i18n/es';
import { MIN_TOUCH_TARGET, Theme, useTheme, useThemedStyles } from '../../src/theme';
import { useAuthViewModel } from '../../src/viewmodels/useAuthViewModel';

type AuthMode = 'signIn' | 'signUp';

const AUTH_OPTIONS: { id: AuthMode; label: string }[] = [
  { id: 'signIn', label: es.auth.signIn },
  { id: 'signUp', label: es.auth.signUp },
];

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 20,
      gap: 18,
    },
    topRow: {
      alignItems: 'flex-end',
    },
    hero: {
      alignItems: 'center',
      gap: 8,
    },
    brand: {
      fontSize: 30,
      fontWeight: '900',
      color: theme.colors.text,
      letterSpacing: 0.5,
    },
    tagline: {
      fontSize: 15,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    form: {
      gap: 12,
    },
    subtitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.textMuted,
      marginTop: 4,
    },
    hint: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: -4,
    },
    termsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: MIN_TOUCH_TARGET,
    },
    checkbox: {
      width: 28,
      height: 28,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: theme.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxChecked: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    termsText: {
      flex: 1,
      fontSize: 14,
      color: theme.colors.text,
      lineHeight: 20,
    },
    termsLink: {
      color: theme.colors.accent,
      fontWeight: '700',
      textDecorationLine: 'underline',
    },
    error: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.dangerText,
    },
    notice: {
      fontSize: 12,
      color: theme.colors.warningText,
      textAlign: 'center',
    },
  });

export default function LoginScreen() {
  const { authState, isSubmitting, login, signup, clearError } = useAuthViewModel();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);

  const isSignUp = mode === 'signUp';

  const handleModeChange = (next: AuthMode) => {
    clearError();
    setMode(next);
  };

  const handleSubmit = async () => {
    try {
      if (isSignUp) {
        await signup(name, email, password, termsAccepted);
      } else {
        await login(email, password);
      }
    } catch {
      // ViewModel already surfaces a friendly error; never leak a rejection.
    }
  };

  return (
    <Screen topInset bottomInset>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <ThemeToggle />
          </View>

          <View style={styles.hero}>
            <ParkiateLogo size={84} />
            <Text style={styles.brand}>{es.appName}</Text>
            <Text style={styles.tagline}>{es.tagline}</Text>
          </View>

          <GlassCard>
            <View style={styles.form}>
              <SegmentedControl options={AUTH_OPTIONS} value={mode} onChange={handleModeChange} />
              <Text style={styles.subtitle}>
                {isSignUp ? es.auth.subtitleSignUp : es.auth.subtitleSignIn}
              </Text>

              {isSignUp ? (
                <GlassInput
                  icon="person-outline"
                  placeholder={es.auth.name}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoComplete="name"
                  accessibilityLabel={es.auth.name}
                />
              ) : null}

              <GlassInput
                icon="mail-outline"
                placeholder={es.auth.email}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                accessibilityLabel={es.auth.email}
              />

              <GlassInput
                icon="lock-closed-outline"
                placeholder={es.auth.password}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                accessibilityLabel={es.auth.password}
              />
              {isSignUp ? <Text style={styles.hint}>{es.auth.passwordHint}</Text> : null}

              {isSignUp ? (
                <View style={styles.termsRow}>
                  <Pressable
                    onPress={() => setTermsAccepted((prev) => !prev)}
                    hitSlop={10}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: termsAccepted }}
                    accessibilityLabel={`${es.auth.acceptPrefix}${es.auth.termsLink}`}
                    style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}
                  >
                    {termsAccepted ? (
                      <Ionicons name="checkmark" size={18} color={colors.onPrimary} />
                    ) : null}
                  </Pressable>
                  <Text style={styles.termsText}>
                    {es.auth.acceptPrefix}
                    <Text style={styles.termsLink} onPress={() => setTermsVisible(true)}>
                      {es.auth.termsLink}
                    </Text>
                  </Text>
                </View>
              ) : null}

              {authState.error ? (
                <Text style={styles.error} accessibilityLiveRegion="polite">
                  {translateMessage(authState.error)}
                </Text>
              ) : null}

              <Button
                label={isSignUp ? es.auth.submitSignUp : es.auth.submitSignIn}
                onPress={handleSubmit}
                loading={isSubmitting}
              />

              {authState.status === 'OFFLINE' ? (
                <Text style={styles.notice}>{es.auth.offlineNote}</Text>
              ) : null}
            </View>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>

      <TermsModal visible={termsVisible} onClose={() => setTermsVisible(false)} />
    </Screen>
  );
}
