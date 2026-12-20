import { useState, type FormEvent } from "react";
import { Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { personalizacaoPadrao, type Personalizacao } from "@/lib/personalizacao";
import { CartaoPlano, type PlanoCartao } from "@/components/CartaoPlano";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const preco = (valor: number) => valor.toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: Number.isInteger(valor) ? 0 : 2,
});

type ItemPlano = { chave: string; plano: PlanoCartao; selo: string; extra: boolean };

// Planos mensais: básico, Pro e os planos extras criados em Personalizar. Cada um usa o mesmo card do editor.
export function PlanosMensaisCard({ conteudo = personalizacaoPadrao, slug }: { conteudo?: Personalizacao; slug: string }) {
  const [chaveSelecionada, setChaveSelecionada] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const itens: ItemPlano[] = [
    { chave: "Básico", plano: conteudo.basico, selo: "", extra: false },
    { chave: "Pro", plano: conteudo.pro, selo: conteudo.selo, extra: false },
    ...conteudo.planosExtras.map((p) => ({ chave: p.nome, plano: p, selo: p.selo, extra: true })),
  ];
  const atual = itens.find((i) => i.chave === chaveSelecionada) ?? null;
  const planoAtual = atual?.plano ?? null;

  const abrir = (chave: string) => {
    setChaveSelecionada(chave);
    setNome("");
    setWhatsapp("");
    setErro("");
    setSucesso(false);
  };

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (!atual || busy) return;
    setBusy(true);
    setErro("");
    const dados = { _slug: slug, _nome: nome, _whatsapp: whatsapp, _plano: atual.chave };
    // planos extras usam uma função própria no banco (a original só conhece Básico e Pro)
    const { error } = atual.extra ? await (supabase as any).rpc("assinar_plano_extra", dados) : await supabase.rpc("assinar_plano", dados);
    setBusy(false);
    if (error) {
      setErro(error.code === "PGRST202" ? "Este plano ainda não está disponível para pedido. Fale com a barbearia." : error.message);
      return;
    }
    setSucesso(true);
  };

  return (
    <section aria-labelledby="planos-titulo" className="mt-6">
      <div className="rounded-2xl border border-border bg-background/60 p-4 pt-5 shadow-soft sm:p-5">
        <h2 id="planos-titulo" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Planos mensais
        </h2>

        <div className="mt-10 grid gap-x-4 gap-y-14 pb-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }}>
          {itens.map((item) => (
            <CartaoPlano key={item.chave} plano={item.plano} selo={item.selo} onAssinar={() => abrir(item.chave)} />
          ))}
        </div>
      </div>

      <Dialog open={atual !== null} onOpenChange={(aberto) => { if (!aberto) setChaveSelecionada(null); }}>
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
              <Button type="button" className="w-full" onClick={() => setChaveSelecionada(null)}>Fechar</Button>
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

// Anúncio/promoção. Com "edicao" vira editável (usado em Personalizar); sem ela é o que o cliente vê.
export function PromocaoCartao({
  titulo,
  texto,
  edicao,
}: {
  titulo: string;
  texto: string;
  edicao?: { onTitulo: (valor: string) => void; onTexto: (valor: string) => void };
}) {
  const campo = "w-full min-w-0 rounded-md bg-transparent px-2 py-1 outline-none transition placeholder:text-muted-foreground hover:bg-foreground/5 focus:bg-foreground/10 focus:ring-2 focus:ring-primary/40";
  return (
    <div className="rounded-2xl bg-card p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
          <Megaphone size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {edicao ? (
            <>
              <input aria-label="Título do anúncio" title="Título do anúncio" maxLength={80} placeholder="Título do anúncio" value={titulo} onChange={(e) => edicao.onTitulo(e.target.value)} className={`${campo} text-sm font-semibold`} />
              <textarea aria-label="Texto do anúncio" title="Texto do anúncio" maxLength={2000} rows={3} placeholder="Escreva a promoção ou o aviso para os clientes" value={texto} onChange={(e) => edicao.onTexto(e.target.value)} className={`${campo} mt-0.5 resize-y text-xs text-muted-foreground`} />
            </>
          ) : (
            <>
              <h2 id="promocoes-titulo" className="break-words text-sm font-semibold">{titulo}</h2>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">{texto}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Card de promoções e anúncios, logo abaixo dos planos.
export function PromocoesCard({ conteudo = personalizacaoPadrao }: { conteudo?: Personalizacao }) {
  return (
    <section aria-labelledby="promocoes-titulo" className="mt-4">
      <PromocaoCartao titulo={conteudo.promocao.titulo} texto={conteudo.promocao.texto} />
    </section>
  );
}
