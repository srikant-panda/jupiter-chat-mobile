import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import {
  ChevronLeft,
  ChevronRight,
  User,
  Sparkles,
  SlidersHorizontal,
  Moon,
  Sun,
  Palette,
  Type,
  Code,
  Smartphone,
  Zap,
  Link2,
  Download,
  Trash2,
  LogOut,
  Info,
  Check,
  Copy,
  Camera,
  Server,
  Shield,
  ExternalLink,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/ChatContext";
import {
  getApiBaseUrl,
  setCustomApiUrl,
  updateProfile,
  listShares,
  revokeShare,
  shareUrl,
  getMessages,
} from "../../api/client";
import Avatar from "../common/Avatar";
import BrandGlyph from "../common/BrandGlyph";

function SectionHeader({ title, palette }) {
  return (
    <View style={styles.sectionHeaderWrap}>
      <Text style={[styles.sectionHeaderText, { color: palette.textMuted }]}>
        {title}
      </Text>
    </View>
  );
}

function SettingsRow({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  value,
  onPress,
  rightElement,
  isDanger = false,
  palette,
}) {
  const content = (
    <View style={styles.row}>
      {Icon && (
        <View
          style={[
            styles.rowIconContainer,
            { backgroundColor: iconBg || palette.bgSurfaceElevated },
          ]}
        >
          <Icon size={16} color={iconColor || palette.textPrimary} />
        </View>
      )}
      <View style={styles.rowTextBody}>
        <Text
          numberOfLines={1}
          style={[
            styles.rowTitle,
            { color: isDanger ? palette.danger : palette.textPrimary },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[styles.rowSubtitle, { color: palette.textMuted }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightElement ? (
        rightElement
      ) : value ? (
        <View style={styles.rowRightValue}>
          <Text style={[styles.rowValueText, { color: palette.textSecondary }]}>
            {value}
          </Text>
          {onPress && <ChevronRight size={16} color={palette.textMuted} />}
        </View>
      ) : onPress ? (
        <ChevronRight size={16} color={palette.textMuted} />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.rowPressable,
          pressed && { backgroundColor: palette.bgSurfaceActive },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.rowPressable}>{content}</View>;
}

export default function SettingsModal({
  open,
  onClose,
  onRequestLogout,
  onRequestClearHistory,
}) {
  const {
    theme,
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
  } = useTheme();
  const { user, setUser, requestAuth, deleteAccount } = useAuth();
  const { chats } = useChat();

  // Screen navigation: root | account | personalization | shares | about | dev
  const [subScreen, setSubScreen] = useState("root");

  // Account edit state
  const [nameInput, setNameInput] = useState("");
  const [avatarDraft, setAvatarDraft] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAcct, setDeletingAcct] = useState(false);

  // Personalization state
  const [personaInput, setPersonaInput] = useState("");
  const [savingPersona, setSavingPersona] = useState(false);
  const [personaMsg, setPersonaMsg] = useState("");

  // Shares state
  const [shares, setShares] = useState([]);
  const [loadingShares, setLoadingShares] = useState(false);
  const [copiedToken, setCopiedToken] = useState("");

  // Backend API URL
  const [apiUrlInput, setApiUrlInput] = useState(getApiBaseUrl());
  const [apiSaved, setApiSaved] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) {
      setSubScreen("root");
      setNameInput(user?.name || "");
      setAvatarDraft(user?.avatar || "");
      setPersonaInput(user?.personalization || "");
      setProfileMsg("");
      setPersonaMsg("");
      setConfirmDelete(false);
      setApiUrlInput(getApiBaseUrl());
    }
  }, [open, user]);

  useEffect(() => {
    if (open && subScreen === "shares" && user) {
      let active = true;
      setLoadingShares(true);
      listShares()
        .then((res) => {
          if (!active) return;
          const items = Array.isArray(res) ? res : res?.shares || res?.data || [];
          setShares(items);
        })
        .catch(() => {
          if (active) setShares([]);
        })
        .finally(() => {
          if (active) setLoadingShares(false);
        });
      return () => {
        active = false;
      };
    }
  }, [open, subScreen, user]);

  const handleClose = () => {
    triggerHaptic(10);
    setSubScreen("root");
    onClose();
  };

  const handleBack = () => {
    triggerHaptic(10);
    setSubScreen("root");
  };

  const pickAvatar = async () => {
    triggerHaptic(10);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission Required", "Allow photo library access to change your avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.45,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        const mime = asset.mimeType || "image/jpeg";
        setAvatarDraft(`data:${mime};base64,${asset.base64}`);
      } else if (asset.uri) {
        setAvatarDraft(asset.uri);
      }
    }
  };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      setProfileMsg("Name cannot be empty.");
      return;
    }
    triggerHaptic(15);
    setSavingProfile(true);
    setProfileMsg("");
    try {
      const payload = { name: nameInput.trim() };
      if (avatarDraft !== (user?.avatar || "")) {
        payload.avatar = avatarDraft;
      }
      const res = await updateProfile(payload);
      const updated = res?.data || res?.user || res;
      if (updated && typeof updated === "object") {
        setUser((prev) => ({ ...prev, ...updated }));
      }
      setProfileMsg("Profile updated successfully.");
    } catch (e) {
      setProfileMsg(e.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePersona = async () => {
    triggerHaptic(15);
    setSavingPersona(true);
    setPersonaMsg("");
    try {
      const res = await updateProfile({ personalization: personaInput.trim() });
      const updated = res?.data || res?.user || res;
      if (updated && typeof updated === "object") {
        setUser((prev) => ({ ...prev, ...updated }));
      }
      setPersonaMsg("Saved. Preferences will apply to your next message.");
    } catch (e) {
      setPersonaMsg(e.message || "Could not save custom instructions.");
    } finally {
      setSavingPersona(false);
    }
  };

  const handleCopyShare = async (token) => {
    triggerHaptic(10);
    try {
      const url = shareUrl(token);
      await Clipboard.setStringAsync(url);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(""), 1800);
    } catch (e) {
      Alert.alert("Error", e.message || "Could not copy share link.");
    }
  };

  const handleRevokeShare = async (token) => {
    triggerHaptic(15);
    try {
      await revokeShare(token);
      setShares((prev) => prev.filter((s) => (s.token || s.shareToken) !== token));
    } catch (e) {
      Alert.alert("Failed", e.message || "Could not revoke share link.");
    }
  };

  const handleExportHistory = async () => {
    if (!chats.length) {
      Alert.alert("No Chats", "You do not have any saved conversations to export.");
      return;
    }
    triggerHaptic(15);
    setExporting(true);
    try {
      const detailed = await Promise.all(
        chats.map(async (c) => {
          try {
            const msgs = await getMessages(c._id);
            return { ...c, messages: msgs };
          } catch {
            return { ...c, messages: [] };
          }
        })
      );
      const exportFile = new File(
        Paths.document,
        `jupiter-chat-export-${Date.now()}.json`
      );
      exportFile.create();
      await exportFile.write(JSON.stringify(detailed, null, 2));
      const path = exportFile.uri;
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, {
          mimeType: "application/json",
          dialogTitle: "Export Jupiter Chat History",
        });
      } else {
        Alert.alert("Exported", `Saved export to ${path}`);
      }
    } catch (e) {
      Alert.alert("Export Failed", e.message || "Could not export conversations.");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccountConfirm = async () => {
    triggerHaptic(25);
    setDeletingAcct(true);
    try {
      await deleteAccount();
      setConfirmDelete(false);
      handleClose();
    } catch (e) {
      Alert.alert("Error", e.message || "Could not delete account.");
    } finally {
      setDeletingAcct(false);
    }
  };

  const handleSaveApiUrl = async () => {
    triggerHaptic(12);
    await setCustomApiUrl(apiUrlInput);
    setApiUrlInput(getApiBaseUrl());
    setApiSaved(true);
    setTimeout(() => setApiSaved(false), 1800);
  };

  const handleResetApiUrl = async () => {
    triggerHaptic(12);
    await setCustomApiUrl("");
    setApiUrlInput(getApiBaseUrl());
    setApiSaved(true);
    setTimeout(() => setApiSaved(false), 1800);
  };

  // Quota calculation (matching website)
  const usedTokens = user?.usage?.tokenUsed ?? user?.tokensUsed ?? 0;
  const tokenLimit = user?.usage?.tokenLimit ?? user?.tokenLimit ?? 100000;
  const usagePercent = Math.min(100, Math.round((usedTokens / tokenLimit) * 100));

  const navTitle =
    subScreen === "account"
      ? "Account"
      : subScreen === "personalization"
      ? "Personalization"
      : subScreen === "shares"
      ? "Shared Links"
      : subScreen === "about"
      ? "About"
      : subScreen === "dev"
      ? "Developer Settings"
      : "Settings";

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={[styles.container, { backgroundColor: palette.bgApp }]}
        edges={["top", "bottom"]}
      >
        {/* Navigation Top Bar — ChatGPT iOS/Android Style */}
        <View
          style={[
            styles.navBar,
            {
              backgroundColor: palette.bgTopbar,
              borderBottomColor: palette.borderSubtle,
            },
          ]}
        >
          <View style={styles.navBarLeft}>
            {subScreen !== "root" ? (
              <Pressable
                onPress={handleBack}
                style={styles.navBackBtn}
                accessibilityLabel="Back"
              >
                <ChevronLeft size={22} color={palette.accent} />
                <Text style={[styles.navBackText, { color: palette.accent }]}>
                  Settings
                </Text>
              </Pressable>
            ) : null}
          </View>

          <Text
            numberOfLines={1}
            style={[styles.navTitle, { color: palette.textPrimary }]}
          >
            {navTitle}
          </Text>

          <View style={styles.navBarRight}>
            <Pressable
              onPress={handleClose}
              style={styles.navDoneBtn}
              accessibilityLabel="Done"
            >
              <Text style={[styles.navDoneText, { color: palette.accent }]}>
                Done
              </Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ROOT SCREEN */}
          {subScreen === "root" && (
            <>
              {/* Profile Card Hero (ChatGPT Style) */}
              {user ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic(10);
                    setSubScreen("account");
                  }}
                  style={[
                    styles.profileHeroCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.profileHeroTop}>
                    <Avatar user={user} size={50} />
                    <View style={styles.profileHeroDetails}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.profileHeroName,
                          { color: palette.textPrimary },
                        ]}
                      >
                        {user.name || "User"}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.profileHeroEmail,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {user.email}
                      </Text>
                      <View style={styles.profileTierBadge}>
                        <Sparkles size={11} color={palette.accent} />
                        <Text
                          style={[
                            styles.profileTierText,
                            { color: palette.accent },
                          ]}
                        >
                          Free Tier Account
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={18} color={palette.textMuted} />
                  </View>

                  {/* Token Usage Bar (Website Setting) */}
                  <View
                    style={[
                      styles.heroUsageBox,
                      {
                        backgroundColor: palette.bgSurfaceSolid,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.heroUsageHeader}>
                      <Text
                        style={[
                          styles.heroUsageLabel,
                          { color: palette.textSecondary },
                        ]}
                      >
                        Token usage
                      </Text>
                      <Text
                        style={[
                          styles.heroUsageValue,
                          { color: palette.textPrimary },
                        ]}
                      >
                        {usedTokens.toLocaleString()} / {tokenLimit.toLocaleString()}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.heroProgressTrack,
                        { backgroundColor: palette.bgSurfaceElevated },
                      ]}
                    >
                      <View
                        style={[
                          styles.heroProgressBar,
                          {
                            backgroundColor: palette.accent,
                            width: `${usagePercent}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.heroUsageCaption,
                        { color: palette.textMuted },
                      ]}
                    >
                      {100 - usagePercent}% of 5-hour allowance remaining
                    </Text>
                  </View>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.guestHeroCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.guestHeroIconWrap,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    <User size={24} color={palette.accent} />
                  </View>
                  <View style={styles.guestHeroBody}>
                    <Text
                      style={[
                        styles.guestHeroTitle,
                        { color: palette.textPrimary },
                      ]}
                    >
                      Guest Workspace
                    </Text>
                    <Text
                      style={[
                        styles.guestHeroDesc,
                        { color: palette.textSecondary },
                      ]}
                    >
                      Sign in to save and sync your conversations across devices.
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      handleClose();
                      requestAuth("login");
                    }}
                    style={[
                      styles.guestHeroBtn,
                      { backgroundColor: palette.accent },
                    ]}
                  >
                    <Text style={styles.guestHeroBtnText}>Sign In</Text>
                  </Pressable>
                </View>
              )}

              {/* ACCOUNT SECTION (if logged in) */}
              {user && (
                <>
                  <SectionHeader title="ACCOUNT" palette={palette} />
                  <View
                    style={[
                      styles.insetGroupCard,
                      {
                        backgroundColor: palette.bgSurface,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <SettingsRow
                      icon={User}
                      iconBg={palette.accentSoft}
                      iconColor={palette.accent}
                      title="Profile & Security"
                      subtitle="Display name, photo, password"
                      onPress={() => {
                        triggerHaptic(10);
                        setSubScreen("account");
                      }}
                      palette={palette}
                    />
                    <View
                      style={[
                        styles.cardDivider,
                        { backgroundColor: palette.borderSubtle },
                      ]}
                    />
                    <SettingsRow
                      icon={SlidersHorizontal}
                      iconBg="rgba(139, 92, 246, 0.15)"
                      iconColor="#8b5cf6"
                      title="Personalization"
                      subtitle="Custom instructions for responses"
                      onPress={() => {
                        triggerHaptic(10);
                        setSubScreen("personalization");
                      }}
                      palette={palette}
                    />
                  </View>
                </>
              )}

              {/* APPEARANCE SECTION (Website Settings) */}
              <SectionHeader title="APPEARANCE" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                {/* Theme Selector */}
                <View style={styles.cardHeaderRow}>
                  <View
                    style={[
                      styles.rowIconContainer,
                      { backgroundColor: "rgba(59, 130, 246, 0.15)" },
                    ]}
                  >
                    <Moon size={16} color="#3b82f6" />
                  </View>
                  <View style={styles.rowTextBody}>
                    <Text
                      style={[styles.rowTitle, { color: palette.textPrimary }]}
                    >
                      Theme
                    </Text>
                    <Text
                      style={[styles.rowSubtitle, { color: palette.textMuted }]}
                    >
                      Color palette interface
                    </Text>
                  </View>
                </View>
                <View style={styles.themePillsGrid}>
                  {THEMES.map((t) => {
                    const isSelected = theme === t.id;
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => {
                          triggerHaptic(10);
                          setTheme(t.id);
                        }}
                        style={[
                          styles.themePill,
                          {
                            backgroundColor: isSelected
                              ? palette.accentSoft
                              : palette.bgSurfaceSolid,
                            borderColor: isSelected
                              ? palette.accent
                              : palette.borderSubtle,
                          },
                        ]}
                      >
                        {t.id === "dark" || t.id === "midnight" ? (
                          <Moon
                            size={14}
                            color={
                              isSelected ? palette.accent : palette.textSecondary
                            }
                          />
                        ) : t.id === "aurora" ? (
                          <Sparkles
                            size={14}
                            color={
                              isSelected ? palette.accent : palette.textSecondary
                            }
                          />
                        ) : (
                          <Sun
                            size={14}
                            color={
                              isSelected ? palette.accent : palette.textSecondary
                            }
                          />
                        )}
                        <Text
                          style={[
                            styles.themePillText,
                            {
                              color: isSelected
                                ? palette.accent
                                : palette.textPrimary,
                              fontWeight: isSelected ? "600" : "500",
                            },
                          ]}
                        >
                          {t.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />

                {/* Accent Color */}
                <View style={styles.cardHeaderRow}>
                  <View
                    style={[
                      styles.rowIconContainer,
                      { backgroundColor: "rgba(244, 63, 94, 0.15)" },
                    ]}
                  >
                    <Palette size={16} color="#f43f5e" />
                  </View>
                  <View style={styles.rowTextBody}>
                    <Text
                      style={[styles.rowTitle, { color: palette.textPrimary }]}
                    >
                      Accent Color
                    </Text>
                    <Text
                      style={[styles.rowSubtitle, { color: palette.textMuted }]}
                    >
                      Buttons & highlights
                    </Text>
                  </View>
                  <View style={styles.accentSwatches}>
                    {ACCENTS.map((a) => {
                      const isSelected = accent === a.id;
                      return (
                        <Pressable
                          key={a.id}
                          onPress={() => {
                            triggerHaptic(10);
                            setAccent(a.id);
                          }}
                          style={[
                            styles.accentSwatchCircle,
                            {
                              backgroundColor: a.color,
                              borderColor: isSelected
                                ? palette.textPrimary
                                : "transparent",
                            },
                          ]}
                        >
                          {isSelected && (
                            <Check size={12} color="#ffffff" strokeWidth={3} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />

                {/* Text Size */}
                <View style={styles.cardHeaderRow}>
                  <View
                    style={[
                      styles.rowIconContainer,
                      { backgroundColor: "rgba(245, 158, 11, 0.15)" },
                    ]}
                  >
                    <Type size={16} color="#f59e0b" />
                  </View>
                  <View style={styles.rowTextBody}>
                    <Text
                      style={[styles.rowTitle, { color: palette.textPrimary }]}
                    >
                      Text Size
                    </Text>
                    <Text
                      style={[styles.rowSubtitle, { color: palette.textMuted }]}
                    >
                      Message typography
                    </Text>
                  </View>
                </View>
                <View style={styles.fontSizeSegmentWrap}>
                  {FONT_SIZES.map((fs) => {
                    const isSelected = fontSize === fs.px || fontSize === fs.id;
                    return (
                      <Pressable
                        key={fs.id}
                        onPress={() => {
                          triggerHaptic(10);
                          setFontSize(fs.px || fs.id);
                        }}
                        style={[
                          styles.fontSizeSegment,
                          {
                            backgroundColor: isSelected
                              ? palette.bgSurfaceElevated
                              : "transparent",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.fontSizeSegmentText,
                            {
                              color: isSelected
                                ? palette.textPrimary
                                : palette.textMuted,
                              fontWeight: isSelected ? "600" : "500",
                            },
                          ]}
                        >
                          {fs.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* CHAT & INPUT SECTION (Website Settings) */}
              <SectionHeader title="CHAT & INPUT" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <SettingsRow
                  icon={Code}
                  iconBg="rgba(16, 185, 129, 0.15)"
                  iconColor="#10b981"
                  title="Syntax Highlighting"
                  subtitle="Format code blocks with language colors"
                  rightElement={
                    <Switch
                      value={codeHighlighting}
                      onValueChange={(val) => {
                        triggerHaptic(8);
                        setCodeHighlighting(val);
                      }}
                      trackColor={{
                        false: palette.bgSurfaceActive,
                        true: palette.accent,
                      }}
                      thumbColor="#ffffff"
                    />
                  }
                  palette={palette}
                />

                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />

                <SettingsRow
                  icon={Smartphone}
                  iconBg="rgba(99, 102, 241, 0.15)"
                  iconColor="#6366f1"
                  title="Haptic Feedback"
                  subtitle="Subtle tactile vibration on touch"
                  rightElement={
                    <Switch
                      value={hapticsEnabled}
                      onValueChange={(val) => {
                        triggerHaptic(15);
                        setHapticsEnabled(val);
                      }}
                      trackColor={{
                        false: palette.bgSurfaceActive,
                        true: palette.accent,
                      }}
                      thumbColor="#ffffff"
                    />
                  }
                  palette={palette}
                />

                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />

                <SettingsRow
                  icon={Zap}
                  iconBg="rgba(234, 179, 8, 0.15)"
                  iconColor="#eab308"
                  title="Streaming Animation"
                  subtitle="Live typing effect while generating"
                  rightElement={
                    <Switch
                      value={streamAnimation}
                      onValueChange={(val) => {
                        triggerHaptic(8);
                        setStreamAnimation(val);
                      }}
                      trackColor={{
                        false: palette.bgSurfaceActive,
                        true: palette.accent,
                      }}
                      thumbColor="#ffffff"
                    />
                  }
                  palette={palette}
                />
              </View>

              {/* DATA CONTROLS SECTION (Website Settings) */}
              <SectionHeader title="DATA CONTROLS" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                {user && (
                  <>
                    <SettingsRow
                      icon={Link2}
                      iconBg="rgba(14, 165, 233, 0.15)"
                      iconColor="#0ea5e9"
                      title="Shared Links"
                      subtitle="Manage public snapshot links"
                      onPress={() => {
                        triggerHaptic(10);
                        setSubScreen("shares");
                      }}
                      palette={palette}
                    />
                    <View
                      style={[
                        styles.cardDivider,
                        { backgroundColor: palette.borderSubtle },
                      ]}
                    />
                  </>
                )}

                <SettingsRow
                  icon={Download}
                  iconBg="rgba(168, 85, 247, 0.15)"
                  iconColor="#a855f7"
                  title="Export Chat History"
                  subtitle="Download conversation JSON archive"
                  value={exporting ? "Exporting…" : `${chats.length} chats`}
                  onPress={handleExportHistory}
                  palette={palette}
                />

                {user && chats.length > 0 && (
                  <>
                    <View
                      style={[
                        styles.cardDivider,
                        { backgroundColor: palette.borderSubtle },
                      ]}
                    />
                    <SettingsRow
                      icon={Trash2}
                      iconBg="rgba(239, 68, 68, 0.15)"
                      iconColor={palette.danger}
                      title="Clear All Conversations"
                      subtitle="Permanently delete all conversation history"
                      isDanger
                      onPress={() => {
                        triggerHaptic(18);
                        onRequestClearHistory?.();
                      }}
                      palette={palette}
                    />
                  </>
                )}
              </View>

              {/* ABOUT SECTION (Website Settings) */}
              <SectionHeader title="ABOUT" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <SettingsRow
                  icon={Info}
                  iconBg="rgba(148, 163, 184, 0.15)"
                  iconColor="#94a3b8"
                  title="About Jupiter AI"
                  value="v3.0.0"
                  onPress={() => {
                    triggerHaptic(10);
                    setSubScreen("about");
                  }}
                  palette={palette}
                />

                {user && (
                  <>
                    <View
                      style={[
                        styles.cardDivider,
                        { backgroundColor: palette.borderSubtle },
                      ]}
                    />
                    <SettingsRow
                      icon={LogOut}
                      iconBg="rgba(239, 68, 68, 0.15)"
                      iconColor={palette.danger}
                      title="Log Out"
                      isDanger
                      onPress={() => {
                        triggerHaptic(15);
                        onRequestLogout?.();
                      }}
                      palette={palette}
                    />
                  </>
                )}
              </View>

              {/* DEVELOPER / BACKEND API URL (Discreetly at bottom) */}
              <View style={styles.devOptionsWrap}>
                <Pressable
                  onPress={() => {
                    triggerHaptic(8);
                    setSubScreen("dev");
                  }}
                  style={styles.devOptionsTrigger}
                >
                  <Server size={13} color={palette.textMuted} />
                  <Text style={[styles.devOptionsText, { color: palette.textMuted }]}>
                    Server connection: {apiUrlInput.replace(/^https?:\/\//, "")}
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          {/* ACCOUNT SUB-SCREEN */}
          {subScreen === "account" && user && (
            <View style={styles.subScreenContainer}>
              <View
                style={[
                  styles.insetGroupCard,
                  styles.accountCardPadding,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                    alignItems: "center",
                  },
                ]}
              >
                {/* Large Avatar with Camera button */}
                <Pressable onPress={pickAvatar} style={styles.avatarLargeWrapper}>
                  <Avatar user={{ ...user, avatar: avatarDraft }} size={78} />
                  <View
                    style={[
                      styles.avatarCameraBadge,
                      {
                        backgroundColor: palette.accent,
                        borderColor: palette.bgSurface,
                      },
                    ]}
                  >
                    <Camera size={15} color="#ffffff" />
                  </View>
                </Pressable>
                <Text style={[styles.avatarHint, { color: palette.textMuted }]}>
                  Tap avatar to choose a photo
                </Text>

                {/* Display Name Input */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                    Display Name
                  </Text>
                  <TextInput
                    value={nameInput}
                    onChangeText={setNameInput}
                    placeholder="Your name"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.formInput,
                      {
                        backgroundColor: palette.bgInput,
                        borderColor: palette.borderDefault,
                        color: palette.textPrimary,
                      },
                    ]}
                  />
                </View>

                {/* Email (Read Only) */}
                <View style={styles.fieldBlock}>
                  <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
                    Email
                  </Text>
                  <View
                    style={[
                      styles.formInput,
                      styles.readOnlyInput,
                      {
                        backgroundColor: palette.bgSurfaceElevated,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={{ color: palette.textPrimary, fontSize: 14 }}>
                      {user.email}
                    </Text>
                  </View>
                  <Text style={[styles.fieldHelpText, { color: palette.textMuted }]}>
                    Your email is managed by your account provider.
                  </Text>
                </View>

                {profileMsg ? (
                  <Text style={[styles.statusMsg, { color: palette.accent }]}>
                    {profileMsg}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleSaveProfile}
                  disabled={savingProfile}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.accent, marginTop: 10 },
                  ]}
                >
                  {savingProfile ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Save Profile</Text>
                  )}
                </Pressable>
              </View>

              <SectionHeader title="ACCOUNT SECURITY" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <SettingsRow
                  icon={LogOut}
                  iconBg="rgba(239, 68, 68, 0.15)"
                  iconColor={palette.danger}
                  title="Log Out"
                  isDanger
                  onPress={() => {
                    triggerHaptic(15);
                    onRequestLogout?.();
                  }}
                  palette={palette}
                />

                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />

                {!confirmDelete ? (
                  <SettingsRow
                    icon={Trash2}
                    iconBg="rgba(239, 68, 68, 0.15)"
                    iconColor={palette.danger}
                    title="Delete Account"
                    subtitle="Permanently erase account and history"
                    isDanger
                    onPress={() => {
                      triggerHaptic(20);
                      setConfirmDelete(true);
                    }}
                    palette={palette}
                  />
                ) : (
                  <View
                    style={[
                      styles.deleteConfirmBox,
                      { backgroundColor: palette.dangerSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.deleteConfirmTitle,
                        { color: palette.danger },
                      ]}
                    >
                      Are you sure you want to delete your account?
                    </Text>
                    <Text
                      style={[
                        styles.deleteConfirmDesc,
                        { color: palette.textPrimary },
                      ]}
                    >
                      This will immediately and permanently delete your profile, saved
                      conversations, and shared snapshots.
                    </Text>
                    <View style={styles.deleteConfirmActions}>
                      <Pressable
                        onPress={() => setConfirmDelete(false)}
                        disabled={deletingAcct}
                        style={[
                          styles.actionBtnSecondary,
                          { backgroundColor: palette.bgSurfaceSolid },
                        ]}
                      >
                        <Text
                          style={{
                            color: palette.textPrimary,
                            fontWeight: "600",
                          }}
                        >
                          Cancel
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={handleDeleteAccountConfirm}
                        disabled={deletingAcct}
                        style={[
                          styles.actionBtnDanger,
                          { backgroundColor: palette.danger },
                        ]}
                      >
                        {deletingAcct ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Text
                            style={{
                              color: "#ffffff",
                              fontWeight: "600",
                            }}
                          >
                            Delete Forever
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* PERSONALIZATION SUB-SCREEN (Website Setting) */}
          {subScreen === "personalization" && user && (
            <View style={styles.subScreenContainer}>
              <View
                style={[
                  styles.insetGroupCard,
                  styles.accountCardPadding,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.personalizationTitle,
                    { color: palette.textPrimary },
                  ]}
                >
                  Custom Instructions
                </Text>
                <Text
                  style={[
                    styles.personalizationDesc,
                    { color: palette.textSecondary },
                  ]}
                >
                  What would you like Jupiter AI to know about you to provide better
                  responses? (E.g. your role, preferred programming languages, or tone).
                </Text>

                <TextInput
                  value={personaInput}
                  onChangeText={setPersonaInput}
                  multiline
                  numberOfLines={6}
                  maxLength={2000}
                  placeholder="e.g. I am a full-stack React and Node developer. Keep code explanations concise with TypeScript examples."
                  placeholderTextColor={palette.textMuted}
                  textAlignVertical="top"
                  style={[
                    styles.personaTextArea,
                    {
                      backgroundColor: palette.bgInput,
                      borderColor: palette.borderDefault,
                      color: palette.textPrimary,
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.characterCount,
                    { color: palette.textMuted },
                  ]}
                >
                  {personaInput.length} / 2000
                </Text>

                {personaMsg ? (
                  <Text style={[styles.statusMsg, { color: palette.accent }]}>
                    {personaMsg}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleSavePersona}
                  disabled={savingPersona}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.accent, marginTop: 12 },
                  ]}
                >
                  {savingPersona ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Save Instructions</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          {/* SHARED LINKS SUB-SCREEN (Website Setting) */}
          {subScreen === "shares" && user && (
            <View style={styles.subScreenContainer}>
              <Text
                style={[
                  styles.sharedNoticeText,
                  { color: palette.textSecondary },
                ]}
              >
                Links are public to anyone who has them. Revoking a link stops future
                access.
              </Text>

              {loadingShares ? (
                <View style={styles.centerLoading}>
                  <ActivityIndicator size="small" color={palette.accent} />
                </View>
              ) : shares.length === 0 ? (
                <View
                  style={[
                    styles.insetGroupCard,
                    styles.accountCardPadding,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderSubtle,
                      alignItems: "center",
                      paddingVertical: 36,
                    },
                  ]}
                >
                  <Link2 size={32} color={palette.textMuted} />
                  <Text
                    style={{
                      color: palette.textPrimary,
                      fontSize: 15,
                      fontWeight: "600",
                      marginTop: 10,
                    }}
                  >
                    No shared conversations yet
                  </Text>
                  <Text
                    style={{
                      color: palette.textMuted,
                      fontSize: 13,
                      textAlign: "center",
                      marginTop: 4,
                    }}
                  >
                    You can share a conversation using the share icon in the chat header.
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.insetGroupCard,
                    {
                      backgroundColor: palette.bgSurface,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  {shares.map((share, idx) => {
                    const token = share.token || share.shareToken;
                    const isCopied = copiedToken === token;
                    return (
                      <React.Fragment key={token || idx}>
                        {idx > 0 && (
                          <View
                            style={[
                              styles.cardDivider,
                              { backgroundColor: palette.borderSubtle },
                            ]}
                          />
                        )}
                        <View style={styles.shareItemRow}>
                          <View style={styles.shareItemInfo}>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.shareItemTitle,
                                { color: palette.textPrimary },
                              ]}
                            >
                              {share.title || "Conversation Snapshot"}
                            </Text>
                            <Text
                              style={[
                                styles.shareItemDate,
                                { color: palette.textMuted },
                              ]}
                            >
                              {share.createdAt
                                ? new Date(share.createdAt).toLocaleDateString()
                                : "Shared"}
                            </Text>
                          </View>

                          <View style={styles.shareItemActions}>
                            <Pressable
                              onPress={() => handleCopyShare(token)}
                              style={[
                                styles.shareBtn,
                                {
                                  backgroundColor: isCopied
                                    ? palette.successSoft
                                    : palette.bgSurfaceElevated,
                                },
                              ]}
                            >
                              {isCopied ? (
                                <Check size={14} color={palette.success} />
                              ) : (
                                <Copy size={14} color={palette.textSecondary} />
                              )}
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: "600",
                                  color: isCopied
                                    ? palette.success
                                    : palette.textSecondary,
                                }}
                              >
                                {isCopied ? "Copied" : "Copy"}
                              </Text>
                            </Pressable>

                            <Pressable
                              onPress={() => handleRevokeShare(token)}
                              style={[
                                styles.shareBtn,
                                { backgroundColor: palette.dangerSoft },
                              ]}
                            >
                              <Trash2 size={14} color={palette.danger} />
                            </Pressable>
                          </View>
                        </View>
                      </React.Fragment>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* ABOUT SUB-SCREEN */}
          {subScreen === "about" && (
            <View style={styles.subScreenContainer}>
              <View
                style={[
                  styles.insetGroupCard,
                  styles.accountCardPadding,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                    alignItems: "center",
                  },
                ]}
              >
                <BrandGlyph
                  size={52}
                  color={palette.accent}
                  detailColor={palette.bgSurface}
                />
                <Text
                  style={[
                    styles.aboutBrandTitle,
                    { color: palette.textPrimary, marginTop: 12 },
                  ]}
                >
                  Jupiter AI
                </Text>
                <Text
                  style={[styles.aboutBrandVersion, { color: palette.textMuted }]}
                >
                  Version 3.0.0 (Mobile Interface)
                </Text>
                <Text
                  style={[
                    styles.aboutBrandDesc,
                    { color: palette.textSecondary, marginTop: 10 },
                  ]}
                >
                  High-performance AI chat interface designed for seamless mobile
                  conversations and interactive Mermaid diagrams.
                </Text>
              </View>

              <SectionHeader title="INFORMATION" palette={palette} />
              <View
                style={[
                  styles.insetGroupCard,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <SettingsRow
                  title="Terms of Service"
                  value="Standard"
                  palette={palette}
                />
                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />
                <SettingsRow
                  title="Privacy Policy"
                  value="Protected"
                  palette={palette}
                />
                <View
                  style={[
                    styles.cardDivider,
                    { backgroundColor: palette.borderSubtle },
                  ]}
                />
                <SettingsRow
                  title="Developer"
                  value="Srikant Panda"
                  palette={palette}
                />
              </View>
            </View>
          )}

          {/* DEVELOPER SETTINGS SUB-SCREEN */}
          {subScreen === "dev" && (
            <View style={styles.subScreenContainer}>
              <View
                style={[
                  styles.insetGroupCard,
                  styles.accountCardPadding,
                  {
                    backgroundColor: palette.bgSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Server size={18} color={palette.accent} />
                  <Text
                    style={[
                      styles.rowTitle,
                      { color: palette.textPrimary, fontSize: 16 },
                    ]}
                  >
                    Backend API URL
                  </Text>
                </View>
                <Text
                  style={[
                    styles.fieldHelpText,
                    { color: palette.textSecondary, marginTop: 4 },
                  ]}
                >
                  Configure custom backend server endpoint for this mobile app instance.
                </Text>

                <TextInput
                  value={apiUrlInput}
                  onChangeText={setApiUrlInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="http://10.0.2.2:3000/api"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: palette.bgInput,
                      borderColor: palette.borderDefault,
                      color: palette.textPrimary,
                      marginTop: 12,
                    },
                  ]}
                />

                <View style={styles.devBtnRow}>
                  <Pressable
                    onPress={handleSaveApiUrl}
                    style={[
                      styles.devActionBtn,
                      { backgroundColor: palette.accent },
                    ]}
                  >
                    <Text style={{ color: "#ffffff", fontWeight: "600", fontSize: 13 }}>
                      {apiSaved ? "Saved!" : "Apply URL"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleResetApiUrl}
                    style={[
                      styles.devActionBtn,
                      {
                        backgroundColor: palette.bgSurfaceSolid,
                        borderWidth: 1,
                        borderColor: palette.borderDefault,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: palette.textSecondary,
                        fontWeight: "600",
                        fontSize: 13,
                      }}
                    >
                      Reset Default
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  navBarLeft: {
    minWidth: 70,
    flexDirection: "row",
    alignItems: "center",
  },
  navBackBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -6,
  },
  navBackText: {
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 2,
  },
  navTitle: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  navBarRight: {
    minWidth: 70,
    alignItems: "flex-end",
  },
  navDoneBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  navDoneText: {
    fontSize: 16,
    fontWeight: "600",
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionHeaderWrap: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 6,
  },
  sectionHeaderText: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  insetGroupCard: {
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardDivider: {
    height: 1,
    marginLeft: 54,
  },
  rowPressable: {
    minHeight: 48,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  rowIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rowTextBody: {
    flex: 1,
    justifyContent: "center",
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "500",
  },
  rowSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  rowRightValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rowValueText: {
    fontSize: 14,
  },
  profileHeroCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  profileHeroTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  profileHeroDetails: {
    flex: 1,
    marginLeft: 14,
  },
  profileHeroName: {
    fontSize: 17,
    fontWeight: "700",
  },
  profileHeroEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  profileTierBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  profileTierText: {
    fontSize: 12,
    fontWeight: "600",
  },
  heroUsageBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  heroUsageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroUsageLabel: {
    fontSize: 12,
  },
  heroUsageValue: {
    fontSize: 12,
    fontWeight: "600",
  },
  heroProgressTrack: {
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    overflow: "hidden",
  },
  heroProgressBar: {
    height: "100%",
    borderRadius: 3,
  },
  heroUsageCaption: {
    fontSize: 11,
    marginTop: 6,
  },
  guestHeroCard: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  guestHeroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  guestHeroBody: {
    flex: 1,
  },
  guestHeroTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  guestHeroDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  guestHeroBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  guestHeroBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  themePillsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  themePill: {
    flex: 1,
    minWidth: "46%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  themePillText: {
    fontSize: 13,
  },
  accentSwatches: {
    flexDirection: "row",
    gap: 8,
  },
  accentSwatchCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  fontSizeSegmentWrap: {
    flexDirection: "row",
    marginHorizontal: 14,
    marginBottom: 14,
    padding: 3,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.15)",
  },
  fontSizeSegment: {
    flex: 1,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
  },
  fontSizeSegmentText: {
    fontSize: 12,
  },
  subScreenContainer: {
    paddingTop: 14,
  },
  accountCardPadding: {
    padding: 16,
  },
  avatarLargeWrapper: {
    position: "relative",
    marginVertical: 6,
  },
  avatarCameraBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarHint: {
    fontSize: 12,
    marginTop: 6,
    marginBottom: 12,
  },
  fieldBlock: {
    width: "100%",
    marginTop: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 6,
  },
  fieldHelpText: {
    fontSize: 12,
    marginTop: 4,
  },
  formInput: {
    width: "100%",
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  readOnlyInput: {
    justifyContent: "center",
  },
  statusMsg: {
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  primaryBtn: {
    width: "100%",
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  deleteConfirmBox: {
    padding: 14,
    borderRadius: 10,
    margin: 10,
  },
  deleteConfirmTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  deleteConfirmDesc: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 4,
  },
  deleteConfirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  actionBtnSecondary: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnDanger: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  personalizationTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  personalizationDesc: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  personaTextArea: {
    width: "100%",
    minHeight: 120,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  characterCount: {
    fontSize: 11,
    textAlign: "right",
    marginTop: 4,
  },
  sharedNoticeText: {
    fontSize: 13,
    lineHeight: 18,
    marginHorizontal: 18,
    marginBottom: 12,
  },
  centerLoading: {
    padding: 32,
    alignItems: "center",
  },
  shareItemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  shareItemInfo: {
    flex: 1,
    marginRight: 10,
  },
  shareItemTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  shareItemDate: {
    fontSize: 12,
    marginTop: 2,
  },
  shareItemActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  aboutBrandTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  aboutBrandVersion: {
    fontSize: 13,
    marginTop: 2,
  },
  aboutBrandDesc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 290,
  },
  devOptionsWrap: {
    paddingVertical: 16,
    alignItems: "center",
  },
  devOptionsTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  devOptionsText: {
    fontSize: 11.5,
  },
  devBtnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  devActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
