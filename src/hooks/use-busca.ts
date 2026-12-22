import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { lerPersonalizacaoPainel } from "@/lib/fila-painel.functions";
import { lerPersonalizacao } from "@/lib/personalizacao";
import { formatBRL } from "@/lib/financeiro";
import { dataCurta } from "@/lib/contas";
import { rotuloPlano } from "@/lib/assinantes";
import type { ItemBusca } from "@/lib/busca";

const STATUS_ASSINANTE: Record<string, string> = { ativa: "ativo", pendente: "pedido pendente", recusada: "recusado" };

// Junta, numa lista só, o que existe em cada tela. Só carrega depois que a busca é usada pela primeira vez;
// se uma fonte falhar, as outras continuam funcionando.
export function useIndiceBusca(ativo: boolean) {
  const lerPersonalizacaoServidor = useServerFn(lerPersonalizacaoPainel);
  return useQuery({
    queryKey: ["busca-indice"],
    enabled: ativo,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ItemBusca[]> => {
      const db = supabase as any;
      const [servicos, funcionarios, contas, produtos, assinantes, fila, personalizacao] = await Promise.allSettled([
        db.from("servicos").select("id,name,category,price").limit(300),
        db.from("funcionarios").select("id,name,role").limit(300),
        db.from("contas").select("id,name,amount,due_date,status").order("due_date", { ascending: false }).limit(300),
        db.from("estoque_itens").select("id,nome,preco,quantidade").limit(300),
        db.from("assinaturas").select("id,nome,plano,status").order("criado_em", { ascending: false }).limit(300),
        db.from("fila").select("id,nome,servico,status").in("status", ["aguardando", "atendendo"]).limit(100),
        lerPersonalizacaoServidor({}),
      ]);
      const linhas = (r: PromiseSettledResult<any>): any[] => (r.status === "fulfilled" && !r.value?.error ? r.value?.data ?? [] : []);

      const itens: ItemBusca[] = [];

      for (const r of linhas(produtos)) {
        itens.push({ id: `produto-${r.id}`, tipo: "produto", titulo: r.nome, detalhe: `${r.quantidade} un. · ${formatBRL(Number(r.preco))}`, rota: "/estoque" });
      }
      for (const r of linhas(servicos)) {
        itens.push({ id: `servico-${r.id}`, tipo: "servico", titulo: r.name, detalhe: `${r.category} · ${formatBRL(Number(r.price))}`, rota: "/servicos" });
      }
      for (const r of linhas(funcionarios)) {
        itens.push({ id: `func-${r.id}`, tipo: "funcionario", titulo: r.name, detalhe: r.role || undefined, rota: "/funcionarios" });
      }
      for (const r of linhas(contas)) {
        itens.push({
          id: `conta-${r.id}`,
          tipo: "conta",
          titulo: r.name,
          detalhe: `${formatBRL(Number(r.amount))} · ${r.status === "paga" ? "paga" : `vence ${dataCurta(r.due_date)}`}`,
          rota: "/contas",
        });
      }
      for (const r of linhas(assinantes)) {
        itens.push({ id: `assin-${r.id}`, tipo: "assinante", titulo: r.nome, detalhe: `${rotuloPlano(r.plano)} · ${STATUS_ASSINANTE[r.status] ?? r.status}`, rota: "/assinantes" });
      }
      for (const r of linhas(fila)) {
        itens.push({ id: `fila-${r.id}`, tipo: "cliente", titulo: r.nome, detalhe: `${r.servico || "Serviço"} · ${r.status === "atendendo" ? "em atendimento" : "aguardando"}`, rota: "/fila" });
      }

      if (personalizacao.status === "fulfilled") {
        const p = lerPersonalizacao((personalizacao.value as { personalizacao: unknown }).personalizacao);
        for (const plano of [p.basico, p.pro, ...p.planosExtras]) {
          itens.push({ id: `plano-${plano.nome}`, tipo: "plano", titulo: plano.nome, detalhe: `${formatBRL(plano.preco)}/mês`, termos: "assinatura mensal", rota: "/personalizar" });
        }
        p.combos.forEach((c, i) => itens.push({ id: `combo-${i}`, tipo: "combo", titulo: c.nome, detalhe: formatBRL(c.preco), termos: c.descricao, rota: "/personalizar" }));
        itens.push({ id: "anuncio", tipo: "anuncio", titulo: p.promocao.titulo, termos: p.promocao.texto, rota: "/personalizar" });
      }

      return itens;
    },
  });
}
