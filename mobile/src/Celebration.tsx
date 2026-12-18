import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  View,
  Text,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { pieces } from "../../shared/celebration";

export function Celebration({ message }: { message: string }) {
  const { height } = useWindowDimensions();
  const time = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.announceForAccessibility(message);
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce) return;
      Animated.timing(time, {
        toValue: 1,
        duration: 3100,
        useNativeDriver: true,
      }).start();
    });
    return () => {
      live = false;
      time.stopAnimation();
    };
  }, [message, time]);
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { overflow: "hidden", alignItems: "center" },
      ]}
    >
      {pieces.map((p, i) => {
        const inputRange = [p.delay / 3100, (p.delay + 2100) / 3100];
        const interpolate = (a: number, b: number) =>
          time.interpolate({
            inputRange,
            outputRange: [a, b],
            extrapolate: "clamp",
          });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              top: -24,
              left: (p.x + "%") as `${number}%`,
              width: p.size,
              height: p.size * 1.6,
              borderRadius: i % 3 ? 2 : 10,
              backgroundColor: p.color,
              transform: [
                { translateY: interpolate(0, height + 64) },
                { translateX: interpolate(0, p.drift) },
                {
                  rotate: time.interpolate({
                    inputRange,
                    outputRange: ["0deg", p.turn + "deg"],
                    extrapolate: "clamp",
                  }),
                },
              ],
            }}
          />
        );
      })}
      <View
        style={{
          marginTop: 32,
          marginHorizontal: 18,
          backgroundColor: "#154f42",
          paddingVertical: 18,
          paddingHorizontal: 24,
          borderRadius: 22,
          elevation: 6,
        }}
      >
        <Text
          style={{
            fontWeight: "700",
            fontSize: 19,
            textAlign: "center",
            color: "white",
          }}
        >
          🏆 {message}
        </Text>
      </View>
    </View>
  );
}
