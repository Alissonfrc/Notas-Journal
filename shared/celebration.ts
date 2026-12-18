import { today, type Page } from "./api";

export function dayAward(page: Page, date: string, now = today()) {
  if (date > now || !page.items.every((t) => t.status === "concluida"))
    return "";
  let openLimit = false;
  for (const h of page.habits) {
    if (!h.progresso) return "";
    const { total, metaDiaria } = h.progresso;
    if (h.tipo === "abandonar") {
      if (total > metaDiaria) return "";
      if (date === now) openLimit = true;
    } else if (total < metaDiaria) return "";
  }
  if (!page.items.length && !page.habits.length) return "";
  if (openLimit) {
    if (!page.items.length && page.habits.every((h) => h.tipo === "abandonar"))
      return "";
    return "Tudo em dia! Mantenha os limites até o fim do dia.";
  }
  return "Dia completo! Você conseguiu!";
}

export function createCelebration() {
  const seen = new Set<string>();
  return (page: Page, date: string, user: number) => {
    const key = user + "/" + date;
    const message = dayAward(page, date);
    if (!message) {
      seen.delete(key);
      return "";
    }
    if (seen.has(key) || date !== today()) return "";
    seen.add(key);
    return message;
  };
}

const colors = [
  "#ed9a25",
  "#e96042",
  "#157665",
  "#6e5ac0",
  "#dd407d",
  "#2b8bc0",
];
export const pieces = Array.from({ length: 52 }, (_, i) => ({
  color: colors[i % colors.length],
  x: (i * 37) % 99,
  delay: (i * 127) % 950,
  drift: ((i * 53) % 110) - 55,
  turn: (i % 2 ? 1 : -1) * (360 + i * 17),
  size: 6 + (i % 6),
}));
