import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ChevronRight, History, Scissors, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { FiltroPeriodo } from "@/components/FiltroPeriodo";
import { AcoesBalanco } from "@/components/AcoesBalanco";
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
  onSaldo,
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
  onSaldo?: (aPagar: number | null) => void;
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
          .eq("funcionario_id", funcionario.id)
          .eq("status", "concluido")
          .eq("lancamento_excluido", false)
          .gte("concluido_em", de)
          .lt("concluido_em", ate)
          .order("concluido_em", { ascending: false })
          .order("id")
          .range(inicio, inicio + 499);

        if (error) {
          throw new Error("Não foi possível carregar os atendimentos.");
        }

        todos.push(
          ...(data ?? []).flatMap((a) =>
            a.concluido_em
              ? [{ ...a, concluido_em: a.concluido_em }]
              : []
          )
        );

        if (!data || data.length < 500) return todos;
      }
    },
  });

  const atendimentos = consulta.data ?? [];
  const carregando = consulta.isPending;
  const erroAtend = consulta.isError
    ? "Não foi possível carregar os atendimentos."
    : null;

  const indisponivel = carregando || !!erroAtend || !!erro;

  const b = balancoComAtendimentos(
    funcionario.id,
    pct,
    atendimentos,
    lancamentos,
    pagamentos,
    intervalo
  );

  const saldoAtual = indisponivel ? null : b.aPagar;

  const onSaldoRef = useRef(onSaldo);
  onSaldoRef.current = onSaldo;

  useEffect(() => {
    onSaldoRef.current?.(saldoAtual);
  }, [saldoAtual]);

  useEffect(() => () => onSaldoRef.current?.(null), []);

  const dataHora = (iso: string) =>
    new Date(iso).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

  const doPeriodo = lancamentos
    .filter(
      (l) =>
        l.funcionario_id === funcionario.id &&
        l.data.slice(0, 10) >= intervalo.inicio &&
        l.data.slice(0, 10) <= intervalo.fim
    )
    .sort((a, c) => c.data.localeCompare(a.data));

  const enviar = () => {
    const v = lerValor(valor);
    if (v <= 0 || ocupado) return;

    onAdicionar({
      tipo,
      valor: v,
      descricao: descricao.trim(),
    });

    setValor("");
    setDescricao("");
  };

  return (
    <section
      className="space-y-3 rounded-[24px] bg-surface-dark p-4"
      aria-label={`Balanço de ${funcionario.name}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Balanço</p>
        <span className="text-xs text-muted-foreground">
          {legendaPeriodo(periodo, hoje)}
        </span>
      </div>

      <FiltroPeriodo valor={periodo} onChange={setPeriodo} />

      {erro && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erro}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Faturou</dt>
          <dd className="mt-1 text-base font-semibold">
            {indisponivel ? "—" : formatBRL(b.faturou)}
          </dd>
        </div>

        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Comissão ({pct}%)</dt>
          <dd className="mt-1 text-base font-semibold text-primary">
            {indisponivel ? "—" : formatBRL(b.comissao)}
          </dd>
        </div>

        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Vales</dt>
          <dd className="mt-1 text-base font-semibold">
            −{formatBRL(b.vales)}
          </dd>
        </div>

        <div className="rounded-2xl bg-secondary p-3">
          <dt className="text-muted-foreground">Já pago</dt>
          <dd className="mt-1 text-base font-semibold">
            −{formatBRL(b.recebido)}
          </dd>
        </div>
      </dl>

      <Button
        variant="ghost"
        type="button"
        disabled={indisponivel || b.aPagar <= 0}
        onClick={() => onUsarValor(b.aPagar)}
        className="h-9 w-full rounded-full bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/40 transition hover:bg-primary/25 disabled:opacity-40"
      >
        Usar {formatBRL(Math.max(0, b.aPagar))} no pagamento
      </Button>

      <Dialog>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            type="button"
            className="group h-auto w-full justify-start gap-3 whitespace-normal rounded-2xl border border-border bg-secondary px-3 py-3 text-left font-normal transition hover:border-primary/40 hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Scissors size={16} aria-hidden="true" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Serviços realizados</span>
              <span className="block text-xs text-muted-foreground">
                {carregando
                  ? "Carregando…"
                  : erroAtend
                    ? "Não foi possível carregar"
                    : `${b.atendimentos} atendimento${b.atendimentos === 1 ? "" : "s"} no período`}
              </span>
            </span>

            <ChevronRight
              size={16}
              aria-hidden="true"
              className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
            />
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Serviços realizados</DialogTitle>
            <DialogDescription>
              {funcionario.name} · {legendaPeriodo(periodo, hoje)} · comissão de {pct}%
            </DialogDescription>
          </DialogHeader>

          {erroAtend && (
            <p
              role="alert"
              className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {erroAtend}
            </p>
          )}

          {carregando ? (
            <p className="rounded-xl bg-secondary px-3 py-3 text-center text-xs text-muted-foreground">
              Carregando…
            </p>
          ) : atendimentos.length === 0 && !erroAtend ? (
            <p className="rounded-xl bg-secondary px-3 py-3 text-center text-xs text-muted-foreground">
              Nenhum atendimento neste período.
            </p>
          ) : (
            <ul
              className="grid max-h-[60vh] gap-2 overflow-y-auto text-xs sm:grid-cols-2"
              aria-label="Serviços realizados"
            >
              {atendimentos.map((at) => {
                const v = numero(at.valor_atendimento);

                return (
                  <li
                    key={at.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 rounded-xl bg-secondary px-3 py-2"
                  >
                    <span className="truncate font-medium">{at.nome}</span>
                    <strong className="text-right">{formatBRL(v)}</strong>

                    <span className="truncate text-muted-foreground">
                      {dataHora(at.concluido_em)} · {at.servico || "Serviço"}
                    </span>

                    <span className="text-right text-primary">
                      {formatBRL(Math.round(v * pct) / 100)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <AcoesBalanco
        pct={pct}
        ocupado={ocupado}
        onDesconto={(v, motivo) =>
          onAdicionar({
            tipo: "vale",
            valor: v,
            descricao: motivo,
          })
        }
        onServicos={(v, texto) =>
          onAdicionar({
            tipo: "faturamento",
            valor: v,
            descricao: texto,
          })
        }
      />

      {doPeriodo.length > 0 && (
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              type="button"
              className="h-10 w-full justify-between rounded-full bg-secondary px-4 text-xs font-semibold transition hover:bg-muted"
            >
              <span className="flex items-center gap-2">
                <History size={14} aria-hidden="true" />
                Histórico de movimentações
              </span>
              <span className="text-muted-foreground">{doPeriodo.length}</span>
            </Button>
          </DialogTrigger>

          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Histórico de movimentações</DialogTitle>
              <DialogDescription>
                {funcionario.name} · {legendaPeriodo(periodo, hoje)}
              </DialogDescription>
            </DialogHeader>

            <ul
              className="max-h-[60vh] space-y-1.5 overflow-y-auto text-xs"
              aria-label="Lançamentos do período"
            >
              {doPeriodo.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2"
                >
                  <span className="w-12 shrink-0 text-muted-foreground">
                    {dataCurta(l.data)}
                  </span>

                  <span className="min-w-0 flex-1 truncate">
                    {l.descricao ||
                      (l.tipo === "vale" ? "Desconto" : "Serviços adicionados")}
                  </span>

                  <strong
                    className={
                      l.tipo === "vale" ? "text-destructive" : "text-success"
                    }
                  >
                    {l.tipo === "vale" ? "−" : "+"}
                    {formatBRL(numero(l.valor))}
                  </strong>

                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    disabled={ocupado}
                    onClick={() => onExcluir(l)}
                    aria-label="Excluir lançamento"
                    className="h-7 w-7 shrink-0 text-muted-foreground transition hover:text-destructive disabled:opacity-50"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
