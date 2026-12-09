import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { personalizacaoPadrao, type Personalizacao } from "@/lib/personalizacao";

// Nome do combo como aparece na fila (e para o barbeiro), por exemplo "Combo Corte + Barba".
export const rotuloCombo = (nome: string) => `Combo ${nome}`;

const brl = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number.isInteger(valor) ? 0 : 2 });

// Faixa horizontal de cards quadrados. Ao tocar, o card se expande e mostra a descrição inteira.
export function CombosCard({
  conteudo = personalizacaoPadrao,
  selecionado = "",
  onEscolher,
}: {
  conteudo?: Personalizacao;
  selecionado?: string;
  onEscolher?: ((rotulo: string) => void) | undefined;
}) {
  const [aberto, setAberto] = useState<number | null>(null);
  if (conteudo.combos.length === 0) return null;

  return (
    <section aria-labelledby="combos-titulo" className="mt-4">
      <div className="rounded-2xl bg-card p-4 shadow-soft sm:p-5">
        <h2 id="combos-titulo" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Combos
        </h2>
        <div className="-mx-1 mt-4 flex snap-x items-start gap-3 overflow-x-auto px-1 pb-2">
          {conteudo.combos.map((combo, i) => {
            const expandido = aberto === i;
            const rotulo = rotuloCombo(combo.nome);
            const escolhido = selecionado === rotulo;
            return (
              <article
                key={`${combo.nome}-${i}`}
                className={`flex shrink-0 snap-start flex-col rounded-xl border bg-background transition-[width] duration-200 motion-reduce:transition-none ${expandido ? "w-64" : "size-40"} ${escolhido ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
              >
                <button
                  type="button"
                  aria-expanded={expandido}
                  onClick={() => setAberto(expandido ? null : i)}
                  className={`flex w-full flex-col p-3 text-left ${expandido ? "" : "h-full"}`}
                >
                  <span className="break-words text-sm font-semibold leading-tight">{combo.nome}</span>
                  <span className="mt-1 text-xl font-semibold tabular-nums">{brl(combo.preco)}</span>
                  <span className={`mt-2 break-words text-xs text-muted-foreground ${expandido ? "whitespace-pre-wrap" : "line-clamp-3"}`}>{combo.descricao}</span>
                </button>
                {expandido && onEscolher && (
                  <div className="px-3 pb-3">
                    <Button type="button" size="sm" className="w-full gap-2" onClick={() => onEscolher(rotulo)}>
                      {escolhido ? <><Check size={14} aria-hidden="true" />Combo escolhido</> : "Escolher este combo"}
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
