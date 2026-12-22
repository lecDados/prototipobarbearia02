// Busca global da barra superior: tudo é reduzido a "itens" (título, detalhe e a tela de destino).

export type Rota = "/dashboard" | "/servicos" | "/funcionarios" | "/contas" | "/estoque" | "/fila" | "/assinantes" | "/personalizar";

export type TipoBusca = "pagina" | "produto" | "servico" | "funcionario" | "conta" | "plano" | "combo" | "anuncio" | "assinante" | "cliente";

export type ItemBusca = {
  id: string;
  tipo: TipoBusca;
  titulo: string;
  detalhe?: string;
  termos?: string; // palavras extras que também encontram o item
  rota: Rota;
};

export type GrupoBusca = { tipo: TipoBusca; rotulo: string; itens: ItemBusca[] };

export const GRUPOS_BUSCA: { tipo: TipoBusca; rotulo: string }[] = [
  { tipo: "pagina", rotulo: "Telas" },
  { tipo: "produto", rotulo: "Produtos" },
  { tipo: "servico", rotulo: "Serviços" },
  { tipo: "funcionario", rotulo: "Funcionários" },
  { tipo: "conta", rotulo: "Contas" },
  { tipo: "plano", rotulo: "Planos" },
  { tipo: "combo", rotulo: "Combos" },
  { tipo: "anuncio", rotulo: "Anúncios" },
  { tipo: "assinante", rotulo: "Assinantes" },
  { tipo: "cliente", rotulo: "Fila" },
];

export const PAGINAS_BUSCA: ItemBusca[] = [
  { id: "p-dashboard", tipo: "pagina", titulo: "Dashboard e Carteira", termos: "inicio painel saldo carteira lancamentos", rota: "/dashboard" },
  { id: "p-servicos", tipo: "pagina", titulo: "Catálogo de serviços", termos: "servicos cortes precos catalogo", rota: "/servicos" },
  { id: "p-funcionarios", tipo: "pagina", titulo: "Funcionários", termos: "equipe barbeiros comissao", rota: "/funcionarios" },
  { id: "p-contas", tipo: "pagina", titulo: "Contas", termos: "contas a pagar pagamentos despesas vencimentos", rota: "/contas" },
  { id: "p-estoque", tipo: "pagina", titulo: "Estoque", termos: "produtos insumos inventario", rota: "/estoque" },
  { id: "p-fila", tipo: "pagina", titulo: "Fila online", termos: "clientes atendimento agenda agendamentos", rota: "/fila" },
  { id: "p-assinantes", tipo: "pagina", titulo: "Assinantes", termos: "assinaturas pedidos de plano", rota: "/assinantes" },
  { id: "p-personalizar", tipo: "pagina", titulo: "Personalizar", termos: "planos combos promocao anuncio cards", rota: "/personalizar" },
];

// minúsculas, sem acentos e com espaços simples: "Pós-barba" e "pos barba" se encontram
export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();
}

// Menor é melhor. null = não combina. Todas as palavras digitadas precisam aparecer.
function pontuar(item: ItemBusca, palavras: string[]): number | null {
  const titulo = normalizar(item.titulo);
  const resto = normalizar(`${item.detalhe ?? ""} ${item.termos ?? ""}`);
  let total = 0;
  for (const p of palavras) {
    if (titulo.startsWith(p)) total += 0;
    else if (titulo.includes(` ${p}`)) total += 1;
    else if (titulo.includes(p)) total += 2;
    else if (resto.includes(p)) total += 3;
    else return null;
  }
  return total;
}

export function buscar(itens: readonly ItemBusca[], consulta: string, porGrupo = 4): GrupoBusca[] {
  const palavras = normalizar(consulta).split(" ").filter(Boolean);
  const ordem = new Map(GRUPOS_BUSCA.map((g, i) => [g.tipo, i]));

  // sem texto: só atalhos para as telas
  if (palavras.length === 0) {
    const paginas = itens.filter((i) => i.tipo === "pagina");
    return paginas.length > 0 ? [{ tipo: "pagina", rotulo: "Ir para", itens: paginas }] : [];
  }

  const achados = new Map<TipoBusca, { item: ItemBusca; nota: number }[]>();
  for (const item of itens) {
    const nota = pontuar(item, palavras);
    if (nota === null) continue;
    achados.set(item.tipo, [...(achados.get(item.tipo) ?? []), { item, nota }]);
  }

  return GRUPOS_BUSCA.filter((g) => achados.has(g.tipo))
    .sort((a, b) => (ordem.get(a.tipo) ?? 0) - (ordem.get(b.tipo) ?? 0))
    .map((g) => ({
      tipo: g.tipo,
      rotulo: g.rotulo,
      itens: achados
        .get(g.tipo)!
        .sort((a, b) => a.nota - b.nota || a.item.titulo.length - b.item.titulo.length || a.item.titulo.localeCompare(b.item.titulo, "pt-BR"))
        .slice(0, porGrupo)
        .map((x) => x.item),
    }));
}
