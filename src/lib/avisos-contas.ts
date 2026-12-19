import { dataCurta, diasAte } from "./contas";

type ContaAberta = { name: string; due_date: string; status: string };

// Mensagens do Wako para contas em aberto: atrasadas, que vencem hoje e que vencem amanhã.
// As mais urgentes (mais atrasadas) vêm primeiro.
export function avisosContas(contas: readonly ContaAberta[], hoje: string) {
  return contas
    .filter((c) => c.status !== "paga")
    .map((c) => ({ ...c, dias: diasAte(c.due_date, hoje) }))
    .filter((c) => c.dias <= 1)
    .sort((a, b) => a.dias - b.dias || a.name.localeCompare(b.name, "pt-BR"))
    .map((c) =>
      c.dias < 0
        ? `Sua conta ${c.name} está atrasada desde ${dataCurta(c.due_date)}! /!\\`
        : c.dias === 0
          ? `Sua conta ${c.name} vence hoje. /!\\`
          : `Sua conta ${c.name} vence amanhã. /!\\`,
    );
}
