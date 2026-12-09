import { useMemo, useState } from "react";
import { ArrowDownLeft, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatBRL, type Lancamento } from "@/lib/financeiro";
import { useFinanceiro } from "@/hooks/use-financeiro";
import { FiltroPeriodo } from "@/components/FiltroPeriodo";
import { diaSaoPaulo } from "@/lib/fila-horarios";
import { dentroDoIntervalo, diaDe, intervaloDoPeriodo, legendaPeriodo, type Periodo } from "@/lib/periodos";

const LIMITE = 4;

export function Lancamentos({ financeiro }: { financeiro: ReturnType<typeof useFinanceiro> }) {
  const [expandido, setExpandido] = useState(false);
  const [selecionado, setSelecionado] = useState<Lancamento | null>(null);
    const [periodo, setPeriodo] = useState<Periodo>("mes");
  const hoje = diaSaoPaulo();
  const lista = useMemo(() => {
    const intervalo = intervaloDoPeriodo(periodo, hoje);
    return financeiro.lancamentos.filter((l) => dentroDoIntervalo(diaDe(l.criadoEm), intervalo));
  }, [financeiro.lancamentos, periodo, hoje]);
  const totalPeriodo = lista.reduce((soma, l) => soma + (l.tipo === "saida" ? -l.valor : l.valor), 0);
  const total = lista.length;
  const visiveis = expandido ? lista : lista.slice(0, LIMITE);
  const restantes = Math.max(0, total - LIMITE);
  return (
    <section className="glass-tint-panel mt-8 rounded-lg border border-border p-5 shadow-soft sm:p-6" aria-label="Carteira e lançamentos">
            <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase text-muted-foreground">Carteira</p><h2 className="mt-1 text-xl font-semibold">Lançamentos</h2></div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">{legendaPeriodo(periodo, hoje)}</p>
          <p className="text-lg font-semibold text-success">{financeiro.pronto ? formatBRL(totalPeriodo) : "—"}</p>
        </div>
      </div>
      <FiltroPeriodo valor={periodo} onChange={(p) => { setPeriodo(p); setExpandido(false); }} className="mt-3 max-w-sm" />
      {financeiro.erro && <p role="alert" className="mt-2 text-sm text-destructive">{financeiro.erro}</p>}
      <div id="lista-lancamentos" className="mt-3 divide-y divide-border">
        {!financeiro.pronto ? <p className="py-6 text-sm text-muted-foreground">Carregando lançamentos…</p> : lista.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Nenhum atendimento neste período.</p> : visiveis.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center gap-3 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"><ArrowDownLeft size={17} /></span>
            <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{item.descricao}</p><p className="text-xs text-muted-foreground">{new Date(item.criadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p></div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <strong className="text-sm text-success">+ {formatBRL(item.valor)}</strong>
              <Button size="icon" variant="ghost" disabled={financeiro.excluindo !== null} aria-label={`Excluir lançamento de ${item.descricao}`} title="Excluir lançamento" onClick={() => setSelecionado(item)} className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={16} /></Button>
            </div>
          </div>
        ))}
      </div>
      {financeiro.pronto && restantes > 0 && (
        <Button
          type="button"
          variant="ghost"
          aria-expanded={expandido}
          aria-controls="lista-lancamentos"
          onClick={() => setExpandido((aberto) => !aberto)}
          className="mt-2 w-full justify-center gap-2 rounded-lg border border-border/70 bg-background/40 text-sm font-semibold text-foreground hover:bg-background/70"
        >
          {expandido ? "Mostrar menos" : `Mostrar mais ${restantes} ${restantes === 1 ? "lançamento" : "lançamentos"}`}
          <ChevronDown size={16} aria-hidden="true" className={expandido ? "rotate-180 transition-transform" : "transition-transform"} />
        </Button>
      )}
      <Dialog open={selecionado !== null} onOpenChange={(open) => { if (!open && !financeiro.excluindo) setSelecionado(null); }}>
        <DialogContent className="rounded-lg">
          <DialogTitle>Excluir lançamento?</DialogTitle>
          <DialogDescription>{selecionado?.descricao} · {formatBRL(selecionado?.valor ?? 0)}. O valor será retirado da carteira. O atendimento continuará no histórico.</DialogDescription>
          {financeiro.erro && <p role="alert" className="text-sm text-destructive">{financeiro.erro}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={financeiro.excluindo !== null} onClick={() => setSelecionado(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={financeiro.excluindo !== null} onClick={async () => { if (selecionado && await financeiro.remover(selecionado.id)) setSelecionado(null); }}><Trash2 />{financeiro.excluindo ? "Excluindo…" : "Excluir"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
