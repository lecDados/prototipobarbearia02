// Filtro por período (Dia / Semana / Mês / Ano). Funções puras, datas no formato AAAA-MM-DD.
import { diaSaoPaulo } from "@/lib/fila-horarios";

export type Periodo = "dia" | "semana" | "mes" | "ano";
export type Intervalo = { inicio: string; fim: string }; // inclusive nas duas pontas

export const periodos: { id: Periodo; rotulo: string }[] = [
  { id: "dia", rotulo: "Dia" },
  { id: "semana", rotulo: "Semana" },
  { id: "mes", rotulo: "Mês" },
  { id: "ano", rotulo: "Ano" },
];

const DIA_MS = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const ms = (data: string) => Date.parse(`${data.slice(0, 10)}T00:00:00Z`);

// "hoje" é o dia em São Paulo (AAAA-MM-DD). A semana vai de segunda a domingo.
export function intervaloDoPeriodo(periodo: Periodo, hoje: string): Intervalo {
  const base = ms(hoje);
  if (periodo === "dia") return { inicio: hoje, fim: hoje };
  if (periodo === "semana") {
    const desdeSegunda = (new Date(base).getUTCDay() + 6) % 7;
    return { inicio: iso(base - desdeSegunda * DIA_MS), fim: iso(base + (6 - desdeSegunda) * DIA_MS) };
  }
  if (periodo === "mes") {
    const ano = Number(hoje.slice(0, 4));
    const mes = Number(hoje.slice(5, 7));
    const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    return { inicio: `${hoje.slice(0, 7)}-01`, fim: `${hoje.slice(0, 7)}-${String(ultimo).padStart(2, "0")}` };
  }
  return { inicio: `${hoje.slice(0, 4)}-01-01`, fim: `${hoje.slice(0, 4)}-12-31` };
}

export const dentroDoIntervalo = (data: string, { inicio, fim }: Intervalo) => {
  const dia = data.slice(0, 10);
  return dia >= inicio && dia <= fim;
};

// Data/hora (ISO, UTC) → dia em São Paulo.
export const diaDe = (isoData: string) => diaSaoPaulo(new Date(isoData));

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const curto = (d: string) => `${d.slice(8, 10)} ${MESES[Number(d.slice(5, 7)) - 1] ?? ""}`;

export function legendaPeriodo(periodo: Periodo, hoje: string) {
  const { inicio, fim } = intervaloDoPeriodo(periodo, hoje);
  if (periodo === "dia") return `Hoje, ${curto(hoje)}`;
  if (periodo === "ano") return `Ano de ${hoje.slice(0, 4)}`;
  return `${curto(inicio)} a ${curto(fim)}`;
}
