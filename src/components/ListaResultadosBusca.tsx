import { ArrowUpRight, Boxes, CircleDollarSign, Crown, ListOrdered, Megaphone, Package, Scissors, UserCheck, Users, CornerDownRight, type LucideIcon } from "lucide-react";
import type { GrupoBusca, ItemBusca, TipoBusca } from "@/lib/busca";

const ICONES: Record<TipoBusca, LucideIcon> = {
  pagina: CornerDownRight,
  produto: Boxes,
  servico: Scissors,
  funcionario: Users,
  conta: CircleDollarSign,
  plano: Crown,
  combo: Package,
  anuncio: Megaphone,
  assinante: UserCheck,
  cliente: ListOrdered,
};

// Lista de resultados (só aparência): agrupada, com o item ativo destacado.
export function ListaResultados({
  grupos,
  ativo,
  carregando,
  consulta,
  onEscolher,
  onPassar,
}: {
  grupos: GrupoBusca[];
  ativo: number;
  carregando: boolean;
  consulta: string;
  onEscolher: (item: ItemBusca) => void;
  onPassar: (posicao: number) => void;
}) {
  let posicao = -1;
  return (
    <div id="busca-lista" role="listbox" aria-label="Resultados da busca" className="desktop-search-resultados">
      {grupos.map((grupo) => (
        <div key={grupo.tipo} role="group" aria-label={grupo.rotulo}>
          <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{grupo.rotulo}</p>
          {grupo.itens.map((item) => {
            posicao += 1;
            const minha = posicao;
            const Icone = ICONES[item.tipo];
            return (
              <button
                key={item.id}
                id={`busca-opcao-${minha}`}
                type="button"
                role="option"
                aria-selected={minha === ativo}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => onPassar(minha)}
                onClick={() => onEscolher(item)}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left transition ${minha === ativo ? "bg-foreground/10" : ""}`}
              >
                <Icone size={16} strokeWidth={1.5} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{item.titulo}</p>
                  {item.detalhe && <p className="truncate text-xs text-muted-foreground">{item.detalhe}</p>}
                </div>
                <ArrowUpRight size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ))}
      {grupos.length === 0 && (
        <p className="px-4 py-4 text-sm text-muted-foreground">
          {carregando ? "Carregando…" : `Nada encontrado para “${consulta.trim()}”.`}
        </p>
      )}
      {carregando && grupos.length > 0 && <p className="px-4 pt-2 text-xs text-muted-foreground">Carregando mais resultados…</p>}
    </div>
  );
}
