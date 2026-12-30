import {
  House,
  LayoutGrid,
  Package,
  Plug,
  Wrench,
  Hammer,
  CalendarDays,
  Wallet,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  Zap,
  Droplets,
  Waves,
  TreePine,
  Lock,
  Wifi,
  ShoppingBasket,
  ShoppingCart,
  Users,
  ChartColumn,
  History,
  TriangleAlert,
  Layers,
  Boxes,
  Receipt,
  Camera,
  Calculator,
  QrCode,
  Settings,
  Database,
  Building2,
  BarChart3,
} from "lucide-react";
export const icons: Record<string, typeof House> = {
  Início: House,
  Imóveis: Building2,
  Ambientes: LayoutGrid,
  Inventário: Package,
  Equipamentos: Plug,
  Manutenções: Wrench,
  Reformas: Hammer,
  Agenda: CalendarDays,
  Financeiro: Wallet,
  Tarefas: ClipboardCheck,
  Documentos: FileText,
  Garantias: ShieldCheck,
  Elétrica: Zap,
  Hidráulica: Droplets,
  Piscina: Waves,
  Jardim: TreePine,
  Segurança: Lock,
  Rede: Wifi,
  Energia: Zap,
  Água: Droplets,
  Despensa: ShoppingBasket,
  Compras: ShoppingCart,
  Prestadores: Users,
  Patrimônio: ChartColumn,
  Histórico: History,
  Problemas: TriangleAlert,
  Etapas: Layers,
  Materiais: Boxes,
  Propostas: Receipt,
  Evolução: Camera,
  Calculadoras: Calculator,
  Etiquetas: QrCode,
  Configurações: Settings,
  Backup: Database,
  Relatórios: BarChart3,
};
export const unit = "Unidade=un/m/m²/m³/L/kg/saco/caixa/rolo/g/mL";
const asset =
  "Marca|Modelo|Série|#Quantidade|Conservação|@Compra|$Custo|$Estimativa|Incluído no imóvel=Sim/Não|Loja|Fabricante|@Garantia|Situação=Em utilização/Guardado/Em manutenção/Emprestado/Vendido/Descartado/Extraviado";
const bill = "Referência|$Custo|@Pagamento|#Tarifa";
export const spec: Record<string, string> = {
  Imóveis:
    "Tipo=Casa/Apartamento/Sítio/Chácara/Terreno/Comercial/Alugado/Outros|Cidade|Endereço|#Área construída (m²)|#Área total (m²)|#Pavimentos|#Quartos|#Banheiros|Ano|@Aquisição|$Aquisição|$Estimativa|Propriedade|Financiamento|Situação=Ativo/Arquivado/Vendido/Alugado/Familiar",
  Ambientes:
    "Tipo|Pavimento|#Área (m²)|#Comprimento (m)|#Largura (m)|#Altura (m)|Paredes|Piso|Revestimentos|Portas e janelas|Instalações",
  Inventário: asset,
  Equipamentos:
    asset +
    "|#Potência (W)|Tensão|Consumo informado|@Instalação|Componentes|Falhas|Especificações",
  Manutenções:
    "Tipo=Preventiva/Corretiva/Limpeza/Revisão/Instalação/Substituição/Inspeção|@Início|Problema|Serviços|Materiais|Peças|$Materiais|$Mão de obra|$Custo|@Garantia",
  Reformas:
    "Situação=Ideia/Planejamento/Aguardando orçamento/Em andamento/Pausado/Concluído/Cancelado|@Início|$Orçamento inicial|$Orçamento atualizado|$Comprometido|Outros ambientes",
  Etapas:
    "#Peso|Dependências|$Orçamento|Situação=Planejamento/Em andamento/Pausado/Concluído",
  Materiais:
    unit +
    "|#Necessária|#Comprada|#Utilizada|$Unitário|Fornecedor|Armazenamento",
  Propostas:
    "Fornecedor|$Preço|Materiais incluídos|Mão de obra|Prazo|Forma de pagamento|Garantia|Situação=Em análise/Escolhida/Recusada",
  Evolução: "Fase=Antes/Durante/Depois|Legenda",
  Financeiro:
    "$Custo|Natureza=Aquisição/Recorrente/Melhoria/Principal/Juros/Outros|@Pagamento|$Orçamento",
  Tarefas: "#Duração (min)",
  Documentos: "Tipo|@Emissão|Marca",
  Garantias: "Tipo|Marca|@Início",
  Elétrica:
    "Quadro|Circuito|Disjuntor|Ambientes atendidos|Tensão|Tomadas|Iluminação|Equipamentos|Cabos|Proteções",
  Hidráulica: "Tipo|Local do registro|Tubulação|Vazamentos|Serviços",
  Piscina:
    "Tipo|Fabricante|Modelo|Dimensões|#Capacidade (L)|Bomba|Filtro|Acessórios|@Instalação|Serviço|Produtos|#Água (L)|#pH|#Cloro|Outras medições|$Custo",
  Jardim: "Espécie|Localização|@Plantio|Rega|Poda|Adubação|Cuidados|$Custo",
  Rede: "Marca|Modelo|IP|MAC|Firmware|Conexão|@Garantia|Especificações",
  Segurança: "Modelo|Bateria|@Inspeção|@Garantia",
  Energia: "#Consumo (kWh)|" + bill,
  Água: "#Consumo (m³)|#Hidrômetro|" + bill,
  Despensa: "#Quantidade|" + unit + "|Localização|@Aquisição|#Mínimo|$Custo",
  Compras: "Lista|#Quantidade|" + unit + "|$Preço|Loja",
  Prestadores: "Especialidade|Telefone|WhatsApp|Endereço|Site|Avaliação",
  Problemas:
    "Situação=Identificado/Em observação/Aguardando avaliação/Aguardando reparo/Em reparo/Resolvido/Recorrente|Hipótese|Diagnóstico profissional|Solução|$Custo",
  Patrimônio: "$Aquisição|$Estimativa|Melhorias|Bens incluídos|@Venda|$Venda",
  Agenda: "Horário",
};
export const modules = Object.keys(icons).slice(2, -4).concat("Relatórios");
export const profiles: Record<string, string[]> = {
  Completo: modules,
  Básico: ["Ambientes", "Inventário", "Documentos"],
  Residencial:
    "Ambientes Inventário Manutenções Equipamentos Garantias Financeiro Tarefas Agenda Água Energia".split(
      " ",
    ),
  Reforma:
    "Ambientes Reformas Etapas Materiais Propostas Evolução Financeiro Agenda Prestadores".split(
      " ",
    ),
  Personalizado: [],
};
export const links: Record<string, string> = {
  room: "Ambientes",
  project: "Reformas",
  stage: "Etapas",
  provider: "Prestadores",
  related: "Todos",
};
export const currencies = (m: string) =>
  spec[m]?.split("|").filter((k) => k.startsWith("$")) || [];
