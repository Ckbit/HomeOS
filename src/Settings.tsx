import { LockSettings } from "./Lock";
import { useState } from "react";
import { ArrowUp, ArrowDown, GripVertical } from "lucide-react";
import { modules, profiles } from "./catalog";
import { type Row, active } from "./domain";
import { save } from "./db";
import { Select, modes, themes } from "./Editor";
export const boxes = [
  "Ambientes",
  "Inventário",
  "Manutenções",
  "Reformas",
  "Próximas atividades",
  "Meus ambientes",
  "Financeiro",
  "Tarefas",
  "Garantias",
  "Problemas",
  "Patrimônio",
  "Histórico",
];
export const toggle = (arr: string[] = [], s: string) =>
  arr.includes(s) ? arr.filter((x) => x !== s) : [...arr, s];
export function Settings({ home, done }: { home: Row; done: () => void }) {
  const [h, set] = useState(home),
    [profile, choose] = useState("Personalizado"),
    f = h.f;
  const put = (k: string, v: string) => set({ ...h, f: { ...f, [k]: v } });
  const templates = JSON.parse(localStorage.templates || "{}") as Record<
    string,
    string[]
  >;
  const all = { ...profiles, ...templates };
  function order(cards: boolean) {
    let a = cards ? h.cards || boxes : h.order || modules;
    function move(i: number, j: number) {
      let b = [...a];
      b.splice(j, 0, ...b.splice(i, 1));
      set({ ...h, [cards ? "cards" : "order"]: b });
    }
    return a.map((s, i) => (
      <div
        className="sort"
        draggable
        key={s}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => move(+e.dataTransfer.getData("text/plain"), i)}
      >
        <GripVertical />
        <label>
          <input
            type="checkbox"
            checked={cards ? !f["hide" + s] : !h.off?.includes(s)}
            onChange={() =>
              cards
                ? put("hide" + s, f["hide" + s] ? "" : "sim")
                : set({ ...h, off: toggle(h.off, s) })
            }
          />
          {s}
        </label>
        {!cards && (
          <label>
            <input
              type="checkbox"
              checked={!!h.hidden?.includes(s)}
              onChange={() => set({ ...h, hidden: toggle(h.hidden, s) })}
            />
            Ocultar
          </label>
        )}
        <button
          disabled={!i}
          aria-label={"Subir " + s}
          onClick={() => move(i, i - 1)}
        >
          <ArrowUp />
        </button>
        <button
          disabled={i === a.length - 1}
          aria-label={"Descer " + s}
          onClick={() => move(i, i + 1)}
        >
          <ArrowDown />
        </button>
      </div>
    ));
  }
  return (
    <>
      <h3>{home.name}</h3>
      <div className="fields">
        <Select
          label="Tema"
          value={f.tema || themes[0]}
          options={themes}
          set={(v) => put("tema", v)}
        />
        <Select
          label="Visual"
          value={f.visual || "Global"}
          options={["Global", ...modes]}
          set={(v) => put("visual", v)}
        />
        <label>
          Destaque
          <input
            type="color"
            value={f.cor || "#166a54"}
            onChange={(e) => put("cor", e.target.value)}
          />
        </label>
        <label>
          Seu nome
          <input
            value={f.Usuário || ""}
            onChange={(e) => put("Usuário", e.target.value)}
          />
        </label>
        {[
          "Monocromático",
          "Sem fotos",
          "Sem gráficos",
          "Sem valores",
          "Sem ícones",
          "Texto maior",
          "Compactar",
          "Sem indicadores",
        ].map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={!!f[k]}
              onChange={() => put(k, f[k] ? "" : "sim")}
            />
            {k}
          </label>
        ))}
      </div>
      <Select
        label="Atalho inferior"
        value={f.atalho || ""}
        options={[
          "",
          ...active(h).filter(
            (k) =>
              !h.hidden?.includes(k) &&
              !["Agenda", "Relatórios", "Calculadoras"].includes(k),
          ),
        ]}
        set={(v) => put("atalho", v)}
      />
      <LockSettings />
      <details open>
        <summary>Painel e atalhos</summary>
        <p>
          Os quatro primeiros indicadores aparecem por padrão. Arraste ou use as
          setas.
        </p>
        <label>
          <input
            type="checkbox"
            checked={!!f.extra}
            onChange={() => put("extra", f.extra ? "" : "sim")}
          />
          Exibir todos os indicadores selecionados
        </label>
        {order(true)}
      </details>
      <details>
        <summary>Módulos e perfis</summary>
        <p>
          Desmarcar desliga rotinas e alertas. Ocultar só retira os atalhos e
          cartões. Os primeiros módulos visíveis definem a navegação.
        </p>
        <Select
          label="Perfil"
          value={profile}
          options={Object.keys(all)}
          set={(v) => {
            choose(v);
            if (v !== "Personalizado")
              set({
                ...h,
                hidden: [],
                off: modules.filter((s) => !all[v].includes(s)),
              });
          }}
        />
        <button
          onClick={() => {
            let k = prompt("Nome do modelo");
            if (k && !Object.hasOwn(profiles, k))
              localStorage.templates = JSON.stringify({
                ...templates,
                [k]: active(h),
              });
          }}
        >
          Guardar seleção como modelo
        </button>
        {order(false)}
      </details>
      <div className="actions">
        <button
          onClick={() => {
            localStorage.visual =
              f.visual === "Global" ? "Completo" : f.visual || "Completo";
            put("visual", "Global");
          }}
        >
          Usar visual globalmente
        </button>
        <button
          className="primary"
          onClick={() =>
            save(h, "Preferências")
              .then(done)
              .catch(() => alert("Reabra as configurações"))
          }
        >
          Salvar
        </button>
      </div>
    </>
  );
}
