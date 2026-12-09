import { ArrowUpRight, Nfc } from "lucide-react";
import {
  distribuicaoAvaliacoes,
  formatarMedia,
  mediaAvaliacoes,
  percentualFaixa,
  totalAvaliacoes,
} from "@/lib/avaliacoes";

export function GoogleRatingCard() {
  const media = mediaAvaliacoes(distribuicaoAvaliacoes);
  const total = totalAvaliacoes(distribuicaoAvaliacoes);

  return (
    <a
      href="https://business.google.com"
      target="_blank"
      rel="noreferrer"
      className="glass-strong relative z-10 block overflow-hidden rounded-2xl border border-border shadow-soft transition hover:border-foreground/20 active:scale-[0.99]"
      aria-label={`Google Meu Negócio: ${formatarMedia(media)} de 5 estrelas em ${total} avaliações`}
    >
      <div className="p-4">
        <div className="flex items-center gap-2">
          <p className="min-w-0 truncate text-[11px] font-medium text-muted-foreground">
            Google Meu Negócio
          </p>
          <ArrowUpRight size={14} className="ml-auto shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>

        <div className="mt-5 flex items-start gap-5">
          <div className="shrink-0">
            <p className="text-4xl font-medium leading-none tracking-tight text-foreground">
              {formatarMedia(media)}
            </p>
            <p className="mt-2 whitespace-nowrap text-[10px] text-muted-foreground">
              {total} avaliações
            </p>
          </div>

          <ul className="min-w-0 flex-1 space-y-1.5" aria-label="Avaliações por quantidade de estrelas">
            {distribuicaoAvaliacoes.map((faixa) => (
              <li key={faixa.estrelas} className="flex items-center gap-2">
                <span className="w-2 shrink-0 text-[9px] tabular-nums text-muted-foreground">
                  {faixa.estrelas}
                  <span className="sr-only"> estrelas</span>
                </span>
                <span className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-rating-track">
                  <span
                    className="block h-full rounded-full bg-muted-foreground/65"
                    style={{ width: `${percentualFaixa(faixa.quantidade, total)}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border bg-secondary/35 px-4 py-3">
        <Nfc size={16} className="shrink-0 text-star" aria-hidden="true" />
        <span className="text-xs font-medium text-foreground">Aproxime e avalie</span>
        <ArrowUpRight size={14} className="ml-auto shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>
    </a>
  );
}
