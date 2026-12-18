import { AppError } from "./errors/AppError";
import { objectBody, text } from "./validation";

export function day(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value) || value.startsWith("0000") ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value)
    throw new AppError("Data inválida. Use AAAA-MM-DD.");
  return value;
}

function timestamp(value: unknown) {
  if (typeof value !== "string" ||
      !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,6})?)?(Z|[+-](0\d|1[0-4]):[0-5]\d)$/.test(value) ||
      !Number.isFinite(Date.parse(value))) throw new AppError("Informe data e hora ISO com fuso.");
  day(value.slice(0,10));
  return value;
}

function amount(value: unknown, decimals: 3 | 5 = 3) {
  const format = decimals === 3 ? /^\d{1,9}(\.\d{1,3})?$/ : /^\d{1,9}(\.\d{1,5})?$/;
  if (typeof value !== "number" || value <= 0 || !format.test(String(value)))
    throw new AppError("Informe quantidade positiva com até 9 dígitos inteiros e " + decimals + " decimais.");
  return value;
}

const choice = (value: unknown, options: string[]) => {
  if (typeof value !== "string" || !options.includes(value))
    throw new AppError("Valores permitidos: " + options.join(", "));
  return value;
};

export const taskStates = ["pendente","em_andamento","concluida"];
export const habitStates = ["ativo","arquivado"];
export const types = ["construir","abandonar"];

function common(body: Record<string, unknown>) {
  const time = body.horarioLembrete ?? null;
  if (time !== null && (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)))
    throw new AppError("Horário inválido. Use HH:MM ou HH:MM:SS.");
  return {
    titulo: text(body.titulo,"titulo",200).trim(),
    descricao: text(body.descricao ?? "","descricao",100000,true),
    horarioLembrete: time
  };
}

export function task(value: unknown) {
  const body = objectBody(value);
  return {
    ...common(body),
    status: choice(body.status ?? "pendente",taskStates),
    dataPrevista: body.dataPrevista == null ? null : timestamp(body.dataPrevista)
  };
}

export function habit(value: unknown) {
  const body = objectBody(value);
  const tipoRegistro = body.tipoRegistro === undefined ? undefined : choice(body.tipoRegistro,["check","discreto","continuo"]);
  const check = tipoRegistro === "check";
  if (check && body.metaDiaria !== undefined && body.metaDiaria !== 1) throw new AppError("A meta do check é 1.");
  if (check && body.tipo !== undefined && body.tipo !== "construir") throw new AppError("O check exige o objetivo construir.");
  const metaDiaria = check ? 1 : amount(body.metaDiaria);
  if (tipoRegistro === "discreto" && !Number.isInteger(metaDiaria)) throw new AppError("Informe uma meta inteira.");
  const start = day(body.dataInicio);
  const end = body.dataFim == null ? null : day(body.dataFim);
  if (end && start > end) throw new AppError("O fim deve ser igual ou posterior ao início.");
  return {
    ...common(body),
    tipoRegistro,
    tipo: check ? "construir" : choice(body.tipo,types),
    status: choice(body.status ?? "ativo",habitStates),
    unidadeMedida: check ? "check" : text(body.unidadeMedida,"unidadeMedida",30).trim(),
    metaDiaria,
    dataInicio: start, dataFim: end
  };
}

export function entry(value: unknown) {
  const body = objectBody(value);
  return {
    quantidade: amount(body.quantidade, 5),
    observacao: body.observacao == null ? null : text(body.observacao,"observacao",10000,true),
    dataHora: body.dataHora === undefined ? undefined : timestamp(body.dataHora)
  };
}
