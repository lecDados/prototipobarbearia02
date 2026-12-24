import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAssinantes } from "@/hooks/use-assinantes";
import { resumoAssinantes } from "@/lib/assinantes";
import { useEstoque } from "@/lib/estoque";
import { estoqueBaixo } from "@/lib/estoque-regras";
import { diaSaoPaulo } from "@/lib/fila-horarios";
import { usePlanejamentos } from "@/lib/planejamentos";
import type { DadosWako } from "@/components/AppShell";

// Dados reais que o Wako usa para responder: contas em aberto, assinantes, metas e estoque.
async function contasEmAberto() {
  const { data: sessao, error } = await supabase.auth.getUser();
  if (error || !sessao.user) throw new Error("Sessão indisponível");
  const db = supabase as any;
  const hoje = diaSaoPaulo();
  let abertas = 0;
  let valor = 0;
  let vencidas = 0;
  let valorVencidas = 0;
  for (let inicio = 0; ; inicio += 500) {
    const { data, error: erroContas } = await db
      .from("contas")
      .select("amount,due_date")
      .eq("user_id", sessao.user.id)
      .neq("status", "paga")
      .order("id")
      .range(inicio, inicio + 499);
    if (erroContas) throw new Error("Contas indisponíveis");
    for (const c of data ?? []) {
      const v = Number.isFinite(Number(c.amount)) ? Number(c.amount) : 0;
      abertas += 1;
      valor += v;
      if (String(c.due_date).slice(0, 10) < hoje) {
        vencidas += 1;
        valorVencidas += v;
      }
    }
    if (!data || data.length < 500) break;
  }
  return { abertas, valor, vencidas, valorVencidas };
}

export function useDadosWako(): DadosWako {
  const { itens } = usePlanejamentos();
  const { assinantes, pendentes, pronto, erro } = useAssinantes();
  const contas = useQuery({ queryKey: ["wako-chat-contas"], queryFn: contasEmAberto, refetchInterval: 300000, staleTime: 0 });
  const estoque = useEstoque();
  return {
    estoque: estoque.isSuccess
      ? {
          produtos: estoque.data.length,
          baixos: estoque.data.filter((i) => estoqueBaixo(i)).sort((a, b) => a.quantidade - b.quantidade).map((i) => ({ nome: i.nome, quantidade: i.quantidade, minimo: i.minimo })),
        }
      : undefined,
    contas: contas.isSuccess ? contas.data : undefined,
    assinantes: pronto && !erro ? { ativos: assinantes.length, totalMensal: resumoAssinantes(assinantes).totalMensal, pendentes: pendentes.length } : undefined,
    metas: itens.map((p) => ({ nome: p.nome, meta: p.meta, guardado: p.guardado })),
  };
}
