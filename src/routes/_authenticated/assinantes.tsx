import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleDollarSign, Crown, MessageCircle, Trash2, Users, X } from "lucide-react";
import { AppShell, PageHeader, Panel, StatCard, pageHead } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAssinantes } from "@/hooks/use-assinantes";
import { linkWhatsAppPagamento, PRECOS_PLANO, rotuloPlano, type PlanoAssinatura } from "@/lib/assinantes";
import { formatBRL } from "@/lib/financeiro";

export const Route = createFileRoute("/_authenticated/assinantes")({
  head: () => pageHead("Assinantes", "Acompanhe os clientes com planos mensais ativos e o valor previsto a receber."),
  component: AssinantesPage,
});

function AssinantesPage() {
  const {
    assinantes,
    pendentes,
    pronto,
    resumo,
    erro: erroAssinantes,
    mensagemPagamento,
    adicionar,
    remover,
    confirmar,
    recusar,
    salvarMensagemPagamento,
  } = useAssinantes();
  const [nome, setNome] = useState("");
  const [plano, setPlano] = useState<PlanoAssinatura>("Básico");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState(mensagemPagamento);
  const [mensagemSalva, setMensagemSalva] = useState(false);

  useEffect(() => {
    setMensagem(mensagemPagamento);
  }, [mensagemPagamento]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro("Informe o nome do assinante.");
      return;
    }
    const adicionado = await adicionar(nome, plano);
    if (!adicionado) {
      setErro("Não foi possível adicionar o assinante. Tente novamente.");
      return;
    }
    setNome("");
    setErro("");
  };

  const salvarMensagem = async () => {
    const salvo = await salvarMensagemPagamento(mensagem);
    setMensagemSalva(salvo);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <PageHeader eyebrow="Planos mensais" title="Assinantes" />

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <StatCard
            color="income"
            item={{
              label: "Assinantes ativos",
              value: pronto ? String(resumo.quantidade) : "—",
              note: resumo.quantidade === 1 ? "usuário" : "usuários",
              icon: Users,
              tone: "text-chart-3",
              fill: "bg-chart-3/15",
            }}
          />
          <StatCard
            color="earnings"
            item={{
              label: "A receber nos próximos meses",
              value: pronto ? formatBRL(resumo.totalMensal) : "—",
              note: "por mês",
              icon: CircleDollarSign,
              tone: "text-success",
              fill: "bg-success/15",
            }}
          />
        </section>

        {(erroAssinantes || erro) && <p role="alert" className="mt-4 text-sm text-destructive">{erroAssinantes || erro}</p>}

        <Panel eyebrow="Novos pedidos" title="Pedidos pendentes" className="mt-6">
          {pendentes.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Nenhum pedido pendente.</p>
          ) : (
            <div className="divide-y divide-border">
              {pendentes.map((item) => (
                <div key={item.id} className="py-4">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{item.nome}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{rotuloPlano(item.plano)} · {formatBRL(item.valorMensal)}/mês</p>
                    <p className="mt-1 break-words text-xs text-muted-foreground">WhatsApp: {item.whatsapp}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => window.open(linkWhatsAppPagamento(item, mensagemPagamento), "_blank", "noopener,noreferrer")}>
                      <MessageCircle size={15} aria-hidden="true" /> Enviar Pix
                    </Button>
                    <Button type="button" size="sm" onClick={() => void confirmar(item.id)}>
                      <Check size={15} aria-hidden="true" /> Confirmar
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => void recusar(item.id)} className="text-muted-foreground hover:text-destructive">
                      <X size={15} aria-hidden="true" /> Recusar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel eyebrow="WhatsApp" title="Mensagem de pagamento" className="mt-6">
          <Label htmlFor="mensagem-pagamento">Texto com a chave Pix, o Pix copia e cola ou o link de pagamento</Label>
          <Textarea
            id="mensagem-pagamento"
            value={mensagem}
            onChange={(event) => { setMensagem(event.target.value); setMensagemSalva(false); }}
            rows={5}
            className="mt-2"
          />
          <p className="mt-2 text-xs text-muted-foreground">Use {"{nome}"}, {"{plano}"} e {"{valor}"} para personalizar a mensagem.</p>
          <div className="mt-3 flex items-center gap-3">
            <Button type="button" onClick={() => void salvarMensagem()}>Salvar</Button>
            {mensagemSalva && <p role="status" className="text-sm text-success">Mensagem salva.</p>}
          </div>
        </Panel>

        <Panel eyebrow="Novo assinante" title="Cadastrar assinatura" className="mt-6">
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
            <div>
              <Label htmlFor="assinante-nome">Nome do cliente</Label>
              <Input
                id="assinante-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: João Silva"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="assinante-plano">Plano</Label>
              <select
                id="assinante-plano"
                value={plano}
                onChange={(e) => setPlano(e.target.value as PlanoAssinatura)}
                className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="Básico">Básico ({formatBRL(PRECOS_PLANO.Básico)}/mês)</option>
                <option value="Pro">Pro ({formatBRL(PRECOS_PLANO.Pro)}/mês)</option>
              </select>
            </div>
            <Button type="submit">Adicionar</Button>
          </form>
        </Panel>

        <Panel eyebrow="Lista" title="Clientes assinantes" className="mt-6">
          {assinantes.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Nenhum assinante cadastrado.</p>
          ) : (
            <div className="divide-y divide-border">
              {assinantes.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.nome}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Crown size={13} aria-hidden="true" />
                      {rotuloPlano(item.plano)} · {formatBRL(item.valorMensal)}/mês
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover ${item.nome}`}
                    onClick={() => void remover(item.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
