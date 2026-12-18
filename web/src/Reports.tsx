import { useState, useEffect } from "react";
import { today, type Api } from "../../shared/api";
import {
  historyFor,
  range,
  move,
  periods,
  weekdays,
  months,
  summarize,
  explanation,
  type History,
  type Period,
  type Report,
} from "../../shared/report";
import { Icon } from "./Art";
import "./reports.css";

function Calendar({
  report,
  period,
  zoom,
}: {
  report: Report;
  period: ReturnType<typeof range>;
  zoom: (d: string) => void;
}) {
  const { h, color, cells, completed, eligible, percent, goal } = report;
  const [selected, pick] = useState("");
  const year = period.mode === "Ano";
  return (
    <article className="habit-report">
      <div className="line">
        <h2>
          <span style={{ background: color }} />
          {h.titulo}
        </h2>
        <b style={{ color }}>{percent}</b>
      </div>
      <p>
        {goal} · {completed} de {eligible} dias cumpridos
        {h.status === "arquivado" ? " · Arquivado" : ""}
        <br />
        {report.exceededDays > 0 && (
          <strong style={{ color: "#b32e38" }}>
            Limite excedido em {report.exceededDays}{" "}
            {report.exceededDays === 1 ? "dia" : "dias"}
          </strong>
        )}
      </p>
      {year ? (
        <div className="report-months">
          {months.map((m, i) => (
            <button
              key={m}
              onClick={() =>
                zoom(
                  period.start.slice(0, 5) +
                    String(i + 1).padStart(2, "0") +
                    "-01",
                )
              }
            >
              {m}
            </button>
          ))}
        </div>
      ) : (
        <div className="report-week">
          {weekdays.map((w) => (
            <small key={w}>{w}</small>
          ))}
        </div>
      )}
      <div className={year ? "report-days annual" : "report-days"}>
        {cells.map((d, i) => (
          <button
            type="button"
            key={d.date}
            aria-label={d.description}
            aria-pressed={selected === d.date}
            title={d.description}
            style={{
              background: d.bg,
              color: d.done || d.exceeded ? "white" : "#31413d",
              ...(i === 0
                ? year
                  ? { gridRowStart: period.offset + 1 }
                  : { gridColumnStart: period.offset + 1 }
                : {}),
            }}
            onClick={() => pick(d.date)}
          >
            {!year && (
              <>
                {Number(d.date.slice(8))}
                {d.exceeded ? " ×" : d.done ? " ✓" : ""}
              </>
            )}
          </button>
        ))}
      </div>
      <small aria-live="polite">
        {cells.find((c) => c.date === selected)?.description ||
          "Selecione um dia para ver a quantidade."}
      </small>
    </article>
  );
}

export function Reports({
  api,
  date,
  tick,
}: {
  api: Api;
  date: string;
  tick: number;
}) {
  const [anchor, set] = useState(date),
    [mode, choose] = useState<Period>("Semana");
  const [items, show] = useState<History[]>(),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true;
    fail("");
    show(undefined);
    historyFor(api)
      .then((data) => {
        if (live) show(data);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [api, tick]);
  const period = range(anchor, mode);
  return (
    <div className="reports">
      <section className="report-tools line">
        <div className="report-switch">
          {periods.map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => choose(m)}>
              {m}
            </button>
          ))}
        </div>
        <div className="report-period">
          <button
            aria-label="Anterior"
            onClick={() => set(move(anchor, mode, -1))}
          >
            <Icon name="prev" />
          </button>
          <strong>{period.label}</strong>
          <button
            aria-label="Próximo"
            onClick={() => set(move(anchor, mode, 1))}
          >
            <Icon name="next" />
          </button>
          <button onClick={() => set(today())}>Hoje</button>
        </div>
      </section>
      <p>{explanation}</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !items ? (
        <p>Carregando registros…</p>
      ) : !items.length ? (
        <p>Crie um hábito para acompanhar seu progresso.</p>
      ) : (
        <div
          className={mode === "Mês" ? "report-layout monthly" : "report-layout"}
        >
          {items.map((item) => (
            <Calendar
              key={item.h.id + period.start + mode}
              period={period}
              report={summarize(item, period)}
              zoom={(d) => {
                set(d);
                choose("Mês");
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
