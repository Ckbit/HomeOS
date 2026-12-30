import { Decimal } from "decimal.js";
export const formulas: Record<string, string[]> = {
  Energia: ["Potência (W)", "Horas por dia", "Dias", "Tarifa (R$/kWh)"],
  "Área de piso": ["Comprimento (m)", "Largura (m)"],
  Paredes: ["Perímetro (m)", "Altura (m)", "Aberturas (m²)"],
  Revestimentos: ["Área (m²)", "Área da peça (m²)", "Perda (%)"],
  Tinta: ["Área (m²)", "Rendimento (m²/L)", "Perda (%)", "Demãos"],
  "Caixas de piso": ["Área (m²)", "Cobertura (m²/caixa)", "Perda (%)"],
  "Custo por m²": ["Custo (R$)", "Área (m²)"],
  Volume: ["Comprimento (m)", "Largura (m)", "Altura (m)"],
  Materiais: ["Quantidade", "Valor unitário (R$)", "Perda (%)"],
  "Metros para centímetros": ["Metros"],
  "Litros para m³": ["Litros"],
};
export function calculate(k: string, input: string[]) {
  if (
    formulas[k].some(
      (_, i) => !input[i] || !(+input[i] >= 0 && +input[i] < 1e12),
    )
  )
    return "";
  const [a, b, c, d] = input.map((x) => new Decimal(x));
  if (k === "Energia") {
    if (b.gt(24) || c.gt(31)) return "Confira dias e horas";
    let daily = a.mul(b).div(1000),
      monthly = daily.mul(c);
    return (
      daily +
      " kWh/dia · " +
      monthly +
      " kWh/mês · R$ " +
      monthly.mul(d).toFixed(2)
    );
  }
  if (k === "Volume") return a.mul(b).mul(c) + " m³";
  if (k === "Paredes") return a.mul(b).sub(c).toString() + " m²";
  if (k === "Área de piso") return a.mul(b) + " m²";
  if (k === "Materiais")
    return "R$ " + a.mul(b).mul(c.div(100).plus(1)).toFixed(2);
  if (k.startsWith("Metros")) return a.mul(100) + " cm";
  if (k.startsWith("Litros")) return a.div(1000) + " m³";
  if (b.isZero()) return "Informe divisor positivo";
  if (k.startsWith("Custo")) return "R$ " + a.div(b).toFixed(2) + "/m²";
  let x = a.mul(c.div(100).plus(1)).div(b);
  return k === "Tinta"
    ? x.mul(d).toFixed(2) + " L"
    : x.ceil() + (k === "Revestimentos" ? " peças" : " caixas");
}
