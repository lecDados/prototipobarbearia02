import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ChevronDown, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { FiltroPeriodo } from "@/components/FiltroPeriodo";
import { formatBRL } from "@/lib/financeiro";
import {
  balancoComAtendimentos,
  limitesSaoPaulo,
  type AtendimentoFuncionario,
  dataCurta,
  lerPorcentagem,
  lerValor,
  numero,
  type Funcionario,
  type LancFuncionario,
  type Pagamento,
  type TipoLancFuncionario,
} from "@/lib/contas";
import { intervaloDoPeriodo, legendaPeriodo, type Periodo } from "@/lib/periodos";

const campo =
  "h-10 w-full rounded-xl bg-secondary px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40";

export function BalancoFuncionario({
  funcionario,
  lancamentos,
  pagamentos,
  hoje,
  ocupado,
  erro,
  onAdicionar,
  onExcluir,
  onUsarValor,
}: {
  funcionario: Funcionario;
  lancamentos: LancFuncionario[];
  pagamentos: Pagamento[];
  hoje: string;
  ocupado: boolean;
  erro: string | null;
  onAdicionar: (l: { tipo: TipoLancFuncionario; valor: number; descricao: string }) => void;
  onExcluir: (l: LancFuncionario) => void;
  onUsarValor: (valor: number) => void;
}) {
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const [tipo, setTipo] = useState<TipoLancFuncionario>("vale");
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [ajusteAberto, setAjusteAberto] = useState(false);

  const pct = lerPorcentagem(funcionario.comissao_pct);
  const intervalo = intervaloDoPeriodo(periodo, hoje);
  const { de, ate } = limitesSaoPaulo(intervalo);

  const consulta = useQuery({
    queryKey: ["atendimentos-funcionario", funcionario.id, de, ate],
    queryFn: async () => {
      const todos: AtendimentoFuncionario[] = [];
      for (let inicio = 0; ; inicio += 500) {
        const { data, error } = await supabase.from("fila")
          .select("id,nome,servico,valor_atendimento,concluido_em")
          .eq("funcionario_id", funcionario.id).eq("status", "concluido")
          .eq("lancamento_excluido", false)
          .gte("concluido_em", de).lt("concluido_em", ate)
          .order("concluido_em", { ascending: false }).order("id")
          .range(inicio, inicio + 499);
        if (error) throw new Error("Não foi possível carregar os atendimentos.");
        todos.push(...(data ?? []).flatMap((a) => a.concluido_em ? [{ ...a, concluido_em: a.concluido_em }] : []));
        if (!data || data.length < 500) return todos;
      }
    },
  });
  const atendimentos = consulta.data ?? [];
  const carregando = consulta.isPending;
  const erroAtend = consulta.isError ? "Não foi possível carregar os atendimentos." : null;
  const indisponivel = carregando || !!erroAtend || !!erro;

  const b = balancoComAtendimentos(funcionario.id, pct, atendimentos, lancamentos, pagamentos, intervalo);
  const dataHora = (iso: string) =>
    new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const doPeriodo = lancamentos
    .filter((l) => l.funcionario_id === funcionario.id && l.data.slice(0, 10) >= intervalo.inicio && l.data.slice(0, 10) <= intervalo.fim)
    .sort((a, c) => c.data.localeCompare(a.data));

  const enviar = () => {
    const v = lerValor(valor);
    if (v <= 0 || ocupado) return;
    onAdicionar({ tipo, valor: v, descricao: descricao.trim() });
    setValor("");
    setDescricao("");
  };

  return (
    <section className="space-y-3 rounded-[24px] bg-surface-dark p-4" aria-label={`Balanço de ${funcionario.name}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Balanço</p>
        <span className="text-xs text-muted-foreground">{legendaPeriodo(periodo, hoje)}</span>
      </div>
      <FiltroPeriodo valor={periodo} onChange={setPeriodo} />

      {erro && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {erro}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Faturou</dt>
          <dd className="mt-1 text-base font-semibold">{indisponivel ? "—" : formatBRL(b.faturou)}</dd>
        </div>
        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Comissão ({pct}%)</dt>
          <dd className="mt-1 text-base font-semibold text-primary">{indisponivel ? "—" : formatBRL(b.comissao)}</dd>
        </div>
        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Vales</dt>
          <dd className="mt-1 text-base font-semibold">−{formatBRL(b.vales)}</dd>
        </div>
        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Já pago</dt>
          <dd className="mt-1 text-base font-semibold">−{formatBRL(b.recebido)}</dd>
        </div>
        <div className="col-span-2 rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">{b.aPagar >= 0 ? "A pagar" : "Ele deve"}</dt>
          <dd className={`mt-1 text-base font-semibold ${b.aPagar >= 0 ? "text-success" : "text-destructive"}`}>
            {indisponivel ? "—" : formatBRL(Math.abs(b.aPagar))}
          </dd>
        </div>
      </dl>

      <Button variant="ghost"
        type="button"
        disabled={indisponivel || b.aPagar <= 0}
        onClick={() => onUsarValor(b.aPagar)}
        className="h-9 w-full rounded-full bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/40 transition hover:bg-primary/25 disabled:opacity-40"
      >
        Usar {formatBRL(Math.max(0, b.aPagar))} no pagamento
      </Button>

      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex items-center justify-between text-xs">
          <p className="text-sm font-semibold">Serviços atendidos</p>
          <span className="text-muted-foreground">{carregando ? "Carregando…" : `${b.atendimentos} atendimento${b.atendimentos === 1 ? "" : "s"}`}</span>
        </div>
        {erroAtend && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{erroAtend}</p>}
        {!carregando && atendimentos.length === 0 && !erroAtend ? (
          <p className="rounded-xl bg-secondary px-3 py-3 text-center text-xs text-muted-foreground">Nenhum atendimento neste período.</p>
        ) : (
          <ul className="max-h-56 space-y-1.5 overflow-y-auto text-xs" aria-label="Serviços atendidos">
            {atendimentos.map((at) => {
              const v = numero(at.valor_atendimento);
              return (
                <li key={at.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 rounded-xl bg-secondary px-3 py-2">
                  <span className="truncate font-medium">{at.nome}</span>
                  <strong className="text-right">{formatBRL(v)}</strong>
                  <span className="truncate text-muted-foreground">{dataHora(at.concluido_em)} · {at.servico || "Serviço"}</span>
                  <span className="text-right text-primary">{formatBRL(Math.round(v * pct) / 100)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-2 border-t border-border pt-3" onKeyDown={(e) => {
        if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); enviar(); }
      }}>
        <p className="text-sm font-semibold">{tipo === "vale" ? "Adicionar vale" : "Ajuste de faturamento"}</p>
        <div className="grid grid-cols-[7rem_1fr] gap-2">
          <input
            inputMode="decimal"
            placeholder="Valor"
            aria-label="Valor"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={campo}
          />
          <input
            maxLength={60}
            placeholder={tipo === "vale" ? "Motivo (ex.: marmita)" : "Motivo do ajuste"}
            aria-label="Descrição"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className={campo}
          />
        </div>
        <Button variant="ghost"
          type="button"
          onClick={enviar}
          disabled={ocupado || lerValor(valor) <= 0}
          className="h-10 w-full rounded-full bg-secondary text-xs font-semibold transition hover:bg-muted disabled:opacity-50"
        >
          {tipo === "vale" ? "Adicionar vale" : "Adicionar ajuste"}
        </Button>
        <Button variant="ghost"
          type="button"
          aria-expanded={ajusteAberto}
          onClick={() => {
            const abrir = !ajusteAberto;
            setAjusteAberto(abrir);
            setTipo(abrir ? "faturamento" : "vale");
          }}
          className="flex min-h-9 w-full items-center justify-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          {ajusteAberto ? "Voltar para vale" : "Ajuste de faturamento"}
          <ChevronDown size={12} className={ajusteAberto ? "rotate-180" : ""} aria-hidden="true" />
        </Button>
      </div>

      {doPeriodo.length > 0 && (
        <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs" aria-label="Lançamentos do período">
          {doPeriodo.map((l) => (
            <li key={l.id} className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2">
              <span className="w-12 shrink-0 text-muted-foreground">{dataCurta(l.data)}</span>
              <span className="min-w-0 flex-1 truncate">{l.descricao || (l.tipo === "vale" ? "Vale" : "Ajuste de faturamento")}</span>
              <strong className={l.tipo === "vale" ? "text-destructive" : "text-success"}>
                {l.tipo === "vale" ? "−" : "+"}
                {formatBRL(numero(l.valor))}
              </strong>
              <Button variant="ghost"
                type="button"
                disabled={ocupado}
                onClick={() => onExcluir(l)}
                aria-label="Excluir lançamento"
                className="text-muted-foreground transition hover:text-destructive disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
