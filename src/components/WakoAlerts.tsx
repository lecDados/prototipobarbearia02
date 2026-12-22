import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePlanejamentos } from "@/lib/planejamentos";
import { useEstoque } from "@/lib/estoque";
import { diaSaoPaulo } from "@/lib/fila-horarios";
import { avisosContas } from "@/lib/avisos-contas";
import { avisosEstoque } from "@/lib/estoque-regras";
import { avisosWako, DURACAO_AVISO_WAKO, INTERVALO_APARICAO_WAKO, SAUDACAO_WAKO, totalGastos } from "@/lib/avisos-wako";
import type { useFinanceiro } from "@/hooks/use-financeiro";
import { Button } from "@/components/ui/button";

// Keep only a running sum; page through all owner-visible payments without retaining the ledger.
async function gastosPagos() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Sessão indisponível");
  const db = supabase as any;
  let total = 0;
  for (const tabela of ["contas", "pagamentos_funcionarios"]) {
    let offset = 0;
    for (;;) {
      let query = db.from(tabela).select(tabela === "contas" ? "amount,status" : "valor").eq("user_id", data.user.id).order("id").range(offset, offset + 499);
      if (tabela === "contas") query = query.eq("status", "paga");
      const result = await query;
      if (result.error) throw new Error("Gastos indisponíveis");
      if (!result.data?.length) break;
      total += tabela === "contas" ? totalGastos(result.data, []) : totalGastos([], result.data);
      offset += result.data.length;
    }
  }
  return total;
}

// Contas ainda não pagas (poucas linhas); o balão avisa as atrasadas e as que vencem hoje ou amanhã.
async function contasAbertas() {
  const { data, error } = await (supabase as any).from("contas").select("name,due_date,status").neq("status", "paga").order("due_date").limit(500);
  if (error) throw new Error("Contas indisponíveis");
  return (data ?? []) as { name: string; due_date: string; status: string }[];
}

export function WakoAlerts({ financeiro, onOpen, aberto, onNovoAviso }: { financeiro: ReturnType<typeof useFinanceiro>; onOpen: () => void; aberto: boolean; onNovoAviso?: () => void }) {
  const { itens } = usePlanejamentos();
  const [indice, setIndice] = useState(0);
  const [visivel, setVisivel] = useState(false);
  const [hidratado, setHidratado] = useState(false);
  useEffect(() => setHidratado(true), []);
  const gastos = useQuery({ queryKey: ["wako-gastos-pagos"], queryFn: gastosPagos, enabled: hidratado, refetchInterval: 300000, staleTime: 0 });
  const estoque = useEstoque(hidratado);
  const contas = useQuery({ queryKey: ["wako-contas-abertas"], queryFn: contasAbertas, enabled: hidratado, refetchInterval: 300000, staleTime: 0 });
  const avisos = avisosWako(avisosEstoque(estoque.data ?? []), itens,
    financeiro.pronto && !financeiro.erro && gastos.isSuccess && !gastos.isRefetchError
      ? { ganhos: financeiro.entradas, gastos: gastos.data + financeiro.saidas } : undefined,
    avisosContas(contas.data ?? [], diaSaoPaulo()));
  const chave = JSON.stringify(avisos);
  useEffect(() => setIndice(0), [chave]);
  useEffect(() => { if (indice > 0) onNovoAviso?.(); }, [indice]);

  // O balão aparece logo ao abrir e depois a cada 10 minutos; some sozinho após alguns segundos.
  // Nas aparições seguintes só aparece se houver um aviso de verdade (não a saudação).
  const avisosRef = useRef(avisos);
  avisosRef.current = avisos;
  // Espera o estoque terminar de carregar para a primeira aparição já trazer os alertas.
  const pronto = hidratado && !estoque.isPending && !contas.isPending;
  useEffect(() => {
    if (!pronto) return;
    let esconder: ReturnType<typeof setTimeout> | undefined;
    const mostrar = (inicial: boolean) => {
      const lista = avisosRef.current;
      if (!inicial && lista[0] === SAUDACAO_WAKO) return;
      if (!inicial) setIndice((i) => (i + 1) % lista.length);
      setVisivel(true);
      clearTimeout(esconder);
      esconder = setTimeout(() => setVisivel(false), DURACAO_AVISO_WAKO);
    };
    const inicio = setTimeout(() => mostrar(true), 2000);
    const ciclo = setInterval(() => mostrar(false), INTERVALO_APARICAO_WAKO);
    return () => {
      clearTimeout(inicio);
      clearInterval(ciclo);
      clearTimeout(esconder);
    };
  }, [pronto]);

  // Com o chat aberto o balão não precisa ficar na tela.
  useEffect(() => {
    if (aberto) setVisivel(false);
  }, [aberto]);

  return <div className="desktop-glass desktop-wako-bubble desktop-wako-alerts" aria-label="Avisos do Wako" data-aberto={visivel ? "true" : "false"} aria-hidden={!visivel}>
    <Button variant="ghost" className="wako-alert-text" onClick={onOpen} aria-expanded={aberto}>
      <span role="status" data-testid="wako-aviso">{avisos[indice % avisos.length]}</span>
    </Button>
  </div>;
}
