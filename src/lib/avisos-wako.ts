import type { Planejamento } from "./planejamentos";

export const INTERVALO_AVISOS_WAKO = 3 * 60 * 1000;

export function avisosWako(estoqueBaixo: number, metas: readonly Planejamento[], financeiro?: { ganhos: number; gastos: number }) {
  const avisos: string[] = [];
  if (estoqueBaixo > 0) avisos.push(`${estoqueBaixo} ${estoqueBaixo === 1 ? "item com estoque baixo" : "itens com estoque baixo"}.`);
  for (const meta of metas) {
    if (meta.meta > 0 && meta.guardado >= meta.meta) avisos.push(`Meta atingida: ${meta.nome}!`);
  }
  if (financeiro && financeiro.gastos > financeiro.ganhos) avisos.push("Atenção: os gastos estão maiores que os ganhos!");
  return avisos.length ? avisos : ["Oi, eu sou o Wako"];
}

export function totalGastos(contas: readonly { amount: number | string; status: string }[], pagamentos: readonly { valor: number | string }[]) {
  const valor = (n: number | string) => Number.isFinite(Number(n)) ? Number(n) : 0;
  return contas.filter((c) => c.status === "paga").reduce((t, c) => t + valor(c.amount), 0)
    + pagamentos.reduce((t, p) => t + valor(p.valor), 0);
}