import React from "react";
import { View, Text, Modal, Pressable, ScrollView, StyleSheet } from "react-native";
import { Check, Zap, Sparkles, X } from "lucide-react-native";
import { useChat } from "../../context/ChatContext";
import { useTheme } from "../../context/ThemeContext";

export default function ModelSheet({ open, onClose }) {
  const { model, setModel, MODELS, MODEL_METADATA } = useChat();
  const { palette, triggerHaptic } = useTheme();

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bgSheet,
              borderTopColor: palette.borderDefault,
            },
          ]}
        >
          <View style={styles.handleBar}>
            <View
              style={[styles.handle, { backgroundColor: palette.borderStrong }]}
            />
          </View>

          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Select Model
              </Text>
              <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
                Choose the AI engine for your conversation
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {MODELS.map((id) => {
              const meta = MODEL_METADATA[id] || {
                name: id.split("/").pop().replace(/[-_]+/g, " "),
                desc: "Capable AI intelligence model",
                badge: "Model",
              };
              const isSelected = id === model;

              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    triggerHaptic(15);
                    setModel(id);
                    onClose();
                  }}
                  style={[
                    styles.option,
                    {
                      backgroundColor: isSelected
                        ? palette.bgSurfaceElevated
                        : palette.bgSurface,
                      borderColor: isSelected
                        ? palette.accent
                        : palette.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    {meta.badge === "Pro" ? (
                      <Sparkles size={18} color={palette.accent} />
                    ) : (
                      <Zap size={18} color={palette.accent} />
                    )}
                  </View>

                  <View style={styles.info}>
                    <View style={styles.rowTitle}>
                      <Text style={[styles.name, { color: palette.textPrimary }]}>
                        {meta.name}
                      </Text>
                      {meta.badge ? (
                        <View
                          style={[
                            styles.badge,
                            { backgroundColor: palette.bgSurfaceHover },
                          ]}
                        >
                          <Text
                            style={[styles.badgeText, { color: palette.textSecondary }]}
                          >
                            {meta.badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[styles.desc, { color: palette.textSecondary }]}
                    >
                      {meta.desc}
                    </Text>
                  </View>

                  {isSelected ? (
                    <View
                      style={[
                        styles.checkCircle,
                        { backgroundColor: palette.accent },
                      ]}
                    >
                      <Check size={13} color="#ffffff" strokeWidth={3} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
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
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  scrim: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 24,
    maxHeight: "75%",
  },
  handleBar: {
    alignItems: "center",
    paddingVertical: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  list: {
    maxHeight: 420,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  rowTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  name: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  desc: {
    fontSize: 12,
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
