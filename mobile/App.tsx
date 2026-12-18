import {
  enableNotifications,
  useReminders,
  testNotification,
  checkSchedule,
} from "./src/notifications";
import { Celebration } from "./src/Celebration";
import { createCelebration, dayAward } from "../shared/celebration";
import { quickAmount, recordAmount } from "../shared/api";
import { Reports } from "./src/Reports";
import { DateField } from "./src/DateField";
import { Badge } from "./src/Status";
import { statusOf, taskDay } from "../shared/status";
import { due } from "../shared/reminders";
import { localTime } from "../shared/api";
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useContext,
} from "react";
import {
  Alert,
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  TextInput,
  StatusBar,
} from "react-native";
import { NavigationContainer, useFocusEffect } from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import {
  client,
  sections,
  route,
  titles,
  single,
  nameOf,
  today,
  pretty,
  shift,
  toggle,
  matches,
} from "../shared/api";
import type { Api, Row, Page, Credentials } from "../shared/api";
import { details, payload } from "../shared/form";
import { origin } from "./src/config";
import { Form } from "./src/Form";
import { s, Button, Loading, green, muted, cream } from "./src/ui";

type Routes = { Reports: undefined; Journal: { path: string } };
type Screen = NativeStackScreenProps<Routes, "Journal">;
const Stack = createNativeStackNavigator<Routes>();
type Session = {
  auth: Credentials;
  setAuth: (c: Credentials | null) => void;
  api: Api;
  date: string;
  select: (day: string) => void;
};
const Context = React.createContext<Session | null>(null);
const key = "notas-journal.session";
function ReportScreen() {
  const { api, date } = useContext(Context)!;
  return <Reports api={api} date={date} />;
}
export default function App() {
  const [auth, set] = useState<Credentials | null>(null),
    [ready, loaded] = useState(false),
    [register, toggleForm] = useState(false);
  const [date, select] = useState(today);
  useEffect(() => {
    SecureStore.getItemAsync(key)
      .then((raw) => {
        if (raw) {
          const data = JSON.parse(raw);
          if (data.origin === origin) set(data.auth);
        }
      })
      .catch(() => Alert.alert("Entre novamente"))
      .finally(() => loaded(true));
  }, []);
  const setAuth = useCallback((c: Credentials | null) => {
    set(c);
    toggleForm(false);
    if (!c) select(today());
    const write = c
      ? SecureStore.setItemAsync(key, JSON.stringify({ auth: c, origin }))
      : SecureStore.deleteItemAsync(key);
    write.catch(() =>
      Alert.alert("Não foi possível atualizar a sessão no aparelho."),
    );
  }, []);
  const api = useMemo(
    () => client(origin, auth?.token || "", () => setAuth(null)),
    [auth?.token, setAuth],
  );
  useReminders(api, auth?.usuario.id ?? null, ready);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {!ready ? (
        <Loading />
      ) : !origin ? (
        <View style={s.center}>
          <Text>
            Configure EXPO_PUBLIC_API_URL antes de gerar o aplicativo.
          </Text>
        </View>
      ) : !auth ? (
        <SafeAreaView style={s.page}>
          <Form
            key={String(register)}
            kind={register ? "cadastro" : "login"}
            save={async (v) => setAuth(await api.login(v, register))}
            cancel={() => toggleForm(!register)}
          />
        </SafeAreaView>
      ) : (
        <Context.Provider value={{ auth, setAuth, api, date, select }}>
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{
                headerTintColor: green,
                headerStyle: { backgroundColor: cream },
                headerShadowVisible: false,
                headerBackButtonDisplayMode: "minimal",
              }}
            >
              <Stack.Screen
                name="Journal"
                component={Journal}
                initialParams={{ path: "" }}
                options={({ route: r }) => {
                  const { kind, id, create, edit } = route(r.params.path);
                  return {
                    title:
                      kind === "inicio"
                        ? "✳  Notas & Journal"
                        : create
                          ? "Adicionar " + single[kind].toLowerCase()
                          : edit
                            ? "Editar " + single[kind].toLowerCase()
                            : id
                              ? single[kind]
                              : titles[kind],
                  };
                }}
              />
              <Stack.Screen
                name="Reports"
                component={ReportScreen}
                options={{ title: "Relatórios de hábitos" }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </Context.Provider>
      )}
    </SafeAreaProvider>
  );
}

function Meter({ row }: { row: Row }) {
  const p = row.progresso;
  if (!p) return null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.sub}>
        {p.total} / {p.metaDiaria} {row.unidadeMedida} ·{" "}
        {p.percentual.toLocaleString("pt-BR")}%{" "}
        {row.tipo === "abandonar" ? "do limite" : ""}
      </Text>
      <View style={s.track}>
        <View
          style={[
            s.bar,
            { backgroundColor: statusOf(row)?.accent },
            { width: (Math.min(p.percentual, 100) + "%") as `${number}%` },
          ]}
        />
      </View>
    </View>
  );
}
type Line = { group: string; item?: Row; heading?: string; empty?: boolean };
function Journal({ navigation, route: screen }: Screen) {
  const { api, date, select, auth, setAuth } = useContext(Context)!;
  const { path } = screen.params;
  const { kind, resource, base, create, edit, id } = route(path);
  const home = kind === "inicio";
  const [clock, setClock] = useState(() => localTime());
  useFocusEffect(
    useCallback(() => {
      if (!home) return;
      setClock(localTime());
      const timer = setInterval(() => setClock(localTime()), 15000);
      return () => clearInterval(timer);
    }, [home]),
  );
  const [celebrate] = useState(createCelebration);
  const [reward, announce] = useState("");
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => announce(""), 3500);
    return () => clearTimeout(timer);
  }, [reward]);
  const [data, show] = useState<Page>(),
    [q, search] = useState(""),
    [error, fail] = useState("");
  const [version, reload] = useState(0),
    [loading, load] = useState(true),
    [busy, wait] = useState(false);
  const refresh = () => reload((n) => n + 1);
  const open = (path: string) => navigation.push("Journal", { path });
  useFocusEffect(
    useCallback(() => {
      let live = true;
      load(true);
      fail("");
      api
        .load(path, date)
        .then((p) => {
          if (live) {
            show(p);
            if (home) announce(celebrate(p, date, auth.usuario.id));
          }
        })
        .catch((e) => {
          if (live) fail(e.message);
        })
        .finally(() => {
          if (live) load(false);
        });
      return () => {
        live = false;
      };
    }, [api, path, date, version]),
  );
  const row = data?.item;
  const notice = home ? due(data, date, clock) : "";
  const mutate = async (action: () => Promise<void>) => {
    if (busy) return;
    wait(true);
    try {
      await action();
    } catch (e) {
      Alert.alert("Não foi possível concluir", (e as Error).message);
    } finally {
      wait(false);
    }
  };
  const remove = () =>
    Alert.alert(
      "Confirmar exclusão",
      kind === "conta"
        ? "A conta e todos os seus dados serão excluídos permanentemente."
        : kind === "habitos"
          ? "O hábito e todos os registros serão excluídos."
          : "Excluir este item permanentemente?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () =>
            mutate(async () => {
              await api.request(resource, "DELETE");
              if (kind === "conta") setAuth(null);
              else navigation.goBack();
            }),
        },
      ],
    );
  const calendar = (
    <View style={[s.row, { justifyContent: "space-between" }]}>
      <Button text="‹ Dia" action={() => select(shift(date, -1))} />
      <View style={s.grow}>
        <DateField
          compact
          required
          type="date"
          label="Dia da agenda"
          value={date}
          change={select}
        />
      </View>
      <Button text="Dia ›" action={() => select(shift(date, 1))} />
    </View>
  );
  const tabs = (
    <View style={s.tabs}>
      {["inicio", ...sections, "conta"].map((k) => (
        <Pressable
          accessibilityRole="button"
          key={k}
          onPress={() => {
            if (k === kind) return;
            if (k === "inicio") navigation.popToTop();
            else if (home) open(k);
            else navigation.replace("Journal", { path: k });
          }}
          style={{ alignItems: "center", gap: 3, paddingVertical: 4 }}
        >
          <Text style={{ fontSize: 21, color: k === kind ? green : muted }}>
            {
              (
                {
                  inicio: "☀",
                  tarefas: "☑",
                  habitos: "◉",
                  notas: "▤",
                  conta: "◎",
                } as Record<string, string>
              )[k]
            }
          </Text>
          <Text
            style={{
              fontWeight: k === kind ? "700" : "400",
              fontSize: 12,
              color: k === kind ? green : muted,
            }}
          >
            {k === "inicio"
              ? "Meu dia"
              : k === "conta"
                ? "Conta"
                : titles[k as keyof typeof titles]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  const retry = error ? (
    <View style={s.card}>
      <Text style={s.error}>{error}</Text>
      <Button text="Tentar de novo" action={refresh} />
    </View>
  ) : null;
  if (!data)
    return (
      <SafeAreaView edges={["bottom"]} style={s.page}>
        {loading ? <Loading /> : <View style={s.center}>{retry}</View>}
        {(home || kind === "conta") && (
          <Button text="Sair" action={() => setAuth(null)} />
        )}
      </SafeAreaView>
    );
  if (kind !== "inicio" && (create || edit))
    return (
      <SafeAreaView style={s.page} edges={["bottom"]}>
        <Form
          kind={kind}
          date={date}
          row={row}
          habits={data.habits}
          parent={data.parent}
          cancel={() => navigation.goBack()}
          save={async (v) => {
            if (v.horarioLembrete && v.horarioLembrete !== row?.horarioLembrete)
              await enableNotifications();
            const result = await api.request<Row>(
              resource,
              edit ? "PUT" : "POST",
              payload(kind, v, row, data.parent),
            );
            if (kind === "conta")
              setAuth({
                ...auth,
                usuario: {
                  ...auth.usuario,
                  nome: result.nome!,
                  email: result.email!,
                },
              });
            if (create && kind === "tarefas") {
              select(taskDay(result));
              navigation.popToTop();
              return;
            }
            navigation.goBack();
          }}
        />
      </SafeAreaView>
    );
  const lines: Line[] = [];
  function group(group: string, items: Row[], heading: string) {
    lines.push({ group, heading });
    const list = q ? items.filter((i) => matches(i, q)) : items;
    if (!list.length) lines.push({ group, empty: true });
    for (const item of list) lines.push({ group, item });
  }
  if (home) {
    group("tarefas", data.items, "Tarefas");
    group("habitos", data.habits, "Hábitos");
    group("notas", data.notes, "Notas");
  } else if (row && kind === "habitos")
    group(path + "/registros", data.records, "Histórico");
  else if (!row) group(base, data.items, titles[kind]);
  function render({ item: line }: { item: Line }) {
    const { group, item, heading } = line;
    if (heading)
      return (
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text style={s.title}>{heading}</Text>
          {!(row && kind === "habitos") && (
            <Button text="+ Adicionar" action={() => open(group + "/novo")} />
          )}
        </View>
      );
    if (!item)
      return (
        <Text style={s.sub}>
          {q
            ? "Nenhum resultado."
            : home
              ? "Nenhum item para este dia."
              : "Nenhum item cadastrado."}
        </Text>
      );
    const status = statusOf(item);
    const done = status?.tone === "done";
    return (
      <View
        style={[
          s.card,
          s.row,
          status && {
            backgroundColor: status.bg,
            borderLeftWidth: 4,
            borderLeftColor: status.accent,
          },
          group === "notas" && { backgroundColor: "#fff0cf" },
        ]}
      >
        {group === "tarefas" && (
          <Button
            text={done ? "✓" : "○"}
            accessibilityLabel={done ? "Reabrir tarefa" : "Concluir tarefa"}
            solid={done}
            disabled={busy}
            action={() =>
              mutate(async () => {
                await api.request(group + "/" + item.id, "PUT", toggle(item));
                refresh();
              })
            }
          />
        )}
        <Pressable
          accessibilityRole="button"
          style={[s.grow, { gap: 5 }]}
          onPress={() => open(group + "/" + item.id)}
        >
          {item.imagem && (
            <Image
              source={{ uri: item.imagem }}
              style={[s.photo, { height: 112 }]}
            />
          )}
          <Text
            style={[
              s.bold,
              done &&
                group === "tarefas" && {
                  textDecorationLine: "line-through",
                  color: muted,
                },
            ]}
          >
            {item.dataHora ? recordAmount(item) : nameOf(item)}
          </Text>
          {!!item.dataHora && (
            <Text style={s.sub}>
              {pretty(item.dataHora)} {item.observacao}
            </Text>
          )}
          {!!item.conteudo && (
            <Text style={s.sub} numberOfLines={3}>
              {item.conteudo}
            </Text>
          )}
          <Badge row={item} />
          {!!item.dataPrevista && (
            <Text style={s.sub}>{pretty(item.dataPrevista)}</Text>
          )}
          {!!item.horarioLembrete && (
            <Text style={s.sub}>
              Lembrete · {item.horarioLembrete.slice(0, 5)}
            </Text>
          )}
          <Meter row={item} />
        </Pressable>
        {group === "habitos" && (
          <Button
            text="+"
            accessibilityLabel={
              quickAmount(item)
                ? "Adicionar " +
                  quickAmount(item) +
                  " " +
                  item.unidadeMedida +
                  " a " +
                  item.titulo
                : "Meta atingida"
            }
            disabled={busy || !quickAmount(item)}
            action={() =>
              mutate(async () => {
                await api.addQuarter(item, date);
                refresh();
              })
            }
          />
        )}
      </View>
    );
  }
  return (
    <SafeAreaView style={s.page} edges={["bottom", "left", "right"]}>
      <FlatList
        data={lines}
        keyExtractor={(l) =>
          l.group + ":" + (l.item?.id ?? l.heading ?? "empty")
        }
        renderItem={render}
        contentContainerStyle={s.pad}
        keyboardShouldPersistTaps="handled"
        refreshing={loading}
        onRefresh={refresh}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            {retry}
            {!!notice && (
              <Text accessibilityRole="alert" style={s.bold}>
                Lembrete · {notice}
              </Text>
            )}
            {(home || kind === "habitos") && calendar}
            {(home || path === "habitos") && (
              <Button
                text="Relatórios de hábitos"
                action={() => navigation.push("Reports")}
              />
            )}
            {home ? (
              <View style={s.hero}>
                {!!dayAward(data, date) && (
                  <Text style={[s.bold, { color: green }]}>
                    🏅 {dayAward(data, date)}
                  </Text>
                )}
                <View style={s.sun} />
                <Text style={s.heading}>
                  Olá, {auth.usuario.nome.split(" ")[0]}!
                </Text>
                <Text style={s.text}>
                  {data.items.filter((r) => r.status === "concluida").length} de{" "}
                  {data.items.length}{" "}
                  {data.items.length === 1
                    ? "tarefa concluída"
                    : "tarefas concluídas"}
                </Text>
              </View>
            ) : row ? (
              <View style={s.card}>
                <Text style={s.heading}>{nameOf(row)}</Text>
                {!!row.imagem && (
                  <Image
                    resizeMode="contain"
                    style={s.photo}
                    source={{ uri: row.imagem }}
                  />
                )}
                <Badge row={row} />
                <Meter row={row} />
                {kind === "habitos" && (
                  <>
                    <Button
                      solid
                      text={
                        row.tipoRegistro === "check"
                          ? "Registrar check"
                          : "Registrar quantidade"
                      }
                      action={() => open(path + "/registros/novo")}
                    />
                    <Button
                      text="Editar hábito"
                      action={() => open(path + "/editar")}
                    />
                  </>
                )}
                {details(kind, row, data.habits).map(([key, value]) => (
                  <View key={key}>
                    <Text style={s.sub}>{key}</Text>
                    <Text selectable style={s.text}>
                      {value}
                    </Text>
                  </View>
                ))}
                <View style={s.wrap}>
                  {kind !== "habitos" && (
                    <Button
                      solid
                      text="Editar"
                      action={() => open(path + "/editar")}
                    />
                  )}
                  {kind === "conta" && (
                    <>
                      <Button
                        text="Ativar notificações"
                        action={async () => {
                          if (await enableNotifications())
                            Alert.alert("Notificações ativadas");
                        }}
                      />
                      <Button
                        text="Testar notificação"
                        action={testNotification}
                      />
                      <Button text="Ver agendamentos" action={checkSchedule} />
                      <Button text="Sair" action={() => setAuth(null)} />
                    </>
                  )}
                  <Button
                    disabled={busy}
                    danger
                    text={kind === "conta" ? "Excluir conta" : "Excluir"}
                    action={remove}
                  />
                </View>
              </View>
            ) : kind === "registros" ? (
              <TextInput
                style={s.input}
                placeholder="Buscar…"
                placeholderTextColor={muted}
                value={q}
                onChangeText={search}
              />
            ) : null}
          </View>
        }
      />
      {(home || (!id && kind !== "registros")) && tabs}
      {home && reward && <Celebration message={reward} />}
    </SafeAreaView>
  );
}
