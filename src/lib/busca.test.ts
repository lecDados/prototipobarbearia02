import { expect, it } from "vitest";
import { PAGINAS_BUSCA, buscar, normalizar, type ItemBusca } from "./busca";

const itens: ItemBusca[] = [
  ...PAGINAS_BUSCA,
  { id: "1", tipo: "produto", titulo: "Pós-barba", detalhe: "11 un. · R$ 30", rota: "/estoque" },
  { id: "2", tipo: "produto", titulo: "Gilete", detalhe: "4 un.", rota: "/estoque" },
  { id: "3", tipo: "servico", titulo: "Corte navalhado", detalhe: "Cabelo · R$ 45", rota: "/servicos" },
  { id: "4", tipo: "servico", titulo: "Barba", detalhe: "Barba · R$ 35", rota: "/servicos" },
  { id: "5", tipo: "funcionario", titulo: "José Barbeiro", detalhe: "Barbeiro", rota: "/funcionarios" },
  { id: "6", tipo: "conta", titulo: "Aluguel", detalhe: "R$ 1.500 · vence 20 dez", rota: "/contas" },
  { id: "7", tipo: "plano", titulo: "Plano Pro", detalhe: "R$ 120/mês", rota: "/personalizar" },
];

it("ignora acentos, maiúsculas e pontuação", () => {
  expect(normalizar("  Pós-Barba!  ")).toBe("pos barba");
  expect(buscar(itens, "pos barba").flatMap((g) => g.itens.map((i) => i.id))).toContain("1");
  expect(buscar(itens, "JOSE")[0]?.itens[0]?.id).toBe("5");
});
it("encontra pelo detalhe e exige todas as palavras", () => {
  expect(buscar(itens, "1500").length + buscar(itens, "1.500").length).toBeGreaterThan(0);
  expect(buscar(itens, "corte cabelo").flatMap((g) => g.itens.map((i) => i.id))).toEqual(["3"]);
  expect(buscar(itens, "corte estoque xyz")).toEqual([]);
});
it("agrupa por tipo, na ordem das telas, e cada resultado aponta para a tela certa", () => {
  const r = buscar(itens, "barba");
  expect(r.map((g) => g.tipo)).toEqual(["produto", "servico"]);
  expect(buscar(itens, "barbe").map((g) => g.tipo)).toEqual(["pagina", "funcionario"]);
  expect(r.find((g) => g.tipo === "produto")?.itens[0]?.rota).toBe("/estoque");
  expect(r.find((g) => g.tipo === "servico")?.itens.map((i) => i.rota)).toEqual(["/servicos"]);
});
it("coloca antes quem começa com o texto digitado", () => {
  const lista = [
    { id: "a", tipo: "produto" as const, titulo: "Creme de barbear", rota: "/estoque" as const },
    { id: "b", tipo: "produto" as const, titulo: "Barba extra", rota: "/estoque" as const },
  ];
  expect(buscar(lista, "barb")[0]?.itens.map((i) => i.id)).toEqual(["b", "a"]);
});
it("limita a quantidade por grupo", () => {
  const muitos: ItemBusca[] = Array.from({ length: 10 }, (_, i) => ({ id: String(i), tipo: "produto", titulo: `Item ${i}`, rota: "/estoque" }));
  expect(buscar(muitos, "item", 4)[0]?.itens).toHaveLength(4);
});
it("sem texto mostra só os atalhos das telas", () => {
  const r = buscar(itens, "");
  expect(r).toHaveLength(1);
  expect(r[0]?.itens).toHaveLength(PAGINAS_BUSCA.length);
});
it("telas também são encontradas por apelidos", () => {
  expect(buscar(itens, "carteira")[0]?.itens[0]?.rota).toBe("/dashboard");
  expect(buscar(itens, "combos").flatMap((g) => g.itens.map((i) => i.rota))).toContain("/personalizar");
});
