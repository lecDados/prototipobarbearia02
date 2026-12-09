import { useEffect, useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { entradaComServico } from "@/lib/fila-servico";
import { identidadeFila } from "@/lib/fila-identidade";

const A_DEFINIR = "Serviço a definir";

// Card para o barbeiro colocar manualmente um cliente na fila online.
export function AdicionarClienteFila({ slug, onAdded }: { slug: string; onAdded: () => void | Promise<void> }) {
  const [nome, setNome] = useState("");
  const [whats, setWhats] = useState("");
  const [servico, setServico] = useState(A_DEFINIR);
  const [servicos, setServicos] = useState<string[]>([]);
    const [barbeiros, setBarbeiros] = useState<{ id: string; name: string }[]>([]);
  const [barbeiro, setBarbeiro] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    (supabase as any)
      .rpc("servicos_fila", { _slug: slug })
      .then(({ data }: any) => {
        setServicos(((data ?? []) as { name: string }[]).map((s) => s.name).filter((n) => n && n.trim() !== ""));
      });
    }, [slug]);

  useEffect(() => {
    (supabase as any)
      .from("funcionarios")
      .select("id, name")
      .order("name")
      .then(({ data }: any) => setBarbeiros((data ?? []) as { id: string; name: string }[]));
  }, []);

  async function adicionar(e: FormEvent) {
    e.preventDefault();
    setOk("");
    const nomeLimpo = nome.trim();
    const digitos = whats.replace(/\D/g, "");
    if (nomeLimpo.length < 2) return setErro("Informe o nome do cliente.");
    if (digitos.length < 10 || digitos.length > 13) return setErro("Informe o WhatsApp com DDD.");
        if (barbeiros.length > 0 && !barbeiro) return setErro("Escolha o barbeiro.");
    setBusy(true);
    setErro("");
    const { data, error } = await supabase.rpc("entrar_fila", entradaComServico(slug, nomeLimpo, digitos, servico));
    if (error) {
      setBusy(false);
      return setErro(error.message || "Não foi possível adicionar o cliente.");
    }
    // grava quem vai atender (o dono da fila pode atualizar a própria fila)
    const id = identidadeFila(data)?.id;
    let aviso = "";
    if (barbeiro && id) {
      const { data: gravado, error: erroBarbeiro } = await (supabase as any).from("fila").update({ funcionario_id: barbeiro }).eq("id", id).select("id");
      if (erroBarbeiro || !gravado?.length) aviso = " Não foi possível registrar o barbeiro (rode o SQL da coluna funcionario_id).";
    }
    setBusy(false);
    setNome("");
    setWhats("");
    setServico(A_DEFINIR);
    setBarbeiro("");
    setOk(`${nomeLimpo} entrou na fila.${aviso}`);
    await onAdded();
  }

  return (
    <form onSubmit={adicionar} className="mt-5 rounded-lg bg-card p-5 shadow-glow" aria-label="Adicionar cliente à fila">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Adicionar cliente</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
        <div className="min-w-0">
          <label htmlFor="add-nome" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Nome</label>
          <input id="add-nome" required maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do cliente" className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
        </div>
        <div className="min-w-0">
          <label htmlFor="add-whats" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">WhatsApp</label>
          <input id="add-whats" required inputMode="tel" value={whats} onChange={(e) => setWhats(e.target.value)} placeholder="DDD + número" className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
        </div>
        <div className="min-w-0">
          <label htmlFor="add-servico" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Serviço</label>
          <Select value={servico} onValueChange={setServico} disabled={busy}>
            <SelectTrigger id="add-servico" className="mt-2 h-[38px] bg-background text-sm"><SelectValue /></SelectTrigger>
            <SelectContent className="bg-background">
              <SelectItem value={A_DEFINIR}>{A_DEFINIR}</SelectItem>
              {servicos.map((n, i) => <SelectItem key={`${n}-${i}`} value={n}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
                <div className="min-w-0">
          <label htmlFor="add-barbeiro" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Barbeiro</label>
          <Select value={barbeiro} onValueChange={setBarbeiro} disabled={busy || barbeiros.length === 0}>
            <SelectTrigger id="add-barbeiro" className="mt-2 h-[38px] bg-background text-sm"><SelectValue placeholder={barbeiros.length === 0 ? "Cadastre funcionários" : "Escolha o barbeiro"} /></SelectTrigger>
            <SelectContent className="bg-background">
              {barbeiros.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={busy} className="bg-gradient-brand h-[38px] gap-2 rounded-lg border border-primary/25 px-4 text-sm font-semibold text-primary-foreground shadow-glow sm:col-span-2 lg:col-span-1">
          <UserPlus size={16} aria-hidden="true" />{busy ? "Adicionando…" : "Adicionar à fila"}
        </Button>
      </div>
      {erro && <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p>}
      {ok && <p role="status" className="mt-3 text-sm text-success">{ok}</p>}
    </form>
  );
}
