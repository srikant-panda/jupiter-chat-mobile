import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
} from "react-native";
import { X, Mail, Lock, User as UserIcon, AlertCircle } from "lucide-react-native";
import { GoogleIcon } from "../common/BrandGlyph";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

export default function AuthSheet() {
  const {
    authSheetOpen,
    authSheetMode,
    setAuthSheetMode,
    closeAuthModal,
    login,
    signup,
    startGoogleLogin,
  } = useAuth();
  const { palette, triggerHaptic } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState("18");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isLogin = authSheetMode === "login";

  const handleSubmit = async () => {
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Please fill in both email and password.");
      return;
    }

    if (!isLogin) {
      if (!name.trim() || name.trim().length < 2) {
        setError("Name must be at least 2 characters long.");
        return;
      }
      const numAge = parseInt(age, 10);
      if (isNaN(numAge) || numAge < 1 || numAge > 120) {
        setError("Please enter a valid age between 1 and 120.");
        return;
      }
    }

    triggerHaptic(15);
    setLoading(true);
    try {
      if (isLogin) {
        await login(email.trim(), password);
      } else {
        await signup(name.trim(), email.trim(), password, parseInt(age, 10));
      }
    } catch (err) {
      setError(
        err.payload?.errors?.map((x) => x.message).join(" ") ||
          err.payload?.message ||
          err.message ||
          "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={authSheetOpen}
      transparent
      animationType="slide"
      onRequestClose={closeAuthModal}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={closeAuthModal} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bgSheet,
              borderTopColor: palette.borderDefault,
            },
          ]}
        >
          <View style={styles.handleBar}>
            <View
              style={[styles.handle, { backgroundColor: palette.borderStrong }]}
            />
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {isLogin ? "Welcome Back" : "Create Account"}
              </Text>
              <Pressable onPress={closeAuthModal} style={styles.closeBtn}>
                <X size={20} color={palette.textSecondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.tabs,
                { backgroundColor: palette.bgSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic(10);
                  setError("");
                  setAuthSheetMode("login");
                }}
                style={[
                  styles.tab,
                  isLogin && { backgroundColor: palette.bgSurfaceElevated },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: isLogin ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic(10);
                  setError("");
                  setAuthSheetMode("signup");
                }}
                style={[
                  styles.tab,
                  !isLogin && { backgroundColor: palette.bgSurfaceElevated },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: !isLogin ? palette.textPrimary : palette.textSecondary },
                  ]}
                >
                  Sign Up
                </Text>
              </Pressable>
            </View>

            {error ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: palette.dangerSoft },
                ]}
              >
                <AlertCircle size={15} color={palette.danger} />
                <Text style={[styles.errorText, { color: palette.danger }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            {!isLogin ? (
              <>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.bgInput,
                      borderColor: palette.borderDefault,
                    },
                  ]}
                >
                  <UserIcon size={17} color={palette.textMuted} />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Your Full Name"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.textPrimary }]}
                  />
                </View>

                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.bgInput,
                      borderColor: palette.borderDefault,
                    },
                  ]}
                >
                  <Text style={[styles.agePrefix, { color: palette.textMuted }]}>
                    Age
                  </Text>
                  <TextInput
                    value={age}
                    onChangeText={setAge}
                    placeholder="18"
                    placeholderTextColor={palette.textMuted}
                    keyboardType="number-pad"
                    style={[styles.input, { color: palette.textPrimary }]}
                  />
                </View>
              </>
            ) : null}

            <View
              style={[
                styles.inputWrap,
                {
                  backgroundColor: palette.bgInput,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <Mail size={17} color={palette.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[styles.input, { color: palette.textPrimary }]}
              />
            </View>

            <View
              style={[
                styles.inputWrap,
                {
                  backgroundColor: palette.bgInput,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <Lock size={17} color={palette.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={palette.textMuted}
                secureTextEntry
                style={[styles.input, { color: palette.textPrimary }]}
              />
            </View>

            <Pressable
              disabled={loading}
              onPress={handleSubmit}
              style={[styles.submitBtn, { backgroundColor: palette.accent }]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitText}>
                  {isLogin ? "Sign In to Jupiter" : "Create Account"}
                </Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View
                style={[styles.dividerLine, { backgroundColor: palette.borderSubtle }]}
              />
              <Text style={[styles.dividerText, { color: palette.textMuted }]}>
                OR
              </Text>
              <View
                style={[styles.dividerLine, { backgroundColor: palette.borderSubtle }]}
              />
            </View>

            <Pressable
              onPress={async () => {
                triggerHaptic(15);
                setError("");
                try {
                  await startGoogleLogin();
                } catch (err) {
                  setError(err.message || "Google sign-in failed.");
                }
              }}
              style={[
                styles.googleBtn,
                {
                  backgroundColor: palette.bgSurfaceSolid,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <GoogleIcon size={18} />
              <Text style={[styles.googleText, { color: palette.textPrimary }]}>
                Continue with Google
              </Text>
            </Pressable>

            <Text style={[styles.terms, { color: palette.textMuted }]}>
              By continuing, you agree to Jupiter AI&apos;s Terms of Service and Privacy Policy.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  scrim: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
    maxHeight: "88%",
  },
  handleBar: {
    alignItems: "center",
    paddingVertical: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
  closeBtn: {
    padding: 4,
  },
  tabs: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
  },
  agePrefix: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    flex: 1,
    fontSize: 14.5,
  },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: "600",
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
  },
  googleText: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  terms: {
    fontSize: 11.5,
    textAlign: "center",
    marginTop: 14,
  },
});
