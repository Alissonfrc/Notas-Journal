import { today, localTime, type Row } from "./api";

export function taskDay(task: Row) {
  return task.dataPrevista
    ? localTime(new Date(task.dataPrevista)).slice(0, 10)
    : today();
}
const palette = {
  pending: { ink: "#79500d", bg: "#fff7e5", accent: "#c08421" },
  working: { ink: "#184e94", bg: "#edf5ff", accent: "#3478ca" },
  done: { ink: "#11633d", bg: "#e4f7ec", accent: "#20915f" },
  idle: { ink: "#525e62", bg: "#f0f1f1", accent: "#808d90" },
  over: { ink: "#a13123", bg: "#ffede7", accent: "#c84833" },
};
function state(tone: keyof typeof palette, label: string) {
  return { tone, label, ...palette[tone] };
}
export function statusOf(r: Row, now = today()) {
  switch (r.status) {
    case "pendente":
      return state("pending", "Pendente");
    case "em_andamento":
      return state("working", "Em andamento");
    case "concluida":
      return state("done", "Concluída");
    case "arquivado":
      return state("idle", "Arquivado");
    case "ativo": {
      const p = r.progresso;
      if (!p) return state("working", "Ativo");
      if (r.dataInicio && p.data < r.dataInicio)
        return state("idle", "Ainda não iniciado");
      if (r.dataFim && p.data > r.dataFim) return state("idle", "Encerrado");
      if (r.tipo === "abandonar") {
        if (p.total > p.metaDiaria) return state("over", "Limite excedido");
        if (p.data < now) return state("done", "Limite respeitado");
        return p.total === p.metaDiaria
          ? state("pending", "No limite")
          : state("working", "Dentro do limite");
      }
      if (p.total >= p.metaDiaria) return state("done", "Meta atingida");
      return p.total > 0
        ? state("working", "Em andamento")
        : state("pending", "Pendente");
    }
    default:
      return null;
  }
}
