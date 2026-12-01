import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, Pressable, Keyboard, StyleSheet } from "react-native";
import { Plus, ArrowUp, Square, Mic, Globe } from "lucide-react-native";
import { useChat } from "../../context/ChatContext";
import { useTheme } from "../../context/ThemeContext";
import { blockDrawerSwipe, clearDrawerSwipeBlock } from "../../utils/swipeGuard";

export default function Composer() {
  const { draft, setDraft, send, stopStreaming, isSending, webSearch, toggleWebSearch } =
    useChat();
  const { palette, triggerHaptic } = useTheme();
  const [toast, setToast] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const showToast = (msg) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(msg);
    timerRef.current = setTimeout(() => setToast(""), 2000);
  };

  const hasDraft = Boolean(draft && draft.trim());

  const handleSend = () => {
    const text = (draft || "").trim();
    if (!text || isSending) return;
    triggerHaptic(20);
    Keyboard.dismiss();
    setDraft("");
    send(text);
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: palette.bgApp }]}>
      {toast ? (
        <View
          style={[
            styles.toast,
            {
              backgroundColor: palette.bgSurfaceSolid,
              borderColor: palette.borderDefault,
            },
          ]}
        >
          <Text style={{ color: palette.textPrimary, fontSize: 12 }}>{toast}</Text>
        </View>
      ) : null}

      <View
        onTouchStart={blockDrawerSwipe}
        onTouchEnd={clearDrawerSwipeBlock}
        onTouchCancel={clearDrawerSwipeBlock}
        style={[
          styles.capsule,
          {
            backgroundColor: palette.bgInput,
            borderColor: palette.borderDefault,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            triggerHaptic(10);
            showToast("Attachments coming soon");
          }}
          style={styles.iconBtn}
          accessibilityLabel="Add attachment"
        >
          <Plus size={20} color={palette.textSecondary} />
        </Pressable>

        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={isSending ? "Jupiter is thinking…" : "Ask anything…"}
          placeholderTextColor={palette.textMuted}
          multiline
          maxLength={30000}
          style={[styles.input, { color: palette.textPrimary }]}
        />

        <View style={styles.rightActions}>
          <Pressable
            onPress={() => {
              triggerHaptic(15);
              toggleWebSearch();
            }}
            style={[
              styles.iconBtn,
              webSearch && { backgroundColor: palette.accentSoft },
            ]}
            accessibilityLabel="Toggle web search"
          >
            <Globe
              size={18}
              color={webSearch ? palette.accent : palette.textSecondary}
            />
          </Pressable>

          {!hasDraft && !isSending ? (
            <Pressable
              onPress={() => {
                triggerHaptic(10);
                showToast("Voice mode coming soon");
              }}
              style={styles.iconBtn}
              accessibilityLabel="Voice input"
            >
              <Mic size={18} color={palette.textSecondary} />
            </Pressable>
          ) : null}

          {isSending ? (
            <Pressable
              onPress={() => {
                triggerHaptic(30);
                stopStreaming();
              }}
              style={[styles.sendBtn, { backgroundColor: palette.textPrimary }]}
              accessibilityLabel="Stop generating"
            >
              <Square size={12} color={palette.bgApp} fill={palette.bgApp} />
            </Pressable>
          ) : (
            <Pressable
              disabled={!hasDraft}
              onPress={handleSend}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: hasDraft
                    ? palette.accent
                    : palette.bgSurfaceElevated,
                  opacity: hasDraft ? 1 : 0.6,
                },
              ]}
              accessibilityLabel="Send message"
            >
              <ArrowUp
                size={18}
                color={hasDraft ? "#ffffff" : palette.textMuted}
              />
            </Pressable>
          )}
        </View>
      </View>

      <Text style={[styles.disclaimer, { color: palette.textMuted }]}>
        Jupiter AI may display inaccurate info.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 8,
  },
  toast: {
    alignSelf: "center",
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  capsule: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 50,
  },
  iconBtn: {
    width: 34,
    height: 36,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    paddingHorizontal: 6,
    paddingVertical: 7,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  disclaimer: {
    fontSize: 11,
    textAlign: "center",
    marginTop: 5,
  },
});
