import { pretty, shift, today, type Api, type Row } from "./api";

export const periods = ["Semana", "Mês", "Ano"] as const;
export type Period = (typeof periods)[number];
export const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const months = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];
const colors = [
  "#176f63",
  "#7052ad",
  "#af5322",
  "#2663ac",
  "#ad3f6b",
  "#627324",
];
const fmt = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "America/Sao_Paulo",
});
function dateKey(time: string) {
  const parts = fmt.formatToParts(new Date(time));
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
}
const weekday = (d: string) => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7;
export function move(anchor: string, mode: Period, n: number) {
  if (mode === "Semana") return shift(anchor, n * 7);
  const d = new Date(anchor.slice(0, 7) + "-01T12:00:00Z");
  if (mode === "Mês") d.setUTCMonth(d.getUTCMonth() + n);
  else d.setUTCFullYear(d.getUTCFullYear() + n, 0, 1);
  return d.getUTCFullYear() < 1000 || d.getUTCFullYear() > 9999
    ? anchor
    : d.toISOString().slice(0, 10);
}
export function range(anchor: string, mode: Period) {
  const week = mode === "Semana",
    year = mode === "Ano";
  const start = week
    ? shift(anchor, -weekday(anchor))
    : year
      ? anchor.slice(0, 4) + "-01-01"
      : anchor.slice(0, 7) + "-01";
  const end = week
    ? shift(start, 6)
    : year
      ? start.slice(0, 4) + "-12-31"
      : new Date(
          Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 0),
        )
          .toISOString()
          .slice(0, 10);
  const count =
    Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
  const days = Array.from({ length: count }, (_, i) => shift(start, i));
  const label = week
    ? pretty(start).slice(0, start.slice(0, 4) === end.slice(0, 4) ? 5 : 10) +
      " – " +
      pretty(end)
    : year
      ? start.slice(0, 4)
      : new Date(start + "T12:00:00Z").toLocaleDateString("pt-BR", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        });
  return { start, end, days, label, offset: weekday(start), mode };
}
export function groupRecords(h: Row, records: Row[]) {
  const totals = new Map<string, number>();
  for (const r of records) {
    const key = dateKey(r.dataHora!);
    // Soma em unidades de 0,00001 para manter a precisão do PostgreSQL.
    totals.set(
      key,
      (totals.get(key) || 0) + Math.round(r.quantidade! * 100000),
    );
  }
  return { h, totals };
}
export async function historyFor(api: Api) {
  const habits = await api.request<Row[]>("habitos");
  return Promise.all(
    habits.map(async (h) =>
      groupRecords(
        h,
        await api.request<Row[]>("habitos/" + h.id + "/registros"),
      ),
    ),
  );
}
export type History = ReturnType<typeof groupRecords>;
export function summarize(
  { h, totals }: History,
  period: ReturnType<typeof range>,
  now = today(),
) {
  const color = colors[(h.id - 1) % colors.length];
  const limit = h.tipo === "abandonar";
  const target = h.metaDiaria!;
  let completed = 0,
    eligible = 0;
  const cells = period.days.map((date) => {
    const total = (totals.get(date) || 0) / 100000;
    const outside =
      (h.dataInicio && date < h.dataInicio) || (h.dataFim && date > h.dataFim);
    const waiting = limit && date === now && total <= target;
    const inactive = outside || date > now || waiting;
    const done = !inactive && (limit ? total <= target : total >= target);
    if (!inactive) eligible++;
    if (done) completed++;
    const state = outside
      ? "Fora do período"
      : date > now
        ? "Dia futuro"
        : waiting
          ? "Dia em aberto"
          : done
            ? "Cumprido"
            : limit
              ? "Limite excedido"
              : total
                ? "Parcial"
                : "Sem registro";
    const exceeded = limit && !inactive && !done;
    const bg = done
      ? color
      : inactive
        ? "#f2f3ef"
        : limit
          ? "#b32e38"
          : total
            ? color + "44"
            : color + "19";
    return {
      date,
      total,
      done,
      exceeded,
      state,
      bg,
      description:
        pretty(date) +
        " · " +
        state +
        " · " +
        total.toLocaleString("pt-BR", { maximumFractionDigits: 5 }) +
        " / " +
        target.toLocaleString("pt-BR") +
        " " +
        h.unidadeMedida,
    };
  });
  const percent = eligible
    ? Math.round((completed * 100) / eligible) + "%"
    : "—";
  return {
    h,
    color,
    cells,
    completed,
    exceededDays: limit ? eligible - completed : 0,
    eligible,
    percent,
    goal:
      (limit ? "Limite de " : "Meta de ") +
      target.toLocaleString("pt-BR") +
      " " +
      h.unidadeMedida +
      " por dia",
  };
}
export type Report = ReturnType<typeof summarize>;
export const explanation =
  "A cor do hábito marca os dias cumpridos. Vermelho indica limite ultrapassado. O percentual usa a meta atual e considera apenas dias do período do hábito até hoje. Para hábitos restritivos, o dia dentro do limite só conta após terminar.";
