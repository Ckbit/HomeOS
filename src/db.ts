import Dexie, { type Table } from "dexie";
import {
  consistency,
  entry,
  fresh,
  shift,
  today,
  br,
  type Row,
} from "./domain";
import { links } from "./catalog";
export const db = new Dexie("HomeOS");
db.version(1).stores({ records: "id,home,m" });
db.version(2).stores({ records: "id,home,m,[home+m],updated" });
export const rows: Table<Row, string> = db.table("records");
export async function seed() {
  await db.transaction("rw", rows, async () => {
    if (await rows.count()) return;
    const h = fresh("Imóveis", undefined, "Casa Horizonte");
    h.demo = true;
    h.photo = "casa";
    h.f = { Cidade: "Campinas, SP", "#Área construída (m²)": "245" };
    const list = [h];
    function add(m: string, name: string, n?: number, room?: Row) {
      const r = fresh(m, h, name);
      if (n != null) r.date = shift(today(), n);
      if (room) r.f.room = room.id;
      list.push(r);
      return r;
    }
    const a = add("Ambientes", "Sala de estar"),
      b = add("Ambientes", "Cozinha"),
      c = add("Ambientes", "Sala de TV");
    a.photo = "160021";
    b.photo = "155691";
    c.photo = "161648";
    const d = add("Ambientes", "Área externa");
    d.photo = "casa";
    for (const room of [a, b, c, d])
      for (const name of {
        [a.id]: ["Sofá", "Tapete", "Mesa lateral", "Poltrona"],
        [b.id]: ["Geladeira", "Fogão", "Cafeteira", "Forno"],
        [c.id]: ["TV", "Rack", "Luminária"],
        [d.id]: ["Banco", "Mangueira"],
      }[room.id])
        add("Inventário", name, undefined, room);
    add("Manutenções", "Limpar filtros do ar-condicionado", 0, c);
    add("Tarefas", "Regar as plantas", 1, d);
    add("Manutenções", "Revisar torneira", 3, b);
    add("Financeiro", "Condomínio", 5).f.$Custo = "72000";
    const p = add("Reformas", "Renovação da cozinha", 21, b);
    p.f["$Orçamento inicial"] = "1500000";
    for (const [i, name] of [
      "Projeto",
      "Piso",
      "Bancada",
      "Pintura",
      "Acabamentos",
    ].entries()) {
      let s = add("Etapas", name);
      s.f.project = p.id;
      s.done = i < 2;
    }
    await rows.bulkAdd(list);
  });
}
export async function save(input: Row, action = "Atualizado", extra?: Row) {
  let r = entry.parse(input);
  await db.transaction("rw", rows, async () => {
    let old = await rows.get(r.id);
    if (old && old.updated !== r.updated)
      throw Error("Registro alterado. Reabra antes de salvar.");
    if (r.home !== r.id) {
      const h = await rows.get(r.home);
      if (!h || h.m !== "Imóveis" || h.demo !== r.demo)
        throw Error("Imóvel incompatível");
      for (const k of Object.keys(links))
        if (r.f[k] && !consistency(r, await rows.get(r.f[k]), k))
          throw Error("Vínculo inválido");
    }
    if (old && old.home !== r.home) {
      for (const item of await rows.where("home").equals(old.home).toArray()) {
        for (const k of Object.keys(links))
          if (item.f[k] === r.id) {
            delete item.f[k];
            item.log.unshift("Transferido: " + old.name);
            item.updated = Date.now();
            await rows.put(item);
          }
      }
    }
    r.log.unshift(
      br(today()) + " · " + (old ? action : "Cadastro") + " · " + r.name,
    );
    r.updated = Date.now();
    await rows.put(r);
    if (extra) await rows.add(entry.parse(extra));
  });
}
