import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  View,
  Text,
  StyleSheet,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { localTime, pretty, shift, today } from "../../shared/api";
import { Button, s, green, ink, muted } from "./ui";

const two = (n: number) => String(n).padStart(2, "0");
type Props = {
  type: string;
  label: string;
  value: string;
  required?: boolean;
  change: (v: string) => void;
  compact?: boolean;
  defaultDay?: string;
};

export function DateField({
  type,
  label,
  value,
  change,
  required,
  compact,
  defaultDay,
}: Props) {
  const hasDate = type !== "time",
    hasTime = type !== "date";
  const [visible, show] = useState(false);
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [time, setTime] = useState("00:00");
  const [tab, setTab] = useState<"date" | "hour" | "minute">("date");
  function choose(d: string) {
    setDay(d);
    setMonth(d.slice(0, 7));
  }
  function open() {
    Keyboard.dismiss();
    choose((hasDate && value.slice(0, 10)) || defaultDay || today());
    setTime(
      (type === "time" ? value.slice(0, 5) : value.slice(11, 16)) ||
        localTime().slice(11),
    );
    setTab(hasDate ? "date" : "hour");
    show(true);
  }
  const start = new Date(month + "-01T12:00:00Z");
  const currentDay = today();
  const offset = start.getUTCDay();
  const days = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
  ).getUTCDate();
  function move(n: number) {
    const next = new Date(start);
    next.setUTCMonth(start.getUTCMonth() + n);
    if (next.getUTCFullYear() >= 1000 && next.getUTCFullYear() <= 9999)
      setMonth(next.toISOString().slice(0, 7));
  }
  const display = value
    ? type === "time"
      ? value.slice(0, 5)
      : pretty(value.slice(0, 10)) +
        (hasTime ? "  ·  " + value.slice(11, 16) : "")
    : hasDate
      ? "Escolher data" + (hasTime ? " e hora" : "")
      : "Escolher horário";
  return (
    <View style={s.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + ", " + display}
        onPress={open}
        style={[
          s.input,
          s.row,
          s.grow,
          { justifyContent: "center", paddingHorizontal: 5 },
        ]}
      >
        <Text style={{ color: green, fontWeight: "600", textAlign: "center" }}>
          {compact && value === today() ? "Hoje · " : ""}
          {display} ▾
        </Text>
      </Pressable>
      {!required && !!value && (
        <Button text="Limpar" action={() => change("")} />
      )}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => show(false)}
      >
        <SafeAreaView style={styles.shade}>
          <View style={styles.sheet}>
            <Text style={s.title}>{label}</Text>
            <View style={s.wrap}>
              {hasDate && (
                <Button
                  text={pretty(day)}
                  solid={tab === "date"}
                  action={() => setTab("date")}
                />
              )}
              {hasTime && (
                <>
                  <Button
                    text={time.slice(0, 2) + " h"}
                    solid={tab === "hour"}
                    action={() => setTab("hour")}
                  />
                  <Button
                    text={time.slice(3) + " min"}
                    solid={tab === "minute"}
                    action={() => setTab("minute")}
                  />
                </>
              )}
            </View>
            <ScrollView
              key={tab}
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ gap: 8 }}
            >
              {tab === "date" ? (
                <>
                  <View style={[s.row, { justifyContent: "space-between" }]}>
                    <Button text="‹" action={() => move(-1)} />
                    <Text style={s.bold}>
                      {start.toLocaleDateString("pt-BR", {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </Text>
                    <Button text="›" action={() => move(1)} />
                  </View>
                  <View style={styles.grid}>
                    {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                      (w) => (
                        <Text key={w} style={[s.sub, styles.week]}>
                          {w}
                        </Text>
                      ),
                    )}
                    {Array.from({ length: offset + days }, (_, i) => {
                      const n = i - offset + 1,
                        d = month + "-" + two(n);
                      if (n < 1) return <View key={i} style={styles.cell} />;
                      return (
                        <Pressable
                          key={i}
                          accessibilityRole="button"
                          accessibilityLabel={pretty(d)}
                          accessibilityState={{ selected: d === day }}
                          style={[
                            styles.cell,
                            d === currentDay && styles.current,
                            d === day && s.solid,
                          ]}
                          onPress={() => {
                            choose(d);
                            if (hasTime) setTab("hour");
                          }}
                        >
                          <Text
                            style={{
                              color: d === day ? "white" : ink,
                              fontWeight: "600",
                            }}
                          >
                            {n}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={s.wrap}>
                    <Button text="Hoje" action={() => choose(today())} />
                    <Button
                      text="Amanhã"
                      action={() => choose(shift(today(), 1))}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Text style={s.sub}>
                    {tab === "hour" ? "Escolha a hora" : "Escolha os minutos"}
                  </Text>
                  <View style={styles.grid}>
                    {Array.from(
                      { length: tab === "hour" ? 24 : 60 },
                      (_, i) => {
                        const v = two(i),
                          selected =
                            v ===
                            (tab === "hour" ? time.slice(0, 2) : time.slice(3));
                        return (
                          <Pressable
                            key={v}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={[
                              styles.cell,
                              { width: "16.66%" },
                              selected && s.solid,
                            ]}
                            onPress={() => {
                              if (tab === "hour") {
                                setTime(v + time.slice(2));
                                setTab("minute");
                              } else setTime(time.slice(0, 3) + v);
                            }}
                          >
                            <Text
                              style={{
                                color: selected ? "white" : ink,
                                fontWeight: "600",
                              }}
                            >
                              {v}
                            </Text>
                          </Pressable>
                        );
                      },
                    )}
                  </View>
                  <Button
                    text="Hora atual"
                    action={() => setTime(localTime().slice(11))}
                  />
                </>
              )}
            </ScrollView>
            <View style={[s.row, { justifyContent: "flex-end" }]}>
              <Button text="Cancelar" action={() => show(false)} />
              <Button
                text="Confirmar"
                solid
                action={() => {
                  change(hasDate ? day + (hasTime ? "T" + time : "") : time);
                  show(false);
                }}
              />
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  shade: {
    flex: 1,
    backgroundColor: "#102a2488",
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  sheet: {
    maxHeight: "96%",
    width: "100%",
    maxWidth: 430,
    padding: 16,
    gap: 12,
    borderRadius: 22,
    backgroundColor: "white",
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: "14.28%",
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  week: {
    width: "14.28%",
    textAlign: "center",
    color: muted,
    paddingBottom: 6,
  },
  current: { borderWidth: 1, borderColor: green },
});
