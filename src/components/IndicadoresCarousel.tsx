import { useEffect, useState } from "react";
import { Boxes, CircleDollarSign, PackageSearch, WalletCards } from "lucide-react";
import wakoImg from "@/assets/wako-acenando.jfif";
import { useDashboard } from "@/hooks/use-dashboard";
import { formatBRL } from "@/lib/financeiro";
import { useFinanceiro } from "@/hooks/use-financeiro";
import "./IndicadoresWako.css";

export function IndicadoresCarousel() {
  const [atual, setAtual] = useState(0);
  const [paused, setPaused] = useState(false);
  const { saldo, entradas, saidas } = useFinanceiro();
  const resumo = useDashboard();
  const indicadores = [
    { label: "Entradas registradas", value: formatBRL(entradas), detail: "Lançamentos da carteira", Icon: CircleDollarSign, accent: "text-highlight" },
    { label: "Saídas registradas", value: formatBRL(saidas), detail: "Despesas da carteira", Icon: PackageSearch, accent: "text-chart-1" },
    { label: "Agendamentos", value: String(resumo.agenda.length), detail: `${resumo.agendamentosHoje} horários hoje`, Icon: Boxes, accent: "text-success" },
    { label: "Saldo da carteira", value: formatBRL(saldo), detail: "Lançamentos registrados", Icon: WalletCards, accent: "text-surface-dark-foreground" },
  ];

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAtual((i) => (i + 1) % 4), 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const { label, value, detail, Icon, accent } = indicadores[atual] ?? indicadores[0]!;

  return (
    <section
      aria-label="Indicadores da barbearia"
      className="wako-card min-w-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    >
      <div className="wako-card__head">
        <div className="wako-card__avatar">
          <img src={wakoImg} alt="" draggable={false} />
        </div>
        <p className="wako-card__name">Wako</p>
      </div>

      <div key={label} className="wako-card__body" aria-live="polite">
        <p className="wako-card__label">
          <Icon size={14} className={`shrink-0 ${accent}`} aria-hidden="true" />
          {label}
        </p>
        <strong className="wako-card__value">{value}</strong>
        <p className="wako-card__detail">{detail}</p>
      </div>

      <div className="wako-card__dots">
        {indicadores.map((item, i) => (
          <button
            key={item.label}
            type="button"
            className="wako-card__dot"
            aria-label={item.label}
            aria-current={i === atual}
            onClick={() => setAtual(i)}
          />
        ))}
      </div>
    </section>
  );
}
