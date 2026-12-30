import { z } from "zod";
import { consistency, entry, type Row } from "./domain";
import { links, modules } from "./catalog";
import { db, rows } from "./db";
export function download(
  name: string,
  value: string | Uint8Array,
  type = "application/octet-stream",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([typeof value === "string" ? value : new Uint8Array(value)], {
      type,
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const preferences = z.object({
  visual: z.enum(["Completo", "Compacto", "Minimalista"]).optional(),
  templates: z.record(
    z.string(),
    z.array(z.string().refine((s) => modules.includes(s))),
  ),
});
type Settings = z.infer<typeof preferences>;
const imported = new WeakMap<Row[], Settings>();
export const hasPreferences = (list: Row[]) => imported.has(list);
export function restorePreferences(list: Row[]) {
  const p = imported.get(list);
  if (!p) return;
  localStorage.templates = JSON.stringify(p.templates);
  localStorage.visual = p.visual || "Completo";
}
export const data = (items: Row[], reduced = false) =>
  JSON.stringify({
    version: 1,
    preferences:
      typeof localStorage === "undefined"
        ? undefined
        : {
            visual: localStorage.visual,
            templates: JSON.parse(localStorage.templates || "{}"),
          },
    records: reduced ? items.map((r) => ({ ...r, files: [] })) : items,
  });
export async function crypt(
  bytes: Uint8Array,
  password: string,
  decode = false,
) {
  const enc = new TextEncoder(),
    salt = decode
      ? bytes.slice(0, 16)
      : crypto.getRandomValues(new Uint8Array(16)),
    iv = decode
      ? bytes.slice(16, 28)
      : crypto.getRandomValues(new Uint8Array(12)),
    s = crypto.subtle;
  const base = await s.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  const key = await s.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const params = { name: "AES-GCM", iv };
  if (decode)
    return new Uint8Array(await s.decrypt(params, key, bytes.slice(28)));
  const body = await s.encrypt(params, key, bytes.slice()),
    out = new Uint8Array(28 + body.byteLength);
  out.set(salt);
  out.set(iv, 16);
  out.set(new Uint8Array(body), 28);
  return out;
}
export async function pack(items: Row[], reduced: boolean, password: string) {
  const z = await import("fflate"),
    source = z.strToU8(data(items, reduced));
  if (source.length >= 200e6) throw Error("Exporte por imóvel ou sem anexos");
  const bytes = z.zipSync({ "homeos.json": source });
  if (bytes.length > 119e6) throw Error("Exporte por imóvel ou sem anexos");
  return password ? crypt(bytes, password) : bytes;
}
export async function unpack(
  bytes: Uint8Array,
  name: string,
  password: string,
) {
  if (bytes.length > (name.endsWith(".json") ? 200e6 : 120e6))
    throw Error("Arquivo acima de 120 MB");
  const zip = await import("fflate");
  if (name.endsWith(".homeos")) bytes = await crypt(bytes, password, true);
  let found = false;
  const raw = name.endsWith(".json")
    ? bytes
    : zip.unzipSync(bytes, {
        filter: (f) => {
          if (found || f.name !== "homeos.json" || f.originalSize >= 200e6)
            return false;
          found = true;
          return true;
        },
      })["homeos.json"];
  if (!raw) throw Error("Arquivo inválido ou muito grande");
  const parsed = z
    .object({
      version: z.literal(1),
      preferences: preferences.optional(),
      records: z.array(entry),
    })
    .parse(JSON.parse(zip.strFromU8(raw)));
  const list = parsed.records;
  if (parsed.preferences) imported.set(list, parsed.preferences);
  const index = new Map(list.map((r) => [r.id, r]));
  if (index.size !== list.length || !list.length)
    throw Error("IDs repetidos ou arquivo vazio");
  for (const r of list) {
    const h = index.get(r.home);
    if (
      h?.m !== "Imóveis" ||
      h.demo !== r.demo ||
      (r.m === "Imóveis") !== (r.home === r.id) ||
      Object.keys(links).some(
        (k) => r.f[k] && !consistency(r, index.get(r.f[k]), k),
      )
    )
      throw Error("Confira os vínculos");
  }
  return list;
}
export async function merge(list: Row[], replace = false) {
  return db.transaction("rw", rows, async () => {
    const all = await rows.toArray(),
      ids = new Map(all.map((r) => [r.id, r]));
    if (
      list.some((r) => {
        let old = ids.get(r.id);
        return (
          old && (old.home !== r.home || old.demo !== r.demo || old.m !== r.m)
        );
      })
    )
      throw Error("Conflito entre imóveis ou tipos");
    const selected = list.filter((r) => replace || !ids.has(r.id));
    for (const r of selected) ids.set(r.id, r);
    for (const r of selected) {
      const h = ids.get(r.home);
      if (
        h?.m !== "Imóveis" ||
        h.demo !== r.demo ||
        Object.keys(links).some(
          (k) => r.f[k] && !consistency(r, ids.get(r.f[k]), k),
        )
      )
        throw Error("Vínculo inválido");
    }
    await rows.bulkPut(selected);
    return selected.length;
  });
}
export function ics(items: Row[]) {
  download(
    "HomeOS.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//HomeOS//BR",
      ...items
        .filter((r) => r.date)
        .map((r) =>
          [
            "BEGIN:VEVENT",
            "UID:" + r.id + "-" + r.date + "@homeos",
            "DTSTAMP:" +
              new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
              "Z",
            "DTSTART;VALUE=DATE:" + r.date.replaceAll("-", ""),
            "SUMMARY:" + r.name.replace(/[\r\n,;\\]/g, " "),
            "END:VEVENT",
          ].join("\r\n"),
        ),
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "text/calendar",
  );
}
export async function attach(file: File) {
  if (file.size > 25e6) throw Error("Limite de 25 MB por arquivo");
  let data = await new Promise<string>((ok, no) => {
    const rd = new FileReader();
    rd.onload = () => ok(String(rd.result));
    rd.onerror = no;
    rd.readAsDataURL(file);
  });
  if (
    file.type === "image/jpeg" &&
    file.size > 1500000 &&
    confirm("Comprimir foto? Mantenha o original para documentos.")
  ) {
    const img = new Image();
    img.src = data;
    await img.decode();
    const c = document.createElement("canvas"),
      scale = Math.min(1, 2000 / Math.max(img.width, img.height));
    c.width = img.width * scale;
    c.height = img.height * scale;
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    data = c.toDataURL("image/jpeg", 0.86);
  }
  return { name: file.name, data };
}
