// Distribuição das avaliações da barbearia no Google.
// Os números são a nota exibida no card do painel; troque as quantidades
// quando houver uma fonte real de avaliações.

export type FaixaAvaliacao = {
  estrelas: number;
  quantidade: number;
};

export const distribuicaoAvaliacoes: FaixaAvaliacao[] = [
  { estrelas: 5, quantidade: 108 },
  { estrelas: 4, quantidade: 12 },
  { estrelas: 3, quantidade: 4 },
  { estrelas: 2, quantidade: 2 },
  { estrelas: 1, quantidade: 1 },
];

export function totalAvaliacoes(faixas: FaixaAvaliacao[]): number {
  return faixas.reduce((total, faixa) => total + faixa.quantidade, 0);
}

/** Média ponderada arredondada para uma casa decimal, ex.: 4,8. */
export function mediaAvaliacoes(faixas: FaixaAvaliacao[]): number {
  const total = totalAvaliacoes(faixas);
  if (total === 0) return 0;
  const soma = faixas.reduce((total, faixa) => total + faixa.estrelas * faixa.quantidade, 0);
  return Math.round((soma / total) * 10) / 10;
}

/** 4.8 -> "4,8" */
export function formatarMedia(media: number): string {
  return media.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * Largura da barra em %. Uma avaliação isolada ainda aparece: o piso é 3%,
 * para a barra não sumir numa distribuição muito inclinada.
 */
export function percentualFaixa(quantidade: number, total: number): number {
  if (total <= 0 || quantidade <= 0) return 0;
  return Math.max((quantidade / total) * 100, 3);
}
