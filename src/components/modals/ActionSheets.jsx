import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Trash2, LogOut, ShieldAlert, Calendar } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";

function ConfirmSheet({
  open,
  onClose,
  icon,
  title,
  description,
  confirmLabel,
  danger = true,
  busy = false,
  onConfirm,
}) {
  const { palette, triggerHaptic } = useTheme();

  if (!open) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: palette.bgSheet,
              borderColor: palette.borderDefault,
            },
          ]}
        >
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: danger ? palette.dangerSoft : palette.accentSoft },
            ]}
          >
            {icon}
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>{title}</Text>
          <Text style={[styles.desc, { color: palette.textSecondary }]}>
            {description}
          </Text>

          <View style={styles.btnRow}>
            <Pressable
              onPress={onClose}
              disabled={busy}
              style={[
                styles.cancelBtn,
                {
                  backgroundColor: palette.bgSurfaceSolid,
                  borderColor: palette.borderDefault,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: palette.textPrimary }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic(18);
                onConfirm();
              }}
              disabled={busy}
              style={[
                styles.confirmBtn,
                { backgroundColor: danger ? palette.danger : palette.accent },
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function DeleteModal() {
  const { palette } = useTheme();
  const { deleteTarget, setDeleteTarget, handleDeleteChat } = useChat();
  const [busy, setBusy] = useState(false);

  const onConfirm = async () => {
    if (!deleteTarget?._id) return;
    setBusy(true);
    try {
      await handleDeleteChat(deleteTarget._id);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmSheet
      open={!!deleteTarget}
      onClose={() => !busy && setDeleteTarget(null)}
      icon={<Trash2 size={22} color={palette.danger} />}
      title="Delete Conversation?"
      description={`"${deleteTarget?.topic || "This conversation"}" will be permanently removed.`}
      confirmLabel="Delete"
      busy={busy}
      onConfirm={onConfirm}
    />
  );
}

export function LogoutModal({ open, onClose, onConfirm }) {
  const { palette } = useTheme();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmSheet
      open={open}
      onClose={() => !busy && onClose()}
      icon={<LogOut size={22} color={palette.danger} />}
      title="Sign Out?"
      description="You will need to sign in again to access saved chats and preferences."
      confirmLabel="Sign Out"
      busy={busy}
      onConfirm={handleConfirm}
    />
  );
}

export function ClearHistoryModal({ open, onClose, onConfirm }) {
  const { palette } = useTheme();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmSheet
      open={open}
      onClose={() => !busy && onClose()}
      icon={<ShieldAlert size={22} color={palette.danger} />}
      title="Clear All Conversations?"
      description="All saved conversations and their messages will be permanently deleted."
      confirmLabel="Clear All"
      busy={busy}
      onConfirm={handleConfirm}
    />
  );
}

export function CompleteProfileModal() {
  const { palette, triggerHaptic } = useTheme();
  const { needsAge, completeAgeVerification } = useAuth();
  const [age, setAge] = useState("18");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!needsAge) return null;

  const submit = async () => {
    const parsed = parseInt(age, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 120) {
      setError("Please enter a valid age between 1 and 120.");
      return;
    }
    triggerHaptic(15);
    setError("");
    setBusy(true);
    try {
      await completeAgeVerification(parsed);
    } catch (e) {
      setError(e.message || "Failed to update profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: palette.bgSheet,
              borderColor: palette.borderDefault,
            },
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: palette.accentSoft }]}>
            <Calendar size={22} color={palette.accent} />
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Complete Your Profile
          </Text>
          <Text style={[styles.desc, { color: palette.textSecondary }]}>
            Please confirm your age to finish setting up your Jupiter account.
          </Text>

          <TextInput
            value={age}
            onChangeText={setAge}
            keyboardType="number-pad"
            placeholder="Your age"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: palette.bgInput,
                borderColor: palette.borderDefault,
                color: palette.textPrimary,
              },
            ]}
          />

          {error ? (
            <Text style={{ color: palette.danger, fontSize: 12, textAlign: "center" }}>
              {error}
            </Text>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            style={[
              styles.confirmBtn,
              { backgroundColor: palette.accent, width: "100%", marginTop: 4 },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={palette.textOnAccent} />
            ) : (
              <Text style={styles.confirmText}>Continue</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  input: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    textAlign: "center",
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
});
