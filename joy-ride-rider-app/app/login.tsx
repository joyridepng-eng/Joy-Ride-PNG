import { RiderAuthenticationError } from "@/services/rider-auth";
import { useRiderAuth } from "@/contexts/rider-auth-context";
import { router } from "expo-router";
import type { Href } from "expo-router";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import {
  formatPngRiderPhone,
  normalizePngRiderPhone,
} from "@/services/png-rider-phone";
import {
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function RiderLoginScreen() {
  const { signIn } = useRiderAuth();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<
    "phone" | "password" | null
  >(null);
  const signInButtonProgress = useRef(new Animated.Value(0)).current;
  const signInButtonHovered = useRef(false);
  const signInButtonBackground = signInButtonProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["#dc2626", "#b91c1c"],
  });

  function animateSignInButton(toValue: number): void {
    Animated.timing(signInButtonProgress, {
      toValue,
      duration: 160,
      useNativeDriver: false,
    }).start();
  }

  async function handleSignIn(): Promise<void> {
    if (!phone.trim() || !password) {
      setErrorMessage("Enter your phone number and password.");
      return;
    }

    const internationalPhone = normalizePngRiderPhone(phone);
    if (!internationalPhone) {
      setErrorMessage("Enter your 8-digit mobile number after +675.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signIn(internationalPhone, password);

      router.replace("/");
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof RiderAuthenticationError
          ? error.message
          : "Could not sign in to your Rider account.",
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
        <View style={styles.header}>
          <Image
            accessibilityLabel="Joy Ride company logo"
            contentFit="contain"
            source={require("../assets/images/company-logo.png")}
            style={styles.logoImage}
          />
          <Text style={styles.title}>Rider Sign In</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Phone number</Text>

          <View
            style={[
              styles.phoneRow,
              focusedField === "phone" && styles.inputFocused,
            ]}
          >
            <View style={styles.countryCodeContainer}>
              <Text style={styles.countryCode}>+675</Text>
            </View>
            <TextInput
              accessibilityLabel="Rider mobile number, Papua New Guinea country code +675"
              autoCapitalize="none"
              autoComplete="tel"
              keyboardType="phone-pad"
              onChangeText={(value) => setPhone(formatPngRiderPhone(value))}
              onFocus={() => setFocusedField("phone")}
              onBlur={() => setFocusedField(null)}
              placeholder="7000 0000"
              placeholderTextColor="#94a3b8"
              style={styles.phoneInput}
              value={phone}
            />
          </View>

          <Text style={styles.label}>Password</Text>

          <TextInput
            accessibilityLabel="Rider password"
            autoCapitalize="none"
            autoComplete="password"
            onChangeText={setPassword}
            onFocus={() => setFocusedField("password")}
            onBlur={() => setFocusedField(null)}
            placeholder="Your password"
            placeholderTextColor="#94a3b8"
            secureTextEntry
            style={[
              styles.input,
              focusedField === "password" && styles.inputFocused,
            ]}
            value={password}
          />

          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onHoverIn={() => {
              signInButtonHovered.current = true;
              animateSignInButton(1);
            }}
            onHoverOut={() => {
              signInButtonHovered.current = false;
              animateSignInButton(0);
            }}
            onPressIn={() => animateSignInButton(1)}
            onPressOut={() =>
              animateSignInButton(signInButtonHovered.current ? 1 : 0)
            }
            onPress={() => {
              void handleSignIn();
            }}
            style={[styles.primaryButton, isSubmitting && styles.disabledButton]}
          >
            <Animated.View
              style={[
                styles.primaryButtonFill,
                { backgroundColor: signInButtonBackground },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryButtonText}>Sign In</Text>
              )}
            </Animated.View>
          </Pressable>

          <TouchableOpacity
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={() => {
              router.push("/register" as Href);
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Create Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    backgroundColor: "#f8fafc",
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
    paddingVertical: 36,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoImage: {
    width: 128,
    height: 128,
    marginBottom: 16,
  },
  title: {
    color: "#1e293b",
    fontSize: 25,
    fontWeight: "800",
    marginBottom: 8,
  },
  subtitle: {
    color: "#64748b",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderColor: "#e2e8f0",
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    boxShadow: "0px 12px 24px rgba(15, 23, 42, 0.10)",
  },
  label: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 7,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#cbd5e1",
    borderWidth: 1,
    borderRadius: 14,
    marginBottom: 16,
    minHeight: 58,
    backgroundColor: "#ffffff",
  },
  countryCodeContainer: {
    alignItems: "center",
    alignSelf: "stretch",
    justifyContent: "center",
    backgroundColor: "#f1f5f9",
    borderRightColor: "#cbd5e1",
    borderRightWidth: 1,
    borderTopLeftRadius: 13,
    borderBottomLeftRadius: 13,
    paddingHorizontal: 14,
  },
  countryCode: {
    color: "#334155",
    fontSize: 16,
    fontWeight: "700",
  },
  phoneInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 58,
    fontSize: 16,
    color: "#0f172a",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: "#cbd5e1",
    borderRadius: 14,
    borderWidth: 1,
    color: "#0f172a",
    fontSize: 16,
    marginBottom: 16,
    minHeight: 58,
    paddingHorizontal: 16,
  },
  inputFocused: {
    borderColor: "#dc2626",
    boxShadow: "0px 0px 0px 3px rgba(220, 38, 38, 0.18)",
  },
  error: {
    color: "#b42318",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  primaryButton: {
    borderRadius: 14,
    minHeight: 56,
    overflow: "hidden",
  },
  primaryButtonFill: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    width: "100%",
  },
  disabledButton: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: "#fecaca",
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 12,
    minHeight: 52,
  },
  secondaryButtonText: {
    color: "#b91c1c",
    fontSize: 15,
    fontWeight: "800",
  },
  footer: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 18,
    textAlign: "center",
  },
});
