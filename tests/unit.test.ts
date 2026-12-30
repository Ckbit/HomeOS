import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import {
  fresh,
  cents,
  shift,
  total,
  budget,
  entry,
  low,
  cost,
  visible,
  active,
} from "../src/domain";
import { rows, db, save } from "../src/db";
import { pack, unpack, merge } from "../src/io";
import { calculate } from "../src/calculations";
import { unit } from "../src/catalog";
const h = fresh("Imóveis", undefined, "Casa");
test("centavos, ausências e custo total prevalece sobre componentes", () => {
  expect(cents("1,005")).toBe("101");
  expect(total([])).toBeUndefined();
  expect(total(["0"])).toBe(0);
  const r = fresh("Manutenções", h, "Teste");
  r.f = { $Materiais: "800", "$Mão de obra": "100" };
  expect(cost(r)).toBe(900);
  r.f.$Custo = "700";
  expect(cost(r)).toBe(700);
});
test("reforma ponderada, saldo, quantidades e unidades", () => {
  const p = fresh("Reformas", h, "Obra"),
    s = fresh("Etapas", h, "Piso"),
    t = fresh("Materiais", h, "Tinta");
  p.f = { "$Orçamento inicial": "10000", $Comprometido: "500" };
  s.done = true;
  s.f["#Peso"] = "3";
  t.f = { "#Comprada": "2.5", $Unitário: "999" };
  expect(budget(p, [s, { ...s, f: {}, done: false }, t])).toEqual({
    spent: 2498,
    left: 7002,
    progress: 75,
  });
  t.f[unit] = "xyz";
  expect(entry.safeParse(t).success).toBe(false);
});
test("energia, volume e divisão por zero", () => {
  expect(calculate("Energia", ["1000", "2", "30", "0.55"])).toContain("33.00");
  expect(calculate("Volume", ["2", "1.2", "3"])).toBe("7.2 m³");
  expect(calculate("Tinta", ["8", "0", "0", "2"])).toContain("divisor");
});
test("estoque e recorrência", () => {
  let r = fresh("Despensa", h, "Arroz");
  r.f = { "#Quantidade": "0", "#Mínimo": "1" };
  expect(low(r)).toBe(true);
  expect(shift("2024-01-31", 1, "Meses")).toBe("2024-02-29");
});
test("isolamento, transferência, desativação e ocultação", async () => {
  const b = fresh("Imóveis", undefined, "Outra"),
    a = fresh("Ambientes", h, "Sala"),
    r = fresh("Inventário", b, "TV");
  await rows.bulkAdd([h, b, a]);
  r.f.room = a.id;
  await expect(save(r)).rejects.toThrow();
  r.f = {};
  await save(r);
  let old = (await rows.get(r.id))!;
  await save({ ...old, home: h.id, f: { room: a.id } }, "Transferido");
  expect((await rows.get(r.id))!.log.length).toBe(2);
  expect(visible({ ...h, hidden: ["Inventário"] })).not.toContain("Inventário");
  expect(active({ ...h, hidden: ["Inventário"] })).toContain("Inventário");
  expect(active({ ...h, off: ["Inventário"] })).not.toContain("Inventário");
  expect(visible(b)).toContain("Inventário");
});
test("restauração autenticada com documento e duplicatas", async () => {
  let r = fresh("Documentos", h, "Manual");
  r.files = [{ name: "a.pdf", data: "data:application/pdf;base64,YQ==" }];
  let zip = await pack([h, r], false, "abc");
  await expect(unpack(zip, "a.homeos", "errada")).rejects.toThrow();
  let decoded = await unpack(zip, "a.homeos", "abc");
  expect(decoded[1]).toEqual(r);
  expect(await merge(decoded)).toBe(1);
  expect(await merge(decoded)).toBe(0);
});
test("persistência e índice composto com milhares de registros", async () => {
  await rows.bulkAdd(
    Array.from({ length: 3000 }, (_, i) =>
      fresh(i < 500 ? "Equipamentos" : "Tarefas", h, String(i)),
    ),
  );
  db.close();
  await db.open();
  expect(
    await rows.where("[home+m]").equals([h.id, "Equipamentos"]).count(),
  ).toBe(500);
});
import { wealth, ledger, schedule } from "../src/domain";
test("patrimônio exclui bens incluídos ou sem classificação", () => {
  const a = fresh("Inventário", h, "TV");
  a.f.$Estimativa = "14000";
  expect(wealth([a])).toBeUndefined();
  a.f["Incluído no imóvel=Sim/Não"] = "Não";
  expect(wealth([a])).toBe(14000);
});
test("pagamento vinculado, conta de água e vencimento de garantia", () => {
  const r = fresh("Água", h, "Água");
  r.f = { "#Consumo (m³)": "25", $Custo: "12300" };
  const paid = fresh("Financeiro", h, "Pagamento");
  paid.f = { related: r.id, $Custo: "12300" };
  expect(total(ledger([r, paid]).map(cost))).toBe(12300);
  const a = fresh("Equipamentos", h, "TV");
  a.f["@Garantia"] = "2028-01-01";
  expect(schedule([a])[0].date).toBe("2028-01-01");
});
test("migração v1 para v2 mantém os registros", async () => {
  const { default: Dexie } = await import("dexie");
  db.close();
  await db.delete();
  const old = new Dexie("HomeOS");
  old.version(1).stores({ records: "id,home,m" });
  await old.table("records").add(h);
  old.close();
  await db.open();
  expect(
    await rows.where("[home+m]").equals([h.id, "Imóveis"]).first(),
  ).toEqual(h);
});
import { averagePrice } from "../src/domain";
test("preço normalizado por quilo", () => {
  let r = fresh("Compras", h, "Arroz");
  r.f = { [unit]: "g", "#Quantidade": "250", $Preço: "189" };
  expect(averagePrice(r)).toContain("7,56");
});
test("recusa backup com relação cruzada e versão desconhecida", async () => {
  const b = fresh("Imóveis", undefined, "B"),
    a = fresh("Ambientes", b, "Sala"),
    r = fresh("Equipamentos", h, "TV");
  r.f.room = a.id;
  await expect(
    unpack(await pack([h, b, a, r], false, ""), "c.zip", ""),
  ).rejects.toThrow();
  await expect(
    unpack(
      new TextEncoder().encode('{"version":9,"records":[]}'),
      "c.json",
      "",
    ),
  ).rejects.toThrow();
});
