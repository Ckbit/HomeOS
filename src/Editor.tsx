import { useState } from "react";
import {
  type Row,
  br,
  cents,
  closed,
  cost,
  money,
  budget,
  fresh,
  shift,
  today,
  visible,
  picture,
} from "./domain";
import { links, profiles, spec, modules, unit } from "./catalog";
import { attach } from "./io";
import { save } from "./db";
import { Trash2, Star } from "lucide-react";
export function Select({
  value,
  options,
  set,
  label,
}: {
  value: string;
  options: string[];
  set: (s: string) => void;
  label: string;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o || "Selecionar"}
          </option>
        ))}
      </select>
    </label>
  );
}
export const modes = ["Completo", "Compacto", "Minimalista"],
  themes = ["Automático", "Claro", "Escuro"];
export function Editor({
  initial,
  h,
  homes,
  list,
  open,
  finish,
  remove,
}: {
  initial: Row;
  h: Row;
  homes: Row[];
  list: Row[];
  open: (r: Row) => void;
  finish: (id?: string) => void;
  remove: (r: Row) => void;
}) {
  const [r, set] = useState(initial),
    [busy, wait] = useState(false),
    [custom, field] = useState(""),
    [type, kind] = useState("Texto");
  const { m, f } = r,
    house = m === "Imóveis",
    existing = [...list, ...homes].some((x) => x.id === r.id),
    change = (p: Partial<Row>) => set({ ...r, ...p }),
    put = (k: string, v: string) => change({ f: { ...f, [k]: v } });
  const children = list.filter((x) =>
      Object.keys(links).some((k) => x.f[k] === r.id),
    ),
    show = visible(h);
  const keys = spec[m].split("|").concat(
    [
      "Categoria",
      "Tags",
      "Responsável",
      "Prioridade=Alta/Média/Baixa",
      "#Intervalo",
      "Repetir=Dias/Semanas/Meses/Anos",
      "#Antecedência (dias)",
      "Checklist",
    ],
    Object.keys(f).filter((k) => k.includes("•")),
  );
  function input(k: string) {
    const [key, options] = k.split("="),
      label = key.replace(/^[$#@]/, "") + (k.startsWith("$") ? " (R$)" : ""),
      v = f[k] || "",
      cash = k.startsWith("$");
    if (options)
      return (
        <Select
          key={k}
          label={label}
          value={v}
          options={["", ...options.split("/")]}
          set={(v) => put(k, v)}
        />
      );
    if (k === "Checklist")
      return (
        <label key={k}>
          Checklist · uma linha por item
          <textarea value={v} onChange={(e) => put(k, e.target.value)} />
        </label>
      );
    return (
      <label key={k}>
        {label}
        {["Categoria", "Responsável", "Tags", "Marca", "Lista"].includes(k) && (
          <datalist id={"opts" + k}>
            {[...new Set(list.map((x) => x.f[k]).filter(Boolean))].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </datalist>
        )}
        <input
          list={"opts" + k}
          type={
            cash || k.startsWith("#")
              ? "number"
              : k.startsWith("@")
                ? "date"
                : "text"
          }
          min="0"
          step={cash ? ".01" : k.includes("Intervalo") ? "1" : "any"}
          defaultValue={cash && v ? +v / 100 : v}
          onChange={(e) =>
            put(
              k,
              cash && e.target.value ? cents(e.target.value) : e.target.value,
            )
          }
        />
      </label>
    );
  }
  async function submit(done = false) {
    wait(true);
    try {
      let out = { ...r, done: done ? !closed(r) : r.done },
        extra: Row | undefined;
      if (done && closed(r)) {
        out.f = { ...f, "@Pagamento": "" };
        for (let k in f) if (k.startsWith("Situação=")) out.f[k] = "";
      }
      if (done && !closed(r)) {
        out.f = { ...f };
        for (const k in f)
          if (k.startsWith("Situação=") && k.includes("Concluído"))
            out.f[k] = "Concluído";
          else if (k.startsWith("Situação=") && k.includes("Resolvido"))
            out.f[k] = "Resolvido";
      }
      if (
        done &&
        !closed(r) &&
        r.date &&
        +f["#Intervalo"] > 0 &&
        confirm("Agendar próxima ocorrência?")
      )
        extra = {
          ...r,
          id: crypto.randomUUID(),
          date: shift(
            r.date,
            +f["#Intervalo"],
            f["Repetir=Dias/Semanas/Meses/Anos"],
          ),
          log: [],
          files: [],
          f: {
            ...f,
            $Custo: "",
            $Materiais: "",
            "$Mão de obra": "",
            Checklist: f.Checklist?.replaceAll("☑ ", "") || "",
          },
        };
      if (done && !closed(r) && ["Energia", "Água", "Financeiro"].includes(m))
        out.f = { ...f, "@Pagamento": today() };
      if (
        !done &&
        f["#Quantidade"] !== initial.f["#Quantidade"] &&
        existing &&
        m === "Despensa"
      )
        out.log = [
          br(today()) +
            " · Saldo " +
            (initial.f["#Quantidade"] || "—") +
            " → " +
            (f["#Quantidade"] || "—"),
          ...out.log,
        ];
      if (!done && initial.f.room !== f.room && existing)
        out.log = [
          br(today()) +
            " · " +
            (list.find((x) => x.id === initial.f.room)?.name || "—") +
            " → " +
            (list.find((x) => x.id === f.room)?.name || "—"),
          ...out.log,
        ];
      await save(
        out,
        initial.home !== out.home
          ? "Transferido de " + h.name
          : done
            ? out.done
              ? "Concluído"
              : "Reaberto"
            : initial.f.room !== f.room
              ? "Mudança de ambiente"
              : "Atualizado",
        extra,
      );
      finish(house ? r.id : out.home !== h.id ? out.home : undefined);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Falha ao salvar");
    } finally {
      wait(false);
    }
  }
  const project = budget(
      r,
      children.filter((x) => x.f.project === r.id),
    ),
    same = r.home === h.id;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {r.demo && (
        <p className="notice">
          Demonstração · use um novo imóvel para seus dados reais.
        </p>
      )}
      <div className="line">
        <label>
          Nome
          <input
            required
            value={r.name}
            placeholder="Nome do registro"
            onChange={(e) => change({ name: e.target.value })}
          />
        </label>
        <button
          type="button"
          aria-label="Favorito"
          onClick={() => put("favorito", f.favorito ? "" : "sim")}
        >
          <Star fill={f.favorito ? "currentColor" : "none"} />
        </button>
      </div>
      {house ? (
        <>
          <div className="fields">
            {keys.slice(0, 2).map(input)}
            {!existing && (
              <>
                <Select
                  label="Perfil"
                  options={Object.keys(profiles)}
                  value={f.perfil || "Completo"}
                  set={(v) =>
                    change({
                      off: modules.filter((k) => !profiles[v].includes(k)),
                      f: { ...f, perfil: v },
                    })
                  }
                />
                <Select
                  label="Visual"
                  options={modes}
                  value={f.visual || "Completo"}
                  set={(v) => put("visual", v)}
                />
                {input("Usuário")}
                <Select
                  label="Tema"
                  options={themes}
                  value={f.tema || themes[0]}
                  set={(v) => put("tema", v)}
                />
              </>
            )}
          </div>
          {!existing && (
            <details>
              <summary>Escolher módulos</summary>
              {modules.map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={!r.off?.includes(k)}
                    onChange={() =>
                      change({
                        off: r.off?.includes(k)
                          ? r.off.filter((s) => s !== k)
                          : [...(r.off || []), k],
                      })
                    }
                  />
                  {k}
                </label>
              ))}
            </details>
          )}
        </>
      ) : (
        <>
          <div className="fields">
            {["Inventário", "Equipamentos"].includes(m) &&
              homes.filter((x) => x.demo === h.demo).length > 1 && (
                <label>
                  Imóvel
                  <select
                    value={r.home}
                    onChange={(e) =>
                      change({
                        home: e.target.value,
                        f: {
                          ...f,
                          room: "",
                          project: "",
                          stage: "",
                          related: "",
                          provider: "",
                        },
                      })
                    }
                  >
                    {homes
                      .filter((x) => x.demo === h.demo)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
            {same &&
              Object.entries(links).map(([k, l]) => {
                const options = list.filter(
                  (x) =>
                    x.id !== r.id &&
                    (x.m === l || k === "related") &&
                    show.includes(x.m),
                );
                return (
                  options.length > 0 && (
                    <label key={k}>
                      {
                        (
                          {
                            room: "Ambiente",
                            project: "Projeto",
                            stage: "Etapa",
                            provider: "Prestador",
                            related: "Vincular a",
                          } as Record<string, string>
                        )[k]
                      }
                      <select
                        value={f[k] || ""}
                        onChange={(e) => put(k, e.target.value)}
                      >
                        <option value="">Selecionar</option>
                        {options.map((x) => (
                          <option value={x.id} key={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )
                );
              })}
            <label>
              {m === "Despensa"
                ? "Validade"
                : m === "Materiais"
                  ? "Entrega"
                  : "Data / vencimento"}
              <input
                type="date"
                value={r.date}
                onChange={(e) => change({ date: e.target.value })}
              />
            </label>
            {keys.slice(0, 2).map(input)}
          </div>
        </>
      )}
      {m === "Reformas" && (
        <p>
          Gastos {money(project.spent)} · Saldo {money(project.left)}{" "}
          {project.progress != null && " · Etapas " + project.progress + "%"}
        </p>
      )}
      {cost(r) != null && <p>Custo registrado {money(cost(r))}</p>}
      {m === "Despensa" && (
        <div className="line">
          {["Entrada", "Saída"].map((v, i) => (
            <button
              type="button"
              key={v}
              onClick={() => {
                let n = Number(prompt("Quantidade")?.replace(",", "."));
                if (!(n > 0)) return;
                const q = +(
                  Number(f["#Quantidade"] || 0) + (i ? -n : n)
                ).toFixed(6);
                if (q < 0) return alert("Saldo insuficiente");
                change({
                  f: { ...f, "#Quantidade": String(q) },
                  log: [br(today()) + " · " + v + " " + n, ...r.log],
                });
              }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      {f.Checklist?.split("\n").map(
        (s, i, a) =>
          s && (
            <label key={i}>
              <input
                type="checkbox"
                checked={s.startsWith("☑ ")}
                onChange={() => {
                  a[i] = s.startsWith("☑ ") ? s.slice(2) : "☑ " + s;
                  put("Checklist", a.join("\n"));
                }}
              />
              {s.replace("☑ ", "")}
            </label>
          ),
      )}
      <details>
        <summary>Mais detalhes</summary>
        <div className="fields">{keys.slice(2).map(input)}</div>
        <div className="line">
          <input
            placeholder="Campo personalizado"
            value={custom}
            onChange={(e) => field(e.target.value)}
          />
          <Select
            value={type}
            label=""
            options={["Texto", "Número", "Data", "Valor", "Lista", "Seleção"]}
            set={kind}
          />
          <button
            type="button"
            onClick={() => {
              if (custom && !custom.includes("=")) {
                put(
                  ["", "#", "@", "$", "", ""][
                    [
                      "Texto",
                      "Número",
                      "Data",
                      "Valor",
                      "Lista",
                      "Seleção",
                    ].indexOf(type)
                  ] +
                    "• " +
                    custom +
                    (type === "Seleção"
                      ? "=" + (prompt("Opções separadas por /") || "Sim/Não")
                      : ""),
                  "",
                );
                field("");
              }
            }}
          >
            Criar
          </button>
        </div>
      </details>
      <label>
        Observações
        <textarea
          value={f.notas || ""}
          onChange={(e) => put("notas", e.target.value)}
        />
      </label>
      <label>
        Fotos e anexos
        <input
          type="file"
          multiple
          onChange={async (e) => {
            wait(true);
            try {
              change({
                files: r.files.concat(
                  await Promise.all([...(e.target.files || [])].map(attach)),
                ),
              });
            } catch {
              alert("Erro ao anexar. Limite de 25 MB por arquivo.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      <div className="fields">
        {r.files.map((file, i) => (
          <div key={i}>
            {picture({ ...r, files: [file], photo: undefined }) && (
              <img width="100%" src={file.data} />
            )}
            <a download={file.name} href={file.data}>
              {file.name}
            </a>
            <button
              type="button"
              onClick={() =>
                change({ files: r.files.filter((_, j) => i !== j) })
              }
            >
              Remover
            </button>
          </div>
        ))}
      </div>
      {existing && (
        <>
          <details>
            <summary>Histórico e vínculos ({children.length})</summary>
            {children.map((x) => (
              <button key={x.id} type="button" onClick={() => open(x)}>
                {x.m} · {x.name} {money(cost(x))}
              </button>
            ))}
            {r.log.map((a, i) => (
              <p key={i}>{a}</p>
            ))}
          </details>
          {!house && (
            <div className="wrap">
              {[
                m,
                ...(m === "Problemas"
                  ? ["Tarefas", "Manutenções", "Reformas"]
                  : m === "Compras"
                    ? ["Despensa", "Inventário", "Materiais"]
                    : m === "Despensa"
                      ? ["Compras"]
                      : m === "Propostas"
                        ? ["Financeiro"]
                        : m === "Reformas"
                          ? [
                              "Etapas",
                              "Materiais",
                              "Propostas",
                              "Evolução",
                              "Financeiro",
                            ]
                          : []),
              ]
                .filter((x) => show.includes(x))
                .map((x) => (
                  <button
                    type="button"
                    key={x}
                    onClick={() => {
                      if (
                        x !== m &&
                        m === "Compras" &&
                        !confirm("Criar registro em " + x + "?")
                      )
                        return;
                      open({
                        ...fresh(
                          x,
                          h,
                          x === m || m !== "Reformas" ? r.name : "",
                        ),
                        f:
                          x === m
                            ? { ...f, "@Pagamento": "" }
                            : m === "Reformas"
                              ? { project: r.id }
                              : {
                                  related: r.id,
                                  project: f.project || "",
                                  room: f.room || "",
                                  "#Quantidade": f["#Quantidade"] || "",
                                  [unit]: f[unit] || "",
                                },
                      });
                    }}
                  >
                    {x === m ? "Usar como modelo" : "+ " + x}
                  </button>
                ))}
            </div>
          )}
        </>
      )}
      <div className="actions">
        {existing && (
          <button type="button" aria-label="Excluir" onClick={() => remove(r)}>
            <Trash2 />
          </button>
        )}
        {existing && !house && (
          <button type="button" disabled={busy} onClick={() => submit(true)}>
            {closed(r) ? "Reabrir" : "Concluir"}
          </button>
        )}
        <button disabled={busy} className="primary">
          Salvar
        </button>
      </div>
    </form>
  );
}
