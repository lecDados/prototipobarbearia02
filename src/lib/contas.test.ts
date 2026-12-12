import { expect, it } from "vitest";
import { balancoComAtendimentos, limitesSaoPaulo } from "./contas";

const intervalo = { inicio: "2026-12-01", fim: "2026-12-31" };
const at = (id: string, v: number) => ({ id, nome: "C", servico: "Corte", valor_atendimento: v, concluido_em: "2026-12-10T15:00:00Z" });

it("faturou soma os atendimentos e ajustes; a pagar = comissão − vales − já pago", () => {
  const b = balancoComAtendimentos(
    "f1",
    50,
    [at("a", 45), at("b", 55)],
    [
      { id: "l1", funcionario_id: "f1", tipo: "vale", valor: 20, descricao: "marmita", data: "2026-12-05" },
      { id: "l2", funcionario_id: "f1", tipo: "faturamento", valor: 100, descricao: null, data: "2026-12-06" },
    ],
    [{ id: "p1", funcionario_id: "f1", funcionario_nome: "F", tipo: "comissao", valor: 30, pago_em: "2026-12-07" }],
    intervalo,
  );
  expect(b).toMatchObject({ faturou: 200, comissao: 100, vales: 20, recebido: 30, aPagar: 50, atendimentos: 2 });
});

it("pagar o valor a pagar zera o saldo, e pagar além mostra que ele deve", () => {
  const pag = (v: number) => [{ id: "p", funcionario_id: "f1", funcionario_nome: "F", tipo: "comissao" as const, valor: v, pago_em: "2026-12-10" }];
  expect(balancoComAtendimentos("f1", 40, [at("a", 100)], [], pag(40), intervalo).aPagar).toBe(0);
  expect(balancoComAtendimentos("f1", 40, [at("a", 100)], [], pag(60), intervalo).aPagar).toBe(-20);
});

it("período em São Paulo começa às 03:00 UTC e inclui o último dia", () => {
  expect(limitesSaoPaulo({ inicio: "2026-12-11", fim: "2026-12-11" })).toEqual({ de: "2026-12-11T03:00:00.000Z", ate: "2026-12-12T03:00:00.000Z" });
});
