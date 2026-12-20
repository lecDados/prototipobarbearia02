import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save, Trash2 } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { CampoPreco, CartaoPlano, type PlanoCartao } from "@/components/CartaoPlano";
import { PromocaoCartao } from "@/components/PlanosBarbearia";
import { salvarPersonalizacao } from "@/lib/fila-painel.functions";
import { MAX_COMBOS, MAX_PLANOS_EXTRAS, personalizacaoSchema, type Personalizacao } from "@/lib/personalizacao";

type Combo = Personalizacao["combos"][number];
type PlanoExtra = Personalizacao["planosExtras"][number];

const campoCombo =
  "w-full min-w-0 rounded-md bg-transparent px-2 py-1 outline-none transition placeholder:text-muted-foreground hover:bg-foreground/5 focus:bg-foreground/10 focus:ring-2 focus:ring-primary/40";

const limparPlano = <T extends PlanoCartao>(p: T): T => ({
  ...p,
  nome: p.nome.trim(),
  beneficios: p.beneficios.map((b) => b.trim()).filter(Boolean),
});

function mensagemDeErro(caminho: PropertyKey | undefined) {
  switch (caminho) {
    case "basico":
    case "pro":
    case "planosExtras":
      return "Confira os planos: cada um precisa de nome, preço e pelo menos um benefício.";
    case "promocao":
      return "Confira o anúncio: o título não pode ficar vazio.";
    case "combos":
      return "Confira os combos: nome (mínimo 2 letras), preço e descrição são obrigatórios. Remova os combos vazios.";
    default:
      return "Confira os campos e tente salvar de novo.";
  }
}

// Editor visual: os cards abaixo são os mesmos que o cliente vê, e cada texto se edita direto neles.
export function PersonalizarEditor({ valor, onSaved }: { valor: Personalizacao; onSaved: () => void }) {
  const salvar = useServerFn(salvarPersonalizacao);
  const [draft, setDraft] = useState<Personalizacao>(() => structuredClone(valor));
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [salvoAgora, setSalvoAgora] = useState(false);
  const [focarCombo, setFocarCombo] = useState<number | null>(null);

  // depois de salvar (ou recarregar) o rascunho volta a ser igual ao que está no servidor
  useEffect(() => {
    setDraft(structuredClone(valor));
  }, [valor]);

  const sujo = JSON.stringify(draft) !== JSON.stringify(valor);
  useEffect(() => {
    if (sujo) setSalvoAgora(false);
  }, [sujo]);

  const mudarExtra = (i: number, parcial: Partial<PlanoExtra>) =>
    setDraft((d) => ({ ...d, planosExtras: d.planosExtras.map((x, j) => (j === i ? { ...x, ...parcial } : x)) }));
  const mudarCombo = (i: number, parcial: Partial<Combo>) =>
    setDraft((d) => ({ ...d, combos: d.combos.map((c, j) => (j === i ? { ...c, ...parcial } : c)) }));

  const adicionarCombo = () =>
    setDraft((d) => {
      setFocarCombo(d.combos.length); // o novo combo já abre com o cursor no nome
      return { ...d, combos: [...d.combos, { nome: "", preco: 0, descricao: "" }] };
    });

  const adicionarPlano = () =>
    setDraft((d) => {
      const usados = new Set([d.basico.nome, d.pro.nome, ...d.planosExtras.map((x) => x.nome)].map((n) => n.trim().toLowerCase()));
      let n = 1;
      let nome = "Novo plano";
      while (usados.has(nome.toLowerCase())) nome = `Novo plano ${++n}`;
      return { ...d, planosExtras: [...d.planosExtras, { nome, preco: 0, beneficios: [""], selo: "" }] };
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const limpo = {
      ...draft,
      basico: limparPlano(draft.basico),
      pro: limparPlano(draft.pro),
      planosExtras: draft.planosExtras.map(limparPlano),
      // combos totalmente em branco são descartados
      combos: draft.combos.filter((c) => c.nome.trim() || c.descricao.trim() || c.preco),
    };
    const nomes = [limpo.basico.nome, limpo.pro.nome, ...limpo.planosExtras.map((x) => x.nome)].map((n) => n.toLowerCase());
    if (new Set(nomes).size !== nomes.length) {
      setErro("Cada plano precisa ter um nome diferente.");
      return;
    }
    const parsed = personalizacaoSchema.safeParse(limpo);
    if (!parsed.success) {
      setErro(mensagemDeErro(parsed.error.issues[0]?.path[0]));
      return;
    }
    setBusy(true);
    setErro("");
    try {
      await salvar({ data: parsed.data });
      setSalvoAgora(true);
      onSaved();
    } catch {
      setErro("Não foi possível salvar. Suas alterações foram mantidas; tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-8">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="size-2 rounded-full bg-success" aria-hidden="true" />
        Prévia ao vivo: os cards abaixo são exatamente o que o cliente vê. Clique em qualquer texto para editar e depois salve.
      </p>

      <Panel eyebrow="Fila online" title="Planos de assinatura">
        <div className="grid gap-x-4 gap-y-14 pb-4 pt-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }}>
          <CartaoPlano plano={draft.basico} edicao={{ onChange: (p) => setDraft((d) => ({ ...d, basico: p })) }} />
          <CartaoPlano
            plano={draft.pro}
            edicao={{
              onChange: (p) => setDraft((d) => ({ ...d, pro: p })),
              selo: { valor: draft.selo, onChange: (selo) => setDraft((d) => ({ ...d, selo })) },
            }}
          />
          {draft.planosExtras.map((extra, i) => (
            <CartaoPlano
              key={i}
              plano={extra}
              edicao={{
                onChange: (p) => mudarExtra(i, p),
                selo: { valor: extra.selo, onChange: (selo) => mudarExtra(i, { selo }) },
                onRemover: () => setDraft((d) => ({ ...d, planosExtras: d.planosExtras.filter((_, j) => j !== i) })),
              }}
            />
          ))}
          {draft.planosExtras.length < MAX_PLANOS_EXTRAS && (
            <button
              type="button"
              onClick={adicionarPlano}
              className="mx-auto flex min-h-[20rem] w-full max-w-[17.5rem] flex-col items-center justify-center gap-2 self-start rounded-2xl border-2 border-dashed border-border text-sm font-medium text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary"><Plus size={20} aria-hidden="true" /></span>
              Adicionar plano
            </button>
          )}
        </div>
      </Panel>

      <Panel eyebrow="Fila online" title="Promoção e anúncio">
        <div className="mt-4">
          <PromocaoCartao
            titulo={draft.promocao.titulo}
            texto={draft.promocao.texto}
            edicao={{
              onTitulo: (titulo) => setDraft((d) => ({ ...d, promocao: { ...d.promocao, titulo } })),
              onTexto: (texto) => setDraft((d) => ({ ...d, promocao: { ...d.promocao, texto } })),
            }}
          />
        </div>
      </Panel>

      <Panel eyebrow="Fila online" title="Combos">
        <div className="-mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Os combos entram como serviço na fila do cliente. {draft.combos.length}/{MAX_COMBOS}
          </p>
          {draft.combos.length < MAX_COMBOS && (
            <Button type="button" variant="outline" size="sm" onClick={adicionarCombo} className="rounded-full">
              <Plus size={14} aria-hidden="true" />
              Adicionar combo
            </Button>
          )}
        </div>
        <div className="mt-4 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(15rem, 1fr))" }}>
          {draft.combos.map((combo, i) => (
            <article key={i} className="flex flex-col rounded-xl border border-border bg-background p-3">
              <div className="flex items-start gap-1">
                <input
                  aria-label={`Nome do combo ${i + 1}`}
                  title="Nome do combo"
                  maxLength={40}
                  autoFocus={focarCombo === i}
                  placeholder="Nome do combo"
                  value={combo.nome}
                  onChange={(e) => mudarCombo(i, { nome: e.target.value })}
                  className={`${campoCombo} text-sm font-semibold`}
                />
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, combos: d.combos.filter((_, j) => j !== i) }))}
                  aria-label={`Remover combo ${i + 1}`}
                  title="Remover combo"
                  className="shrink-0 rounded-full p-1.5 text-muted-foreground transition hover:text-destructive"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-1 flex items-baseline gap-1 px-2 text-muted-foreground">
                <span className="text-sm">R$</span>
                <CampoPreco valor={combo.preco} onChange={(preco) => mudarCombo(i, { preco })} className="text-xl font-semibold text-foreground" />
              </div>
              <textarea
                aria-label={`Descrição do combo ${i + 1}`}
                title="Descrição do combo"
                maxLength={600}
                rows={4}
                placeholder="O que está incluso neste combo"
                value={combo.descricao}
                onChange={(e) => mudarCombo(i, { descricao: e.target.value })}
                className={`${campoCombo} mt-2 resize-y text-xs text-muted-foreground`}
              />
            </article>
          ))}
          {draft.combos.length < MAX_COMBOS && (
            <button
              type="button"
              onClick={adicionarCombo}
              className="flex min-h-[10rem] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-sm font-medium text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-secondary"><Plus size={18} aria-hidden="true" /></span>
              Adicionar combo
            </button>
          )}
        </div>
      </Panel>

      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}

      <div className="sticky bottom-4 z-30 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full border border-border bg-card/95 py-2 pl-5 pr-2 shadow-soft backdrop-blur">
        <span role="status" className={`text-xs ${sujo ? "text-primary" : "text-muted-foreground"}`}>
          {busy ? "Salvando…" : sujo ? "Alterações não salvas" : salvoAgora ? "Salvo! O cliente já vê as mudanças." : "Tudo salvo"}
        </span>
        <Button type="submit" disabled={busy || !sujo} className="rounded-full">
          <Save size={16} aria-hidden="true" />
          Salvar alterações
        </Button>
      </div>
    </form>
  );
}
