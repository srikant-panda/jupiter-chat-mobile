import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { THEMES, ACCENTS, FONT_SIZES, resolvePalette } from "../theme/tokens";

const ThemeContext = createContext(null);

const KEYS = {
  THEME: "jupiter-chat.theme",
  ACCENT: "jupiter-chat.accent",
  FONT_SIZE: "jupiter-chat.fontSize",
  CODE_HL: "jupiter-chat.codeHighlighting",
  HAPTICS: "jupiter-chat.haptics",
  STREAM_ANIM: "jupiter-chat.streamAnim",
};

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState("dark");
  const [accent, setAccent] = useState("blue");
  const [fontSize, setFontSize] = useState(16);
  const [codeHighlighting, setCodeHighlighting] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [streamAnimation, setStreamAnimation] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [t, a, fs, ch, hp, sa] = await Promise.all([
          AsyncStorage.getItem(KEYS.THEME),
          AsyncStorage.getItem(KEYS.ACCENT),
          AsyncStorage.getItem(KEYS.FONT_SIZE),
          AsyncStorage.getItem(KEYS.CODE_HL),
          AsyncStorage.getItem(KEYS.HAPTICS),
          AsyncStorage.getItem(KEYS.STREAM_ANIM),
        ]);
        if (t) setTheme(t);
        if (a) setAccent(a);
        const parsedFs = Number(fs);
        if ([14, 16, 18, 20].includes(parsedFs)) setFontSize(parsedFs);
        if (ch !== null) setCodeHighlighting(ch === "true");
        if (hp !== null) setHapticsEnabled(hp === "true");
        if (sa !== null) setStreamAnimation(sa === "true");
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.THEME, theme).catch(() => {});
  }, [theme]);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.ACCENT, accent).catch(() => {});
  }, [accent]);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.FONT_SIZE, String(fontSize)).catch(() => {});
  }, [fontSize]);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.CODE_HL, String(codeHighlighting)).catch(() => {});
  }, [codeHighlighting]);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.HAPTICS, String(hapticsEnabled)).catch(() => {});
  }, [hapticsEnabled]);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.STREAM_ANIM, String(streamAnimation)).catch(() => {});
  }, [streamAnimation]);

  const resolvedTheme =
    theme === "system" ? (systemScheme === "light" ? "light" : "dark") : theme;

  const palette = useMemo(
    () => resolvePalette(resolvedTheme, accent),
    [resolvedTheme, accent]
  );

  const triggerHaptic = useCallback(
    (intensity = 10) => {
      if (!hapticsEnabled) return;
      try {
        if (intensity >= 25) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      } catch {}
    },
    [hapticsEnabled]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        accent,
        setAccent,
        fontSize,
        setFontSize,
        codeHighlighting,
        setCodeHighlighting,
        hapticsEnabled,
        setHapticsEnabled,
        streamAnimation,
        setStreamAnimation,
        triggerHaptic,
        palette,
        THEMES,
        ACCENTS,
        FONT_SIZES,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
