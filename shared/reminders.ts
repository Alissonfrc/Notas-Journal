import type { Page } from "./api";
import { localTime, today } from "./api";

// Mostra lembretes na agenda aberta. Tarefas concluídas e metas atingidas ficam de fora.
export function due(page: Page | undefined, date: string, clock = localTime()) {
  if (!page || date !== today()) return "";
  const minute = clock.slice(11, 16);
  const items = [
    ...page.items.filter((t) => t.status !== "concluida"),
    ...page.habits.filter(
      (h) => h.tipo === "abandonar" || (h.progresso?.percentual ?? 0) < 100,
    ),
  ];
  return items
    .filter((r) => r.horarioLembrete?.slice(0, 5) === minute)
    .map((r) => r.titulo)
    .join(" · ");
}
