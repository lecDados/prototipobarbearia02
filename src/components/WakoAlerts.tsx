import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePlanejamentos } from "@/lib/planejamentos";
import { resumoIndicadores } from "@/lib/indicadores";
import { avisosWako, INTERVALO_AVISOS_WAKO, totalGastos } from "@/lib/avisos-wako";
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

export function WakoAlerts({ financeiro, onOpen, aberto }: { financeiro: ReturnType<typeof useFinanceiro>; onOpen: () => void; aberto: boolean }) {
  const { itens } = usePlanejamentos();
  const [ativo, setAtivo] = useState(false);
  const [indice, setIndice] = useState(0);
  const [hidratado, setHidratado] = useState(false);
  useEffect(() => {
    setHidratado(true);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const atualizar = () => setAtivo(!media.matches);
    atualizar();
    media.addEventListener("change", atualizar);
    return () => media.removeEventListener("change", atualizar);
  }, []);
  const gastos = useQuery({ queryKey: ["wako-gastos-pagos"], queryFn: gastosPagos, enabled: hidratado, refetchInterval: 10000, staleTime: 0 });
  const avisos = avisosWako(resumoIndicadores().estoqueBaixo, itens,
    financeiro.pronto && !financeiro.erro && gastos.isSuccess && !gastos.isRefetchError
      ? { ganhos: financeiro.entradas, gastos: gastos.data + financeiro.saidas } : undefined);
  const chave = JSON.stringify(avisos);
  useEffect(() => setIndice(0), [chave]);
  useEffect(() => {
    if (!ativo || avisos.length < 2) return;
    const timer = setInterval(() => setIndice((i) => (i + 1) % avisos.length), INTERVALO_AVISOS_WAKO);
    return () => clearInterval(timer);
  }, [ativo, chave, avisos.length]);
  return <div className="desktop-glass desktop-wako-bubble desktop-wako-alerts" aria-label="Avisos do Wako">
    <Button variant="ghost" className="wako-alert-text" onClick={onOpen} aria-expanded={aberto}>
      <span role="status" data-testid="wako-aviso">{avisos[indice % avisos.length]}</span>
    </Button>
    <Button variant="ghost" size="icon" className="wako-alert-toggle" aria-label={ativo ? "Pausar avisos do Wako" : "Retomar avisos do Wako"} onClick={() => setAtivo((v) => !v)}>
      {ativo ? <Pause size={14} /> : <Play size={14} />}
    </Button>
  </div>;
}