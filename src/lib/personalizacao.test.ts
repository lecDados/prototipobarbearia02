import { describe, expect, it } from "vitest";
import { lerPersonalizacao, personalizacaoPadrao, personalizacaoSchema } from "./personalizacao";

describe("personalização dos planos", () => {
  it("preserva o preço mensal básico de R$80", () => {
    expect(lerPersonalizacao(null).basico.preco).toBe(80);
  });
  it("preserva o preço mensal Pro de R$120", () => {
    expect(lerPersonalizacao(null).pro.preco).toBe(120);
  });
  it("lê os novos preços salvos sem voltar aos padrões", () => {
    expect(lerPersonalizacao({ ...personalizacaoPadrao, pro: { ...personalizacaoPadrao.pro, preco: 135.5 } }).pro.preco).toBe(135.5);
  });
  it("rejeita preços negativos antes de salvar", () => {
    expect(personalizacaoSchema.safeParse({ ...personalizacaoPadrao, basico: { ...personalizacaoPadrao.basico, preco: -1 } }).success).toBe(false);
  });
});