import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Keyboard,
  StyleSheet,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  Copy,
  Check,
  Pencil,
  Sparkles,
  Brain,
  ChevronDown,
} from "lucide-react-native";
import BrandGlyph from "../common/BrandGlyph";
import MarkdownRenderer from "./MarkdownRenderer";
import { TypingDots } from "./ChatSkeleton";
import { useChat } from "../../context/ChatContext";
import { useTheme } from "../../context/ThemeContext";

function ReasoningBlock({ reasoning, streaming, hasContent }) {
  const { palette } = useTheme();
  const [userToggled, setUserToggled] = useState(null);
  const expanded =
    userToggled !== null ? userToggled : Boolean(streaming && !hasContent);

  if (!reasoning) return null;

  return (
    <View
      style={[
        styles.reasoningBox,
        {
          backgroundColor: palette.bgSurface,
          borderColor: palette.borderSubtle,
        },
      ]}
    >
      <Pressable
        onPress={() => setUserToggled(!expanded)}
        style={styles.reasoningHeader}
      >
        <View style={styles.reasoningLabelRow}>
          <Brain size={14} color={palette.accent} />
          <Text style={[styles.reasoningLabel, { color: palette.textSecondary }]}>
            {streaming && !hasContent ? "Thinking..." : "Thought process"}
          </Text>
        </View>
        <ChevronDown
          size={14}
          color={palette.textMuted}
          style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}
        />
      </Pressable>
      {expanded && (
        <Text
          selectable
          style={[
            styles.reasoningBody,
            { color: palette.textMuted, borderTopColor: palette.borderSubtle },
          ]}
        >
          {reasoning}
        </Text>
      )}
    </View>
  );
}

export default function MessageItem({ message }) {
  const { isSending, editUserMessage } = useChat();
  const { palette, fontSize, triggerHaptic } = useTheme();
  const isUser = message.role === "user";

  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content || "");

  const handleCopy = async () => {
    await Clipboard.setStringAsync(message.content || "");
    triggerHaptic(15);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed || isSending) return;
    Keyboard.dismiss();
    setEditing(false);
    editUserMessage(message._id, trimmed);
  };

  const timeString = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  if (isUser) {
    return (
      <View style={styles.userRow}>
        <View style={styles.userGroup}>
          {editing ? (
            <View
              style={[
                styles.editBox,
                {
                  backgroundColor: palette.bgSurfaceSolid,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <TextInput
                value={editDraft}
                onChangeText={setEditDraft}
                multiline
                autoFocus
                style={[styles.editInput, { color: palette.textPrimary, fontSize }]}
              />
              <View style={styles.editActions}>
                <Pressable
                  onPress={() => setEditing(false)}
                  style={[styles.editBtn, { backgroundColor: palette.bgSurfaceHover }]}
                >
                  <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleSaveEdit}
                  style={[styles.editBtn, { backgroundColor: palette.accent }]}
                >
                  <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "600" }}>
                    Save & Send
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <View
                style={[
                  styles.userBubble,
                  {
                    backgroundColor: palette.bubbleUser,
                    borderColor: palette.bubbleUserBorder,
                  },
                ]}
              >
                <Text
                  selectable
                  style={{
                    color: palette.bubbleUserText,
                    fontSize,
                    lineHeight: Math.round(fontSize * 1.45),
                  }}
                >
                  {message.content}
                </Text>
              </View>

              <View style={styles.userActions}>
                {!isSending && (
                  <Pressable
                    onPress={() => {
                      setEditDraft(message.content || "");
                      setEditing(true);
                    }}
                    style={styles.actionBtn}
                  >
                    <Pencil size={12} color={palette.textMuted} />
                    <Text style={[styles.actionText, { color: palette.textMuted }]}>
                      Edit
                    </Text>
                  </Pressable>
                )}
                <Pressable onPress={handleCopy} style={styles.actionBtn}>
                  {copied ? (
                    <Check size={12} color={palette.success} />
                  ) : (
                    <Copy size={12} color={palette.textMuted} />
                  )}
                  <Text
                    style={[
                      styles.actionText,
                      { color: copied ? palette.success : palette.textMuted },
                    ]}
                  >
                    {copied ? "Copied" : "Copy"}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.assistantRow}>
      <View style={styles.assistantHeader}>
        <View
          style={[
            styles.avatarBadge,
            { backgroundColor: palette.bgSurfaceElevated, borderColor: palette.borderSubtle },
          ]}
        >
          <BrandGlyph
            size={16}
            color={palette.textPrimary}
            detailColor={palette.bgApp}
          />
        </View>
        <Text style={[styles.assistantName, { color: palette.textPrimary }]}>
          Jupiter
        </Text>
        {timeString ? (
          <Text style={[styles.timeText, { color: palette.textMuted }]}>
            {timeString}
          </Text>
        ) : null}
      </View>

      {message.reasoning ? (
        <ReasoningBlock
          reasoning={message.reasoning}
          streaming={message.streaming}
          hasContent={Boolean(message.content)}
        />
      ) : null}

      <View style={styles.assistantBody}>
        {!message.content && message.streaming ? (
          <TypingDots />
        ) : (
          <MarkdownRenderer
            content={message.content || ""}
            streaming={Boolean(message.streaming)}
          />
        )}
      </View>

      {message.content && !message.streaming ? (
        <View style={styles.assistantActions}>
          <Pressable onPress={handleCopy} style={styles.actionBtn}>
            {copied ? (
              <Check size={13} color={palette.success} />
            ) : (
              <Copy size={13} color={palette.textMuted} />
            )}
            <Text
              style={[
                styles.actionText,
                { color: copied ? palette.success : palette.textMuted },
              ]}
            >
              {copied ? "Copied" : "Copy"}
            </Text>
          </Pressable>

          {message?.usage?.totalTokens > 0 && (
            <View
              style={[
                styles.tokenPill,
                { backgroundColor: palette.bgSurfaceSolid, borderColor: palette.borderSubtle },
              ]}
            >
              <Sparkles size={11} color={palette.accent} />
              <Text style={{ color: palette.textMuted, fontSize: 11 }}>
                {message.usage.totalTokens} tokens
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    alignItems: "flex-end",
    marginBottom: 16,
  },
  userGroup: {
    maxWidth: "85%",
    alignItems: "flex-end",
  },
  userBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    borderWidth: 1,
  },
  userActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
    paddingRight: 4,
  },
  editBox: {
    width: 280,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
  },
  editInput: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  editActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 8,
  },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  assistantRow: {
    marginBottom: 20,
  },
  assistantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  avatarBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  assistantName: {
    fontSize: 14,
    fontWeight: "600",
  },
  timeText: {
    fontSize: 11,
  },
  assistantBody: {
    paddingLeft: 2,
  },
  streamingWait: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  assistantActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
  },
  actionText: {
    fontSize: 12,
  },
  tokenPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  reasoningBox: {
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    overflow: "hidden",
  },
  reasoningHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  reasoningLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reasoningLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  reasoningBody: {
    fontSize: 12.5,
    lineHeight: 18,
    padding: 10,
    borderTopWidth: 1,
  },
});
