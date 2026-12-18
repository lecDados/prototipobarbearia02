import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL } from "@/lib/financeiro";
import { lerValor, numero } from "@/lib/contas";

type ServicoCatalogo = { id: string; name: string; price: number | string };

const campo =
  "h-10 w-full rounded-xl bg-secondary px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40";

// Dois botões do balanço: "Descontos" (valor manual) e "Add serviços" (cards do catálogo com + e −).
export function AcoesBalanco({
  pct,
  ocupado,
  onDesconto,
  onServicos,
}: {
  pct: number;
  ocupado: boolean;
  onDesconto: (valor: number, motivo: string) => void;
  onServicos: (valor: number, descricao: string) => void;
}) {
  const [painel, setPainel] = useState<"descontos" | "servicos" | null>(null);
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");
  const [qtd, setQtd] = useState<Record<string, number>>({});

  const catalogo = useQuery({
    queryKey: ["servicos-catalogo-balanco"],
    enabled: painel === "servicos",
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("servicos").select("id, name, price").order("name");
      if (error) throw new Error("Não foi possível carregar os serviços.");
      return (data ?? []) as ServicoCatalogo[];
    },
  });
  const servicos = catalogo.data ?? [];
  const escolhidos = servicos.filter((s) => (qtd[s.id] ?? 0) > 0);
  const total = escolhidos.reduce((soma, s) => soma + (qtd[s.id] ?? 0) * numero(s.price), 0);
  const quantidade = escolhidos.reduce((soma, s) => soma + (qtd[s.id] ?? 0), 0);
  const comissao = Math.round(total * pct) / 100;

  const fechar = () => {
    setPainel(null);
    setValor("");
    setMotivo("");
    setQtd({});
  };
  const mudar = (id: string, delta: number) =>
    setQtd((atual) => ({ ...atual, [id]: Math.max(0, Math.min(99, (atual[id] ?? 0) + delta)) }));

  const enviarDesconto = (e: FormEvent) => {
    e.preventDefault();
    const v = lerValor(valor);
    if (v <= 0 || ocupado) return;
    onDesconto(v, motivo.trim() || "Desconto");
    fechar();
  };

  const enviarServicos = () => {
    if (total <= 0 || ocupado) return;
    const texto = escolhidos.map((s) => `${qtd[s.id]}× ${s.name}`).join(", ");
    onServicos(Math.round(total * 100) / 100, texto.length > 60 ? `${texto.slice(0, 57)}…` : texto);
    fechar();
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
        <Button
          variant="ghost"
          type="button"
          onClick={() => setPainel("descontos")}
          className="h-10 rounded-full bg-secondary text-xs font-semibold transition hover:bg-muted"
        >
          <Minus size={14} aria-hidden="true" /> Descontos
        </Button>
        <Button
          variant="ghost"
          type="button"
          onClick={() => setPainel("servicos")}
          className="h-10 rounded-full bg-secondary text-xs font-semibold text-primary transition hover:bg-muted"
        >
          <Plus size={14} aria-hidden="true" /> Add serviços
        </Button>
      </div>

      <Dialog open={painel === "descontos"} onOpenChange={(aberto) => { if (!aberto) fechar(); }}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-sm rounded-lg">
          <DialogHeader>
            <DialogTitle>Descontos</DialogTitle>
            <DialogDescription>Marmita, vale e valores pegos antes do pagamento. Diminui o saldo do barbeiro.</DialogDescription>
          </DialogHeader>
          <form onSubmit={enviarDesconto} className="space-y-3">
            <input
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              placeholder="Valor (ex.: 15,00)"
              aria-label="Valor do desconto"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className={campo}
            />
            <input
              maxLength={60}
              placeholder="Motivo (ex.: marmita)"
              aria-label="Motivo do desconto"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className={campo}
            />
            <Button
              type="submit"
              disabled={ocupado || lerValor(valor) <= 0}
              className="h-10 w-full rounded-full bg-gradient-brand text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              Adicionar desconto
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={painel === "servicos"} onOpenChange={(aberto) => { if (!aberto) fechar(); }}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Add serviços</DialogTitle>
            <DialogDescription>Serviços que não foram registrados na hora. Entram no faturamento e seguem a porcentagem do barbeiro.</DialogDescription>
          </DialogHeader>

          {catalogo.isPending && <p className="py-6 text-center text-sm text-muted-foreground">Carregando serviços…</p>}
          {catalogo.isError && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">Não foi possível carregar os serviços.</p>}
          {catalogo.isSuccess && servicos.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Cadastre serviços no Catálogo para usá-los aqui.</p>
          )}

          <ul className="grid max-h-[50dvh] grid-cols-2 gap-2 overflow-y-auto pr-1" aria-label="Serviços do catálogo">
            {servicos.map((s) => {
              const q = qtd[s.id] ?? 0;
              return (
                <li
                  key={s.id}
                  className={`flex flex-col justify-between gap-2 rounded-2xl bg-secondary p-3 ${q > 0 ? "ring-1 ring-primary/60" : ""}`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="text-xs font-semibold text-primary">{formatBRL(numero(s.price))}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      type="button"
                      aria-label={`Diminuir ${s.name}`}
                      disabled={q === 0}
                      onClick={() => mudar(s.id, -1)}
                      className="h-8 w-8 rounded-full bg-background/60 p-0 disabled:opacity-40"
                    >
                      <Minus size={14} aria-hidden="true" />
                    </Button>
                    <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{q}</span>
                    <Button
                      variant="ghost"
                      type="button"
                      aria-label={`Aumentar ${s.name}`}
                      onClick={() => mudar(s.id, 1)}
                      className="h-8 w-8 rounded-full bg-background/60 p-0"
                    >
                      <Plus size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{quantidade} serviço{quantidade === 1 ? "" : "s"}</span>
              <strong className="text-base">{formatBRL(total)}</strong>
            </div>
            <p className="text-xs text-muted-foreground">Comissão do barbeiro sobre isso ({pct}%): {formatBRL(comissao)}</p>
            <Button
              type="button"
              onClick={enviarServicos}
              disabled={ocupado || total <= 0}
              className="h-10 w-full rounded-full bg-gradient-brand text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              Adicionar ao balanço
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
