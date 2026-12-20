import { expect, it } from "vitest";
import { MAX_PLANOS_EXTRAS, lerPersonalizacao, personalizacaoPadrao, personalizacaoSchema } from "./personalizacao";
import { rotuloPlano } from "./assinantes";

it("dados antigos, sem planos extras, continuam válidos", () => {
  const { planosExtras: _ignorado, ...antigo } = personalizacaoPadrao;
  const lido = lerPersonalizacao(antigo);
  expect(lido.planosExtras).toEqual([]);
  expect(lido.basico.nome).toBe("Plano básico");
});
it("aceita planos extras com selo e limita a quantidade", () => {
  const extra = { nome: "Plano Gold", preco: 199.9, beneficios: ["Cortes ilimitados"], selo: "Melhor valor" };
  expect(personalizacaoSchema.safeParse({ ...personalizacaoPadrao, planosExtras: [extra] }).success).toBe(true);
  expect(personalizacaoSchema.safeParse({ ...personalizacaoPadrao, planosExtras: Array(MAX_PLANOS_EXTRAS + 1).fill(extra) }).success).toBe(false);
});
it("plano extra sem benefício é recusado", () => {
  const extra = { nome: "Plano Gold", preco: 10, beneficios: [], selo: "" };
  expect(personalizacaoSchema.safeParse({ ...personalizacaoPadrao, planosExtras: [extra] }).success).toBe(false);
});
it("mostra o nome do plano sem repetir a palavra Plano", () => {
  expect(rotuloPlano("Pro")).toBe("Plano Pro");
  expect(rotuloPlano("Básico")).toBe("Plano Básico");
  expect(rotuloPlano("Plano Gold")).toBe("Plano Gold");
});
