import { Calendar } from "./Calendar";
import { Analysis } from "./Analysis";
import { ledger, schedule, averagePrice } from "./domain";
import { Lock } from "./Lock";
import {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import { registerSW } from "virtual:pwa-register";
import {
  Bell,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Ellipsis,
  MapPin,
  SlidersHorizontal,
  LayoutGrid,
  X,
  EyeOff,
  Eye,
  Building2,
  Maximize,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { icons, links, spec, unit } from "./catalog";
import { rows, seed, db } from "./db";
import {
  fresh,
  active,
  visible,
  br,
  today,
  shift,
  cost,
  closed,
  total,
  money,
  low,
  status,
  picture,
  budget,
  type Row,
} from "./domain";
import { Editor, Select } from "./Editor";
import { Settings, boxes } from "./Settings";
import { ics } from "./io";
const Tools = lazy(() => import("./Tools"));
const update = registerSW({
  onNeedRefresh() {
    if (confirm("Atualizar HomeOS agora? Salve suas alterações antes."))
      update(true);
  },
});
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export function Icon({ name }: { name: string }) {
  const I = icons[name] || LayoutGrid;
  return <I className="optional" />;
}
const tools = ["Backup", "Relatórios", "Etiquetas", "Calculadoras"];
function Root() {
  const homes = useLiveQuery(() => rows.where("m").equals("Imóveis").toArray());
  const [id, pick] = useState(localStorage.home || "");
  const home =
    homes?.find((r) => r.id === id) ||
    homes?.find((x) => !x.demo) ||
    homes?.[0];
  const list = useLiveQuery(
    () =>
      rows
        .where("home")
        .equals(home?.id || "-")
        .filter((r) => r.m !== "Imóveis")
        .toArray(),
    [home?.id],
  );
  return home && homes && list ? (
    <App
      key={home.id}
      h={home}
      homes={homes}
      list={list.filter((x) => x.home === home.id)}
      pick={(v) => {
        localStorage.home = v;
        pick(v);
      }}
    />
  ) : (
    <p>Abrindo HomeOS…</p>
  );
}
function App({
  h,
  homes,
  list,
  pick,
}: {
  h: Row;
  homes: Row[];
  list: Row[];
  pick: (v: string) => void;
}) {
  const [page, go] = useState("Início"),
    [modal, pop] = useState(""),
    [draft, edit] = useState<Row>(),
    [q, query] = useState(""),
    [period, range] = useState("Lista"),
    [filter, select] = useState(""),
    [limit, more] = useState(60),
    [privacy, hide] = useState(false),
    [notice, msg] = useState(""),
    [undo, restore] = useState<Row>(),
    [day, setDay] = useState(today());
  useEffect(() => {
    if (
      !["Início", "Mais", "Imóveis", "Backup", "Etiquetas"].includes(page) &&
      !visible(h).includes(page)
    )
      navigate("Início");
  }, [h.updated]);
  const { f } = h,
    mode =
      f.visual && f.visual !== "Global"
        ? f.visual
        : localStorage.visual || "Completo",
    mini = mode === "Minimalista",
    photos = !mini && !privacy && !f["Sem fotos"],
    values = !privacy && !f["Sem valores"],
    show = visible(h),
    on = active(h),
    dashboard = page === "Início",
    agenda = page === "Agenda",
    index = new Map(list.map((r) => [r.id, r])),
    by = (m: string) => list.filter((r) => r.m === m),
    room = (r: Row) => index.get(r.f.room)?.name;
  const upcoming = schedule(list.filter((r) => on.includes(r.m))),
    alerts = upcoming.filter(
      (r) =>
        r.date <=
        shift(
          today(),
          Math.min(36500, Number(r.f["#Antecedência (dias)"] || 7)),
        ),
    );
  const open = (r: Row) => {
    edit(r);
    pop("edit");
  };
  const add = (m: string) => open(fresh(m, m === "Imóveis" ? undefined : h));
  function navigate(m: string) {
    pop("");
    query("");
    range("Lista");
    select("");
    more(60);
    go(m);
    window.scrollTo(0, 0);
  }
  function flash(s: string) {
    msg(s);
    setTimeout(() => msg(""), 4500);
  }
  function finish(id?: string) {
    pop("");
    if (id) {
      pick(id);
      navigate("Início");
    }
    flash("Salvo no dispositivo");
  }
  async function remove(r: Row) {
    if (r.m === "Imóveis" && r.id !== h.id) return;
    if (r.m === "Imóveis" && (list.length || homes.length === 1))
      return alert(
        "Para preservar o histórico, arquive o imóvel em Mais detalhes.",
      );
    if (!confirm("Excluir " + r.name + "?")) return;
    await db.transaction("rw", rows, async () => {
      if (
        (await rows.where("home").equals(h.id).toArray()).some((x) =>
          Object.keys(links).some((k) => x.f[k] === r.id),
        )
      )
        return alert("Remova os vínculos antes de excluir.");
      await rows.delete(r.id);
      restore(r);
      pop("");
      flash("Registro excluído");
    });
  }
  function nav(m: string) {
    return (
      <button
        key={m}
        className={page === m ? "active" : ""}
        onClick={() => navigate(m)}
      >
        <Icon name={m} />
        {m}
      </button>
    );
  }
  const modules = show.filter((x) => x !== "Agenda" && !tools.includes(x));
  const plus = (
    <button
      className="primary"
      onClick={() =>
        page === "Imóveis"
          ? add("Imóveis")
          : spec[page] && !agenda
            ? add(page)
            : pop("Adicionar")
      }
    >
      <Plus />
      Adicionar
    </button>
  );
  function line(r: Row, i = 0) {
    const when =
        r.date === today()
          ? "Hoje"
          : r.date === shift(today(), 1)
            ? "Amanhã"
            : br(r.date),
      detail = [
        room(r),
        r.m === page ? undefined : r.m,
        r.f.Categoria,
        r.f.Lista,
        r.f.Responsável,
        r.f["Prioridade=Alta/Média/Baixa"],
        status(r),
        low(r) ? "Estoque baixo" : "",
        r.f["#Quantidade"] ? r.f["#Quantidade"] + " " + (r.f[unit] || "") : "",
        r.f["#Consumo (kWh)"] && r.f["#Consumo (kWh)"] + " kWh",
        r.f["#Consumo (m³)"] && r.f["#Consumo (m³)"] + " m³",
        page === "Histórico" ? r.log[0] : "",
        values && cost(r) != null ? money(cost(r)) : null,
        values && r.f.$Preço ? money(r.f.$Preço) : null,
      ].filter(Boolean);
    return (
      <button
        className="row"
        key={r.id + i}
        onClick={() =>
          r.m === "Imóveis"
            ? (pick(r.id), navigate("Início"))
            : open(index.get(r.id) || r)
        }
      >
        {photos && picture(r) ? (
          <img src={picture(r)} />
        ) : (
          <span className={"tile t" + (i % 4)}>
            <Icon name={r.m} />
          </span>
        )}
        <span className="grow">
          <strong>
            {r.f.favorito ? "★ " : ""}
            {r.name}
          </strong>
          <small>{detail.join(" · ")}</small>
        </span>
        {(when || closed(r)) && (
          <small className={"date " + (r.date <= today() ? "due" : "")}>
            {closed(r) ? "Concluído" : when}
          </small>
        )}
        <ChevronRight />
      </button>
    );
  }
  const match = (r: Row) =>
    q
      .toLocaleLowerCase()
      .split(" ")
      .every((v) =>
        [
          r.name,
          r.m,
          room(r),
          ...Object.keys(links).map((k) => index.get(r.f[k])?.name),
          ...Object.values(r.f),
          ...r.files.map((x) => x.name),
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(v),
      );
  let shown = (
    agenda
      ? upcoming
      : page === "Imóveis"
        ? [...homes]
        : page === "Histórico"
          ? [...list].sort((a, b) => b.updated - a.updated)
          : page === "Financeiro"
            ? ledger(list.filter((r) => on.includes(r.m)))
            : by(page)
  ).filter(match);
  if (!agenda && page !== "Histórico")
    shown.sort(
      (a, b) =>
        Number(!!b.f.favorito) - Number(!!a.f.favorito) ||
        ([
          "Manutenções",
          "Tarefas",
          "Etapas",
          "Garantias",
          "Energia",
          "Água",
        ].includes(page)
          ? (a.date || "z").localeCompare(b.date || "z")
          : 0) ||
        a.name.localeCompare(b.name),
    );
  if (filter)
    shown = shown.filter(
      (x) =>
        x.m === filter ||
        room(x) === filter ||
        index.get(x.f.project)?.name === filter ||
        Object.values(x.f).includes(filter),
    );
  if (period !== "Lista")
    shown = shown.filter((x) =>
      period === "Mês"
        ? (x.f["@Pagamento"] || x.date || x.f["@Compra"] || "").slice(0, 7) ===
          day.slice(0, 7)
        : x.date >= day && x.date <= shift(day, period === "Semana" ? 6 : 0),
    );
  const slots = (h.cards || boxes).filter(
    (k) =>
      !f["hide" + k] &&
      show.includes(
        k === "Próximas atividades"
          ? "Agenda"
          : k === "Meus ambientes"
            ? "Ambientes"
            : k,
      ),
  );
  const stats = slots.filter(
    (k) =>
      !["Próximas atividades", "Meus ambientes"].includes(k) &&
      (!["Financeiro", "Patrimônio"].includes(k) || values),
  );
  const search = (
    <input
      type="search"
      placeholder="Pesquisar…"
      value={q}
      onChange={(e) => {
        query(e.target.value);
        more(60);
      }}
    />
  );
  const profile = (
    <button className="profile" onClick={() => pop("Imóveis")}>
      <span className="tile">
        <Building2 />
      </span>
      <span className="grow">
        {h.name}
        <small>{h.demo ? "Demonstração" : "Meus imóveis"}</small>
      </span>
      <ChevronDown />
    </button>
  );
  return (
    <div
      data-theme={f.tema}
      className={[
        "shell",
        privacy && "private",
        mode,
        f.Monocromático && "mono",
        f.Compactar && "Compacto",
        f["Sem ícones"] && "noicons",
        f["Texto maior"] && "large",
      ]
        .filter(Boolean)
        .join(" ")}
      style={
        {
          "--accent": /^#[a-f0-9]{6}$/i.test(f.cor) ? f.cor : "#136954",
        } as React.CSSProperties
      }
    >
      <aside>
        <div className="brand">
          <img src="./logo.svg" />
          HomeOS
        </div>
        {!privacy && profile}
        <nav>
          {nav("Início")}
          {modules.slice(0, 6).map(nav)}
          {show.includes("Agenda") && nav("Agenda")}
          <button onClick={() => navigate("Mais")}>
            <LayoutGrid />
            Todos os módulos
          </button>
        </nav>
        <footer>
          {nav("Backup")}
          <button onClick={() => pop("Configurações")}>
            <SlidersHorizontal />
            Configurações
          </button>
        </footer>
      </aside>
      <main>
        <div className="content">
          <header className="top">
            <div className="mobile brand">
              <img src="./logo.svg" />
              HomeOS
            </div>
            <h1>{dashboard ? "Visão geral" : page}</h1>
            <div className="line">
              <button
                aria-label="Pesquisar"
                onClick={() => {
                  query("");
                  pop("Pesquisar");
                }}
              >
                <Search />
              </button>
              <button
                aria-label="Alertas"
                className={
                  alerts.length ||
                  (!h.demo &&
                    (!localStorage.last ||
                      localStorage.last < shift(today(), -30)))
                    ? "dot"
                    : ""
                }
                onClick={() => pop("Alertas")}
              >
                <Bell />
              </button>
              <button aria-label="Privacidade" onClick={() => hide(!privacy)}>
                {privacy ? <EyeOff /> : <Eye />}
              </button>
              {plus}
            </div>
          </header>
          {!dashboard && <h1 className="mobile">{page}</h1>}
          {privacy ? (
            <div className="panel">
              <h2>Modo privado</h2>
              <button onClick={() => hide(false)}>Mostrar conteúdo</button>
            </div>
          ) : dashboard ? (
            <>
              {!mini && (
                <div
                  className="hero"
                  style={
                    photos && picture(h)
                      ? {
                          backgroundImage:
                            'linear-gradient(90deg,rgba(10,23,22,.74),rgba(10,20,18,.08) 78%),url("' +
                            picture(h) +
                            '")',
                        }
                      : {}
                  }
                >
                  <button
                    className="glass"
                    aria-label="Personalizar painel"
                    onClick={() => pop("Configurações")}
                  >
                    <SlidersHorizontal />
                  </button>
                  <button className="tag" onClick={() => pop("Imóveis")}>
                    <Icon name="Início" />
                    {h.demo ? "Demonstração" : "Meu imóvel"}
                    <ChevronDown />
                  </button>
                  <button className="title" onClick={() => open(h)}>
                    {h.name}
                  </button>
                  <div className="meta">
                    {f.Cidade && (
                      <span>
                        <MapPin />
                        {f.Cidade}
                      </span>
                    )}
                    {f["#Área construída (m²)"] && (
                      <span>
                        <Maximize />
                        {f["#Área construída (m²)"]} m²
                      </span>
                    )}
                  </div>
                  {h.demo && (
                    <button className="start" onClick={() => add("Imóveis")}>
                      Cadastrar meu imóvel <ArrowRight />
                    </button>
                  )}
                </div>
              )}
              {mini && profile}
              {!f["Sem indicadores"] && (
                <div className="stats">
                  {stats.map((k, i) => {
                    let a = by(k),
                      n = [
                        "Manutenções",
                        "Reformas",
                        "Problemas",
                        "Tarefas",
                        "Garantias",
                      ].includes(k)
                        ? a.filter((x) => !closed(x)).length
                        : a.length;
                    if ((i >= 4 && !f.extra) || (mini && i >= 2)) return null;
                    return (
                      <button key={k} onClick={() => navigate(k)}>
                        <span className={"tile t" + (i % 4)}>
                          <Icon name={k} />
                        </span>
                        <span>
                          <small>{k}</small>
                          <b>
                            {k === "Financeiro"
                              ? money(
                                  total(
                                    ledger(list.filter((r) => on.includes(r.m)))
                                      .filter((r) =>
                                        (
                                          r.f["@Pagamento"] ||
                                          r.date ||
                                          r.f["@Compra"] ||
                                          ""
                                        ).startsWith(today().slice(0, 7)),
                                      )
                                      .map(cost),
                                  ),
                                )
                              : k === "Patrimônio"
                                ? money(f.$Estimativa)
                                : a.length
                                  ? n
                                  : "—"}
                          </b>
                        </span>
                        <ChevronRight />
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="panels">
                {slots
                  .filter((k) =>
                    ["Próximas atividades", "Meus ambientes"].includes(k),
                  )
                  .map((k) => {
                    let tasks = k === "Próximas atividades",
                      a = tasks
                        ? upcoming.filter((x) => show.includes(x.m))
                        : by("Ambientes");
                    return (
                      <div className="panel" key={k}>
                        <header>
                          <h2>{k}</h2>
                          <button
                            className="link"
                            onClick={() =>
                              navigate(tasks ? "Agenda" : "Ambientes")
                            }
                          >
                            {tasks ? "Ver agenda" : "Ver todos"}
                            <ArrowRight />
                          </button>
                        </header>
                        {!a.length ? (
                          <button
                            onClick={() =>
                              tasks ? pop("Adicionar") : add("Ambientes")
                            }
                          >
                            <Plus />
                            Adicionar
                          </button>
                        ) : tasks ? (
                          a.slice(0, 4).map(line)
                        ) : (
                          <div className="rooms">
                            {a.slice(0, 4).map((r) => (
                              <button key={r.id} onClick={() => open(r)}>
                                {photos && picture(r) && (
                                  <img src={picture(r)} />
                                )}
                                <span>{r.name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
              {!slots.length && (
                <button onClick={() => pop("Configurações")}>
                  Personalizar painel
                </button>
              )}
            </>
          ) : page === "Mais" ? (
            <div className="grid">
              {["Imóveis", ...show, "Backup", "Etiquetas"].map(nav)}
              <button onClick={() => pop("Configurações")}>
                <SlidersHorizontal />
                Configurações
              </button>
            </div>
          ) : tools.includes(page) ? (
            <Suspense fallback="Carregando…">
              <Tools page={page} h={h} list={list} open={open} />
            </Suspense>
          ) : (
            <>
              {page === "Imóveis" && (
                <button onClick={() => open(h)}>Editar imóvel atual</button>
              )}
              {page === "Reformas" && (
                <div className="wrap">
                  {[
                    "Etapas",
                    "Materiais",
                    "Propostas",
                    "Evolução",
                    "Calculadoras",
                  ]
                    .filter((x) => show.includes(x))
                    .map(nav)}
                </div>
              )}
              {["Elétrica", "Hidráulica", "Piscina"].includes(page) && (
                <p>
                  Documentação informativa. Consulte um profissional para
                  avaliar segurança e adequação.
                </p>
              )}
              {page === "Rede" && (
                <p>
                  Não registre senhas. Use “Vincular a” para indicar a conexão.
                </p>
              )}
              <div className="wrap">
                {search}
                <Select
                  label="Filtrar"
                  options={[
                    "",
                    ...new Set(
                      (agenda ? upcoming : list)
                        .flatMap((x) => [
                          x.m,
                          room(x) || "",
                          x.f.Categoria,
                          x.f.Responsável,
                          x.f.Lista,
                          (x.f.project && index.get(x.f.project)?.name) || "",
                          x.f["Prioridade=Alta/Média/Baixa"],
                          status(x) || "",
                        ])
                        .filter(Boolean),
                    ),
                  ]}
                  value={filter}
                  set={select}
                />
                {[
                  "Agenda",
                  "Tarefas",
                  "Financeiro",
                  "Energia",
                  "Água",
                ].includes(page) && (
                  <>
                    <Select
                      label="Período"
                      options={["Lista", "Dia", "Semana", "Mês"]}
                      value={period}
                      set={range}
                    />
                    {period !== "Lista" && (
                      <input
                        type="date"
                        value={day}
                        onChange={(e) => setDay(e.target.value || today())}
                      />
                    )}
                  </>
                )}
                {agenda && (
                  <button onClick={() => ics(shown)}>Exportar ICS</button>
                )}
              </div>
              {agenda && period === "Mês" && (
                <Calendar
                  items={shown}
                  day={day}
                  select={(v) => {
                    range("Dia");
                    setDay(v);
                  }}
                />
              )}
              <Analysis
                key={page}
                page={page}
                h={h}
                list={list}
                items={shown}
                values={values}
              />
              {values && total(shown.map(cost)) != null && (
                <h3>Custos registrados · {money(total(shown.map(cost)))}</h3>
              )}
              {["Energia", "Água"].includes(page) && (
                <Consumption
                  list={shown}
                  water={page === "Água"}
                  chart={!mini && !f["Sem gráficos"]}
                />
              )}
              <div className="panel">
                {shown.slice(0, limit).map((r, i) => (
                  <div key={r.id + i}>
                    {line(r, i)}
                    {page === "Reformas" && (
                      <Project r={r} list={list} values={values} />
                    )}
                    {page === "Materiais" &&
                      r.f["#Comprada"] &&
                      r.f["#Utilizada"] && (
                        <p>
                          Saldo{" "}
                          {+(+r.f["#Comprada"] - +r.f["#Utilizada"]).toFixed(6)}{" "}
                          {r.f[unit]}
                        </p>
                      )}
                    {page === "Rede" && index.has(r.f.related) && (
                      <p>↳ {index.get(r.f.related)?.name}</p>
                    )}
                    {page === "Compras" &&
                      values &&
                      r.f.$Preço &&
                      +r.f["#Quantidade"] > 0 && <p>{averagePrice(r)}</p>}
                  </div>
                ))}
                {!shown.length && <p>Nenhum registro encontrado.</p>}
                {shown.length > limit && (
                  <button onClick={() => more(limit + 60)}>Mostrar mais</button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      <div className="bottom">
        {nav("Início")}
        {modules[0] && nav(modules.includes(f.atalho) ? f.atalho : modules[0])}
        {plus}
        {show.includes("Agenda") && nav("Agenda")}
        <button onClick={() => navigate("Mais")}>
          <Ellipsis />
          Mais
        </button>
      </div>
      {modal && (
        <Modal
          key={(draft?.id || "") + modal}
          title={modal === "edit" ? draft!.m : modal}
          close={() => pop("")}
        >
          {modal === "edit" ? (
            <Editor
              initial={draft!}
              h={h}
              homes={homes}
              list={list}
              finish={finish}
              open={open}
              remove={remove}
            />
          ) : modal === "Configurações" ? (
            <Settings home={h} done={() => finish(h.id)} />
          ) : modal === "Imóveis" ? (
            <>
              {homes.map(line)}
              {!h.demo && homes.some((x) => x.demo) && (
                <button
                  onClick={async () => {
                    if (
                      confirm(
                        "Remover todos os imóveis e registros de demonstração?",
                      )
                    ) {
                      await db.transaction("rw", rows, () =>
                        rows.filter((x) => x.demo).delete(),
                      );
                      pop("");
                    }
                  }}
                >
                  Remover demonstração
                </button>
              )}
              <button onClick={() => open(h)}>Editar imóvel atual</button>
              <button
                onClick={() =>
                  open({
                    ...fresh("Imóveis"),
                    order: h.order,
                    off: h.off,
                    hidden: h.hidden,
                    cards: h.cards,
                    f: Object.fromEntries(
                      Object.entries(f).filter(
                        ([k]) =>
                          [
                            "cor",
                            "tema",
                            "visual",
                            "Monocromático",
                            "Compactar",
                          ].includes(k) ||
                          k.startsWith("hide") ||
                          k.startsWith("Sem "),
                      ),
                    ),
                  })
                }
              >
                Duplicar configurações
              </button>
              <button className="primary" onClick={() => add("Imóveis")}>
                <Plus />
                Novo imóvel
              </button>
            </>
          ) : modal === "Adicionar" ? (
            <>
              <button className="primary" onClick={() => add("Imóveis")}>
                Novo imóvel
              </button>
              <div className="grid">
                {show
                  .filter((k) => spec[k])
                  .map((k) => (
                    <button key={k} onClick={() => add(k)}>
                      <Icon name={k} />
                      {k}
                    </button>
                  ))}
              </div>
            </>
          ) : modal === "Pesquisar" ? (
            <>
              {search}
              {[...homes, ...list].filter(match).slice(0, 60).map(line)}
            </>
          ) : (
            <>
              {!h.demo &&
                (!localStorage.last ||
                  localStorage.last < shift(today(), -30)) && (
                  <p>Faça um backup dos seus dados este mês.</p>
                )}
              {alerts.map(line)}
              {!alerts.length && <p>Nenhum alerta pendente.</p>}
              <button
                onClick={() => {
                  navigate("Backup");
                }}
              >
                Revisar backup
              </button>
            </>
          )}
        </Modal>
      )}
      {notice && (
        <div role="status">
          {notice}
          {undo && notice.includes("excluído") && (
            <button
              onClick={() =>
                rows.add(undo).then(() => {
                  restore(undefined);
                  msg("");
                })
              }
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function Project({
  r,
  list,
  values,
}: {
  r: Row;
  list: Row[];
  values: boolean;
}) {
  const b = budget(
    r,
    list.filter((x) => x.f.project === r.id),
  );
  return (
    <p>
      {b.progress != null && (
        <>
          Etapas {b.progress}% <progress value={b.progress} max="100" />
        </>
      )}{" "}
      {values && (
        <>
          Gastos {money(b.spent)} · Saldo {money(b.left)}
        </>
      )}
    </p>
  );
}
function Consumption({
  list,
  water,
  chart,
}: {
  list: Row[];
  water: boolean;
  chart: boolean;
}) {
  const unit = water ? "m³" : "kWh",
    key = "#Consumo (" + unit + ")",
    a = list
      .filter((r) => r.f[key])
      .sort((a, b) => a.date.localeCompare(b.date)),
    max = Math.max(1, ...a.map((x) => +x.f[key]));
  return a.length ? (
    <div className="panel">
      Média {(total(a.map((r) => r.f[key]))! / a.length).toFixed(2)} {unit}
      {chart &&
        a.map((x, i) => (
          <p key={x.id}>
            {x.f.Referência || br(x.date)}{" "}
            <progress value={x.f[key]} max={max} /> {x.f[key]} {unit}{" "}
            {i > 0 && +x.f[key] > +a[i - 1].f[key] * 1.3
              ? " · Aumento acima de 30%"
              : ""}
          </p>
        ))}
    </div>
  ) : null;
}
seed()
  .then(() =>
    createRoot(document.getElementById("root")!).render(
      <Lock>
        <Root />
      </Lock>,
    ),
  )
  .catch(
    () =>
      (document.body.innerText =
        "Não foi possível abrir o armazenamento local."),
  );
