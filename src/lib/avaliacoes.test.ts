import { expect, it } from "vitest";
import {
  distribuicaoAvaliacoes,
  formatarMedia,
  mediaAvaliacoes,
  percentualFaixa,
  totalAvaliacoes,
} from "./avaliacoes";

it("mostra 4,8 de média com as 127 avaliações cadastradas", () => {
  expect(totalAvaliacoes(distribuicaoAvaliacoes)).toBe(127);
  expect(mediaAvaliacoes(distribuicaoAvaliacoes)).toBe(4.8);
  expect(formatarMedia(mediaAvaliacoes(distribuicaoAvaliacoes))).toBe("4,8");
});

it("ordena as faixas de 5 a 1 estrela e mantém a de 5 estrelas como maior barra", () => {
  expect(distribuicaoAvaliacoes.map((f) => f.estrelas)).toEqual([5, 4, 3, 2, 1]);
  const total = totalAvaliacoes(distribuicaoAvaliacoes);
  const larguras = distribuicaoAvaliacoes.map((f) => percentualFaixa(f.quantidade, total));
  expect(larguras[0]).toBeGreaterThan(larguras[1] ?? 0);
  expect(larguras[0]).toBeCloseTo(85.04, 1);
});

it("mantém uma avaliação isolada visível e zera faixa sem avaliações", () => {
  expect(percentualFaixa(1, 127)).toBeGreaterThanOrEqual(3);
  expect(percentualFaixa(0, 127)).toBe(0);
  expect(percentualFaixa(3, 0)).toBe(0);
});

it("não inventa média quando não há avaliações", () => {
  expect(mediaAvaliacoes([])).toBe(0);
  expect(formatarMedia(0)).toBe("0,0");
});
