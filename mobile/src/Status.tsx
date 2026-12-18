import { useEffect, useRef } from "react";
import { Animated, Text, AccessibilityInfo } from "react-native";
import { statusOf } from "../../shared/status";
import type { Row } from "../../shared/api";
export function Badge({ row }: { row: Row }) {
  const state = statusOf(row);
  const done = state?.tone === "done";
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let live = true;
    if (done)
      AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
        if (!live || reduce) return;
        scale.setValue(0.8);
        Animated.spring(scale, {
          toValue: 1,
          friction: 4,
          tension: 130,
          useNativeDriver: true,
        }).start();
      });
    return () => {
      live = false;
      scale.stopAnimation();
      scale.setValue(1);
    };
  }, [done, scale]);
  if (!state) return null;
  return (
    <Animated.View
      style={{
        alignSelf: "flex-start",
        backgroundColor: state.bg,
        borderColor: state.accent,
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 9,
        paddingVertical: 4,
        transform: [{ scale }],
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "700", color: state.ink }}>
        {done ? "★  " : ""}
        {state.label}
      </Text>
    </Animated.View>
  );
}
