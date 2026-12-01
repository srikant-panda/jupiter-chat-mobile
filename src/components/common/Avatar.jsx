import React from "react";
import { View, Image, Text, StyleSheet } from "react-native";
import { useTheme } from "../../context/ThemeContext";

export default function Avatar({ user, size = 36 }) {
  const { palette } = useTheme();
  const initial = (user?.name || user?.email || "U")[0].toUpperCase();

  if (user?.avatar) {
    return (
      <Image
        source={{ uri: user.avatar }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bgSurfaceElevated,
        }}
      />
    );
  }

  return (
    <View
      style={[
        styles.initialCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.accent,
        },
      ]}
    >
      <Text
        style={{
          color: "#ffffff",
          fontWeight: "700",
          fontSize: Math.round(size * 0.42),
        }}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  initialCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
});
