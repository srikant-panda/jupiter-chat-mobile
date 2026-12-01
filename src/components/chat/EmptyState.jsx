import React from "react";
import { View, Text, StyleSheet } from "react-native";
import BrandGlyph from "../common/BrandGlyph";
import { useChat } from "../../context/ChatContext";
import { useTheme } from "../../context/ThemeContext";

export default function EmptyState() {
  const { isTemporaryChat } = useChat();
  const { palette } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <View
          style={[
            styles.glyphRing,
            {
              backgroundColor: palette.accentSoft,
              borderColor: palette.borderDefault,
            },
          ]}
        >
          <BrandGlyph
            size={42}
            color={palette.accent}
            detailColor={palette.bgApp}
          />
        </View>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {isTemporaryChat ? "Temporary chat" : "What can I help with?"}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {isTemporaryChat
            ? "Messages stay in memory only and disappear when you leave or reload."
            : "Ask questions, brainstorm ideas, write code, or visualize concepts with Jupiter AI."}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  hero: {
    alignItems: "center",
    maxWidth: 360,
  },
  glyphRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 310,
  },
});
