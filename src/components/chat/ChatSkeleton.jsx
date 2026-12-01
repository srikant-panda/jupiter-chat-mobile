import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import { useTheme } from "../../context/ThemeContext";

function usePulseOpacity() {
  const pulse = useRef(new Animated.Value(0.42)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.42,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return pulse;
}

export function ChatSkeleton() {
  const { palette } = useTheme();
  const opacity = usePulseOpacity();
  const blockBg = palette.bgSurfaceSolid;
  const lineBg = palette.bgSurfaceHover;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      {/* User Prompt Skeleton */}
      <View style={styles.userRow}>
        <View
          style={[
            styles.userBubble,
            {
              backgroundColor: palette.bubbleUser,
              borderColor: palette.bubbleUserBorder,
            },
          ]}
        >
          <View style={[styles.line, { width: 190, backgroundColor: lineBg }]} />
          <View style={[styles.line, { width: 130, backgroundColor: lineBg, marginTop: 8 }]} />
        </View>
      </View>

      {/* Assistant Response Skeleton */}
      <View style={styles.asstRow}>
        <View style={styles.asstHeader}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: blockBg,
                borderColor: palette.borderSubtle,
              },
            ]}
          />
          <View style={[styles.badge, { width: 56, backgroundColor: blockBg }]} />
          <View style={[styles.badge, { width: 42, backgroundColor: blockBg }]} />
        </View>

        <View style={styles.paragraph}>
          <View style={[styles.line, { width: "96%", backgroundColor: blockBg }]} />
          <View style={[styles.line, { width: "88%", backgroundColor: blockBg }]} />
          <View style={[styles.line, { width: "74%", backgroundColor: blockBg }]} />
        </View>

        {/* Code / Diagram Card Skeleton */}
        <View
          style={[
            styles.codeCard,
            {
              backgroundColor: palette.codeBg,
              borderColor: palette.codeBorder,
            },
          ]}
        >
          <View
            style={[
              styles.codeHead,
              {
                backgroundColor: palette.codeHeaderBg,
                borderBottomColor: palette.codeBorder,
              },
            ]}
          >
            <View style={[styles.line, { width: 54, height: 10, backgroundColor: lineBg }]} />
            <View style={[styles.line, { width: 38, height: 10, backgroundColor: lineBg }]} />
          </View>
          <View style={styles.codeBody}>
            <View style={[styles.line, { width: "52%", backgroundColor: blockBg }]} />
            <View style={[styles.line, { width: "78%", backgroundColor: blockBg }]} />
            <View style={[styles.line, { width: "61%", backgroundColor: blockBg }]} />
            <View style={[styles.line, { width: "38%", backgroundColor: blockBg }]} />
          </View>
        </View>

        <View style={styles.paragraph}>
          <View style={[styles.line, { width: "90%", backgroundColor: blockBg }]} />
          <View style={[styles.line, { width: "58%", backgroundColor: blockBg }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const DRAWER_SKELETON_WIDTHS = ["82%", "64%", "90%", "56%", "74%", "68%"];

export function DrawerSkeleton() {
  const { palette } = useTheme();
  const opacity = usePulseOpacity();

  return (
    <Animated.View style={[styles.drawerWrap, { opacity }]}>
      {DRAWER_SKELETON_WIDTHS.map((w, idx) => (
        <View
          key={idx}
          style={[
            styles.drawerRow,
            { backgroundColor: palette.bgSurfaceSolid },
          ]}
        >
          <View
            style={[
              styles.line,
              { width: w, height: 12, backgroundColor: palette.bgSurfaceHover },
            ]}
          />
        </View>
      ))}
    </Animated.View>
  );
}

export function TypingDots() {
  const { palette } = useTheme();
  const dot1 = useRef(new Animated.Value(0.35)).current;
  const dot2 = useRef(new Animated.Value(0.35)).current;
  const dot3 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const animateDot = (val, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.35, duration: 320, useNativeDriver: true }),
          Animated.delay(Math.max(0, 480 - delay)),
        ])
      );

    const a1 = animateDot(dot1, 0);
    const a2 = animateDot(dot2, 160);
    const a3 = animateDot(dot3, 320);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.dotsRow}>
      {[dot1, dot2, dot3].map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              backgroundColor: palette.textSecondary,
              opacity: anim,
              transform: [
                {
                  scale: anim.interpolate({
                    inputRange: [0.35, 1],
                    outputRange: [0.85, 1.15],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 18,
    paddingHorizontal: 14,
    gap: 20,
  },
  userRow: {
    alignItems: "flex-end",
  },
  userBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: "82%",
  },
  asstRow: {
    gap: 12,
  },
  asstHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
  },
  badge: {
    height: 12,
    borderRadius: 6,
  },
  paragraph: {
    gap: 9,
  },
  line: {
    height: 12,
    borderRadius: 6,
  },
  codeCard: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
    marginVertical: 4,
  },
  codeHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  codeBody: {
    padding: 14,
    gap: 9,
  },
  drawerWrap: {
    paddingTop: 10,
    gap: 6,
  },
  drawerRow: {
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
