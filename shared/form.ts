import { recordAmount } from "./api";
import { localTime, today, labels, pretty } from "./api";
import type { Row, Kind, Values } from "./api";
type Field = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: [string, string][];
};
const field = (
  key: string,
  label: string,
  type = "text",
  required = false,
  options?: [string, string][],
): Field => ({ key, label, type, required, options });
const pick = (key: string, label: string, values: string[]) =>
  field(
    key,
    label,
    "select",
    true,
    values.map((v) => [v, labels[v]]),
  );
const title = field("titulo", "Título", "text", true);
const description = field("descricao", "Descrição", "area");
const reminder = field("horarioLembrete", "Lembrete", "time");
export function fields(kind: Kind, habits: Row[] = []): Field[] {
  switch (kind) {
    case "notas":
      return [
        title,
        field("conteudo", "Conteúdo", "area"),
        field("habitoId", "Hábito associado", "select", false, [
          ["", "Sem vínculo"],
          ...habits.map((h): [string, string] => [String(h.id), h.titulo!]),
        ]),
        field("imagem", "Imagem", "image"),
      ];
    case "tarefas":
      return [
        title,
        description,
        pick("status", "Situação", ["pendente", "em_andamento", "concluida"]),
        field("dataPrevista", "Prazo", "datetime-local"),
        reminder,
      ];
    case "habitos":
      return [
        title,
        description,
        pick("tipoRegistro", "Tipo de registro", [
          "check",
          "discreto",
          "continuo",
        ]),
        pick("tipo", "Objetivo", ["construir", "abandonar"]),
        pick("status", "Situação", ["ativo", "arquivado"]),
        field("metaDiaria", "Meta ou limite diário", "number", true),
        field("unidadeMedida", "Unidade (ml, km, páginas…)", "text", true),
        field("dataInicio", "Início", "date", true),
        field("dataFim", "Fim", "date"),
        reminder,
      ];
    case "registros":
      return [
        field("quantidade", "Quantidade", "number", true),
        field("dataHora", "Data e hora", "datetime-local", true),
        field("observacao", "Observação", "area"),
      ];
    default:
      return [
        ...(kind === "login" ? [] : [field("nome", "Nome", "text", true)]),
        field("email", "E-mail", "email", true),
        field(
          "senha",
          kind === "conta" ? "Nova senha (opcional)" : "Senha",
          "password",
          kind !== "conta",
        ),
      ];
  }
}
export function initial(k: Kind, r?: Row, date = today()): Values {
  const values: Values = {
    status: k === "habitos" ? "ativo" : "pendente",
    tipo: "construir",
    tipoRegistro: "discreto",
    dataInicio: date,
    dataHora: date + localTime().slice(10),
  };
  if (k === "tarefas" && !r && date !== today())
    values.dataPrevista = date + "T09:00";
  for (const f of fields(k)) {
    const v = r?.[f.key as keyof Row];
    if (v != null)
      values[f.key] =
        f.type === "datetime-local"
          ? localTime(new Date(String(v)))
          : String(v);
    else values[f.key] ??= "";
  }
  return values;
}
export function visibleFields(
  k: Kind,
  habits: Row[] | undefined,
  mode: string,
) {
  return fields(k, habits).filter(
    (f) =>
      mode !== "check" ||
      !["tipo", "unidadeMedida", "metaDiaria", "quantidade"].includes(f.key),
  );
}
export function payload(k: Kind, v: Values, r?: Row, parent?: Row) {
  const mode = k === "registros" ? parent?.tipoRegistro : v.tipoRegistro;
  if (mode === "check" && k === "habitos")
    v = { ...v, tipo: "construir", unidadeMedida: "check", metaDiaria: "1" };
  if (mode === "check" && k === "registros") v = { ...v, quantidade: "1" };
  const out: Record<string, unknown> = {};
  for (const f of fields(k)) {
    const value = v[f.key] ?? "";
    if (!value.trim() && f.required)
      throw Error("Preencha o campo " + f.label + ".");
    if (f.key === "senha" && !value) continue;
    if (f.key === "senha" && k !== "login" && value.length < 8)
      throw Error("Use pelo menos 8 caracteres na senha.");
    if (f.type === "number" || f.key === "habitoId") {
      const n = Number(value.replace(",", "."));
      if (value && (!Number.isFinite(n) || n <= 0))
        throw Error("Informe um número positivo.");
      if (
        mode === "discreto" &&
        ["quantidade", "metaDiaria"].includes(f.key) &&
        !Number.isInteger(n)
      )
        throw Error("Use apenas valores inteiros.");
      out[f.key] = value ? n : null;
    } else if (f.type === "datetime-local" && value) {
      const d = new Date(value.replace(" ", "T"));
      if (
        !Number.isFinite(d.getTime()) ||
        localTime(d) !== value.replace(" ", "T")
      )
        throw Error("Use AAAA-MM-DD HH:MM em " + f.label + ".");
      const prev = r?.[f.key as "dataHora" | "dataPrevista"];
      out[f.key] =
        prev && localTime(new Date(prev)) === localTime(d)
          ? prev
          : d.toISOString();
    } else
      out[f.key] =
        value ||
        (["date", "time", "datetime-local", "image"].includes(f.type)
          ? null
          : "");
  }
  return out;
}
export function details(k: Kind, r: Row, habits: Row[]) {
  const data = Object.entries(initial(k, r));
  const rows = fields(k, habits)
    .filter((f) => !["titulo", "imagem", "senha", "nome"].includes(f.key))
    .map((f) => {
      const value = data.find(([key]) => key === f.key)?.[1] || "";
      if (f.key === "quantidade") return [f.label, recordAmount(r)];
      const label = f.options?.find(([x]) => x === value)?.[1];
      return [
        f.label,
        label ?? (f.type.startsWith("date") ? pretty(value) : value),
      ];
    })
    .filter(([, value]) => value);
  if (r.dataConclusao) rows.push(["Concluída em", pretty(r.dataConclusao)]);
  if (r.criadoEm) rows.push(["Criado em", pretty(r.criadoEm)]);
  return rows;
}
