import { Decimal } from "decimal.js";
import { z } from "zod";
import { spec, modules } from "./catalog";
export const entry = z
  .object({
    id: z.uuid(),
    home: z.uuid(),
    name: z.string().trim().min(1),
    m: z.string().refine((m) => Object.hasOwn(spec, m)),
    date: z.union([z.iso.date(), z.literal("")]),
    done: z.boolean(),
    f: z.record(z.string(), z.string()),
    files: z.array(
      z.object({
        name: z.string(),
        data: z.string().regex(/^data:[^,]*;base64,[\w+/=]*$/),
      }),
    ),
    log: z.array(z.string()),
    updated: z.number(),
    demo: z.boolean(),
    photo: z.enum(["casa", "155691", "160021", "161648"]).optional(),
    order: z.array(z.string()).optional(),
    off: z.array(z.string()).optional(),
    hidden: z.array(z.string()).optional(),
    cards: z.array(z.string()).optional(),
  })
  .superRefine((r, c) => {
    for (const a of [r.order, r.hidden, r.off])
      if (
        a &&
        (new Set(a).size !== a.length || a.some((m) => !modules.includes(m)))
      )
        c.addIssue({ code: "custom", message: "Módulos inválidos" });
    if (
      r.f["#Intervalo"] &&
      (!Number.isInteger(+r.f["#Intervalo"]) || +r.f["#Intervalo"] > 36500)
    )
      c.addIssue({ code: "custom", message: "Intervalo inválido" });
    if (
      r.files.some((x) =>
        /\.(html?|svg|mjs|js|exe|cmd|bat|sh|app|msi|ps1|com)$/i.test(x.name),
      )
    )
      c.addIssue({
        code: "custom",
        message: "Formato de arquivo não permitido",
      });
    for (const [k, v] of Object.entries(r.f))
      if (
        v &&
        ((k.startsWith("$") && (!Number.isSafeInteger(+v) || +v < 0)) ||
          (k.startsWith("#") &&
            (!Number.isFinite(+v) || +v < 0 || +v > 1e12)) ||
          (k.startsWith("@") && !z.iso.date().safeParse(v).success) ||
          (k.includes("=") && !k.split("=")[1].split("/").includes(v)))
      )
        c.addIssue({ code: "custom", message: "Confira " + k });
    if (
      r.m === "Materiais" &&
      r.f["#Comprada"] &&
      +r.f["#Utilizada"] > +r.f["#Comprada"]
    )
      c.addIssue({ code: "custom", message: "Uso maior que a compra" });
  });
export type Row = z.infer<typeof entry>;
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
export const br = (s: string) => s?.split("-").reverse().join("/");
export function shift(s: string, n: number, unit = "Dias") {
  let d = new Date(s + "T12:00Z"),
    day = d.getUTCDate();
  if (["Meses", "Anos"].includes(unit)) {
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + n * (unit === "Anos" ? 12 : 1));
    d.setUTCDate(
      Math.min(
        day,
        new Date(
          Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
        ).getUTCDate(),
      ),
    );
  } else d.setUTCDate(day + n * (unit === "Semanas" ? 7 : 1));
  return d.toISOString().slice(0, 10);
}
export const money = (v?: number | string) =>
  v == null || v === ""
    ? "—"
    : (+v / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
export const cents = (s: string) =>
  new Decimal(s.replace(",", ".")).mul(100).round().toString();
export function total(values: (string | number | undefined)[]) {
  const a = values.filter((v) => v != null && v !== "");
  return a.length ? a.reduce<number>((t, v) => t + Number(v), 0) : undefined;
}
export function cost({ f, m }: Row) {
  if (f.$Custo) return +f.$Custo;
  if (m === "Materiais" && f.$Unitário && f["#Comprada"])
    return new Decimal(f.$Unitário).times(f["#Comprada"]).round().toNumber();
  return total([f.$Materiais, f["$Mão de obra"]]);
}
export function budget(r: Row, children: Row[]) {
  let b = r.f["$Orçamento atualizado"] || r.f["$Orçamento inicial"],
    spent = total(ledger(children).map(cost)),
    steps = children.filter((x) => x.m === "Etapas"),
    weight = (x: Row) => +x.f["#Peso"] || 1,
    w = total(steps.map(weight));
  return {
    spent,
    left:
      b && (spent != null || r.f.$Comprometido)
        ? +b - (spent ?? 0) - Number(r.f.$Comprometido || 0)
        : undefined,
    progress: w
      ? Math.round(
          (100 * steps.reduce((a, x) => a + (closed(x) ? weight(x) : 0), 0)) /
            w,
        )
      : undefined,
  };
}
export const status = (r: Row) =>
  Object.entries(r.f).find(([k]) => k.startsWith("Situação="))?.[1];
export const closed = (r: Row) =>
  r.done ||
  !!r.f["@Pagamento"] ||
  ["Concluído", "Cancelado", "Resolvido"].includes(status(r) || "");
export const low = (r: Row) =>
  r.m === "Despensa" &&
  !!r.f["#Mínimo"] &&
  !!r.f["#Quantidade"] &&
  +r.f["#Quantidade"] <= +r.f["#Mínimo"];
export function fresh(m: string, h?: Row, name = ""): Row {
  let id = crypto.randomUUID();
  return {
    id,
    home: h?.id || id,
    name,
    m,
    date: "",
    done: false,
    f: {},
    files: [],
    log: [],
    updated: Date.now(),
    demo: h?.demo || false,
  };
}
export const active = (h: Row) =>
  (h.order || modules).filter((m) => !h.off?.includes(m));
export const visible = (h: Row) =>
  active(h).filter((m) => !h.hidden?.includes(m));
export const picture = (r: Row) =>
  r.files.find((x) => /^data:image\/(jpeg|png|webp);/.test(x.data))?.data ||
  (r.photo ? "./" + r.photo + ".webp" : "");
export function ledger(list: Row[]) {
  const ids = new Set(
    list
      .filter((r) => r.m === "Financeiro" && r.f.$Custo)
      .map((r) => r.f.related),
  );
  return list.filter(
    (r) => r.m === "Financeiro" || (!ids.has(r.id) && cost(r) != null),
  );
}
export function wealth(items: Row[]) {
  return total(
    items
      .filter(
        (r) =>
          ["Inventário", "Equipamentos"].includes(r.m) &&
          !["Vendido", "Descartado", "Extraviado"].includes(status(r) || "") &&
          r.f["Incluído no imóvel=Sim/Não"] === "Não",
      )
      .map((r) => r.f.$Estimativa),
  );
}
export function schedule(items: Row[]) {
  return items
    .flatMap((r) => {
      let a = r.date && !closed(r) ? [r] : [];
      if (r.f["@Garantia"])
        a.push({
          ...r,
          date: r.f["@Garantia"],
          name: "Garantia · " + r.name,
          done: false,
        });
      return a;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function consistency(r: Row, other: Row | undefined, k: string) {
  if (
    !other ||
    r.id === other.id ||
    other.home !== r.home ||
    other.m === "Imóveis"
  )
    return false;
  return (
    k === "related" ||
    (
      {
        room: "Ambientes",
        project: "Reformas",
        provider: "Prestadores",
        stage: "Etapas",
      } as Record<string, string>
    )[k] === other.m
  );
}
export function averagePrice(r: Row) {
  const quantity = r.f["#Quantidade"],
    u = r.f["Unidade=un/m/m²/m³/L/kg/saco/caixa/rolo/g/mL"];
  if (!r.f.$Preço || !quantity || !+quantity || !u) return "";
  const scale = ["g", "mL"].includes(u) ? 1000 : 1;
  return (
    money(
      new Decimal(r.f.$Preço).times(scale).div(quantity).round().toNumber(),
    ) +
    " / " +
    (u === "g" ? "kg" : u === "mL" ? "L" : u)
  );
}
