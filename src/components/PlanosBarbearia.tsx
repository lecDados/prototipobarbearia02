import { useState, type FormEvent } from "react";
import { Check, Megaphone, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { personalizacaoPadrao, type Personalizacao } from "@/lib/personalizacao";
import type { PlanoAssinatura } from "@/lib/assinantes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const preco = (valor: number) => valor.toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: Number.isInteger(valor) ? 0 : 2,
});

// Card de planos mensais: um cartão externo com dois cartões internos.
// O Pro recebe destaque (fundo em degradê próprio, borda luminosa e selo).
export function PlanosMensaisCard({ conteudo = personalizacaoPadrao, slug }: { conteudo?: Personalizacao; slug: string }) {
  const [planoSelecionado, setPlanoSelecionado] = useState<PlanoAssinatura | null>(null);
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);
  const planoAtual = planoSelecionado === "Básico" ? conteudo.basico : planoSelecionado === "Pro" ? conteudo.pro : null;

  const abrir = (plano: PlanoAssinatura) => {
    setPlanoSelecionado(plano);
    setNome("");
    setWhatsapp("");
    setErro("");
    setSucesso(false);
  };

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (!planoSelecionado || busy) return;
    setBusy(true);
    setErro("");
    const { error } = await supabase.rpc("assinar_plano", {
      _slug: slug,
      _nome: nome,
      _whatsapp: whatsapp,
      _plano: planoSelecionado,
    });
    setBusy(false);
    if (error) {
      setErro(error.message);
      return;
    }
    setSucesso(true);
  };

  return (
    <section aria-labelledby="planos-titulo" className="mt-6">
      <div className="rounded-2xl bg-card p-4 shadow-soft sm:p-5">
        <h2 id="planos-titulo" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Planos mensais
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => abrir("Básico")} className="flex flex-col rounded-xl border border-border bg-background p-4 text-left">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Mensal</span>
            <span className="mt-1 break-words text-sm font-semibold">{conteudo.basico.nome}</span>
            <span className="mt-3 text-3xl font-semibold tabular-nums">
              {preco(conteudo.basico.preco)}<span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span>
            </span>
            <span className="mt-4 block space-y-2 text-sm">
              {conteudo.basico.beneficios.map((beneficio, i) => <span key={i} className="flex items-start gap-2 break-words">
                <Check size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 break-words">{beneficio}</span>
              </span>)}
            </span>
          </button>

          <button type="button" onClick={() => abrir("Pro")} className="bg-gradient-pro relative flex flex-col overflow-hidden rounded-xl border border-pro-border p-4 text-left shadow-glow">
            {conteudo.selo && <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-pro-border bg-pro-foreground/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-pro-foreground">
              <Sparkles size={12} aria-hidden="true" />
              <span className="min-w-0 break-words">{conteudo.selo}</span>
            </span>}
            <span className="text-[11px] font-semibold uppercase tracking-widest text-pro-foreground/70">Mensal</span>
            <span className="mt-1 break-words text-sm font-semibold text-pro-foreground">{conteudo.pro.nome}</span>
            <span className="mt-3 text-3xl font-semibold tabular-nums text-pro-foreground">
              {preco(conteudo.pro.preco)}<span className="ml-1 text-sm font-normal opacity-70">/mês</span>
            </span>
            <span className="mt-4 block space-y-2 text-sm text-pro-foreground/90">
              {conteudo.pro.beneficios.map((beneficio, i) => <span key={i} className="flex items-start gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-star" aria-hidden="true" />
                <span className="min-w-0 break-words">{beneficio}</span>
              </span>)}
            </span>
          </button>
        </div>
      </div>

      <Dialog open={planoSelecionado !== null} onOpenChange={(aberto) => { if (!aberto) setPlanoSelecionado(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pedir assinatura</DialogTitle>
            <DialogDescription>Preencha seus dados. O barbeiro confirmará o pedido pelo WhatsApp.</DialogDescription>
          </DialogHeader>
          {planoAtual && (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <span className="text-xs text-muted-foreground">Plano escolhido</span>
              <p className="mt-1 font-semibold">{planoAtual.nome} · {preco(planoAtual.preco)}/mês</p>
            </div>
          )}
          {sucesso ? (
            <div className="space-y-4">
              <p role="status" className="rounded-md bg-success/10 p-3 text-sm text-success">
                Pedido enviado! O barbeiro vai confirmar e te chamar no WhatsApp.
              </p>
              <Button type="button" className="w-full" onClick={() => setPlanoSelecionado(null)}>Fechar</Button>
            </div>
          ) : (
            <form onSubmit={enviar} className="space-y-4">
              <div>
                <Label htmlFor="assinatura-nome">Nome</Label>
                <Input id="assinatura-nome" value={nome} onChange={(event) => setNome(event.target.value)} minLength={2} maxLength={60} required className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="assinatura-whatsapp">WhatsApp</Label>
                <Input id="assinatura-whatsapp" type="tel" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="(00) 00000-0000" required className="mt-1.5" />
              </div>
              {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
              <Button type="submit" disabled={busy} className="w-full">{busy ? "Enviando…" : "Enviar pedido"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

// Card de promoções e anúncios, logo abaixo dos planos.
export function PromocoesCard({ conteudo = personalizacaoPadrao }: { conteudo?: Personalizacao }) {
  return (
    <section aria-labelledby="promocoes-titulo" className="mt-4">
      <div className="rounded-2xl bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
            <Megaphone size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="promocoes-titulo" className="break-words text-sm font-semibold">
              {conteudo.promocao.titulo}
            </h2>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">{conteudo.promocao.texto}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
