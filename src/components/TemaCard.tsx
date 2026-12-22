import { useEffect, useState } from "react";
import { Check, Crown, Lock } from "lucide-react";
import { Panel } from "@/components/AppShell";
import { TEMAS, TEMA_PADRAO, aplicarTema, lerTema, salvarTema, type Tema, type TemaId } from "@/lib/temas";

// Mini página que simula o tema: as cores vêm do data-tema aplicado só nesta caixa.
function MiniPagina({ tema }: { tema: Tema }) {
  return (
    <div
      data-tema={tema.id}
      aria-hidden="true"
      className="pointer-events-none flex h-28 overflow-hidden rounded-lg border border-border bg-background text-foreground"
    >
      <div className="w-1/4 space-y-1.5 border-r border-sidebar-border bg-sidebar p-2">
        <span className="block h-2 w-3/4 rounded-full bg-sidebar-primary" />
        <span className="block h-1.5 w-full rounded-full bg-sidebar-accent" />
        <span className="block h-1.5 w-full rounded-full bg-sidebar-accent" />
      </div>
      <div className="flex-1 space-y-2 p-2">
        <span className="block h-2 w-1/3 rounded-full bg-foreground/70" />
        <div className="grid grid-cols-2 gap-1.5">
          <span className="block h-8 rounded-md border border-border bg-card" />
          <span className="block h-8 rounded-md border border-border bg-card" />
        </div>
        <span className="block h-4 w-1/3 rounded-md bg-primary" />
      </div>
    </div>
  );
}

// Card "Tema" da página Personalizar: só o Escuro é liberado; os demais são prévia bloqueada (Pro).
export function TemaCard() {
  const [atual, setAtual] = useState<TemaId>(TEMA_PADRAO);
  const [aviso, setAviso] = useState("");

  // Lê a escolha salva só depois de montar, para não divergir do HTML do servidor.
  useEffect(() => {
    setAtual(lerTema());
  }, []);

  function escolher(tema: Tema) {
    if (!tema.liberado) {
      setAviso(`O tema ${tema.nome} é exclusivo do plano Pro. Assine e mude para o plano Pro para usá-lo.`);
      return;
    }
    setAviso("");
    setAtual(tema.id);
    salvarTema(tema.id);
    aplicarTema(tema.id);
  }

  return (
    <Panel eyebrow="Aparência" title="Tema do sistema" className="mt-5">
      <p className="-mt-2 text-sm text-muted-foreground">Escolha as cores do sistema. A escolha fica salva neste aparelho.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TEMAS.map((tema) =>
          tema.liberado ? (
            <button
              key={tema.id}
              type="button"
              aria-pressed={atual === tema.id}
              onClick={() => escolher(tema)}
              className={`rounded-lg border bg-card p-2 text-left transition-colors hover:bg-accent/10 ${atual === tema.id ? "border-primary ring-1 ring-primary" : "border-border"}`}
            >
              <MiniPagina tema={tema} />
              <div className="mt-2 flex items-center gap-2 text-sm font-medium">
                <span>{tema.nome}</span>
                {atual === tema.id && (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-success">
                    <Check size={12} aria-hidden="true" /> Em uso
                  </span>
                )}
              </div>
            </button>
          ) : (
            // Visual dos cards Pro: fundo pro, prévia borrada, cadeado e selo.
            <button
              key={tema.id}
              type="button"
              aria-label={`${tema.nome}, exclusivo do plano Pro`}
              onClick={() => escolher(tema)}
              className="rounded-lg border border-pro-border bg-pro/70 p-2 text-left text-pro-foreground transition-colors hover:bg-pro/80"
            >
              <div className="relative">
                <div className="select-none blur-[4px]">
                  <MiniPagina tema={tema} />
                </div>
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-pro/40">
                  <Lock size={20} aria-hidden="true" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm font-medium">
                <span>{tema.nome}</span>
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-pro-foreground/15 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">
                  <Crown size={10} aria-hidden="true" /> Pro
                </span>
              </div>
            </button>
          ),
        )}
      </div>
      {aviso && <p role="status" className="mt-4 text-sm text-muted-foreground">{aviso}</p>}
    </Panel>
  );
}
