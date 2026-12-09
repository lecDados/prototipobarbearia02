import { periodos, type Periodo } from "@/lib/periodos";

export function FiltroPeriodo({
  valor,
  onChange,
  className = "",
}: {
  valor: Periodo;
  onChange: (p: Periodo) => void;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label="Período" className={`grid grid-cols-4 gap-1 rounded-full bg-secondary p-1 ${className}`}>
      {periodos.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          aria-selected={valor === p.id}
          onClick={() => onChange(p.id)}
          className={`h-8 rounded-full text-xs font-medium transition ${
            valor === p.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {p.rotulo}
        </button>
      ))}
    </div>
  );
}
