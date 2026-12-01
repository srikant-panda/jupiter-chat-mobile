import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ActivityIndicator,
  ScrollView,
  Share,
  StyleSheet,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  X,
  Share2,
  Copy,
  Check,
  Trash2,
  Link2,
  ExternalLink,
} from "lucide-react-native";
import {
  createShare,
  getMessages,
  revokeShare,
  shareUrl,
} from "../../api/client";
import { useTheme } from "../../context/ThemeContext";
import { useChat } from "../../context/ChatContext";

export default function ShareModal({ chatId, onClose }) {
  const { palette, triggerHaptic } = useTheme();
  const { activeChat } = useChat();
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [messageCount, setMessageCount] = useState(0);
  const [shareData, setShareData] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getMessages(chatId);
        if (!active) return;
        const msgs = Array.isArray(res) ? res : res?.messages || res?.data || [];
        setMessageCount(msgs.length);
      } catch (e) {
        if (active) setError(e.message || "Could not load conversation");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [chatId]);

  const handleCreateShare = async () => {
    triggerHaptic(15);
    setError("");
    setCreating(true);
    try {
      const res = await createShare(chatId);
      setShareData(res?.share || res);
    } catch (e) {
      setError(e.message || "Failed to generate share link");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async () => {
    const token = shareData?.token || shareData?.shareToken;
    if (!token) return;
    triggerHaptic(20);
    setRevoking(true);
    setError("");
    try {
      await revokeShare(token);
      setShareData(null);
    } catch (e) {
      setError(e.message || "Failed to revoke share link");
    } finally {
      setRevoking(false);
    }
  };

  const token = shareData?.token || shareData?.shareToken;
  let link = "";
  let shareUrlError = "";
  if (token) {
    try {
      link = shareUrl(token);
    } catch (e) {
      shareUrlError = e.message || "Share URL not configured";
    }
  }

  const handleCopy = async () => {
    if (!link) return;
    triggerHaptic(12);
    await Clipboard.setStringAsync(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleNativeShare = async () => {
    if (!link) return;
    triggerHaptic(12);
    try {
      await Share.share({
        title: activeChat?.topic || "Shared Jupiter Chat",
        message: `${activeChat?.topic || "Jupiter AI Conversation"}\n${link}`,
        url: link,
      });
    } catch {
      // cancelled
    }
  };

  return (
    <Modal
      visible={!!chatId}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bgSheet,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.borderStrong }]} />

          <View style={styles.headerRow}>
            <View style={styles.titleWrap}>
              <Share2 size={18} color={palette.accent} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Share Conversation
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.bgSurfaceSolid }]}
            >
              <X size={18} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              Create a public read-only link to{" "}
              <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>
                {activeChat?.topic || "this conversation"}
              </Text>
              . Messages added later remain private unless shared again.
            </Text>

            {error ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                ]}
              >
                <Text style={{ color: palette.danger, fontSize: 13 }}>{error}</Text>
              </View>
            ) : null}

            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator color={palette.accent} />
                <Text style={[styles.mutedText, { color: palette.textMuted }]}>
                  Preparing snapshot...
                </Text>
              </View>
            ) : shareData ? (
              <View style={styles.resultWrap}>
                {shareUrlError ? (
                  <View
                    style={[
                      styles.errorBox,
                      { backgroundColor: palette.warningSoft, borderColor: palette.warning },
                    ]}
                  >
                    <Text style={{ color: palette.textPrimary, fontSize: 13 }}>
                      Share token created ({token}), but {shareUrlError}
                    </Text>
                  </View>
                ) : (
                  <>
                    <View
                      style={[
                        styles.linkBox,
                        {
                          backgroundColor: palette.bgInput,
                          borderColor: palette.borderDefault,
                        },
                      ]}
                    >
                      <Link2 size={16} color={palette.accent} />
                      <Text
                        numberOfLines={1}
                        style={[styles.linkText, { color: palette.textPrimary }]}
                      >
                        {link}
                      </Text>
                    </View>

                    <View style={styles.actionRow}>
                      <Pressable
                        onPress={handleCopy}
                        style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
                      >
                        {copied ? (
                          <Check size={16} color={palette.textOnAccent} />
                        ) : (
                          <Copy size={16} color={palette.textOnAccent} />
                        )}
                        <Text style={[styles.primaryBtnText, { color: palette.textOnAccent }]}>
                          {copied ? "Copied" : "Copy Link"}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={handleNativeShare}
                        style={[
                          styles.secondaryBtn,
                          {
                            backgroundColor: palette.bgSurfaceSolid,
                            borderColor: palette.borderDefault,
                          },
                        ]}
                      >
                        <ExternalLink size={16} color={palette.textPrimary} />
                        <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                          Share
                        </Text>
                      </Pressable>
                    </View>
                  </>
                )}

                <Pressable
                  onPress={handleRevoke}
                  disabled={revoking}
                  style={[
                    styles.revokeBtn,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  {revoking ? (
                    <ActivityIndicator size="small" color={palette.danger} />
                  ) : (
                    <>
                      <Trash2 size={15} color={palette.danger} />
                      <Text style={{ color: palette.danger, fontWeight: "600", fontSize: 13 }}>
                        Revoke Public Link
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            ) : (
              <View style={styles.createWrap}>
                <View
                  style={[
                    styles.metaCard,
                    {
                      backgroundColor: palette.bgSurfaceSolid,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                    Snapshot contains {messageCount} message{messageCount === 1 ? "" : "s"}.
                  </Text>
                </View>

                <Pressable
                  onPress={handleCreateShare}
                  disabled={creating || messageCount === 0}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor:
                        creating || messageCount === 0
                          ? palette.bgSurfaceElevated
                          : palette.accent,
                    },
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color={palette.textOnAccent} />
                  ) : (
                    <>
                      <Link2 size={16} color={palette.textOnAccent} />
                      <Text style={[styles.primaryBtnText, { color: palette.textOnAccent }]}>
                        Create Public Link
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingBottom: 28,
    paddingTop: 10,
    maxHeight: "75%",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    gap: 14,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  centerBox: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 10,
  },
  mutedText: {
    fontSize: 13,
  },
  createWrap: {
    gap: 14,
  },
  metaCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  resultWrap: {
    gap: 12,
  },
  linkBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  linkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  revokeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
});
