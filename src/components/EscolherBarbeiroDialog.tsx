import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const SERVICO_A_DEFINIR = "Serviço a definir";
export const servicoIndefinido = (s: string | null | undefined) =>
  !s || s.trim() === "" || s.trim().toLowerCase() === SERVICO_A_DEFINIR.toLowerCase();

type Barbeiro = { id: string; name: string };

// Pergunta quem vai atender (e o serviço real, quando o cliente entrou com "Serviço a definir").
export function EscolherBarbeiroDialog({
  aberto,
  modo,
  nomeCliente,
  barbeiros,
  servicos,
  servicoAtual,
  barbeiroAtual,
  ocupado,
  onCancelar,
  onConfirmar,
}: {
  aberto: boolean;
  modo: "atender" | "concluir";
  nomeCliente: string;
  barbeiros: Barbeiro[];
  servicos: string[];
  servicoAtual: string | null;
  barbeiroAtual: string | null;
  ocupado: boolean;
  onCancelar: () => void;
  onConfirmar: (dados: { funcionarioId?: string; servico?: string }) => void;
}) {
  const [barbeiro, setBarbeiro] = useState("");
  const [servico, setServico] = useState("");
  const precisaServico = servicoIndefinido(servicoAtual);

  useEffect(() => {
    if (!aberto) return;
    setBarbeiro(barbeiroAtual ?? (barbeiros.length === 1 ? (barbeiros[0]?.id ?? "") : ""));
    setServico("");
  }, [aberto, barbeiroAtual, barbeiros]);

  const opcoes = servicos.filter((s) => !servicoIndefinido(s));
  const valido = (barbeiros.length === 0 || barbeiro !== "") && (!precisaServico || servico !== "");

  return (
    <Dialog open={aberto} onOpenChange={(open) => { if (!open && !ocupado) onCancelar(); }}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-lg">
        <DialogHeader>
          <DialogTitle>{modo === "atender" ? "Quem vai atender?" : "Concluir atendimento"}</DialogTitle>
          <DialogDescription>
            {nomeCliente}
            {precisaServico ? " entrou sem serviço definido. Escolha o serviço realizado" : ""}
            {precisaServico && barbeiros.length > 0 ? " e o barbeiro." : barbeiros.length > 0 ? " — escolha o barbeiro." : "."}
          </DialogDescription>
        </DialogHeader>

        {barbeiros.length > 0 && (
          <div>
            <label htmlFor="escolher-barbeiro" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Barbeiro</label>
            <Select value={barbeiro} onValueChange={setBarbeiro} disabled={ocupado}>
              <SelectTrigger id="escolher-barbeiro" className="mt-2 h-[38px] bg-background text-sm"><SelectValue placeholder="Escolha o barbeiro" /></SelectTrigger>
              <SelectContent className="bg-background">
                {barbeiros.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {precisaServico && (
          <div>
            <label htmlFor="escolher-servico" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Serviço realizado</label>
            <Select value={servico} onValueChange={setServico} disabled={ocupado}>
              <SelectTrigger id="escolher-servico" className="mt-2 h-[38px] bg-background text-sm"><SelectValue placeholder="Escolha o serviço" /></SelectTrigger>
              <SelectContent className="bg-background">
                {opcoes.map((s, i) => <SelectItem key={`${s}-${i}`} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={ocupado} onClick={onCancelar}>Cancelar</Button>
          <Button
            disabled={ocupado || !valido}
            onClick={() => onConfirmar({ ...(barbeiro ? { funcionarioId: barbeiro } : {}), ...(precisaServico ? { servico } : {}) })}
            className="bg-gradient-brand text-primary-foreground"
          >
            {ocupado ? "Salvando…" : modo === "atender" ? "Atender" : "Concluir"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
