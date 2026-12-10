import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdicionarClienteFila } from "@/components/AdicionarClienteFila";
import { EscolherBarbeiroDialog, servicoIndefinido } from "@/components/EscolherBarbeiroDialog";
import { useAssinantes } from "@/hooks/use-assinantes";
import { useDashboard } from "@/hooks/use-dashboard";
import { useFinanceiro } from "@/hooks/use-financeiro";
import { painelFila } from "@/lib/fila-painel.functions";
import { useFilaRealtime } from "@/lib/fila";
import { supabase } from "@/integrations/supabase/client";
import { lerPersonalizacao } from "@/lib/personalizacao";
import { horaReserva, diaSaoPaulo } from "@/lib/fila-horarios";
import { diaDe } from "@/lib/periodos";

type Resultado = Awaited<ReturnType<typeof painelFila>>;
type Cliente = Resultado["clientes"][number];

function FilaDashboard() {
  const consultar = useServerFn(painelFila);
  const queryClient = useQueryClient();
  const [dados, setDados] = useState<Resultado | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [adicionar, setAdicionar] = useState(false);
  const [barbeiros, setBarbeiros] = useState<{ id: string; name: string }[]>([]);
  const [servicos, setServicos] = useState<string[]>([]);
  const [alvo, setAlvo] = useState<{ cliente: Cliente; modo: "atender" | "concluir" } | null>(null);
  const carregar = useCallback(async () => {
    try { setDados(await consultar({ data: { acao: "ler" } })); setErro(""); }
    catch { setErro("Não foi possível carregar a fila. Tente novamente."); }
  }, [consultar]);
  useEffect(() => { void carregar(); }, [carregar]);
  useFilaRealtime(dados?.barb.slug, carregar);
  useEffect(() => {
    supabase.from("funcionarios").select("id, name").order("name")
      .then(({ data }) => setBarbeiros(data ?? []));
  }, []);
  useEffect(() => {
    if (!dados?.barb.slug) return;
    supabase.rpc("servicos_fila", { _slug: dados.barb.slug }).then(({ data }) => setServicos((data ?? []).map((s) => s.name).filter((s) => s && s.trim() !== "")));
  }, [dados?.barb.slug]);
  const fila = dados?.clientes.filter((c) => !c.agendado_em) ?? [];
  const proximo = fila.find((c) => c.status === "aguardando");
  const combos = dados ? lerPersonalizacao(dados.barb.personalizacao).combos.map((c) => `Combo ${c.nome}`) : [];
  async function status(cliente: Cliente, modo: "atender" | "concluir", extra?: { funcionarioId?: string; servico?: string }) {
    setBusy(true);
    try {
      const resultado = await consultar({ data: { acao: "status", id: cliente.id, status: modo === "atender" ? "atendendo" : "concluido", ...extra } });
      setAviso(resultado.aviso);
      await queryClient.invalidateQueries({ queryKey: ["financeiro-fila"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-fila"] });
      await carregar();
      setAlvo(null);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar o atendimento."); }
    finally { setBusy(false); }
  }
  const concluir = (cliente: Cliente) => {
    if ((!cliente.funcionario_id && barbeiros.length > 0) || servicoIndefinido(cliente.servico)) setAlvo({ cliente, modo: "concluir" });
    else void status(cliente, "concluir");
  };
  return (
    <section className="desktop-glass desktop-overview-card" aria-label="Resumo da fila online">
      <header className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="text-base font-semibold">Fila online</h2>
        <Button variant="outline" disabled={!dados || busy} aria-pressed={dados?.barb.fila_aberta ?? false} className={dados?.barb.fila_aberta ? "desktop-pill desktop-status" : "desktop-pill"}
          onClick={async () => {
            if (!dados) return;
            setBusy(true);
            try { setDados(await consultar({ data: { acao: "configurar", aberta: !dados.barb.fila_aberta } })); setErro(""); }
            catch { setErro("Não foi possível atualizar a fila."); }
            finally { setBusy(false); }
          }}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />{dados ? dados.barb.fila_aberta ? "Fila aberta" : "Fila fechada" : "Carregando…"}</Button>
      </header>
      <p className="desktop-key-number mt-7">{dados ? `${fila.length} na fila` : "—"}</p>
      {erro && <p role="alert" className="mt-3 text-sm text-destructive">{erro}<Button variant="ghost" size="sm" onClick={() => void carregar()}>Tentar novamente</Button></p>}
      <ol className="mt-7 flex-1 divide-y divide-border">
        {dados && fila.length === 0 && <li className="py-8 text-sm text-muted-foreground">Ninguém na fila agora.</li>}
        {fila.slice(0, 4).map((cliente, i) => (
          <li key={cliente.id} className="desktop-queue-row">
            <span className="text-sm tabular-nums text-muted-foreground">{i + 1}º</span>
            <div className="min-w-0"><p className="truncate text-sm font-medium" title={cliente.nome}>{cliente.nome}</p><p className="mt-1 truncate text-xs text-muted-foreground" title={cliente.servico ?? ""}>{cliente.servico || "Serviço não informado"}</p></div>
            <span className={`desktop-pill ${cliente.status === "atendendo" || cliente.id === proximo?.id ? "desktop-status" : ""}`}>{cliente.status === "atendendo" ? "Em atendimento" : cliente.id === proximo?.id ? "Próximo" : "Aguardando"}</span>
            <Button variant="outline" disabled={busy} className="desktop-pill" onClick={() => cliente.status === "atendendo" ? concluir(cliente) : setAlvo({ cliente, modo: "atender" })}>{cliente.status === "atendendo" ? "Concluir" : "Atender"}</Button>
          </li>
        ))}
      </ol>
      {aviso && <p role="status" className="mt-2 text-xs text-muted-foreground">{aviso}</p>}
      <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button variant="outline" disabled={!dados} className="desktop-pill" onClick={async () => {
          if (!dados) return;
          try { await navigator.clipboard.writeText(`${window.location.origin}/fila/${dados.barb.slug}`); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }
          catch { setErro("Não foi possível copiar o link da fila."); }
        }}>{copiado ? <Check size={13} /> : <Copy size={13} />}{copiado ? "Copiado!" : "Copiar link da fila"}</Button>
        <Button variant="outline" disabled={!dados} className="desktop-pill" onClick={() => setAdicionar(true)}><UserPlus size={13} />Adicionar cliente</Button>
        <Link to="/fila" className="ml-auto py-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Ver fila completa</Link>
      </footer>
      <Dialog open={adicionar} onOpenChange={setAdicionar}>
        <DialogContent className="desktop-add-dialog max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Adicionar cliente</DialogTitle><DialogDescription>Fila online</DialogDescription></DialogHeader>
          {dados && <AdicionarClienteFila slug={dados.barb.slug} onAdded={carregar} />}
        </DialogContent>
      </Dialog>
      <EscolherBarbeiroDialog aberto={alvo !== null} modo={alvo?.modo ?? "atender"} nomeCliente={alvo?.cliente.nome ?? ""} barbeiros={barbeiros} servicos={[...servicos, ...combos]} servicoAtual={alvo?.cliente.servico ?? null} barbeiroAtual={alvo?.cliente.funcionario_id ?? null} ocupado={busy} onCancelar={() => setAlvo(null)} onConfirmar={(extra) => { if (alvo) void status(alvo.cliente, alvo.modo, extra); }} />
    </section>
  );
}

function AssinantesDashboard() {
  const { assinantes, pendentes, pronto, erro } = useAssinantes();
  const total = assinantes.length + pendentes.length;
  const porcentagem = total ? (assinantes.length / total) * 100 : 0;
  return (
    <section className="desktop-glass desktop-overview-card" aria-label="Resumo dos assinantes">
      <h2 className="text-base font-semibold">Assinantes</h2>
      <p className="desktop-key-number mt-7">{pronto && !erro ? `${assinantes.length} ativos` : "—"}</p>
      <div className="desktop-progress mt-4" role="progressbar" aria-label="Assinantes ativos sobre o total" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={assinantes.length}>
        <span className="desktop-progress-active" style={{ width: `${porcentagem}%` }} /><span className="desktop-progress-pending" style={{ width: `${100 - porcentagem}%` }} />
      </div>
      {erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
      <ul className="mt-6 flex-1 divide-y divide-border">
        {pronto && !erro && assinantes.length === 0 && <li className="py-8 text-sm text-muted-foreground">Nenhum assinante ativo.</li>}
        {assinantes.slice(0, 3).map((assinante) => <li key={assinante.id} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 py-5">
          <span className="desktop-avatar h-8 w-8 text-[11px]">{assinante.nome.trim().split(/\s+/).slice(0, 2).map((parte) => parte.charAt(0)).join("").toUpperCase()}</span>
          <p className="min-w-0 truncate text-sm font-medium" title={assinante.nome}>{assinante.nome}</p>
          <div className="flex shrink-0 gap-2"><span className="desktop-pill">{assinante.plano}</span><span className="desktop-pill desktop-status">Ativo</span></div>
        </li>)}
      </ul>
      <footer className="mt-5 flex justify-end border-t border-border pt-4"><Button asChild variant="outline" className="desktop-pill"><Link to="/assinantes">Ver todos</Link></Button></footer>
    </section>
  );
}

export function DesktopDashboard({ agenda, financeiro }: { agenda: ReturnType<typeof useDashboard> | undefined; financeiro: ReturnType<typeof useFinanceiro> }) {
  const atendidos = financeiro.lancamentos.filter((l) => l.tipo === "entrada" && diaDe(l.criadoEm) === diaSaoPaulo()).length;
  const proximo = agenda?.proximo?.agendado_em;
  const indicadores = [["Agendamentos", agenda ? String(agenda.agenda.length) : "—"], ["Atendidos hoje", financeiro.pronto ? String(atendidos) : "—"], ["Próximo horário", proximo ? horaReserva(proximo) : "—"]];
  return <div className="desktop-dashboard-top"><div className="desktop-dashboard-cards"><FilaDashboard /><AssinantesDashboard /></div><section aria-label="Visão geral" className="desktop-summary-strip">{indicadores.map(([label, value]) => <article key={label} className="desktop-glass grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4"><p className="text-sm text-muted-foreground">{label}</p><strong className="text-xl font-semibold tabular-nums">{value}</strong></article>)}</section></div>;
}
