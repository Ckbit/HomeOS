import { useState } from "react";
import { type Row, br, cost, total, money, wealth } from "./domain";
import { Select } from "./Editor";
export function Analysis({
  page,
  h,
  list,
  items,
  values,
}: {
  page: string;
  h: Row;
  list: Row[];
  items: Row[];
  values: boolean;
}) {
  const [group, change] = useState("Mês"),
    [a, first] = useState(""),
    [b, second] = useState("");
  const ref = (id: string) => list.find((x) => x.id === id)?.name;
  if (page === "Evolução") {
    let pics = items.flatMap((r) =>
      r.files
        .filter((x) => x.data.startsWith("data:image/"))
        .map((file, i) => ({
          key: r.id + "-" + i,
          name: [
            r.f["Fase=Antes/Durante/Depois"],
            ref(r.f.stage),
            br(r.date),
            r.name,
            i + 1,
            r.f.Legenda,
          ]
            .filter(Boolean)
            .join(" · "),
          src: file.data,
        })),
    );
    return pics.length ? (
      <div className="fields">
        {[a, b].map((v, i) => {
          let img = pics.find((x) => x.key === v) || pics[i];
          return (
            <div key={i}>
              <select
                aria-label={"Fotografia " + (i + 1)}
                value={img?.key || ""}
                onChange={(e) => (i ? second : first)(e.target.value)}
              >
                {pics.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.name}
                  </option>
                ))}
              </select>
              {img && (
                <>
                  <img width="100%" src={img.src} />
                  <p>{img.name}</p>
                </>
              )}
            </div>
          );
        })}
      </div>
    ) : null;
  }
  if (page === "Propostas")
    return (
      <div className="table">
        <table>
          <thead>
            <tr>
              {[
                "Proposta",
                "Fornecedor",
                ...(values ? ["Preço"] : []),
                "Materiais incluídos",
                "Mão de obra",
                "Prazo",
                "Forma de pagamento",
                "Garantia",
                "Notas",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                <td>{x.name}</td>
                <td>{x.f.Fornecedor}</td>
                {values && <td>{money(x.f.$Preço)}</td>}
                {[
                  "Materiais incluídos",
                  "Mão de obra",
                  "Prazo",
                  "Forma de pagamento",
                  "Garantia",
                  "notas",
                ].map((k) => (
                  <td key={k}>{x.f[k]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (!values) return null;
  if (page === "Patrimônio")
    return (
      <div className="panel">
        <h3>Estimativa do imóvel · {money(h.f.$Estimativa)}</h3>
        <p>Bens declarados fora da estimativa · {money(wealth(list))}</p>
        <p>
          Valores informais, sem valor de laudo. Informe o valor do lote para
          bens com quantidade.
        </p>
      </div>
    );
  if (page !== "Financeiro") return null;
  const groups = new Map<string, Row[]>();
  for (const x of items) {
    const date =
      x.f["@Pagamento"] || x.date || x.f["@Compra"] || x.f["@Aquisição"];
    const key =
      (
        {
          Mês: date?.slice(0, 7).split("-").reverse().join("/"),
          Ano: date?.slice(0, 4),
          Categoria: x.f.Categoria || x.m,
          Ambiente: ref(x.f.room),
          Projeto: ref(x.f.project),
          Natureza:
            x.f[
              "Natureza=Aquisição/Recorrente/Melhoria/Principal/Juros/Outros"
            ] || x.m,
        } as Record<string, string | undefined>
      )[group] || "Sem informação";
    groups.set(key, [...(groups.get(key) || []), x]);
  }
  return (
    <div className="panel">
      <Select
        label="Agrupar por"
        value={group}
        options={["Mês", "Ano", "Categoria", "Ambiente", "Projeto", "Natureza"]}
        set={change}
      />
      {[...groups].map(([k, a]) => (
        <p key={k}>
          {k} · {money(total(a.map(cost)))}
        </p>
      ))}
      <p>
        Os pagamentos vinculados a uma despesa substituem o custo de origem na
        soma. Registre apenas uma vez cada pagamento.
      </p>
    </div>
  );
}
