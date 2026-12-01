import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { ChatProvider } from "./src/context/ChatContext";
import BrandGlyph from "./src/components/common/BrandGlyph";
import ChatScreen from "./src/screens/ChatScreen";

function InitialLoadingSplash({ palette }) {
  const pulse = useRef(new Animated.Value(0.82)).current;
  const barTranslate = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    const logoAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.82, duration: 900, useNativeDriver: true }),
      ])
    );
    const barAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(barTranslate, { toValue: 140, duration: 1100, useNativeDriver: true }),
        Animated.timing(barTranslate, { toValue: -80, duration: 0, useNativeDriver: true }),
      ])
    );
    logoAnim.start();
    barAnim.start();
    return () => {
      logoAnim.stop();
      barAnim.stop();
    };
  }, [pulse, barTranslate]);

  return (
    <View style={[styles.splash, { backgroundColor: palette.bgApp }]}>
      <Animated.View style={{ opacity: pulse }}>
        <BrandGlyph
          size={80}
          color={palette.textPrimary}
          detailColor={palette.bgApp}
        />
      </Animated.View>
      <View style={[styles.track, { backgroundColor: palette.bgSurfaceSolid }]}>
        <Animated.View
          style={[
            styles.bar,
            {
              backgroundColor: palette.textMuted,
              transform: [{ translateX: barTranslate }],
            },
          ]}
        />
      </View>
    </View>
  );
}

function AppShell() {
  const { palette } = useTheme();
  const { loading } = useAuth();
  return (
    <>
      <StatusBar style={palette.isDark ? "light" : "dark"} />
      {loading ? <InitialLoadingSplash palette={palette} /> : <ChatScreen />}
    </>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 36,
  },
  track: {
    width: 180,
    height: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  bar: {
    width: 72,
    height: 4,
    borderRadius: 999,
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ChatProvider>
            <AppShell />
          </ChatProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
