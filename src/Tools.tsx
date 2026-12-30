import Scanner from "./Scanner";
import { useState, useEffect } from "react";
import { Select } from "./Editor";
import { rows } from "./db";
import {
  entry,
  fresh,
  visible,
  br,
  money,
  picture,
  today,
  type Row,
} from "./domain";
import { spec, links } from "./catalog";
import {
  hasPreferences,
  restorePreferences,
  pack,
  unpack,
  download,
  merge,
  attach,
  data,
} from "./io";
import { formulas, calculate } from "./calculations";
import Papa from "papaparse";
export default function Tools({
  page,
  list,
  h,
  open,
}: {
  page: string;
  list: Row[];
  h: Row;
  open: (r: Row) => void;
}) {
  const [m, set] = useState(""),
    [pass, password] = useState(""),
    [reduced, reduce] = useState(false),
    [single, scope] = useState(false),
    [preview, previewSet] = useState<Row[]>([]),
    [dups, count] = useState(0),
    [csv, write] = useState(""),
    [space, size] = useState(""),
    [code, id] = useState(""),
    [images, render] = useState<string[]>([]),
    [fields, show] = useState<string[]>([]),
    [room, filter] = useState(""),
    [formula, choose] = useState("Energia"),
    [values, fill] = useState<string[]>([]);
  const items = list.filter(
      (x) =>
        visible(h).includes(x.m) &&
        (!m ? x.m !== "Segurança" && x.m !== "Documentos" : x.m === m) &&
        (!room || x.f.room === room),
    ),
    options = ["", ...visible(h).filter((k) => spec[k])],
    moduleSelect = (
      <Select
        label="Módulo"
        options={options}
        value={m}
        set={(v) => {
          set(v);
          render([]);
          id("");
          show([]);
          previewSet([]);
        }}
      />
    );
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((r) =>
        size(
          (Number(r.usage) / 1e6).toFixed(1) +
            " MB usados de " +
            (Number(r.quota) / 1e6).toFixed(0) +
            " MB" +
            (Number(r.usage) > Number(r.quota) * 0.8
              ? " · Pouco espaço disponível"
              : ""),
        ),
      );
  }, []);
  async function check(a: Row[]) {
    const old = await rows.toArray();
    count(
      a.filter((x) =>
        old.some(
          (r) =>
            r.id === x.id ||
            (r.home === x.home && r.m === x.m && r.name === x.name),
        ),
      ).length,
    );
    previewSet(a);
  }
  function lookup(v: string) {
    const r = list.find((x) => x.id === v.trim());
    if (r) open(r);
    else alert("Código não encontrado neste imóvel");
  }
  if (page === "Calculadoras")
    return (
      <div className="panel">
        <Select
          label="Estimativa"
          value={formula}
          options={Object.keys(formulas)}
          set={(k) => {
            choose(k);
            fill([]);
          }}
        />
        {formulas[formula].map((s, i) => (
          <label key={s}>
            {s}
            <input
              type="number"
              min="0"
              value={values[i] || ""}
              onChange={(e) => {
                let a = values.slice();
                a[i] = e.target.value;
                fill(a);
              }}
            />
          </label>
        ))}
        <h2>{calculate(formula, values)}</h2>
        <p>
          Estimativa com os dados fornecidos. A potência nominal pode diferir do
          consumo medido em ciclos variáveis. Consulte um profissional para
          dimensionamento técnico.
        </p>
      </div>
    );
  if (page === "Etiquetas")
    return (
      <div className="panel">
        <div className="noprint">
          <label>
            ID do registro
            <input
              value={code}
              onChange={(e) => {
                id(e.target.value);
                render([]);
              }}
            />
          </label>
          <button onClick={() => lookup(code)}>Localizar</button>
          <Scanner lookup={lookup} />
          <label>
            Ler QR de foto ou câmera
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                try {
                  const file = e.target.files![0],
                    img = new Image();
                  img.src = (await attach(file)).data;
                  await img.decode();
                  const c = document.createElement("canvas");
                  c.width = img.width;
                  c.height = img.height;
                  const ctx = c.getContext("2d")!;
                  ctx.drawImage(img, 0, 0);
                  lookup(
                    (await import("jsqr")).default(
                      ctx.getImageData(0, 0, c.width, c.height).data,
                      c.width,
                      c.height,
                    )?.data || "",
                  );
                } catch {
                  alert("Erro ao ler imagem");
                }
              }}
            />
          </label>
          {moduleSelect}
          <Select
            label="Registro ou todos"
            options={["", ...items.map((x) => x.name + " · " + x.id)]}
            value={code}
            set={(v) => {
              id(v.split(" · ").at(-1)!);
              render([]);
            }}
          />
          <button
            onClick={async () => {
              let qr = await import("qrcode");
              render(
                await Promise.all(
                  items
                    .filter((x) => !code || x.id === code)
                    .map((x) => qr.toDataURL(x.id)),
                ),
              );
            }}
          >
            Gerar etiquetas
          </button>
          {images.length > 0 && (
            <button onClick={() => print()}>Imprimir / PDF</button>
          )}
        </div>
        <div className="wrap">
          {images.map((src, i) => {
            let r = items.filter((x) => !code || x.id === code)[i];
            return (
              r && (
                <figure key={r.id}>
                  <img src={src} />
                  <figcaption>
                    {r.name}
                    <small>{r.id}</small>
                  </figcaption>
                </figure>
              )
            );
          })}
        </div>
      </div>
    );
  if (page === "Relatórios") {
    const keys = [...new Set(items.flatMap((r) => Object.keys(r.f)))]
      .filter((k) => !Object.hasOwn(links, k))
      .concat("Data", "Fotografias");
    return (
      <div className="panel">
        <div className="noprint">
          {moduleSelect}
          <label>
            Ambiente
            <select value={room} onChange={(e) => filter(e.target.value)}>
              <option value="">Todos</option>
              {list
                .filter((x) => x.m === "Ambientes")
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </label>
          <p>
            Documentos e Segurança só entram ao selecionar esses módulos.
            Confira os nomes e selecione só os campos que deseja divulgar. O PDF
            não é criptografado.
          </p>
          <div className="wrap">
            {keys.map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={fields.includes(k)}
                  onChange={() =>
                    show(
                      fields.includes(k)
                        ? fields.filter((v) => v !== k)
                        : [...fields, k],
                    )
                  }
                />
                {k.split("=")[0]}
              </label>
            ))}
          </div>
          <button className="primary" onClick={() => print()}>
            Imprimir / Salvar PDF
          </button>
        </div>
        <h2>
          HomeOS · {m || "Registros"} · {br(today())}
        </h2>
        {items.map((r) => (
          <article key={r.id}>
            <h3>
              {r.name} · {r.m}
            </h3>
            {fields.map((k) =>
              k === "Fotografias"
                ? picture(r) && <img key={k} width="200" src={picture(r)} />
                : k === "Data"
                  ? br(r.date)
                  : r.f[k] && (
                      <p key={k}>
                        {k.split("=")[0]} ·{" "}
                        {k.startsWith("$")
                          ? money(r.f[k])
                          : k.startsWith("@")
                            ? br(r.f[k])
                            : r.f[k]}
                      </p>
                    ),
            )}
          </article>
        ))}
      </div>
    );
  }
  return (
    <div className="panel">
      <h2>Dados locais</h2>
      <p>
        O sistema pode apagar dados locais. Salve cópias periódicas em Arquivos.{" "}
        {space}
      </p>
      <p>
        Última exportação ZIP solicitada · {br(localStorage.last) || "nenhuma"}
      </p>
      <label>
        <input
          type="checkbox"
          checked={single}
          onChange={() => scope(!single)}
        />
        Apenas {h.name}
      </label>
      <label>
        <input
          type="checkbox"
          checked={reduced}
          onChange={() => reduce(!reduced)}
        />
        Reduzido, sem anexos
      </label>
      <label>
        Senha opcional para ZIP e restauração
        <input
          type="password"
          autoComplete="off"
          value={pass}
          onChange={(e) => password(e.target.value)}
        />
      </label>
      <div className="wrap">
        <button
          className="primary"
          onClick={async () => {
            try {
              const bytes = await pack(
                single ? [h, ...list] : await rows.toArray(),
                reduced,
                pass,
              );
              download(
                "HomeOS-" + today() + (pass ? ".homeos" : ".zip"),
                bytes,
              );
              localStorage.last = today();
            } catch {
              alert("Falha ao gerar backup. Tente por imóvel ou sem anexos.");
            }
          }}
        >
          Exportar {pass ? "criptografado" : "ZIP"}
        </button>
        <button
          onClick={async () =>
            download(
              "HomeOS.json",
              data(single ? [h, ...list] : await rows.toArray(), reduced),
            )
          }
        >
          JSON sem senha
        </button>
      </div>
      <label>
        Restaurar ZIP, .homeos ou JSON
        <input
          type="file"
          onChange={async (e) => {
            previewSet([]);
            try {
              let file = e.target.files![0];
              if (file.size > 200e6) throw Error();
              await check(
                await unpack(
                  new Uint8Array(await file.arrayBuffer()),
                  file.name,
                  pass,
                ),
              );
            } catch {
              alert("Formato, vínculos, tamanho ou senha inválidos");
            }
          }}
        />
      </label>
      <details>
        <summary>CSV · importar e exportar</summary>
        {moduleSelect}
        <button
          onClick={() =>
            download(
              "HomeOS.csv",
              "\ufeff" +
                Papa.unparse(
                  items.map((r) => ({
                    Nome: r.name,
                    Módulo: r.m,
                    Data: r.date,
                    Categoria: r.f.Categoria,
                    Notas: r.f.notas,
                  })),
                  { escapeFormulae: true },
                ),
              "text/csv",
            )
          }
        >
          Exportar resumo CSV
        </button>
        <label>
          Importar CSV de resumo
          <input
            type="file"
            accept=".csv"
            onChange={async (e) => {
              write(await e.target.files![0].text());
              previewSet([]);
            }}
          />
        </label>
        <label>
          Corrigir linhas
          <textarea
            value={csv}
            onChange={(e) => {
              write(e.target.value);
              previewSet([]);
            }}
          />
        </label>
        <button
          onClick={() => {
            try {
              let result = Papa.parse<Record<string, string>>(csv, {
                header: true,
                skipEmptyLines: true,
              });
              if (result.errors.length) throw Error();
              check(
                result.data.map((x) => {
                  const k = x.Módulo || m;
                  if (!options.includes(k) || !k) throw Error();
                  return entry.parse({
                    ...fresh(k, h, x.Nome),
                    date: x.Data || "",
                    f: { Categoria: x.Categoria || "", notas: x.Notas || "" },
                  });
                }),
              );
            } catch {
              alert("Confira Nome, Módulo e Data (AAAA-MM-DD).");
            }
          }}
        >
          Validar CSV
        </button>
      </details>
      {preview.length > 0 && (
        <>
          <h3>
            Prévia · {preview.length} registros · {dups} possíveis duplicatas
          </h3>
          <p>
            {preview
              .slice(0, 20)
              .map((x) => x.m + " · " + x.name)
              .join(", ")}
          </p>
          {[false, true].map((replace) => (
            <button
              key={String(replace)}
              onClick={async () => {
                if (
                  !confirm(
                    replace
                      ? "Substituir registros de mesmo ID, incluindo anexos?"
                      : "Incluir registros com novos IDs? Nomes repetidos podem ser duplicados.",
                  )
                )
                  return;
                try {
                  const n = await merge(preview, replace);
                  if (
                    hasPreferences(preview) &&
                    confirm(
                      "Restaurar também o visual global e substituir os modelos de módulos?",
                    )
                  )
                    restorePreferences(preview);
                  alert(n + " registros importados");
                  previewSet([]);
                } catch {
                  alert("Não foi possível importar");
                }
              }}
            >
              {replace
                ? "Substituir IDs iguais"
                : "Mesclar e preservar existentes"}
            </button>
          ))}
        </>
      )}
    </div>
  );
}
