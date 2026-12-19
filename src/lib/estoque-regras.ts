export type ItemEstoque = {
  id: string;
  nome: string;
  preco: number;
  quantidade: number;
  minimo: number;
  image_url: string | null;
};

type ItemBaixo = Pick<ItemEstoque, "nome" | "quantidade" | "minimo">;

// Alerta quando acabou, ou quando a quantidade chegou ao mínimo definido (mínimo 0 = sem alerta de "quase").
export function estoqueBaixo(item: Pick<ItemEstoque, "quantidade" | "minimo">) {
  return item.quantidade <= 0 || (item.minimo > 0 && item.quantidade <= item.minimo);
}

export function mensagemEstoque(item: ItemBaixo) {
  return item.quantidade <= 0 ? `${item.nome} sem estoque.` : `${item.nome} quase sem estoque.`;
}

// Uma mensagem por item em alerta, do mais crítico (menos unidades) para o menos.
export function avisosEstoque(itens: readonly ItemBaixo[]) {
  return itens
    .filter(estoqueBaixo)
    .sort((a, b) => a.quantidade - b.quantidade || a.nome.localeCompare(b.nome, "pt-BR"))
    .map(mensagemEstoque);
}

// Preço em reais, aceita "35", "35,50" e "1.250,90". Retorna null se for inválido.
export function lerPreco(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, "").replace(/^R\$/i, "");
  if (!t) return null;
  let limpo = t;
  if (t.includes(",")) limpo = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) limpo = t.replace(/\./g, "");
  const n = Number(limpo);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

// Número inteiro maior ou igual a zero. Retorna null se for inválido.
export function lerInteiro(texto: string): number | null {
  const t = texto.trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  return Number(t);
}
