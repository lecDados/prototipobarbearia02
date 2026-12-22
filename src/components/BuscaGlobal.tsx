import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useIndiceBusca } from "@/hooks/use-busca";
import { ListaResultados } from "@/components/ListaResultadosBusca";
import { PAGINAS_BUSCA, buscar, type ItemBusca } from "@/lib/busca";

// Campo de busca da barra superior: encontra produtos, serviços, funcionários, contas, planos, combos,
// assinantes e clientes da fila, e abre direto a tela de cada um. Atalhos: Ctrl/Cmd+K ou "/".
export function BuscaGlobal() {
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState("");
  const [aberto, setAberto] = useState(false);
  const [carregar, setCarregar] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const indice = useIndiceBusca(carregar);

  const grupos = useMemo(() => buscar([...PAGINAS_BUSCA, ...(indice.data ?? [])], consulta), [indice.data, consulta]);
  const lista = useMemo(() => grupos.flatMap((g) => g.itens), [grupos]);
  const esperando = carregar && indice.isFetching && !indice.data;

  useEffect(() => setAtivo(0), [consulta]);
  useEffect(() => {
    if (aberto) document.getElementById(`busca-opcao-${ativo}`)?.scrollIntoView({ block: "nearest" });
  }, [ativo, aberto]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent | globalThis.KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      const digitando = !!alvo && (/^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName) || alvo.isContentEditable);
      if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !digitando)) {
        e.preventDefault();
        campo.current?.focus();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const abrir = () => {
    setAberto(true);
    setCarregar(true);
    // dados com mais de 15 s são atualizados ao voltar para a busca
    if (indice.data && Date.now() - indice.dataUpdatedAt > 15_000) void indice.refetch();
  };

  const ir = (item: ItemBusca) => {
    setAberto(false);
    setConsulta("");
    campo.current?.blur();
    void navigate({ to: item.rota });
  };

  const aoTeclar = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) return abrir();
      if (lista.length > 0) setAtivo((a) => (e.key === "ArrowDown" ? (a + 1) % lista.length : (a - 1 + lista.length) % lista.length));
    } else if (e.key === "Enter") {
      if (aberto && lista[ativo]) {
        e.preventDefault();
        ir(lista[ativo]);
      }
    } else if (e.key === "Escape") {
      setAberto(false);
      campo.current?.blur();
    }
  };

  return (
    <div ref={caixa} className="desktop-search">
      <Search size={17} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
      <input
        ref={campo}
        value={consulta}
        onChange={(e) => {
          setConsulta(e.target.value);
          if (!aberto) abrir();
        }}
        onFocus={abrir}
        onKeyDown={aoTeclar}
        role="combobox"
        aria-label="Buscar no painel"
        aria-expanded={aberto}
        aria-controls="busca-lista"
        aria-autocomplete="list"
        aria-activedescendant={aberto && lista[ativo] ? `busca-opcao-${ativo}` : undefined}
        placeholder="Buscar produtos, serviços, contas…"
        autoComplete="off"
        spellCheck={false}
        maxLength={60}
      />
      {aberto && <ListaResultados grupos={grupos} ativo={ativo} carregando={esperando} consulta={consulta} onEscolher={ir} onPassar={setAtivo} />}
    </div>
  );
}
