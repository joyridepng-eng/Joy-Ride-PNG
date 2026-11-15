import { useDriverAuth } from "@/contexts/driver-auth-context";
import { DriverAuthenticationError } from "@/services/driver-auth";
import { router } from "expo-router";
import {
  formatPngDriverPhone,
  normalizePngDriverPhone,
} from "@/services/png-driver-phone";
import { Image } from "expo-image";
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

export default function DriverLoginScreen() {
  const { signIn } = useDriverAuth();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<
    "phone" | "password" | null
  >(null);

  async function handleSignIn(): Promise<void> {
    if (!phone.trim() || !password) {
      setErrorMessage("Enter your phone number and password.");
      return;
    }

    const loginPhone = normalizePngDriverPhone(phone);
    if (!loginPhone) {
      setErrorMessage("Enter your 8-digit mobile number after +675.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signIn(loginPhone, password);

      router.replace("/");
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof DriverAuthenticationError
          ? error.message
          : "Could not sign in to your Driver account.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardView}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View pointerEvents="none" style={styles.watermarkLayer}>
        <Image
          contentFit="contain"
          source={require("../assets/images/joyride-watermark.png")}
          style={styles.watermarkImage}
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <Image
              accessibilityLabel="Joy Ride company logo"
              contentFit="contain"
              source={require("../assets/images/company-logo.png")}
              style={styles.logoImage}
            />
          </View>
          <Text style={styles.title}>Driver Sign In</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Phone number</Text>

            <View
              style={[
                styles.inputWrapper,
                focusedField === "phone" && styles.inputWrapperFocused,
              ]}
            >
              <View style={styles.countryCodeContainer}>
                <Text style={styles.countryCode}>+675</Text>
              </View>
              <TextInput
                accessibilityLabel="Driver mobile number, Papua New Guinea country code +675"
                autoCapitalize="none"
                autoComplete="tel"
                keyboardType="phone-pad"
                onChangeText={(value) => setPhone(formatPngDriverPhone(value))}
                onFocus={() => setFocusedField("phone")}
                onBlur={() => setFocusedField(null)}
                placeholder="7000 0000"
                placeholderTextColor="#9ca3af"
                style={styles.textInput}
                value={phone}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Password</Text>

            <View
              style={[
                styles.inputWrapper,
                focusedField === "password" && styles.inputWrapperFocused,
              ]}
            >
              <TextInput
                accessibilityLabel="Driver password"
                autoCapitalize="none"
                autoComplete="password"
                onChangeText={setPassword}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
                placeholder="Your Driver password"
                placeholderTextColor="#9ca3af"
                secureTextEntry
                style={styles.textInput}
                value={password}
              />
            </View>
          </View>

          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={() => {
              void handleSignIn();
            }}
            style={({ hovered, pressed }) => [
              styles.primaryButton,
              hovered && styles.primaryButtonHovered,
              pressed && styles.primaryButtonPressed,
              isSubmitting && styles.disabledButton,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>Sign In</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  watermarkLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  watermarkImage: {
    width: "100%",
    height: "55%",
    opacity: 0.22,
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    paddingHorizontal: 32,
    paddingVertical: 40,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    boxShadow:
      "0px 10px 25px -5px rgba(0, 0, 0, 0.05), 0px 8px 10px -6px rgba(0, 0, 0, 0.05)",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoImage: {
    width: 112,
    height: 112,
  },
  title: {
    color: "#1f2937",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 32,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    color: "#1f2937",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    backgroundColor: "#ffffff",
    borderColor: "#d1d5db",
    borderWidth: 1,
    borderRadius: 8,
    overflow: "hidden",
  },
  inputWrapperFocused: {
    borderColor: "#10b981",
    boxShadow: "0px 0px 0px 3px rgba(16, 185, 129, 0.15)",
  },
  countryCodeContainer: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: "#f9fafb",
    borderRightColor: "#d1d5db",
    borderRightWidth: 1,
  },
  countryCode: {
    color: "#6b7280",
    fontSize: 14,
    fontWeight: "500",
  },
  textInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    fontSize: 14,
    color: "#1f2937",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  error: {
    color: "#b42318",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#10b981",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 52,
    marginTop: 8,
    paddingHorizontal: 14,
  },
  primaryButtonHovered: {
    backgroundColor: "#059669",
  },
  primaryButtonPressed: {
    backgroundColor: "#047857",
  },
  disabledButton: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
