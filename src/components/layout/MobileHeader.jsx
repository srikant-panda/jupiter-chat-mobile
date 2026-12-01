import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Menu, SquarePen, ChevronDown, Ghost, Share2 } from "lucide-react-native";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import ModelSheet from "../modals/ModelSheet";
import ShareModal from "../modals/ShareModal";

export default function MobileHeader({ onOpenDrawer }) {
  const {
    model,
    activeChat,
    newChat,
    MODEL_METADATA,
    isSending,
    isTemporaryChat,
    toggleTemporaryChat,
  } = useChat();
  const { user, requestAuth } = useAuth();
  const { palette, triggerHaptic } = useTheme();
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const modelName =
    MODEL_METADATA[model]?.name ||
    (model === "free"
      ? "Jupiter Auto"
      : model
          .split("/")
          .pop()
          .replace(/:free$/i, "")
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()));

  const titleText = modelName;

  return (
    <>
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.bgTopbar,
            borderBottomColor: palette.borderSubtle,
          },
        ]}
      >
        <View style={styles.left}>
          <Pressable
            onPress={() => {
              triggerHaptic(10);
              onOpenDrawer();
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.iconBtn}
            accessibilityLabel="Open conversation menu"
          >
            <Menu size={22} color={palette.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.center}>
          <Pressable
            onPress={() => {
              triggerHaptic(10);
              setModelSheetOpen(true);
            }}
            style={[
              styles.modelPill,
              {
                backgroundColor: palette.bgSurfaceSolid,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <View
              style={[styles.dot, { backgroundColor: palette.accent }]}
            />
            <Text
              numberOfLines={1}
              style={[styles.pillText, { color: palette.textPrimary }]}
            >
              {titleText}
            </Text>
            <ChevronDown size={14} color={palette.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.right}>
          <Pressable
            onPress={() => {
              triggerHaptic(10);
              toggleTemporaryChat();
            }}
            style={styles.iconBtn}
            accessibilityLabel="Toggle temporary chat"
          >
            <Ghost
              size={19}
              color={isTemporaryChat ? palette.accent : palette.textPrimary}
            />
          </Pressable>

          {activeChat && !isTemporaryChat ? (
            <Pressable
              disabled={isSending}
              onPress={() => setShareOpen(true)}
              style={[styles.iconBtn, isSending && { opacity: 0.4 }]}
              accessibilityLabel="Share chat"
            >
              <Share2 size={19} color={palette.textPrimary} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              triggerHaptic(15);
              newChat();
            }}
            style={styles.iconBtn}
            accessibilityLabel="New chat"
          >
            <SquarePen size={20} color={palette.textPrimary} />
          </Pressable>

          {!user ? (
            <Pressable
              onPress={() => {
                triggerHaptic(10);
                requestAuth("login");
              }}
              style={[
                styles.loginBtn,
                { backgroundColor: palette.accent },
              ]}
              accessibilityLabel="Log in"
            >
              <Text style={[styles.loginBtnText, { color: palette.textOnAccent }]}>
                Log in
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ModelSheet
        open={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
      />

      {shareOpen && activeChat ? (
        <ShareModal
          chatId={activeChat._id}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 54,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 44,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  loginBtn: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },
  loginBtnText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  modelPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    maxWidth: 210,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  pillText: {
    fontSize: 13.5,
    fontWeight: "600",
    flexShrink: 1,
  },
});
