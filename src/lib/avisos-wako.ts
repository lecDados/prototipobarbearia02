import type { Planejamento } from "./planejamentos";

// O balão aparece a cada 10 minutos, fica visível por alguns segundos e some.
export const INTERVALO_APARICAO_WAKO = 10 * 60 * 1000;
export const DURACAO_AVISO_WAKO = 10 * 1000;
export const SAUDACAO_WAKO = "Oi, eu sou o Wako";

export function avisosWako(avisosEstoque: readonly string[], metas: readonly Planejamento[], financeiro?: { ganhos: number; gastos: number }, avisosContas: readonly string[] = []) {
  const avisos: string[] = [...avisosContas, ...avisosEstoque];
  for (const meta of metas) {
    if (meta.meta > 0 && meta.guardado >= meta.meta) avisos.push(`Meta atingida: ${meta.nome}!`);
  }
  if (financeiro && financeiro.gastos > financeiro.ganhos) avisos.push("Atenção: os gastos estão maiores que os ganhos!");
  return avisos.length ? avisos : [SAUDACAO_WAKO];
}

export function totalGastos(contas: readonly { amount: number | string; status: string }[], pagamentos: readonly { valor: number | string }[]) {
  const valor = (n: number | string) => Number.isFinite(Number(n)) ? Number(n) : 0;
  return contas.filter((c) => c.status === "paga").reduce((t, c) => t + valor(c.amount), 0)
    + pagamentos.reduce((t, p) => t + valor(p.valor), 0);
}
