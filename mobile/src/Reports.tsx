import { useCallback, useState } from "react";
import { FlatList, View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { type Api, today } from "../../shared/api";
import {
  historyFor,
  range,
  move,
  periods,
  weekdays,
  months,
  summarize,
  explanation,
  type History,
  type Period,
  type Report,
} from "../../shared/report";
import { Button, s, muted, ink, Loading } from "./ui";

function Calendar({
  report,
  period,
  zoom,
}: {
  report: Report;
  period: ReturnType<typeof range>;
  zoom: (date: string) => void;
}) {
  const { h, color, cells, completed, eligible, percent, goal } = report;
  const [selected, pick] = useState("");
  const year = period.mode === "Ano";
  const slots = [...Array<null>(period.offset).fill(null), ...cells];
  return (
    <View style={[s.card, { padding: 13, gap: 8 }]}>
      <View style={s.row}>
        <View
          style={{
            width: 11,
            height: 11,
            borderRadius: 6,
            backgroundColor: color,
          }}
        />
        <Text style={[s.title, s.grow]}>{h.titulo}</Text>
        <Text style={[s.title, { color }]}>{percent}</Text>
      </View>
      <Text style={s.sub}>
        {goal} · {completed} de {eligible} dias cumpridos
        {h.status === "arquivado" ? " · Arquivado" : ""}
      </Text>
      {report.exceededDays > 0 && (
        <Text style={{ color: "#b32e38", fontWeight: "700" }}>
          Limite excedido em {report.exceededDays}{" "}
          {report.exceededDays === 1 ? "dia" : "dias"}
        </Text>
      )}
      {year ? (
        <View>
          <View style={{ flexDirection: "row" }}>
            {months.map((m, i) => (
              <Text key={m} style={css.month}>
                {m}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: "row" }}>
            {Array.from({ length: Math.ceil(slots.length / 7) }, (_, i) => (
              <View key={i} style={s.grow}>
                {slots.slice(i * 7, i * 7 + 7).map((d, index) => (
                  <View
                    key={index}
                    style={{
                      margin: 0.5,
                      height: 10,
                      borderRadius: 1.5,
                      backgroundColor: d?.bg || "transparent",
                    }}
                  />
                ))}
              </View>
            ))}
          </View>
          <View style={css.overlay}>
            {months.map((m, i) => (
              <Pressable
                key={m}
                accessibilityLabel={"Abrir " + m}
                accessibilityRole="button"
                style={s.grow}
                onPress={() =>
                  zoom(
                    period.start.slice(0, 5) +
                      String(i + 1).padStart(2, "0") +
                      "-01",
                  )
                }
              />
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: "row" }}>
            {weekdays.map((w) => (
              <Text key={w} style={[css.month, { fontSize: 12 }]}>
                {w}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {slots.map((d, i) => (
              <View key={i} style={{ width: "14.28%", padding: 1.5 }}>
                {d && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={d.description}
                    accessibilityState={{ selected: selected === d.date }}
                    style={[
                      css.day,
                      {
                        backgroundColor: d.bg,
                        borderColor: selected === d.date ? ink : "transparent",
                      },
                    ]}
                    onPress={() => pick(d.date)}
                  >
                    <Text
                      style={{
                        fontWeight: "600",
                        fontSize: 13,
                        color: d.done || d.exceeded ? "white" : ink,
                      }}
                    >
                      {Number(d.date.slice(8))}
                    </Text>
                    {(d.done || d.exceeded) && (
                      <Text
                        style={{ color: "white", fontSize: 11, lineHeight: 12 }}
                      >
                        {d.exceeded ? "×" : "✓"}
                      </Text>
                    )}
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </>
      )}
      <Text accessibilityLiveRegion="polite" style={s.sub}>
        {year
          ? "Toque em um mês para ampliar."
          : cells.find((d) => d.date === selected)?.description ||
            "Toque no dia para ver a quantidade."}
      </Text>
    </View>
  );
}
export function Reports({ api, date }: { api: Api; date: string }) {
  const [anchor, set] = useState(date),
    [mode, choose] = useState<Period>("Semana");
  const [items, show] = useState<History[]>(),
    [error, fail] = useState("");
  const [loading, wait] = useState(true),
    [version, reload] = useState(0);
  const refresh = () => reload((x) => x + 1);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      wait(true);
      fail("");
      historyFor(api)
        .then((data) => {
          if (live) show(data);
        })
        .catch((e) => {
          if (live) fail(e.message);
        })
        .finally(() => {
          if (live) wait(false);
        });
      return () => {
        live = false;
      };
    }, [api, version]),
  );
  const period = range(anchor, mode);
  return (
    <SafeAreaView style={s.page} edges={["bottom", "left", "right"]}>
      <View style={{ padding: 14, gap: 10 }}>
        <View style={s.row}>
          {periods.map((m) => (
            <View style={s.grow} key={m}>
              <Button text={m} solid={mode === m} action={() => choose(m)} />
            </View>
          ))}
        </View>
        <View style={[s.row, { gap: 5 }]}>
          <Button
            text="‹"
            accessibilityLabel="Anterior"
            action={() => set(move(anchor, mode, -1))}
          />
          <Text style={[s.bold, s.grow, { textAlign: "center" }]}>
            {period.label}
          </Text>
          <Button
            text="›"
            accessibilityLabel="Próximo"
            action={() => set(move(anchor, mode, 1))}
          />
          <Button text="Hoje" action={() => set(today())} />
        </View>
      </View>
      {error ? (
        <View style={s.center}>
          <Text style={s.error}>{error}</Text>
          <Button text="Tentar de novo" action={refresh} />
        </View>
      ) : !items ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          contentContainerStyle={{
            gap: 12,
            paddingHorizontal: 14,
            paddingBottom: 30,
          }}
          refreshing={loading}
          onRefresh={refresh}
          keyExtractor={(item) => String(item.h.id)}
          ListEmptyComponent={
            <Text style={s.sub}>
              Crie um hábito para acompanhar seu progresso.
            </Text>
          }
          ListFooterComponent={<Text style={s.sub}>{explanation}</Text>}
          renderItem={({ item }) => (
            <Calendar
              key={mode + period.start}
              report={summarize(item, period)}
              period={period}
              zoom={(d) => {
                set(d);
                choose("Mês");
              }}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
const css = StyleSheet.create({
  month: {
    textAlign: "center",
    fontSize: 10,
    color: muted,
    flex: 1,
    paddingVertical: 5,
  },
  day: {
    height: 44,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
  },
  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
  },
});
