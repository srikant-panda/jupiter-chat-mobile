import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Copy, Check, Code2 } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { blockDrawerSwipe, clearDrawerSwipeBlock } from "../../utils/swipeGuard";

export default function CodeBlockCard({ code, language = "text" }) {
  const { palette, triggerHaptic } = useTheme();
  const [copied, setCopied] = useState(false);

  const cleanLang = (language || "text").toLowerCase().replace(/^language-/, "");

  const handleCopy = async () => {
    await Clipboard.setStringAsync(code || "");
    triggerHaptic(15);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.codeBg,
          borderColor: palette.codeBorder,
        },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.codeHeaderBg,
            borderBottomColor: palette.codeBorder,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Code2 size={14} color={palette.textMuted} />
          <Text style={[styles.langText, { color: palette.textSecondary }]}>
            {cleanLang}
          </Text>
        </View>
        <Pressable onPress={handleCopy} style={styles.copyBtn}>
          {copied ? (
            <Check size={14} color={palette.success} />
          ) : (
            <Copy size={14} color={palette.textSecondary} />
          )}
          <Text
            style={[
              styles.copyText,
              { color: copied ? palette.success : palette.textSecondary },
            ]}
          >
            {copied ? "Copied" : "Copy"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onTouchStart={blockDrawerSwipe}
        onTouchEnd={clearDrawerSwipeBlock}
        onTouchCancel={clearDrawerSwipeBlock}
      >
        <Text selectable style={[styles.codeText, { color: palette.textPrimary }]}>
          {(code || "").trimEnd()}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  langText: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  copyText: {
    fontSize: 12,
    fontWeight: "500",
  },
  codeText: {
    fontFamily: "monospace",
    fontSize: 13,
    lineHeight: 20,
    padding: 12,
  },
});
