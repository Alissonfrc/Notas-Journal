import { useEffect } from "react";
import { upcoming, type Reminder } from "../../shared/schedule";
import type { Api } from "../../shared/api";

export async function enableNotifications() {
  if (!window.isSecureContext || !("Notification" in window)) {
    window.alert(
      "Para receber notificações, use HTTPS ou localhost em um navegador compatível. O lembrete continua disponível em Meu dia.",
    );
    return false;
  }
  try {
    if ((await Notification.requestPermission()) === "granted") return true;
  } catch {}
  window.alert(
    "Permita notificações nas configurações do site para receber avisos fora da página.",
  );
  return false;
}

export function useReminders(api: Api, user?: number) {
  useEffect(() => {
    if (!user || !("Notification" in window) || !window.isSecureContext) return;
    let version = 0;
    const timers = new Set<number>();
    const clear = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
    function display(r: Reminder) {
      if (Date.now() - r.at > 60000 || Notification.permission !== "granted")
        return;
      try {
        const alert = new Notification(r.title, { body: r.body, tag: r.id });
        alert.onclick = () => {
          window.focus();
          alert.close();
        };
      } catch {
        console.warn("O navegador não aceita notificações desta página.");
      }
    }
    async function sync() {
      const current = ++version;
      if (Notification.permission !== "granted") {
        clear();
        return;
      }
      try {
        const list = await upcoming(api, 2);
        if (current !== version) return;
        clear();
        for (const r of list) {
          if (r.at > Date.now() + 86400000) break;
          timers.add(
            window.setTimeout(() => display(r), Math.max(0, r.at - Date.now())),
          );
        }
      } catch {
        /* Preserva os avisos anteriores em caso de perda da conexão. */
      }
    }
    const stop = api.onChange(sync);
    const interval = window.setInterval(sync, 60000);
    window.addEventListener("focus", sync);
    window.addEventListener("nj-permission", sync);
    void sync();
    return () => {
      version++;
      clear();
      stop();
      window.clearInterval(interval);
      window.removeEventListener("focus", sync);
      window.removeEventListener("nj-permission", sync);
    };
  }, [api, user]);
}
