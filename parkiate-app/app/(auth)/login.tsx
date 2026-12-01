import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuthViewModel } from '../../src/viewmodels/useAuthViewModel';

export default function LoginScreen() {
  const { authState, isSubmitting, login, signup, clearError } = useAuthViewModel();

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const handleToggleMode = () => {
    clearError();
    setIsSignUp((prev) => !prev);
  };

  const handleSubmit = async () => {
    if (isSignUp) {
      await signup(name, email, password, termsAccepted);
    } else {
      await login(email, password);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Parkiate Managua</Text>
      <Text style={styles.subtitle}>
        {isSignUp ? 'Create Driver Account' : 'Sign In'}
      </Text>

      {isSignUp && (
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {isSignUp && (
        <View style={styles.termsRow}>
          <Switch value={termsAccepted} onValueChange={setTermsAccepted} />
          <Text style={styles.termsText}>
            I accept the Parkiate Terms & Conditions
          </Text>
        </View>
      )}

      {authState.error ? (
        <Text style={styles.errorText}>{authState.error}</Text>
      ) : null}

      <Pressable
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {isSignUp ? 'Sign Up' : 'Log In'}
          </Text>
        )}
      </Pressable>

      <Pressable style={styles.linkButton} onPress={handleToggleMode}>
        <Text style={styles.linkText}>
          {isSignUp
            ? 'Already have an account? Log In'
            : 'Need an account? Sign Up'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  termsText: {
    flex: 1,
    fontSize: 13,
    color: '#333333',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
  },
  button: {
    backgroundColor: '#111827',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  linkButton: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  linkText: {
    color: '#1D4ED8',
    fontSize: 14,
  },
});
