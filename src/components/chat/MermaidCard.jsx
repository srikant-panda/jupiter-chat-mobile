import React, { useState, useMemo } from "react";
import { View, Text, Pressable, Modal, StyleSheet, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import * as Clipboard from "expo-clipboard";
import { Eye, Code2, Maximize2, X, Copy, Check, ArrowRightLeft } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../context/ThemeContext";
import { prepareMermaidSource, buildMermaidHtml } from "../../utils/mermaidHelper";
import { blockDrawerSwipe, clearDrawerSwipeBlock } from "../../utils/swipeGuard";
import CodeBlockCard from "./CodeBlockCard";

export default function MermaidCard({ code = "", blockOpen = false }) {
  const { palette, triggerHaptic } = useTheme();
  const [view, setView] = useState("diagram");
  const [direction, setDirection] = useState(null);
  const [height, setHeight] = useState(240);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isFlowchart = /^\s*(?:flowchart|graph)\b/im.test(code);
  const mode = palette.isDark ? "dark" : "light";

  const html = useMemo(() => {
    if (blockOpen || !code.trim()) return "";
    const prepared = prepareMermaidSource(code, mode, isFlowchart ? direction : null);
    return buildMermaidHtml(prepared, palette, palette.isDark);
  }, [code, mode, direction, isFlowchart, blockOpen, palette]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(code);
    triggerHaptic(15);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleDir = () => {
    triggerHaptic(10);
    setDirection((prev) => (prev === "right" ? "down" : "right"));
  };

  if (blockOpen) {
    return (
      <View style={[styles.placeholder, { borderColor: palette.borderSubtle }]}>
        <ActivityIndicator size="small" color={palette.accent} />
        <Text style={[styles.placeholderText, { color: palette.textMuted }]}>
          Generating diagram…
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.toolbar,
          {
            backgroundColor: palette.bgSurfaceSolid,
            borderColor: palette.borderDefault,
          },
        ]}
      >
        <Pressable
          onPress={() => setView("diagram")}
          style={[
            styles.toolBtn,
            view === "diagram" && { backgroundColor: palette.bgSurfaceActive },
          ]}
        >
          <Eye
            size={14}
            color={view === "diagram" ? palette.textPrimary : palette.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={() => setView("code")}
          style={[
            styles.toolBtn,
            view === "code" && { backgroundColor: palette.bgSurfaceActive },
          ]}
        >
          <Code2
            size={14}
            color={view === "code" ? palette.textPrimary : palette.textSecondary}
          />
        </Pressable>

        {isFlowchart && view === "diagram" && (
          <Pressable onPress={toggleDir} style={styles.toolBtn}>
            <ArrowRightLeft size={14} color={palette.textSecondary} />
          </Pressable>
        )}

        <Pressable onPress={() => setFullscreen(true)} style={styles.toolBtn}>
          <Maximize2 size={14} color={palette.textSecondary} />
        </Pressable>

        <Pressable onPress={handleCopy} style={styles.toolBtn}>
          {copied ? (
            <Check size={14} color={palette.success} />
          ) : (
            <Copy size={14} color={palette.textSecondary} />
          )}
        </Pressable>
      </View>

      {view === "code" ? (
        <CodeBlockCard code={code} language="mermaid" />
      ) : (
        <View
          style={[styles.webWrap, { height }]}
          onTouchStart={blockDrawerSwipe}
          onTouchEnd={clearDrawerSwipeBlock}
          onTouchCancel={clearDrawerSwipeBlock}
        >
          <WebView
            originWhitelist={["*"]}
            source={{ html }}
            style={styles.webview}
            scrollEnabled={false}
            nestedScrollEnabled={false}
            javaScriptEnabled
            backgroundColor="transparent"
            onMessage={(e) => {
              try {
                const msg = JSON.parse(e.nativeEvent.data);
                if (msg?.height) {
                  setHeight(Math.max(120, Math.ceil(Number(msg.height))));
                }
              } catch {}
            }}
          />
        </View>
      )}

      <Modal visible={fullscreen} animationType="fade" onRequestClose={() => setFullscreen(false)}>
        <SafeAreaView style={[styles.fsContainer, { backgroundColor: palette.bgApp }]}>
          <View
            style={[
              styles.fsHeader,
              { borderBottomColor: palette.borderSubtle, backgroundColor: palette.bgTopbar },
            ]}
          >
            <Text style={[styles.fsTitle, { color: palette.textPrimary }]}>Diagram</Text>
            <View style={styles.fsActions}>
              {isFlowchart && (
                <Pressable onPress={toggleDir} style={styles.toolBtn}>
                  <ArrowRightLeft size={16} color={palette.textSecondary} />
                </Pressable>
              )}
              <Pressable onPress={handleCopy} style={styles.toolBtn}>
                {copied ? (
                  <Check size={16} color={palette.success} />
                ) : (
                  <Copy size={16} color={palette.textSecondary} />
                )}
              </Pressable>
              <Pressable onPress={() => setFullscreen(false)} style={styles.toolBtn}>
                <X size={18} color={palette.textPrimary} />
              </Pressable>
            </View>
          </View>
          <WebView
            originWhitelist={["*"]}
            source={{ html }}
            style={styles.fsWebview}
            javaScriptEnabled
            backgroundColor="transparent"
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 10,
    flexShrink: 0,
  },
  toolbar: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 4,
  },
  toolBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  webWrap: {
    width: "100%",
    backgroundColor: "transparent",
    overflow: "visible",
    flexShrink: 0,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  placeholder: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 20,
    marginVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  placeholderText: {
    fontSize: 13,
  },
  fsContainer: {
    flex: 1,
  },
  fsHeader: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  fsTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  fsActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fsWebview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
