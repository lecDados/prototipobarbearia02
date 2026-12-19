import { expect, it } from "vitest";
import { avisosWako, DURACAO_AVISO_WAKO, INTERVALO_APARICAO_WAKO, totalGastos } from "./avisos-wako";

it("mostra a quantidade atual de itens baixos", () => {
  expect(avisosWako(1, [])).toEqual(["1 item com estoque baixo."]);
  expect(avisosWako(2, [])).toEqual(["2 itens com estoque baixo."]);
  expect(avisosWako(0, [])).toEqual(["Oi, eu sou o Wako"]);
});
it("avisa cada meta atingida, inclusive acima da meta, mas não as incompletas", () => {
  expect(avisosWako(0, [
    { id: "1", nome: "Cadeira", meta: 100, guardado: 100 },
    { id: "2", nome: "Reforma", meta: 100, guardado: 120 },
    { id: "3", nome: "Máquina", meta: 100, guardado: 99 },
  ])).toEqual(["Meta atingida: Cadeira!", "Meta atingida: Reforma!"]);
});
it("alerta somente quando gastos superam ganhos conhecidos", () => {
  expect(avisosWako(0, [], { ganhos: 100, gastos: 101 })).toEqual(["Atenção: os gastos estão maiores que os ganhos!"]);
  expect(avisosWako(0, [], { ganhos: 100, gastos: 100 })).toEqual(["Oi, eu sou o Wako"]);
  expect(avisosWako(0, [], { ganhos: 100, gastos: 99 })).toEqual(["Oi, eu sou o Wako"]);
});
it("compara pagamentos reais e não contas pendentes", () => {
  expect(totalGastos([{ amount: "120", status: "paga" }, { amount: 900, status: "pendente" }], [{ valor: "50" }])).toBe(170);
});
it("mostra o balão a cada dez minutos e o esconde em poucos segundos", () => {
  expect(INTERVALO_APARICAO_WAKO).toBe(600000);
  expect(DURACAO_AVISO_WAKO).toBe(10000);
  expect(DURACAO_AVISO_WAKO).toBeLessThan(INTERVALO_APARICAO_WAKO);
});
