import { expect, it } from "vitest";
import { iniciaisDe, nomeExibicao } from "./perfil";

it("usa o nome salvo na conta", () => {
  expect(nomeExibicao({ full_name: "  Vanio Black " }, "a@b.com")).toBe("Vanio Black");
  expect(nomeExibicao({ name: "Maria" }, "a@b.com")).toBe("Maria");
});
it("sem nome salvo, usa o começo do e-mail", () => {
  expect(nomeExibicao({}, "vanio.black@email.com")).toBe("Vanio Black");
  expect(nomeExibicao(null, "jose_silva@email.com")).toBe("Jose Silva");
  expect(nomeExibicao(undefined, "")).toBe("");
});
it("monta as iniciais", () => {
  expect(iniciaisDe("Vanio Black")).toBe("VB");
  expect(iniciaisDe("Ana Maria de Souza")).toBe("AS");
  expect(iniciaisDe("vanio")).toBe("V");
  expect(iniciaisDe("  ")).toBe("?");
  expect(iniciaisDe("Érica Lima")).toBe("ÉL");
});
