import { useState } from "react";
import { visibleFields, initial, payload } from "../../shared/form";
import type { Kind, Row, Values } from "../../shared/api";
export function Form({
  kind,
  row,
  habits,
  parent,
  date,
  save,
  cancel,
}: {
  kind: Kind;
  row?: Row;
  habits?: Row[];
  parent?: Row;
  date?: string;
  save: (data: Values) => Promise<void>;
  cancel?: () => void;
}) {
  const [v, set] = useState(() => initial(kind, row, date));
  const mode =
    (kind === "registros" ? parent?.tipoRegistro : v.tipoRegistro) ??
    "continuo";
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  function change(key: string, value: string) {
    set((old) => ({ ...old, [key]: value }));
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        wait(true);
        fail("");
        try {
          payload(kind, v, row, parent);
          await save(v);
        } catch (e) {
          fail((e as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      {visibleFields(kind, habits, mode).map((f) => {
        const common = {
          value: v[f.key] || "",
          required: f.required,
          onChange: (e: { target: { value: string } }) =>
            change(f.key, e.target.value),
        };
        if (f.type === "image")
          return (
            <div key={f.key}>
              <label>
                Imagem · até 2 MB
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2097152) {
                      e.target.value = "";
                      fail("A imagem deve ter até 2 MB.");
                      return;
                    }
                    const reader = new FileReader();
                    wait(true);
                    reader.onload = () => {
                      change("imagem", String(reader.result));
                      fail("");
                    };
                    reader.onerror = () => fail("Falha ao abrir a imagem.");
                    reader.onloadend = () => wait(false);
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {v.imagem && (
                <>
                  <img className="photo" src={v.imagem} alt="Anexo" />
                  <button type="button" onClick={() => change("imagem", "")}>
                    Remover imagem
                  </button>
                </>
              )}
            </div>
          );
        return (
          <label key={f.key}>
            {f.label}
            {f.required ? " *" : ""}
            {f.options ? (
              <select {...common}>
                {f.options.map(([x, l]) => (
                  <option key={x} value={x}>
                    {l}
                  </option>
                ))}
              </select>
            ) : f.type === "area" ? (
              <textarea {...common} rows={kind === "notas" ? 8 : 3} />
            ) : (
              <input
                {...common}
                type={f.type}
                name={f.key}
                step={
                  f.type === "number"
                    ? mode === "discreto"
                      ? 1
                      : f.key === "quantidade"
                        ? "0.00001"
                        : "0.001"
                    : f.type === "time"
                      ? 1
                      : undefined
                }
                min={
                  f.type === "number"
                    ? mode === "discreto"
                      ? 1
                      : f.key === "quantidade"
                        ? 0.00001
                        : 0.001
                    : undefined
                }
                autoComplete={
                  f.key === "senha"
                    ? kind === "login"
                      ? "current-password"
                      : "new-password"
                    : f.key === "email"
                      ? "email"
                      : "off"
                }
              />
            )}
          </label>
        );
      })}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy
            ? "Aguarde…"
            : kind === "login"
              ? "Entrar"
              : kind === "cadastro"
                ? "Criar conta"
                : "Salvar"}
        </button>
        {cancel && (
          <button type="button" onClick={cancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
