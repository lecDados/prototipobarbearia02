import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFinanceiro } from "@/hooks/use-financeiro";
import { formatBRL, valorLancamento } from "@/lib/financeiro";
import {
  adicionarPlanejamento,
  apagarPlanejamento,
  arredondar,
  guardarNoPlanejamento,
  usePlanejamentos,
  type Planejamento,
} from "@/lib/planejamentos";

export function PlanejamentosCard() {
  const { itens } = usePlanejamentos();
  const financeiro = useFinanceiro();
  const [novoAberto, setNovoAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [meta, setMeta] = useState("");
  const [erroNovo, setErroNovo] = useState("");
  const [alvo, setAlvo] = useState<Planejamento | null>(null);
  const [valor, setValor] = useState("");
  const [erroValor, setErroValor] = useState("");
  const [apagando, setApagando] = useState<Planejamento | null>(null);

  function abrirNovo() {
    setNome("");
    setMeta("");
    setErroNovo("");
    setNovoAberto(true);
  }

  function criar(evento: FormEvent) {
    evento.preventDefault();
    const nomeLimpo = nome.trim();
    const valorMeta = valorLancamento(meta);
    if (nomeLimpo.length < 2 || nomeLimpo.length > 40) return setErroNovo("Dê um nome de 2 a 40 letras.");
    if (valorMeta === null) return setErroNovo("Informe um valor de meta maior que zero.");
    adicionarPlanejamento(nomeLimpo, valorMeta);
    setNovoAberto(false);
  }

  function abrirValor(item: Planejamento) {
    setValor("");
    setErroValor("");
    setAlvo(item);
  }

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    if (!alvo) return;
    const quantia = valorLancamento(valor);
    if (quantia === null) return setErroValor("Informe um valor maior que zero.");
    if (!financeiro.pronto) return setErroValor("Aguarde o saldo da carteira carregar.");
    if (quantia > arredondar(financeiro.saldo)) return setErroValor(`Saldo insuficiente. Disponível: ${formatBRL(Math.max(0, financeiro.saldo))}.`);
    guardarNoPlanejamento(alvo.id, quantia);
    setAlvo(null);
  }

  return (
    <aside className="bg-gradient-brand flex min-h-72 flex-col rounded-lg p-6 text-primary-foreground shadow-glow">
      <h2 className="text-xl font-semibold">Planejamentos</h2>
      <p className="mt-1 text-xs text-brand-card-muted">
        Disponível na carteira: <strong className="text-brand-card-foreground">{financeiro.pronto ? formatBRL(financeiro.saldo) : "—"}</strong>
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={abrirNovo}
          aria-label="Adicionar planejamento"
          className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-brand-card-foreground/40 bg-brand-chip text-brand-card-foreground transition hover:border-brand-card-foreground/70 active:scale-[0.97]"
        >
          <Plus size={28} />
          <span className="text-xs font-medium">Novo</span>
        </button>

        {itens.map((item) => {
          const percentual = Math.min(100, Math.round((item.guardado / item.meta) * 100));
          return (
            <article key={item.id} className="flex aspect-square flex-col justify-between rounded-lg border border-brand-edge bg-brand-chip p-3">
              <div className="flex items-start justify-between gap-1">
                <h3 className="min-w-0 break-words text-sm font-semibold leading-tight">{item.nome}</h3>
                <button
                  type="button"
                  onClick={() => setApagando(item)}
                  aria-label={`Apagar planejamento ${item.nome}`}
                  className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-brand-card-muted transition hover:bg-brand-chip hover:text-brand-card-foreground"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div>
                <p className="text-[11px] text-brand-card-muted">Meta {formatBRL(item.meta)}</p>
                <p className="mt-0.5 break-words text-sm font-semibold">{formatBRL(item.guardado)}</p>
                <div
                  role="progressbar"
                  aria-valuenow={percentual}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${item.nome}: ${percentual}% da meta`}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-chip"
                >
                  <div className="h-full rounded-full bg-brand-card-foreground" style={{ width: `${percentual}%` }} />
                </div>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <p className="min-w-0 text-[11px] text-brand-card-muted">
                    {percentual >= 100 ? "Meta concluída" : `Faltam ${formatBRL(item.meta - item.guardado)}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => abrirValor(item)}
                    aria-label={`Guardar valor em ${item.nome}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-edge bg-brand-chip text-brand-card-foreground transition hover:border-brand-card-foreground/40 active:scale-[0.93]"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={novoAberto} onOpenChange={setNovoAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo planejamento</DialogTitle>
            <DialogDescription>Defina o nome e o valor da meta. Depois, use o + do card para guardar valores.</DialogDescription>
          </DialogHeader>
          <form onSubmit={criar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan-nome">Nome</Label>
              <Input id="plan-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Equipamentos" maxLength={40} autoFocus />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-meta">Valor da meta (R$)</Label>
              <Input id="plan-meta" inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} placeholder="5000" />
            </div>
            {erroNovo && <p role="alert" className="text-sm text-destructive">{erroNovo}</p>}
            <Button type="submit" className="w-full">Adicionar</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={alvo !== null} onOpenChange={(aberto) => { if (!aberto) setAlvo(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Guardar em {alvo?.nome}</DialogTitle>
            <DialogDescription>
              O valor será descontado da carteira. Disponível agora: {financeiro.pronto ? formatBRL(Math.max(0, financeiro.saldo)) : "carregando…"}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan-valor">Valor a guardar (R$)</Label>
              <Input id="plan-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="100" autoFocus />
            </div>
            {erroValor && <p role="alert" className="text-sm text-destructive">{erroValor}</p>}
            <Button type="submit" className="w-full" disabled={!financeiro.pronto}>Guardar</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={apagando !== null} onOpenChange={(aberto) => { if (!aberto) setApagando(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar planejamento?</DialogTitle>
            <DialogDescription>
              {apagando?.nome}
              {apagando && apagando.guardado > 0 ? `: os ${formatBRL(apagando.guardado)} guardados voltam para a carteira.` : "."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setApagando(null)}>Cancelar</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (apagando) apagarPlanejamento(apagando.id);
                setApagando(null);
              }}
            >
              <Trash2 />Apagar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
