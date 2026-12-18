import { enableNotifications, useReminders } from "./notifications";
import { Celebration } from "./Celebration";
import { createCelebration, dayAward } from "../../shared/celebration";
import { quickAmount, recordAmount } from "../../shared/api";
import { Reports } from "./Reports";
import { statusOf, taskDay } from "../../shared/status";
import { due } from "../../shared/reminders";
import { localTime } from "../../shared/api";
import { useEffect, useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  client,
  route,
  sections,
  titles,
  single,
  pretty,
  today,
  shift,
  nameOf,
  matches,
  toggle,
} from "../../shared/api";
import type { Page, Row, Credentials } from "../../shared/api";
import { payload, details } from "../../shared/form";
import { Form } from "./Form";
import { Brand, Landscape, Icon } from "./Art";
import "./style.css";

const current = () => location.pathname.replace(/^\/|\/$/g, "");
function go(path = "", replace = false) {
  history[replace ? "replaceState" : "pushState"](null, "", "/" + path);
  window.dispatchEvent(new Event("popstate"));
  window.scrollTo(0, 0);
}
const valid =
  /^(?:|conta(?:\/editar)?|(?:notas|tarefas|habitos(?:\/[1-9]\d*\/registros)?)(?:\/(?:novo|[1-9]\d*(?:\/editar)?))?)$/;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
function Badge({ row }: { row: Row }) {
  const state = statusOf(row);
  return state ? (
    <small
      className={"badge " + state.tone}
      style={{
        color: state.ink,
        backgroundColor: state.bg,
        borderColor: state.accent,
      }}
    >
      {state.tone === "done" ? "★  " : ""}
      {state.label}
    </small>
  ) : null;
}
function App() {
  const [clock, setClock] = useState(() => localTime());
  useEffect(() => {
    const timer = setInterval(() => setClock(localTime()), 15000);
    return () => clearInterval(timer);
  }, []);
  const [auth, setAuth] = useState<Credentials | null>(() =>
    JSON.parse(sessionStorage.getItem("session") || "null"),
  );
  const [register, signUp] = useState(false);
  const [path, navigate] = useState(current),
    [date, select] = useState(today);
  const [celebrate] = useState(createCelebration);
  const [reward, announce] = useState("");
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => announce(""), 3500);
    return () => clearTimeout(timer);
  }, [reward]);
  const [data, setData] = useState<Page>(),
    [error, fail] = useState(""),
    [tick, refresh] = useState(0);
  const [q, search] = useState(""),
    [busy, wait] = useState(false);
  function session(next: Credentials | null) {
    if (next) sessionStorage.setItem("session", JSON.stringify(next));
    else sessionStorage.removeItem("session");
    setAuth(next);
  }
  function logout() {
    setData(undefined);
    select(today());
    session(null);
    signUp(false);
    go("", true);
  }
  const api = useMemo(
    () =>
      client(import.meta.env.VITE_API_URL || "", auth?.token || "", () => {
        if (
          auth?.token ===
          JSON.parse(sessionStorage.getItem("session") || "null")?.token
        )
          logout();
      }),
    [auth?.token],
  );
  useReminders(api, auth?.usuario.id);
  useEffect(() => {
    const change = () => {
      announce("");
      setData(undefined);
      navigate(current());
      search("");
      refresh((x) => x + 1);
    };
    window.addEventListener("popstate", change);
    return () => window.removeEventListener("popstate", change);
  }, []);
  useEffect(() => {
    let live = true;
    setData(undefined);
    fail("");
    if (auth && valid.test(path))
      api
        .load(path, date)
        .then((d) => {
          if (live) {
            setData(d);
            if (path === "") announce(celebrate(d, date, auth.usuario.id));
          }
        })
        .catch((e) => {
          if (live) fail(e.message);
        });
    return () => {
      live = false;
    };
  }, [api, path, date, tick]);
  if (!auth)
    return (
      <main className="auth">
        <div className="cover">
          <Brand />
          <h1>
            Seu dia,
            <br />
            no seu ritmo.
          </h1>
          <p>Tarefas, hábitos e notas em um só lugar.</p>
          <Landscape />
        </div>
        <section>
          <h2>{register ? "Crie sua conta" : "Boas-vindas"}</h2>
          <p>
            {register
              ? "Comece seu diário pessoal."
              : "Entre para acessar seu diário."}
          </p>
          <Form
            key={String(register)}
            kind={register ? "cadastro" : "login"}
            save={async (v) => session(await api.login(v, register))}
          />
          <button className="link" onClick={() => signUp(!register)}>
            {register
              ? "Já tenho conta · Entrar"
              : "Ainda não tenho conta · Cadastrar"}
          </button>
        </section>
      </main>
    );
  const { kind, id, create, edit, base, resource, back } = route(path);
  const info = data?.item;
  const home = kind === "inicio";
  const reporting = path === "habitos/relatorio";
  const heading = reporting
    ? "Relatórios de hábitos"
    : home
      ? "Meu dia"
      : create
        ? "Adicionar " + single[kind].toLowerCase()
        : edit
          ? "Editar " + single[kind].toLowerCase()
          : id
            ? single[kind]
            : titles[kind];
  const previous = reporting
    ? "habitos"
    : edit
      ? path.slice(0, -7)
      : create || id
        ? base
        : back;
  async function act(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function progress(r: Row) {
    const p = r.progresso;
    return (
      p && (
        <div className="meter" style={{ color: statusOf(r)?.accent }}>
          <small>
            {p.total} / {p.metaDiaria} {r.unidadeMedida}{" "}
            {r.tipo === "abandonar" ? "· limite" : ""}
            <b>{p.percentual.toLocaleString("pt-BR")}%</b>
          </small>
          <progress value={Math.min(100, p.percentual)} max="100" />
        </div>
      )
    );
  }
  function list(group: string, rows: Row[]) {
    const k = group.split("/").at(-1) as
      "tarefas" | "notas" | "habitos" | "registros";
    const filtered = q ? rows.filter((r) => matches(r, q)) : rows;
    return (
      <section className={"block " + k}>
        <div className="line">
          <h2>
            <Icon name={k} />
            {titles[k]} <small>{filtered.length}</small>
          </h2>
          {!(kind === "habitos" && k === "registros") && (
            <button
              className="round"
              aria-label={"Adicionar " + single[k]}
              onClick={() => go(group + "/novo")}
            >
              <Icon name="plus" />
            </button>
          )}
        </div>
        {filtered.length === 0 ? (
          <div className="empty">
            {q
              ? "Nenhum resultado."
              : home
                ? "Nenhum item para este dia."
                : "Nenhum item cadastrado."}
          </div>
        ) : (
          <div className="rows">
            {filtered.map((r) => (
              <div
                className="row"
                key={r.id}
                style={{
                  backgroundColor: statusOf(r)?.bg,
                  borderLeft: r.status
                    ? "4px solid " + statusOf(r)?.accent
                    : undefined,
                }}
              >
                {k === "tarefas" && (
                  <button
                    disabled={busy}
                    aria-label={
                      r.status === "concluida" ? "Reabrir" : "Concluir"
                    }
                    className={"box " + r.status}
                    onClick={() =>
                      act(async () => {
                        await api.request(group + "/" + r.id, "PUT", toggle(r));
                        refresh((x) => x + 1);
                      })
                    }
                  >
                    {r.status === "concluida" && <Icon name="check" />}
                  </button>
                )}
                <button
                  className="entry"
                  onClick={() => go(group + "/" + r.id)}
                >
                  {r.imagem && <img alt="" src={r.imagem} />}
                  <strong className={r.status === "concluida" ? "done" : ""}>
                    {k === "registros" ? recordAmount(r) : nameOf(r)}
                  </strong>
                  <Badge row={r} />
                  {k === "registros" && (
                    <small>
                      {pretty(r.dataHora)} {r.observacao}
                    </small>
                  )}
                  {k === "tarefas" && r.dataPrevista && (
                    <small>{pretty(r.dataPrevista)}</small>
                  )}
                  {k === "habitos" && progress(r)}
                  {r.horarioLembrete && (
                    <small>Lembrete · {r.horarioLembrete.slice(0, 5)}</small>
                  )}
                  {k === "notas" && (
                    <>
                      <span>{r.conteudo}</span>
                      <small>{pretty(r.criadoEm)}</small>
                    </>
                  )}
                </button>
                {k === "habitos" && (
                  <button
                    className="quick"
                    aria-label={
                      quickAmount(r)
                        ? "Adicionar " +
                          quickAmount(r) +
                          " " +
                          r.unidadeMedida +
                          " a " +
                          r.titulo
                        : "Meta atingida"
                    }
                    disabled={busy || !quickAmount(r)}
                    onClick={() =>
                      act(async () => {
                        await api.addQuarter(r, date);
                        refresh((x) => x + 1);
                      })
                    }
                  >
                    <Icon name="plus" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }
  const datePicker = (
    <div className="date">
      <button aria-label="Dia anterior" onClick={() => select(shift(date, -1))}>
        <Icon name="prev" />
      </button>
      <input
        aria-label="Dia"
        type="date"
        value={date}
        onChange={(e) => {
          if (e.target.value) select(e.target.value);
        }}
      />
      <button aria-label="Dia seguinte" onClick={() => select(shift(date, 1))}>
        <Icon name="next" />
      </button>
      {date !== today() && (
        <button onClick={() => select(today())}>Hoje</button>
      )}
    </div>
  );
  const notice = home ? due(data, date, clock) : "";
  const count = data?.items.filter((r) => r.status === "concluida").length || 0;
  return (
    <div className="shell">
      {home && reward && <Celebration message={reward} />}
      <aside>
        <Brand />
        <nav>
          {["inicio", ...sections, "conta"].map((k) => (
            <button
              key={k}
              className={
                (reporting || kind === "registros" ? "habitos" : kind) === k
                  ? "chosen"
                  : ""
              }
              onClick={() => go(k === "inicio" ? "" : k)}
            >
              <Icon name={k} />
              {k === "inicio" ? "Meu dia" : titles[k as keyof typeof titles]}
            </button>
          ))}
        </nav>
        <div className="profile">
          <button onClick={() => go("conta")}>
            <i>{auth.usuario.nome[0]}</i>
            <strong>{auth.usuario.nome}</strong>
          </button>
          <button aria-label="Sair" onClick={logout}>
            <Icon name="sair" />
          </button>
        </div>
      </aside>
      <main>
        <header className="line">
          <h1>
            {!home && (
              <button aria-label="Voltar" onClick={() => go(previous)}>
                <Icon name="back" />
              </button>
            )}
            {heading || "Página não encontrada"}
          </h1>
          <div className="actions">
            {(home || path === "habitos") && (
              <button
                className="primary"
                onClick={() => go("habitos/relatorio")}
              >
                Relatórios
              </button>
            )}
            {(home || (kind === "habitos" && !edit && !create)) && datePicker}
            <button
              aria-label="Atualizar"
              onClick={() => refresh((x) => x + 1)}
            >
              <Icon name="refresh" />
            </button>
          </div>
        </header>
        {error && (
          <p role="alert">
            {error}{" "}
            <button onClick={() => refresh((x) => x + 1)}>
              Tentar novamente
            </button>
          </p>
        )}
        {reporting ? (
          <Reports api={api} date={date} tick={tick} />
        ) : !valid.test(path) ? (
          <button onClick={() => go()}>Voltar ao início</button>
        ) : !data ? (
          !error && (
            <div className="empty" role="status">
              Carregando…
            </div>
          )
        ) : home ? (
          <>
            <div className="hero">
              <Landscape />
              <div>
                <small>
                  {title(
                    new Date(date + "T12:00").toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    }),
                  )}
                </small>
                <h2>Olá, {auth.usuario.nome.split(" ")[0]}!</h2>
                <p>
                  {count} de {data.items.length}{" "}
                  {data.items.length === 1
                    ? "tarefa concluída"
                    : "tarefas concluídas"}
                </p>
                <progress max={data.items.length || 1} value={count} />
              </div>
            </div>
            {dayAward(data, date) && (
              <p className="day-award">🏅 {dayAward(data, date)}</p>
            )}
            {notice && (
              <p role="status" className="notice">
                Lembrete · {notice}
              </p>
            )}
            <div className="grid">
              {list("tarefas", data.items)}
              {list("habitos", data.habits)}
              {list("notas", data.notes)}
            </div>
          </>
        ) : create || edit ? (
          <section className="panel">
            <Form
              key={path}
              kind={kind}
              date={date}
              row={info}
              habits={data.habits}
              parent={data.parent}
              cancel={() => go(previous)}
              save={async (v) => {
                if (
                  v.horarioLembrete &&
                  v.horarioLembrete !== info?.horarioLembrete
                )
                  await enableNotifications();
                const item = await api.request<Row>(
                  resource,
                  edit ? "PUT" : "POST",
                  payload(kind, v, info, data.parent),
                );
                if (kind === "conta")
                  session({
                    ...auth,
                    usuario: {
                      ...auth.usuario,
                      nome: item.nome!,
                      email: item.email!,
                    },
                  });
                if (create && kind === "tarefas") {
                  select(taskDay(item));
                  go("", true);
                  return;
                }
                go(
                  kind === "conta"
                    ? "conta"
                    : kind === "registros" && create
                      ? back
                      : base + "/" + item.id,
                  true,
                );
              }}
            />
          </section>
        ) : info ? (
          <>
            <section className="panel">
              <h2>{nameOf(info)}</h2>
              {info.imagem && (
                <img className="photo" alt="Imagem da nota" src={info.imagem} />
              )}
              <Badge row={info} />
              {progress(info)}
              {kind === "habitos" && (
                <div className="habit-actions">
                  <button
                    className="primary"
                    onClick={() => go(path + "/registros/novo")}
                  >
                    {info.tipoRegistro === "check"
                      ? "Registrar check"
                      : "Registrar quantidade"}
                  </button>
                  <button onClick={() => go(path + "/editar")}>
                    Editar hábito
                  </button>
                </div>
              )}
              <dl>
                {details(kind, info, data.habits).map(([label, v]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="actions">
                {kind !== "habitos" && (
                  <button
                    className="primary"
                    onClick={() => go(path + "/editar")}
                  >
                    Editar
                  </button>
                )}
                {kind === "conta" && (
                  <>
                    <button
                      onClick={async () => {
                        if (await enableNotifications()) {
                          window.dispatchEvent(new Event("nj-permission"));
                          window.alert(
                            "Notificações ativadas. Mantenha esta página aberta.",
                          );
                        }
                      }}
                    >
                      Ativar notificações
                    </button>
                    <button onClick={logout}>Sair</button>
                  </>
                )}
                <button
                  disabled={busy}
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        kind === "conta"
                          ? "Excluir sua conta e todos os dados permanentemente?"
                          : kind === "habitos"
                            ? "Excluir hábito e todos os seus registros?"
                            : "Excluir este item?",
                      )
                    )
                      act(async () => {
                        await api.request(resource, "DELETE");
                        if (kind === "conta") logout();
                        else go(base, true);
                      });
                  }}
                >
                  Excluir{kind === "conta" ? " conta" : ""}
                </button>
              </div>
            </section>
            {kind === "habitos" && list(path + "/registros", data.records)}
          </>
        ) : (
          <>
            {kind === "registros" && (
              <label className="search">
                <Icon name="search" />
                <input
                  value={q}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Buscar em registros"
                />
              </label>
            )}
            {list(base, data.items)}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
