import React, { useMemo, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Animated,
  PanResponder,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Plus,
  Search,
  X,
  MessageSquare,
  Trash2,
  Settings,
  LogIn,
  Sparkles,
} from "lucide-react-native";
import Avatar from "../common/Avatar";
import BrandGlyph from "../common/BrandGlyph";
import { DrawerSkeleton } from "../chat/ChatSkeleton";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

export default function MobileDrawer({
  visible,
  drawerWidth = 320,
  slideAnim,
  onOpen,
  onClose,
  onOpenSettings,
}) {
  const { user, requestAuth } = useAuth();
  const {
    chats,
    activeChatId,
    selectChat,
    newChat,
    searchQuery,
    setSearchQuery,
    setDeleteTarget,
    loadingChats,
    isTemporaryChat,
    setIsTemporaryChat,
  } = useChat();
  const { palette, triggerHaptic } = useTheme();

  const drawerWidthRef = useRef(drawerWidth);
  drawerWidthRef.current = drawerWidth;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const closePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return (
          gestureState.dx < -10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4
        );
      },
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          gestureState.dx < -10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4
        );
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        slideAnim.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const w = drawerWidthRef.current;
        const nextX = Math.min(0, Math.max(-w, gestureState.dx));
        slideAnim.setValue(nextX);
      },
      onPanResponderRelease: (_, gestureState) => {
        const threshold = Math.min(120, drawerWidthRef.current * 0.28);
        if (gestureState.dx <= -threshold || gestureState.vx < -0.35) {
          triggerHaptic(10);
          onCloseRef.current?.();
        } else {
          onOpenRef.current?.();
        }
      },
      onPanResponderTerminate: () => {
        onOpenRef.current?.();
      },
    })
  ).current;

  const handleSelectChat = (id) => {
    triggerHaptic(10);
    if (isTemporaryChat && setIsTemporaryChat) {
      setIsTemporaryChat(false);
    }
    selectChat(id);
    onClose();
  };

  const handleNewChat = () => {
    triggerHaptic(15);
    newChat();
    onClose();
  };

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const q = searchQuery.toLowerCase();
    return chats.filter((c) =>
      (c.topic || "Conversation").toLowerCase().includes(q)
    );
  }, [chats, searchQuery]);

  const groupedChats = useMemo(() => {
    const now = new Date();
    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const yesterday = today - 86400000;
    const sevenDaysAgo = today - 86400000 * 7;
    const groups = { Today: [], Yesterday: [], "Previous 7 Days": [], Older: [] };

    filteredChats.forEach((chat) => {
      const chatDate = new Date(chat.updatedAt || chat.createdAt || 0).getTime();
      if (chatDate >= today) groups.Today.push(chat);
      else if (chatDate >= yesterday) groups.Yesterday.push(chat);
      else if (chatDate >= sevenDaysAgo) groups["Previous 7 Days"].push(chat);
      else groups.Older.push(chat);
    });
    return groups;
  }, [filteredChats]);

  return (
    <View
      style={styles.overlayRoot}
      pointerEvents={visible ? "auto" : "none"}
      {...closePanResponder.panHandlers}
    >
      {/* Full-Screen Drawer Panel matching website mobile view */}
      <Animated.View
        style={[
          styles.drawerContainer,
          {
            width: drawerWidth,
            transform: [{ translateX: slideAnim }],
            backgroundColor: palette.bgApp,
          },
        ]}
      >
        <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
          {/* Drawer Header matching website */}
          <View
            style={[
              styles.header,
              { borderBottomColor: palette.borderSubtle },
            ]}
          >
            <View style={styles.brandRow}>
              <BrandGlyph
                size={24}
                color={palette.textPrimary}
                detailColor={palette.bgApp}
              />
              <Text style={[styles.brandName, { color: palette.textPrimary }]}>
                Jupiter AI
              </Text>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: palette.bgSurfaceHover,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.badgeText, { color: palette.textSecondary }]}>
                  v3.0
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic(10);
                onClose();
              }}
              style={styles.closeBtn}
              accessibilityLabel="Close drawer"
            >
              <X size={19} color={palette.textSecondary} />
            </Pressable>
          </View>

          {/* Action: New conversation */}
          <View style={styles.actionContainer}>
            <Pressable
              onPress={handleNewChat}
              style={[
                styles.newChatBtn,
                {
                  backgroundColor: palette.bgSurfaceSolid,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <Plus size={18} color={palette.textPrimary} />
              <Text style={[styles.newChatText, { color: palette.textPrimary }]}>
                New conversation
              </Text>
            </Pressable>
          </View>

          {/* Search Bar */}
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: palette.bgSurfaceSolid,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <Search size={15} color={palette.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search conversations…"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
            {searchQuery ? (
              <Pressable
                onPress={() => setSearchQuery("")}
                hitSlop={6}
                accessibilityLabel="Clear search"
              >
                <X size={14} color={palette.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {/* History List */}
          <ScrollView
            style={styles.historyScroll}
            contentContainerStyle={styles.historyContent}
            showsVerticalScrollIndicator={false}
          >
            {!user ? (
              <View
                style={[
                  styles.guestCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <MessageSquare
                  size={28}
                  color={palette.textMuted}
                  style={{ marginBottom: 4, opacity: 0.8 }}
                />
                <Text style={[styles.guestTitle, { color: palette.textPrimary }]}>
                  Guest Workspace
                </Text>
                <Text style={[styles.guestDesc, { color: palette.textSecondary }]}>
                  Sign in to save your conversations across devices.
                </Text>
                <Pressable
                  onPress={() => {
                    onClose();
                    requestAuth("login");
                  }}
                  style={[styles.guestBtn, { backgroundColor: palette.accent }]}
                >
                  <LogIn size={15} color="#ffffff" />
                  <Text style={styles.guestBtnText}>Sign In or Sign Up</Text>
                </Pressable>
              </View>
            ) : loadingChats ? (
              <DrawerSkeleton />
            ) : filteredChats.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={{ color: palette.textMuted, fontSize: 13 }}>
                  {searchQuery ? "No matches found" : "No conversations yet"}
                </Text>
              </View>
            ) : (
              Object.entries(groupedChats).map(([groupTitle, items]) =>
                items.length > 0 ? (
                  <View key={groupTitle} style={styles.group}>
                    <Text
                      style={[styles.groupTitle, { color: palette.textMuted }]}
                    >
                      {groupTitle}
                    </Text>
                    <View style={styles.groupItems}>
                      {items.map((chat) => {
                        const isActive =
                          !isTemporaryChat &&
                          String(chat._id) === String(activeChatId);
                        return (
                          <Pressable
                            key={chat._id}
                            onPress={() => handleSelectChat(chat._id)}
                            style={[
                              styles.historyRow,
                              isActive
                                ? {
                                    backgroundColor: palette.bgSurfaceActive,
                                  }
                                : { backgroundColor: "transparent" },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.historyTitle,
                                {
                                  color: isActive
                                    ? palette.textPrimary
                                    : palette.textSecondary,
                                  fontWeight: isActive ? "600" : "500",
                                },
                              ]}
                            >
                              {chat.topic || "New Conversation"}
                            </Text>
                            <Pressable
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                triggerHaptic(20);
                                setDeleteTarget(chat);
                              }}
                              hitSlop={8}
                              style={styles.delBtn}
                              accessibilityLabel="Delete conversation"
                            >
                              <Trash2 size={14} color={palette.textMuted} />
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null
              )
            )}
          </ScrollView>

          {/* Footer matching website */}
          <View
            style={[
              styles.footer,
              { borderTopColor: palette.borderSubtle },
            ]}
          >
            {user ? (
              <Pressable
                onPress={() => {
                  triggerHaptic(15);
                  onClose();
                  onOpenSettings();
                }}
                style={styles.profileCard}
              >
                <View style={styles.userAvatarWrap}>
                  <Avatar user={user} size={32} />
                </View>
                <View style={styles.profileInfo}>
                  <Text
                    numberOfLines={1}
                    style={[styles.profileName, { color: palette.textPrimary }]}
                  >
                    {user.name || "User"}
                  </Text>
                  <View style={styles.tierRow}>
                    <Sparkles size={11} color={palette.accent} />
                    <Text style={[styles.tierText, { color: palette.textMuted }]}>
                      Free tier
                    </Text>
                  </View>
                </View>
                <Settings size={18} color={palette.textSecondary} />
              </Pressable>
            ) : (
              <View style={styles.guestFooterRow}>
                <Pressable
                  onPress={() => {
                    onClose();
                    requestAuth("login");
                  }}
                  style={[styles.profileCard, { flex: 1 }]}
                >
                  <View
                    style={[
                      styles.guestIconCircle,
                      { backgroundColor: palette.bgSurfaceActive },
                    ]}
                  >
                    <LogIn size={16} color={palette.accent} />
                  </View>
                  <View style={styles.profileInfo}>
                    <Text
                      style={[styles.profileName, { color: palette.textPrimary }]}
                    >
                      Sign In
                    </Text>
                    <Text
                      style={[styles.tierText, { color: palette.textMuted }]}
                    >
                      Sync your workspace
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerHaptic(15);
                    onClose();
                    onOpenSettings();
                  }}
                  style={styles.settingsOnlyBtn}
                  accessibilityLabel="Settings"
                >
                  <Settings size={19} color={palette.textSecondary} />
                </Pressable>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    elevation: 20,
  },
  drawerContainer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    height: "100%",
  },
  safeArea: {
    flex: 1,
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandName: {
    fontSize: 17.5,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  actionContainer: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 8,
  },
  newChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  newChatText: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 22,
    marginTop: 6,
    marginBottom: 10,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  historyScroll: {
    flex: 1,
  },
  historyContent: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  guestCard: {
    marginTop: 10,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  guestTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  guestDesc: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
    marginBottom: 14,
  },
  guestBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
  },
  guestBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  emptyWrap: {
    paddingVertical: 32,
    alignItems: "center",
  },
  group: {
    marginBottom: 12,
  },
  groupTitle: {
    fontSize: 10.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 4,
  },
  groupItems: {
    gap: 0,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 40,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 4,
    borderRadius: 8,
  },
  historyTitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    marginRight: 8,
  },
  delBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  userAvatarWrap: {
    width: 32,
    height: 32,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 13,
    fontWeight: "600",
  },
  tierRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 1,
  },
  tierText: {
    fontSize: 11,
  },
  guestFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  guestIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsOnlyBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
