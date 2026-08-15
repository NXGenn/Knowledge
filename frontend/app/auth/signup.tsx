import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/lib/auth-context";
import { colors, radius, spacing } from "@/src/theme/tokens";

export default function SignupScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError("Full name, email and password are required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await signUp({ full_name: fullName, email, password, phone });
      router.replace("/(tabs)");
    } catch (e: any) {
      const msg = e?.message ?? "Sign up failed";
      // Email-confirmation flow: guide the user to their inbox, then to sign in.
      if (/confirm/i.test(msg)) {
        setError("✓ Account created! Please confirm your email, then sign in.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Pressable
            testID="signup-back-button"
            onPress={() => router.back()}
            style={styles.back}
            hitSlop={12}
          >
            <Feather name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>

          <Text style={styles.title} testID="signup-title">Create your account</Text>
          <Text style={styles.subtitle}>Join the batch and unlock every resource.</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              testID="signup-name-input"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Priya Sharma"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="signup-email-input"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Phone (optional)</Text>
            <TextInput
              testID="signup-phone-input"
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98xxxxxx"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              testID="signup-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={styles.input}
            />
          </View>

          {error && (
            <Text style={styles.error} testID="signup-error-text">
              {error}
            </Text>
          )}

          <Pressable
            testID="signup-submit-button"
            onPress={onSubmit}
            disabled={loading}
            style={({ pressed }) => [
              styles.cta,
              (pressed || loading) && { opacity: 0.85 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={colors.onBrandPrimary} />
            ) : (
              <Text style={styles.ctaText}>Create account</Text>
            )}
          </Pressable>

          <Pressable
            testID="go-to-login-link"
            onPress={() => router.replace("/auth/login")}
            style={styles.footerLink}
          >
            <Text style={styles.footerText}>
              Already have an account? <Text style={styles.footerLinkStrong}>Sign in</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  container: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing["2xl"] },
  back: { width: 40, height: 40, alignItems: "flex-start", justifyContent: "center", marginBottom: spacing.lg },
  title: { fontSize: 28, fontWeight: "500", color: colors.onSurface, marginBottom: spacing.sm },
  subtitle: { fontSize: 15, color: colors.muted, marginBottom: spacing["2xl"] },
  field: { marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: "500", color: colors.onSurfaceSecondary, marginBottom: spacing.sm },
  input: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.onSurface,
  },
  error: { color: colors.error, fontSize: 13, marginBottom: spacing.md },
  cta: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  ctaText: { color: colors.onBrandPrimary, fontSize: 16, fontWeight: "500" },
  footerLink: { alignItems: "center", marginTop: spacing.xl },
  footerText: { color: colors.muted, fontSize: 14 },
  footerLinkStrong: { color: colors.brand, fontWeight: "500" },
});
