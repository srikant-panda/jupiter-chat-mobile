import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Animated,
  Easing,
  PanResponder,
  BackHandler,
  Dimensions,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowDown, AlertCircle, X } from "lucide-react-native";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import MobileHeader from "../components/layout/MobileHeader";
import MobileDrawer from "../components/layout/MobileDrawer";
import EmptyState from "../components/chat/EmptyState";
import MessageItem from "../components/chat/MessageItem";
import { ChatSkeleton } from "../components/chat/ChatSkeleton";
import Composer from "../components/chat/Composer";
import AuthSheet from "../components/modals/AuthSheet";
import SettingsModal from "../components/settings/SettingsModal";
import {
  DeleteModal,
  LogoutModal,
  ClearHistoryModal,
  CompleteProfileModal,
} from "../components/modals/ActionSheets";
import { isDrawerSwipeBlocked } from "../utils/swipeGuard";

export default function ChatScreen() {
  const { palette, triggerHaptic } = useTheme();
  const { logout } = useAuth();
  const {
    messages,
    loadingMessages,
    error,
    setError,
    isSending,
    clearAllChats,
  } = useChat();

  const { width: screenWidth } = useWindowDimensions();
  const drawerWidth = screenWidth || Dimensions.get("window").width || 360;
  const drawerWidthRef = useRef(drawerWidth);
  drawerWidthRef.current = drawerWidth;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [closedChatHeight, setClosedChatHeight] = useState(0);
  const keyboardOpenRef = useRef(false);

  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const subShow = Keyboard.addListener(showEvt, () => {
      keyboardOpenRef.current = true;
    });
    const subHide = Keyboard.addListener(hideEvt, () => {
      keyboardOpenRef.current = false;
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;
  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;

  const slideAnim = useRef(new Animated.Value(-drawerWidth)).current;
  const prevWidthRef = useRef(drawerWidth);

  useEffect(() => {
    if (prevWidthRef.current !== drawerWidth) {
      prevWidthRef.current = drawerWidth;
      if (!drawerOpenRef.current) {
        slideAnim.setValue(-drawerWidth);
      }
    }
  }, [drawerWidth, slideAnim]);

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [slideAnim]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    Animated.timing(slideAnim, {
      toValue: -drawerWidthRef.current,
      duration: 190,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [slideAnim]);

  const openDrawerRef = useRef(openDrawer);
  openDrawerRef.current = openDrawer;
  const closeDrawerRef = useRef(closeDrawer);
  closeDrawerRef.current = closeDrawer;

  // Handle Android hardware back button when drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeDrawer();
      return true;
    });
    return () => sub.remove();
  }, [drawerOpen, closeDrawer]);

  // Web-like swipe right anywhere on the chat surface (guarded against horizontal tables/code/diagrams/input)
  const openPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        if (
          drawerOpenRef.current ||
          settingsOpenRef.current ||
          isDrawerSwipeBlocked()
        ) {
          return false;
        }
        return (
          gestureState.dx > 10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4
        );
      },
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (
          drawerOpenRef.current ||
          settingsOpenRef.current ||
          isDrawerSwipeBlocked()
        ) {
          return false;
        }
        return (
          gestureState.dx > 10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4
        );
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        slideAnim.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const w = drawerWidthRef.current;
        const nextX = Math.min(0, Math.max(-w, -w + gestureState.dx));
        slideAnim.setValue(nextX);
      },
      onPanResponderRelease: (_, gestureState) => {
        const threshold = Math.min(100, drawerWidthRef.current * 0.24);
        if (gestureState.dx >= threshold || gestureState.vx > 0.3) {
          triggerHaptic(10);
          openDrawerRef.current();
        } else {
          closeDrawerRef.current();
        }
      },
      onPanResponderTerminate: () => {
        closeDrawerRef.current();
      },
    })
  ).current;

  const listRef = useRef(null);
  const nearBottomRef = useRef(true);

  const scrollToBottom = (animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated });
    });
  };

  useEffect(() => {
    if (messages.length > 0 && nearBottomRef.current) {
      scrollToBottom(!isSending);
    }
  }, [messages.length, isSending]);

  const handleScroll = (event) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    const isNearBottom = distanceFromBottom < 120;
    nearBottomRef.current = isNearBottom;
    setShowScrollDown(!isNearBottom && messages.length > 0);
  };

  return (
    <View
      style={[styles.root, { backgroundColor: palette.bgApp }]}
      {...openPanResponder.panHandlers}
    >
      <SafeAreaView
        style={[styles.safe, { backgroundColor: palette.bgApp }]}
        edges={["top", "bottom"]}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={0}
        >
          <MobileHeader
            onOpenDrawer={() => {
              triggerHaptic(10);
              openDrawer();
            }}
          />

          {error ? (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: palette.dangerSoft,
                  borderColor: palette.danger,
                },
              ]}
            >
              <AlertCircle size={16} color={palette.danger} />
              <Text
                numberOfLines={2}
                style={[styles.errorText, { color: palette.danger }]}
              >
                {error}
              </Text>
              <Pressable onPress={() => setError(null)} hitSlop={8}>
                <X size={16} color={palette.danger} />
              </Pressable>
            </View>
          ) : null}

          <View
            style={styles.chatArea}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (!keyboardOpenRef.current && h > 0) {
                setClosedChatHeight(h);
              }
            }}
          >
            {loadingMessages && messages.length === 0 ? (
              <ChatSkeleton />
            ) : messages.length === 0 ? (
              <View
                style={[
                  styles.emptyAnchor,
                  closedChatHeight > 0 ? { height: closedChatHeight } : styles.flex,
                ]}
              >
                <EmptyState />
              </View>
            ) : (
              <FlatList
                ref={listRef}
                data={messages}
                keyExtractor={(item, idx) =>
                  item._id ? String(item._id) : `msg-${idx}`
                }
                renderItem={({ item }) => <MessageItem message={item} />}
                contentContainerStyle={styles.listContent}
                onScroll={handleScroll}
                scrollEventThrottle={100}
                maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
                removeClippedSubviews={false}
                onContentSizeChange={() => {
                  if (nearBottomRef.current && isSending) {
                    scrollToBottom(false);
                  }
                }}
                keyboardDismissMode="interactive"
                keyboardShouldPersistTaps="handled"
              />
            )}

            {showScrollDown && (
              <Pressable
                onPress={() => {
                  triggerHaptic(10);
                  nearBottomRef.current = true;
                  setShowScrollDown(false);
                  scrollToBottom(true);
                }}
                style={[
                  styles.scrollFab,
                  {
                    backgroundColor: palette.bgSurfaceElevated,
                    borderColor: palette.borderDefault,
                  },
                ]}
                accessibilityLabel="Scroll to latest message"
              >
                <ArrowDown size={18} color={palette.textPrimary} />
              </Pressable>
            )}
          </View>

          <Composer />
        </KeyboardAvoidingView>
      </SafeAreaView>

      <MobileDrawer
        visible={drawerOpen}
        drawerWidth={drawerWidth}
        slideAnim={slideAnim}
        onOpen={openDrawer}
        onClose={closeDrawer}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onRequestLogout={() => setLogoutOpen(true)}
        onRequestClearHistory={() => setClearHistoryOpen(true)}
      />

      <AuthSheet />
      <DeleteModal />

      <LogoutModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={async () => {
          await logout();
          setLogoutOpen(false);
          setSettingsOpen(false);
        }}
      />

      <ClearHistoryModal
        open={clearHistoryOpen}
        onClose={() => setClearHistoryOpen(false)}
        onConfirm={async () => {
          await clearAllChats();
          setClearHistoryOpen(false);
        }}
      />

      <CompleteProfileModal />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  chatArea: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  emptyAnchor: {
    width: "100%",
  },
  listContent: {
    paddingTop: 14,
    paddingBottom: 20,
    paddingHorizontal: 14,
    gap: 14,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  scrollFab: {
    position: "absolute",
    right: 16,
    bottom: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});
