import { useEffect } from "react";
import { Alert, AppState, Platform, Linking } from "react-native";
import * as N from "expo-notifications";
import { upcoming, type Reminder } from "../../shared/schedule";
import type { Api } from "../../shared/api";

const channelId = "journal-lembretes";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function allowed(ask: boolean) {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync(channelId, {
      name: "Lembretes",
      importance: N.AndroidImportance.HIGH,
      sound: "default",
    });
  let permission = await N.getPermissionsAsync();
  if (ask && !permission.granted && permission.canAskAgain)
    permission = await N.requestPermissionsAsync();
  if (Platform.OS === "android" && permission.granted) {
    const channel = await N.getNotificationChannelAsync(channelId);
    if (channel?.importance === N.AndroidImportance.NONE) return false;
  }
  return permission.granted;
}

export async function enableNotifications() {
  try {
    if (await allowed(true)) {
      resync?.();
      return true;
    }
    Alert.alert(
      "Notificações desativadas",
      "Para receber lembretes, permita notificações nos ajustes do aparelho.",
      [
        { text: "Agora não", style: "cancel" },
        { text: "Abrir ajustes", onPress: () => void Linking.openSettings() },
      ],
    );
  } catch (error) {
    console.warn("Permissão de notificações", error);
    Alert.alert(
      "Notificações indisponíveis",
      "O lembrete continuará visível em Meu dia.",
    );
  }
  return false;
}

let resync: (() => void) | undefined;
function failure(error: unknown) {
  Alert.alert(
    "Falha nas notificações",
    error instanceof Error ? error.message : String(error),
  );
}

async function present(title: string, body: string) {
  return N.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      priority: N.AndroidNotificationPriority.HIGH,
    },
    trigger: Platform.OS === "android" ? { channelId } : null,
  });
}

export async function testNotification() {
  if (!(await enableNotifications())) return;
  try {
    await present(
      "Notas & Journal",
      "Teste de notificação local. Seus avisos estão funcionando!",
    );
  } catch (error) {
    failure(error);
  }
}

export async function checkSchedule() {
  try {
    const enabled = await allowed(false);
    if (!enabled) {
      await enableNotifications();
      return;
    }
    resync?.();
    await queue;
    const all = await N.getAllScheduledNotificationsAsync();
    const pending = all
      .filter((entry) => entry.identifier.startsWith("nj-"))
      .map((entry) => ({
        time: Number(entry.identifier.split("-").pop()),
        title: entry.content.body,
      }))
      .filter((entry) => entry.time > Date.now())
      .sort((a, b) => a.time - b.time);
    const next = pending[0];
    const exact =
      Platform.OS === "android"
        ? await N.getExactAlarmPermissionsAsync().catch(() => null)
        : null;
    const info = next
      ? "Próximo lembrete: " +
        next.title +
        " em " +
        new Date(next.time).toLocaleString("pt-BR")
      : "Nenhum lembrete futuro. Confira a data, o horário e se a meta já foi atingida.";
    const buttons = [{ text: "Fechar", onPress: () => {} }];
    if (exact?.canAskAgain && !exact.granted)
      buttons.unshift({
        text: "Permitir alarmes exatos",
        onPress: () => {
          N.requestExactAlarmPermissionsAsync()
            .then(() => resync?.())
            .catch(failure);
        },
      });
    Alert.alert(
      "Agendamentos: " + pending.length,
      info +
        (exact && !exact.granted
          ? "\nO Android pode atrasar os avisos porque os alarmes exatos estão desativados."
          : "") +
        (lastError ? "\nFalha ao sincronizar: " + lastError : ""),
      buttons,
    );
  } catch (error) {
    failure(error);
  }
}

let lastError = "";
async function reconcile(user: number | null, list: Reminder[]) {
  const scheduled = await N.getAllScheduledNotificationsAsync();
  const wanted = new Map(list.slice(0, 60).map((r) => [r.id, r]));
  for (const entry of scheduled) {
    if (
      entry.content.data?.source !== "notas-journal" &&
      !entry.identifier.startsWith("nj-")
    )
      continue;
    const at = Number(entry.identifier.split("-").pop());
    // Não apague um alarme que o Android ainda pode entregar com atraso.
    if (
      user &&
      entry.content.data?.user === user &&
      at <= Date.now() &&
      at > Date.now() - 3600000
    )
      continue;
    const match = wanted.get(entry.identifier);
    if (
      match &&
      entry.content.data?.user === user &&
      match.body === entry.content.body
    ) {
      wanted.delete(entry.identifier);
    } else await N.cancelScheduledNotificationAsync(entry.identifier);
  }
  for (const [identifier, r] of wanted) {
    if (r.at <= Date.now()) continue;
    await N.scheduleNotificationAsync({
      identifier,
      content: {
        title: r.title,
        body: r.body,
        sound: "default",
        priority: N.AndroidNotificationPriority.HIGH,
        data: { source: "notas-journal", user },
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date: new Date(r.at),
        channelId,
      },
    });
  }
}

// Serializa substituições para que um logout também remova agendamentos em andamento.
let queue = Promise.resolve();
export function useReminders(api: Api, user: number | null, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    let live = true,
      version = 0;
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    function clearTimers() {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    }
    function foreground(list: Reminder[]) {
      const ids = new Set(list.map((r) => r.id));
      for (const [id, timer] of timers) {
        if (!ids.has(id) && Number(id.split("-").pop()) > Date.now()) {
          clearTimeout(timer);
          timers.delete(id);
        }
      }
      if (Platform.OS !== "android") return;
      for (const r of list.slice(0, 60)) {
        const delay = r.at - Date.now();
        if (delay > 3600000 || timers.has(r.id)) continue;
        timers.set(
          r.id,
          setTimeout(
            async () => {
              timers.delete(r.id);
              if (
                !live ||
                AppState.currentState !== "active" ||
                Date.now() - r.at > 60000
              )
                return;
              try {
                // Se o Android já entregou o aviso, ele saiu da fila.
                const scheduled = await N.getAllScheduledNotificationsAsync();
                if (!live || !scheduled.some((x) => x.identifier === r.id))
                  return;
                await N.cancelScheduledNotificationAsync(r.id);
                if (live) await present(r.title, r.body);
              } catch (error) {
                console.warn("Lembrete em primeiro plano", error);
              }
            },
            Math.max(0, delay) + 1500,
          ),
        );
      }
    }
    const sync = () => {
      const current = ++version;
      queue = queue
        .then(async () => {
          if (!live || current !== version) return;
          if (!user) return reconcile(null, []);
          const list = await upcoming(api);
          if (!live || current !== version) return;
          const enabled = list.length > 0 && (await allowed(true));
          if (live && current === version) {
            await reconcile(user, enabled ? list : []);
            if (live && current === version) foreground(enabled ? list : []);
            lastError = "";
          }
        })
        .catch((error) => {
          lastError = error.message;
          console.warn("Falha ao sincronizar lembretes", lastError);
        });
    };
    resync = sync;
    sync();
    const stop = api.onChange(sync);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") sync();
    }, 60000);
    return () => {
      live = false;
      clearTimers();
      if (resync === sync) resync = undefined;
      stop();
      sub.remove();
      clearInterval(timer);
    };
  }, [api, user, ready]);
}
