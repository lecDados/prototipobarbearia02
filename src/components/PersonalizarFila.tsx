import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PersonalizarForm } from "@/components/PersonalizarForm";
import type { Personalizacao } from "@/lib/personalizacao";

export function PersonalizarFila({ valor, onSaved }: { valor: Personalizacao; onSaved: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [salvo, setSalvo] = useState(false);

  return <>
    <Button variant="outline" onClick={() => { setSalvo(false); setAberto(true); }}><SlidersHorizontal size={16} /> Personalizar</Button>
    {salvo && <span role="status" className="text-sm text-success">Alterações salvas no painel do cliente.</span>}
    <Dialog open={aberto} onOpenChange={(open) => { if (!busy) setAberto(open); }}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Personalizar</DialogTitle><DialogDescription>Planos mensais e promoções</DialogDescription></DialogHeader>
        <PersonalizarForm valor={valor} onBusyChange={setBusy} onSaved={() => { onSaved(); setSalvo(true); setAberto(false); }} />
      </DialogContent>
    </Dialog>
  </>;
}
