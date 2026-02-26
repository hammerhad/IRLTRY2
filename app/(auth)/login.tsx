import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  signInWithEmail,
  signUpWithEmail,
  resetPassword,
} from '../../services/auth';

type Mode = 'signup' | 'signin' | 'reset';

export default function Login() {
  const router = useRouter();
  const { mode: initialMode } = useLocalSearchParams<{ mode: Mode }>();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<Mode>(initialMode ?? 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || (!password && mode !== 'reset')) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(email.trim(), password);
        router.replace('/(auth)/onboarding/profile');
      } else if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
        router.replace('/(tabs)');
      } else {
        await resetPassword(email.trim());
        Alert.alert('Done', 'Check your email for a password reset link.');
        setMode('signin');
      }
    } catch (err: any) {
      const msg = getFirebaseErrorMessage(err.code);
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }

  const title =
    mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Welcome back' : 'Reset password';
  const btnLabel =
    mode === 'signup' ? 'Sign Up' : mode === 'signin' ? 'Sign In' : 'Send Reset Link';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0a0a0a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#ccc" />
        </Pressable>

        <Text style={styles.title}>{title}</Text>

        {/* Email */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#444"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        </View>

        {/* Password */}
        {mode !== 'reset' && (
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#444"
                secureTextEntry={!showPassword}
                autoComplete={mode === 'signup' ? 'new-password' : 'password'}
              />
              <Pressable
                style={styles.eyeBtn}
                onPress={() => setShowPassword((v) => !v)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#555"
                />
              </Pressable>
            </View>
          </View>
        )}

        {mode === 'signin' && (
          <Pressable onPress={() => setMode('reset')}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitBtnText}>
            {loading ? 'Loading…' : btnLabel}
          </Text>
        </Pressable>

        {/* Toggle mode */}
        <View style={styles.toggleRow}>
          {mode === 'signup' ? (
            <>
              <Text style={styles.toggleText}>Already have an account? </Text>
              <Pressable onPress={() => setMode('signin')}>
                <Text style={styles.toggleLink}>Sign In</Text>
              </Pressable>
            </>
          ) : mode === 'signin' ? (
            <>
              <Text style={styles.toggleText}>New to IRL? </Text>
              <Pressable onPress={() => setMode('signup')}>
                <Text style={styles.toggleLink}>Sign Up</Text>
              </Pressable>
            </>
          ) : (
            <Pressable onPress={() => setMode('signin')}>
              <Text style={styles.toggleLink}>Back to Sign In</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function getFirebaseErrorMessage(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use': return 'That email is already in use.';
    case 'auth/invalid-email': return 'Please enter a valid email.';
    case 'auth/wrong-password': return 'Incorrect password.';
    case 'auth/user-not-found': return 'No account with that email.';
    case 'auth/weak-password': return 'Password must be at least 6 characters.';
    case 'auth/too-many-requests': return 'Too many attempts. Try again later.';
    default: return 'Something went wrong. Please try again.';
  }
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, backgroundColor: '#0a0a0a' },
  back: { marginBottom: 24 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 32 },
  fieldContainer: { marginBottom: 20 },
  label: { color: '#888', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  eyeBtn: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' },
  forgotText: { color: '#6366f1', fontSize: 14, textAlign: 'right', marginTop: -8, marginBottom: 20 },
  submitBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', justifyContent: 'center' },
  toggleText: { color: '#555', fontSize: 14 },
  toggleLink: { color: '#6366f1', fontSize: 14, fontWeight: '600' },
});
