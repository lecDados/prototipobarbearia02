import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { salvarPersonalizacao } from "@/lib/fila-painel.functions";
import { MAX_COMBOS, personalizacaoSchema, type Personalizacao } from "@/lib/personalizacao";

export function PersonalizarForm({
  valor,
  onSaved,
  onBusyChange,
}: {
  valor: Personalizacao;
  onSaved: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const salvar = useServerFn(salvarPersonalizacao);
  const [draft, setDraft] = useState<Personalizacao>(() => structuredClone(valor));
  const [basico, setBasico] = useState(valor.basico.beneficios.join("\n"));
  const [pro, setPro] = useState(valor.pro.beneficios.join("\n"));
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");

  function ocupar(busy: boolean) {
    setBusy(busy);
    onBusyChange?.(busy);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const beneficios = (texto: string) => texto.split("\n").map((linha) => linha.trim()).filter(Boolean);
    const parsed = personalizacaoSchema.safeParse({
      ...draft,
      basico: { ...draft.basico, beneficios: beneficios(basico) },
      pro: { ...draft.pro, beneficios: beneficios(pro) },
    });
    if (!parsed.success) {
      setErro("Confira os campos e inclua pelo menos um benefício em cada plano.");
      return;
    }
    ocupar(true);
    setErro("");
    try {
      await salvar({ data: parsed.data });
      onSaved();
    } catch {
      setErro("Não foi possível salvar. Suas alterações foram mantidas; tente novamente.");
    } finally {
      ocupar(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        {(["basico", "pro"] as const).map((tipo) => (
          <fieldset key={tipo} className="min-w-0 space-y-3" disabled={busy}>
            <legend className="mb-3 font-semibold">{tipo === "pro" ? "Plano Pro" : "Plano básico"}</legend>
            <div className="space-y-1.5">
              <Label htmlFor={`${tipo}-nome`}>Nome do plano</Label>
              <Input id={`${tipo}-nome`} required maxLength={60} value={draft[tipo].nome} onChange={(e) => setDraft({ ...draft, [tipo]: { ...draft[tipo], nome: e.target.value } })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${tipo}-preco`}>Preço mensal (R$)</Label>
              <Input id={`${tipo}-preco`} required type="number" min={0} max={100000} step="0.01" value={draft[tipo].preco} onChange={(e) => setDraft({ ...draft, [tipo]: { ...draft[tipo], preco: e.target.valueAsNumber } })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${tipo}-beneficios`}>Benefícios (um por linha)</Label>
              <Textarea id={`${tipo}-beneficios`} required rows={4} maxLength={1210} value={tipo === "pro" ? pro : basico} onChange={(e) => (tipo === "pro" ? setPro(e.target.value) : setBasico(e.target.value))} />
            </div>
          </fieldset>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="selo-pro">Selo do plano Pro</Label>
        <Input id="selo-pro" disabled={busy} maxLength={40} value={draft.selo} onChange={(e) => setDraft({ ...draft, selo: e.target.value })} />
      </div>
      <fieldset disabled={busy} className="space-y-3 border-t border-border pt-4">
        <legend className="font-semibold">Promoções e anúncios</legend>
        <div className="space-y-1.5">
          <Label htmlFor="promocao-titulo">Título da promoção</Label>
          <Input id="promocao-titulo" required maxLength={80} value={draft.promocao.titulo} onChange={(e) => setDraft({ ...draft, promocao: { ...draft.promocao, titulo: e.target.value } })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promocao-texto">Texto da promoção</Label>
          <Textarea id="promocao-texto" rows={4} maxLength={2000} value={draft.promocao.texto} onChange={(e) => setDraft({ ...draft, promocao: { ...draft.promocao, texto: e.target.value } })} />
        </div>
      </fieldset>
            <fieldset disabled={busy} className="space-y-4 border-t border-border pt-4">
        <legend className="font-semibold">Combos (entram como serviço na fila)</legend>
        {draft.combos.map((combo, i) => {
          const mudar = (campos: Partial<typeof combo>) => setDraft({ ...draft, combos: draft.combos.map((c, j) => (j === i ? { ...c, ...campos } : c)) });
          return (
            <div key={i} className="space-y-3 rounded-lg border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <div className="space-y-1.5">
                  <Label htmlFor={`combo-nome-${i}`}>Nome do combo</Label>
                  <Input id={`combo-nome-${i}`} required minLength={2} maxLength={40} value={combo.nome} onChange={(e) => mudar({ nome: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`combo-preco-${i}`}>Preço (R$)</Label>
                  <Input id={`combo-preco-${i}`} required type="number" min={0} max={100000} step="0.01" value={combo.preco} onChange={(e) => mudar({ preco: e.target.valueAsNumber })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`combo-desc-${i}`}>Descrição</Label>
                <Textarea id={`combo-desc-${i}`} required rows={3} maxLength={600} value={combo.descricao} onChange={(e) => mudar({ descricao: e.target.value })} />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, combos: draft.combos.filter((_, j) => j !== i) })}>
                <Trash2 size={14} /> Remover combo
              </Button>
            </div>
          );
        })}
        {draft.combos.length < MAX_COMBOS && (
          <Button type="button" variant="outline" onClick={() => setDraft({ ...draft, combos: [...draft.combos, { nome: "", preco: 0, descricao: "" }] })}>
            <Plus size={16} /> Adicionar combo
          </Button>
        )}
      </fieldset>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      <div className="flex justify-end gap-2">
        <Button disabled={busy} type="submit">
          <Save size={16} />
          {busy ? "Salvando…" : "Salvar alterações"}
        </Button>
      </div>
    </form>
  );
}
