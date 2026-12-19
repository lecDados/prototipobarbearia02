import { expect, it } from "vitest";
import { avisosEstoque, estoqueBaixo, lerInteiro, lerPreco, mensagemEstoque } from "./estoque-regras";

it("alerta quando a quantidade é igual ou menor que o mínimo", () => {
  expect(estoqueBaixo({ quantidade: 10, minimo: 10 })).toBe(true);
  expect(estoqueBaixo({ quantidade: 9, minimo: 10 })).toBe(true);
  expect(estoqueBaixo({ quantidade: 11, minimo: 10 })).toBe(false);
});
it("sem mínimo só alerta quando acaba", () => {
  expect(estoqueBaixo({ quantidade: 3, minimo: 0 })).toBe(false);
  expect(estoqueBaixo({ quantidade: 0, minimo: 0 })).toBe(true);
});
it("monta a mensagem do Wako", () => {
  expect(mensagemEstoque({ nome: "Gilete", quantidade: 4, minimo: 10 })).toBe("Gilete quase sem estoque.");
  expect(mensagemEstoque({ nome: "Creme", quantidade: 0, minimo: 10 })).toBe("Creme sem estoque.");
});
it("lista só os itens em alerta, do mais crítico ao menos", () => {
  expect(avisosEstoque([
    { nome: "Toalha", quantidade: 40, minimo: 10 },
    { nome: "Gilete", quantidade: 5, minimo: 10 },
    { nome: "Creme", quantidade: 0, minimo: 10 },
  ])).toEqual(["Creme sem estoque.", "Gilete quase sem estoque."]);
});
it("lê preços em reais", () => {
  expect(lerPreco("35")).toBe(35);
  expect(lerPreco("35,50")).toBe(35.5);
  expect(lerPreco("R$ 1.250,90")).toBe(1250.9);
  expect(lerPreco("0")).toBe(0);
  expect(lerPreco("")).toBeNull();
  expect(lerPreco("abc")).toBeNull();
  expect(lerPreco("-5")).toBeNull();
});
it("lê quantidades inteiras", () => {
  expect(lerInteiro("12")).toBe(12);
  expect(lerInteiro(" 0 ")).toBe(0);
  expect(lerInteiro("1,5")).toBeNull();
  expect(lerInteiro("-1")).toBeNull();
  expect(lerInteiro("")).toBeNull();
});
