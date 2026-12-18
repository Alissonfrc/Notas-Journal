import {
  Pressable,
  Text,
  StyleSheet,
  View,
  ActivityIndicator,
} from "react-native";
export const green = "#205b50",
  ink = "#1d3c35",
  muted = "#617169",
  cream = "#f7f7f1",
  red = "#ae402a";
export function Button({
  text,
  action,
  solid,
  danger,
  disabled,
  accessibilityLabel,
}: {
  text: string;
  action: () => void;
  solid?: boolean;
  danger?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        s.btn,
        solid && s.solid,
        { opacity: disabled || pressed ? 0.56 : 1 },
      ]}
    >
      <Text style={[s.bold, { color: solid ? "white" : danger ? red : green }]}>
        {text}
      </Text>
    </Pressable>
  );
}
export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator color={green} size="large" />
      <Text style={s.sub}>Carregando…</Text>
    </View>
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: cream },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
  },
  pad: { padding: 18, gap: 14, paddingBottom: 48 },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#e3e7de",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
  },
  grow: { flex: 1 },
  heading: { fontSize: 26, fontWeight: "700", letterSpacing: -0.8, color: ink },
  title: { fontSize: 20, fontWeight: "700", color: ink },
  bold: { fontSize: 15, fontWeight: "600", color: ink },
  text: { fontSize: 16, color: ink, lineHeight: 23 },
  sub: { color: muted, fontSize: 14, lineHeight: 20 },
  btn: {
    backgroundColor: "#e9eee6",
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 13,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  solid: { backgroundColor: green },
  input: {
    fontSize: 16,
    padding: 13,
    minHeight: 48,
    color: ink,
    borderWidth: 1,
    borderColor: "#cdd9d1",
    borderRadius: 12,
    backgroundColor: "white",
  },
  hero: {
    backgroundColor: "#f7e4c9",
    borderRadius: 22,
    padding: 22,
    gap: 9,
    overflow: "hidden",
  },
  sun: {
    position: "absolute",
    width: 136,
    height: 136,
    right: -24,
    bottom: -52,
    borderRadius: 80,
    backgroundColor: "#ed955d",
  },
  photo: { width: "100%", height: 215, borderRadius: 12 },
  error: { color: red, fontSize: 15, lineHeight: 22 },
  track: {
    height: 7,
    overflow: "hidden",
    borderRadius: 6,
    backgroundColor: "#e3e9de",
  },
  bar: { height: 7, borderRadius: 6, backgroundColor: green },
  tabs: {
    flexDirection: "row",
    backgroundColor: "white",
    paddingVertical: 8,
    justifyContent: "space-around",
    borderTopColor: "#dce4da",
    borderTopWidth: 1,
  },
});
