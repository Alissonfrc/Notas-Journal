export type Row = {
  id: number;
  titulo?: string;
  descricao?: string;
  conteudo?: string;
  imagem?: string | null;
  nome?: string;
  email?: string;
  criadoEm?: string;
  status?: string;
  dataPrevista?: string | null;
  dataConclusao?: string | null;
  horarioLembrete?: string | null;
  habitoId?: number | null;
  tipo?: string;
  tipoRegistro?: "check" | "discreto" | "continuo";
  unidadeMedida?: string;
  metaDiaria?: number;
  dataInicio?: string;
  dataFim?: string | null;
  quantidade?: number;
  observacao?: string;
  dataHora?: string;
  progresso?: Progress;
};
export type Progress = {
  tipoRegistro?: Row["tipoRegistro"];
  total: number;
  percentual: number;
  metaDiaria: number;
  data: string;
};
export type Account = { nome: string; email: string; id: number };
export type Credentials = { token: string; usuario: Account };
export type Kind =
  | "tarefas"
  | "notas"
  | "habitos"
  | "registros"
  | "conta"
  | "login"
  | "cadastro";
export type Values = Record<string, string>;
export const titles = {
  tarefas: "Tarefas",
  notas: "Notas",
  habitos: "Hábitos",
  registros: "Registros",
  conta: "Minha conta",
  login: "Entrar",
  cadastro: "Criar conta",
};
export const single = {
  tarefas: "Tarefa",
  notas: "Nota",
  habitos: "Hábito",
  registros: "Registro",
  conta: "Conta",
  login: "Entrar",
  cadastro: "Criar conta",
};
export const sections = ["tarefas", "habitos", "notas"] as const;
export const labels: Values = {
  check: "Check diário",
  discreto: "Discreto (inteiros)",
  continuo: "Contínuo (decimais)",
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  ativo: "Ativo",
  arquivado: "Arquivado",
  construir: "Construir",
  abandonar: "Abandonar",
};
export function localTime(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function today() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function pretty(s?: string | null) {
  if (!s) return "";
  if (s.length === 10) return s.split("-").reverse().join("/");
  return new Date(s).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
export const nameOf = (r: Row) => r.titulo || r.nome || pretty(r.dataHora);
export const active = (r: Row, date: string) =>
  r.status === "ativo" &&
  (!r.dataInicio || r.dataInicio <= date) &&
  (!r.dataFim || r.dataFim >= date);
export function route(path: string) {
  const parts = path.split("/").filter(Boolean);
  const edit = parts.at(-1) === "editar",
    create = parts.at(-1) === "novo";
  if (edit || create) parts.pop();
  const id = /^[1-9]\d*$/.test(parts.at(-1) || "") ? parts.pop() : undefined;
  const kind = (parts.at(-1) || "inicio") as Kind | "inicio";
  const base = parts.join("/");
  const resource =
    kind === "conta" ? "usuarios/me" : base + (id ? "/" + id : "");
  const back = kind === "registros" ? parts.slice(0, 2).join("/") : "";
  return { kind, edit, create, id, base, resource, back };
}
export function client(origin: string, token: string, expired: () => void) {
  const listeners = new Set<() => void>();
  function onChange(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }
  async function request<T>(
    path: string,
    method = "GET",
    body?: object,
  ): Promise<T> {
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), 20000);
    try {
      const response = await fetch(
        origin.replace(/\/+$/, "") + "/api/" + path,
        {
          method,
          signal: control.signal,
          headers: {
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        },
      ).catch(() => {
        throw Error(
          "Não foi possível acessar a API. Verifique a conexão e o endereço do servidor.",
        );
      });
      if (
        response.ok &&
        method !== "GET" &&
        /^(tarefas|habitos)(\/|$)/.test(path)
      ) {
        for (const notify of listeners) notify();
      }
      if (response.status === 204) return undefined as T;
      if (response.status === 401 && token) expired();
      const result = await response.json().catch(() => {
        throw Error("Resposta inválida. Confira a URL da API.");
      });
      if (!response.ok)
        throw Error(
          result.error?.message || "Falha ao salvar ou consultar dados.",
        );
      return result;
    } finally {
      clearTimeout(timer);
    }
  }
  async function login(values: Values, register: boolean) {
    const { nome, email, senha } = values;
    if (register) await request("usuarios", "POST", { nome, email, senha });
    return request<Credentials>("login", "POST", { email, senha });
  }
  async function load(path: string, date: string) {
    const { kind, resource, id, create, base } = route(path);
    const list = (p: string) => request<Row[]>(p);
    const progress = (h: number) =>
      request<Progress>("habitos/" + h + "/progresso?data=" + date);
    const habits = async () =>
      Promise.all(
        (await list("habitos")).map(async (h) => ({
          ...h,
          progresso: await progress(h.id),
        })),
      );
    const result: Page = { items: [], notes: [], habits: [], records: [] };
    if (kind === "inicio") {
      const [tasks, notes, all] = await Promise.all([
        list("tarefas"),
        list("notas"),
        habits(),
      ]);
      result.items = tasks.filter((t) =>
        t.dataPrevista
          ? localTime(new Date(t.dataPrevista)).startsWith(date)
          : date === today(),
      );
      result.notes = notes.filter(
        (n) => n.criadoEm && localTime(new Date(n.criadoEm)).startsWith(date),
      );
      result.habits = all.filter((h) => active(h, date));
    } else {
      if (kind === "notas" && (create || id))
        result.habits = await list("habitos");
      if (kind === "registros")
        result.parent = await request<Row>(base.split("/registros")[0]);
      if (!create) {
        if (id || kind === "conta") {
          result.item = await request<Row>(resource);
          if (kind === "habitos") {
            result.item.progresso = await progress(result.item.id);
            result.records = await list(resource + "/registros");
          }
        } else
          result.items =
            kind === "habitos" ? await habits() : await list(resource);
      }
    }
    if (kind === "habitos" && result.item) {
      for (const record of result.records)
        record.unidadeMedida = result.item.unidadeMedida;
    }
    if (kind === "registros" && result.parent) {
      for (const record of result.items)
        record.unidadeMedida = result.parent.unidadeMedida;
      if (result.item) result.item.unidadeMedida = result.parent.unidadeMedida;
    }
    return result;
  }
  async function addQuarter(habit: Row, date: string) {
    if (!habit.metaDiaria) throw Error("Meta diária inválida.");
    const latest = await request<Progress>(
      "habitos/" + habit.id + "/progresso?data=" + date,
    );
    const quantidade = quickAmount({
      ...habit,
      metaDiaria: latest.metaDiaria,
      tipoRegistro: latest.tipoRegistro ?? habit.tipoRegistro,
      progresso: latest,
    });
    if (!quantidade) return;
    // Hoje usa a hora do servidor. Nos demais dias, mantenha o horário de São Paulo.
    const hora = new Date().toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    return request<Row>("habitos/" + habit.id + "/registros", "POST", {
      quantidade,
      dataHora: date === today() ? undefined : date + "T" + hora + "-03:00",
    });
  }
  return { request, login, load, addQuarter, onChange };
}
export type Page = {
  item?: Row;
  parent?: Row;
  items: Row[];
  habits: Row[];
  notes: Row[];
  records: Row[];
};
export type Api = ReturnType<typeof client>;
export function quickAmount(habit: Row) {
  const goal = habit.metaDiaria ?? 0;
  const total = habit.progresso?.total ?? 0;
  if (habit.tipoRegistro === "check") return total >= 1 ? 0 : 1;
  if (goal <= 0) return 0;
  if (goal < 10) return 1;
  if (habit.tipoRegistro === "continuo") {
    const quarter = Math.round(goal * 25000);
    if (total >= goal) return quarter / 100000;
    const left = Math.round(goal * 100000) - Math.round(total * 100000);
    return (
      (habit.tipo === "abandonar"
        ? quarter
        : Math.max(0, Math.min(quarter, left))) / 100000
    );
  }
  const step = Math.ceil(goal / 4);
  if (habit.tipo === "abandonar" || total >= goal) return step;
  const remaining = goal - (habit.progresso?.total ?? 0);
  return Math.max(0, Math.min(step, Math.ceil(remaining)));
}
export function recordAmount(row: Row) {
  return [
    row.quantidade?.toLocaleString("pt-BR", { maximumFractionDigits: 5 }),
    row.unidadeMedida,
  ]
    .filter(Boolean)
    .join(" ");
}
export function toggle(r: Row) {
  return {
    titulo: r.titulo,
    descricao: r.descricao,
    status: r.status === "concluida" ? "pendente" : "concluida",
    dataPrevista: r.dataPrevista,
    horarioLembrete: r.horarioLembrete,
  };
}
export function matches(r: Row, q: string) {
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return clean(
    [
      nameOf(r),
      r.descricao,
      r.conteudo,
      r.observacao,
      r.status && labels[r.status],
    ].join(" "),
  ).includes(clean(q.trim()));
}
