import { useEffect, useState } from "react";
import { Check, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lerPreco } from "@/lib/estoque-regras";

export type PlanoCartao = { nome: string; preco: number; beneficios: string[] };

// Quando presente, o card vira um editor: cada texto é um campo que se edita ali mesmo.
export type EdicaoPlano = {
  onChange: (plano: PlanoCartao) => void;
  selo?: { valor: string; onChange: (selo: string) => void };
  onRemover?: () => void;
};

export const MAX_BENEFICIOS = 10;

const precoCurto = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

const campoCabecalho =
  "w-full min-w-0 rounded-md bg-transparent px-2 py-1 text-center outline-none transition placeholder:text-primary-foreground/50 hover:bg-black/5 focus:bg-black/10 focus:ring-2 focus:ring-primary-foreground/30";
const campoCorpo =
  "min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-left outline-none transition placeholder:text-muted-foreground hover:bg-foreground/5 focus:bg-foreground/10 focus:ring-2 focus:ring-primary/40";

export function CampoPreco({ valor, onChange, className = "text-xl font-bold" }: { valor: number; onChange: (n: number) => void; className?: string }) {
  const formatar = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));
  const [texto, setTexto] = useState(() => formatar(valor));
  useEffect(() => {
    if (lerPreco(texto) !== valor) setTexto(formatar(valor));
  }, [valor]); // eslint-disable-line react-hooks/exhaustive-deps
  const invalido = texto.trim() !== "" && lerPreco(texto) === null;

  return (
    <input
      inputMode="decimal"
      aria-label="Preço mensal"
      title="Preço mensal"
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        const n = lerPreco(e.target.value);
        if (n !== null) onChange(n);
      }}
      onBlur={() => setTexto(formatar(valor))}
      style={{ width: `${Math.max(2, texto.length) + 0.5}ch` }}
      className={`max-w-[6rem] rounded bg-transparent text-center leading-none outline-none hover:bg-foreground/5 focus:bg-foreground/10 focus:ring-2 focus:ring-primary/40 ${className} ${invalido ? "ring-2 ring-destructive" : ""}`}
    />
  );
}

// Card de plano mensal. O mesmo componente aparece em Personalizar (editável) e na fila do cliente,
// então o que o barbeiro vê ao editar é exatamente o que o cliente vê.
export function CartaoPlano({
  plano,
  selo = "",
  edicao,
  onAssinar,
  rotuloBotao = "Assinar",
}: {
  plano: PlanoCartao;
  selo?: string;
  edicao?: EdicaoPlano;
  onAssinar?: () => void;
  rotuloBotao?: string;
}) {
  const editando = !!edicao;
  const seloVisivel = editando ? edicao?.selo?.valor ?? "" : selo;
  const destaque = seloVisivel.trim() !== "";
  const mudar = (parcial: Partial<PlanoCartao>) => edicao?.onChange({ ...plano, ...parcial });
  const mudarBeneficio = (i: number, texto: string) =>
    mudar({ beneficios: plano.beneficios.map((b, j) => (j === i ? texto : b)) });

  return (
    <article className={`relative mx-auto flex w-full max-w-[17.5rem] flex-col ${destaque ? "drop-shadow-[0_16px_30px_rgba(0,0,0,0.35)]" : "drop-shadow-[0_10px_22px_rgba(0,0,0,0.25)]"}`}>
      {/* bolha do preço, metade para fora do cabeçalho */}
      <div className="absolute left-1/2 top-0 z-20 flex size-[4.75rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-card text-foreground ring-1 ring-border">
        <span className="text-[10px] font-medium leading-none text-muted-foreground">R$</span>
        {editando ? (
          <CampoPreco valor={plano.preco} onChange={(preco) => mudar({ preco })} />
        ) : (
          <span className={`font-bold leading-tight tabular-nums ${precoCurto(plano.preco).length > 6 ? "text-base" : "text-xl"}`}>
            {precoCurto(plano.preco)}
          </span>
        )}
        <span className="text-[10px] leading-none text-muted-foreground">/mês</span>
      </div>

      {/* cabeçalho com a ponta para baixo */}
      <header
        className="bg-gradient-brand relative z-10 rounded-t-2xl px-4 pb-12 pt-14 text-center text-primary-foreground"
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 88%, 50% 100%, 0 88%)" }}
      >
        {editando ? (
          <input
            aria-label="Nome do plano"
            title="Nome do plano"
            maxLength={60}
            placeholder="Nome do plano"
            value={plano.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            className={`${campoCabecalho} text-base font-extrabold uppercase tracking-[0.18em]`}
          />
        ) : (
          <h3 className="break-words text-base font-extrabold uppercase tracking-[0.18em]">{plano.nome}</h3>
        )}

        {editando && edicao?.selo ? (
          <input
            aria-label="Selo do plano"
            title="Selo do plano (opcional)"
            maxLength={40}
            placeholder="Selo (opcional)"
            value={edicao.selo.valor}
            onChange={(e) => edicao.selo?.onChange(e.target.value)}
            className="mt-2 w-full rounded-full border border-dashed border-primary-foreground/40 bg-card/60 px-3 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary-foreground/30"
          />
        ) : seloVisivel.trim() ? (
          <span className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-card/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground">
            <Sparkles size={12} aria-hidden="true" />
            <span className="min-w-0 break-words">{seloVisivel}</span>
          </span>
        ) : null}

        {edicao?.onRemover && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={edicao.onRemover}
            aria-label="Remover plano"
            title="Remover este plano"
            className="absolute right-2 top-2 size-8 rounded-full bg-card/70 text-foreground hover:bg-card hover:text-destructive"
          >
            <Trash2 size={14} aria-hidden="true" />
          </Button>
        )}
      </header>

      {/* corpo com a lista de benefícios */}
      <div className="relative z-0 mx-3 -mt-6 rounded-b-2xl bg-card pb-9 pt-9">
        <ul className="text-sm">
          {plano.beneficios.map((beneficio, i) => (
            <li key={i} className="group flex items-center gap-2 px-4 py-2 odd:bg-secondary/40">
              <Check size={14} className="shrink-0 text-primary" aria-hidden="true" />
              {editando ? (
                <>
                  <input
                    aria-label={`Benefício ${i + 1}`}
                    title="Benefício"
                    maxLength={120}
                    placeholder="Descreva o benefício"
                    value={beneficio}
                    onChange={(e) => mudarBeneficio(i, e.target.value)}
                    className={campoCorpo}
                  />
                  {plano.beneficios.length > 1 && (
                    <button
                      type="button"
                      onClick={() => mudar({ beneficios: plano.beneficios.filter((_, j) => j !== i) })}
                      aria-label={`Remover benefício ${i + 1}`}
                      className="shrink-0 rounded-full p-1 text-muted-foreground opacity-60 transition hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : (
                <span className="min-w-0 break-words">{beneficio}</span>
              )}
            </li>
          ))}
          {editando && plano.beneficios.length < MAX_BENEFICIOS && (
            <li className="px-4 py-2">
              <button
                type="button"
                onClick={() => mudar({ beneficios: [...plano.beneficios, ""] })}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Plus size={13} aria-hidden="true" />Adicionar benefício
              </button>
            </li>
          )}
        </ul>
      </div>

      {/* botão sobre a borda inferior */}
      <div className="relative z-10 -mt-5 flex justify-center">
        <Button
          type="button"
          onClick={onAssinar}
          disabled={editando}
          aria-hidden={editando || undefined}
          tabIndex={editando ? -1 : undefined}
          className="bg-gradient-brand h-10 rounded-full px-9 text-sm font-bold uppercase tracking-wider text-primary-foreground shadow-glow hover:opacity-95 disabled:opacity-100"
        >
          {rotuloBotao}
        </Button>
      </div>
    </article>
  );
}
