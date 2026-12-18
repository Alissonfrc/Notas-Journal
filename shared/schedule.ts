import {
  active,
  localTime,
  shift,
  type Api,
  type Row,
  type Progress,
} from "./api";

export type Reminder = { id: string; at: number; title: string; body: string };
export function plan(tasks: Row[], habits: Row[], now = new Date(), days = 14) {
  const result: Reminder[] = [];
  const first = localTime(now).slice(0, 10);
  function add(r: Row, day: string, kind: "Tarefa" | "Hábito") {
    const at = new Date(day + "T" + r.horarioLembrete).getTime();
    if (!Number.isFinite(at) || at < now.getTime()) return;
    result.push({
      id: "nj-" + (kind === "Tarefa" ? "t" : "h") + "-" + r.id + "-" + at,
      at,
      title: kind + " • Notas & Journal",
      body: r.titulo!,
    });
  }
  for (const t of tasks) {
    if (!t.horarioLembrete || t.status === "concluida") continue;
    if (t.dataPrevista)
      add(t, localTime(new Date(t.dataPrevista)).slice(0, 10), "Tarefa");
  }
  for (let n = 0; n < days; n++) {
    const day = shift(first, n);
    for (const t of tasks)
      if (!t.dataPrevista && t.status !== "concluida" && t.horarioLembrete)
        add(t, day, "Tarefa");
    for (const h of habits) {
      if (!h.horarioLembrete || !active(h, day)) continue;
      if (
        h.progresso?.data === day &&
        h.tipo !== "abandonar" &&
        h.progresso.total >= h.progresso.metaDiaria
      )
        continue;
      add(h, day, "Hábito");
    }
  }
  return result.sort((a, b) => a.at - b.at);
}

export async function upcoming(api: Api, days = 14) {
  const now = new Date();
  const date = localTime(now).slice(0, 10);
  const [tasks, all] = await Promise.all([
    api.request<Row[]>("tarefas"),
    api.request<Row[]>("habitos"),
  ]);
  const habits = await Promise.all(
    all
      .filter((h) => h.horarioLembrete && h.status === "ativo")
      .map(async (h) => {
        if (!active(h, date) || h.tipo === "abandonar") return h;
        return {
          ...h,
          progresso: await api.request<Progress>(
            "habitos/" + h.id + "/progresso?data=" + date,
          ),
        };
      }),
  );
  return plan(tasks, habits, now, days);
}
