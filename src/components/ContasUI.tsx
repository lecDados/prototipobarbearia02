import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Banknote, Check, Delete, History, Plus, RotateCcw, Trash2 } from "lucide-react";
import { BalancoFuncionario } from "@/components/BalancoFuncionario";
import { formatBRL } from "@/lib/financeiro";
import {
  digitar,
  iniciais,
  legendaConta,
  lerValor,
  mostrarDigitado,
  numero,
  dataCurta,
  rotuloTipo,
  situacao,
  tiposPagamento,
  valoresRapidos,
  type Conta,
  type Funcionario,
  type LancFuncionario,
  type Pagamento,
  type SituacaoConta,
  type TipoLancFuncionario,
  type TipoPagamento,
} from "@/lib/contas";

const campo =
  "h-12 w-full rounded-2xl bg-secondary px-4 text-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40";
const botaoPrincipal =
  "bg-gradient-brand inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-sm font-semibold text-primary-foreground shadow-glow transition active:scale-[0.98] disabled:opacity-50 disabled:shadow-none";

/* ------------------------------------------------------------------ */
/* 1) Cartão do total + ações rápidas                                  */
/* ------------------------------------------------------------------ */
export function CartaoTotal({
  total,
  pagasMes,
  mesNome,
  onNovaConta,
  onPagarFuncionario,
  onHistorico,
}: {
  total: number;
  pagasMes: number;
  mesNome: string;
  onNovaConta: () => void;
  onPagarFuncionario: () => void;
  onHistorico: () => void;
}) {
  const acoes = [
    { rotulo: "Nova conta", Icone: Plus, onClick: onNovaConta, destaque: true },
    { rotulo: "Pagar funcionário", Icone: Banknote, onClick: onPagarFuncionario, destaque: false },
    { rotulo: "Histórico", Icone: History, onClick: onHistorico, destaque: false },
  ];
  return (
    <section className="animate-float-in rounded-[28px] bg-card p-5 sm:p-6" aria-label="Resumo das contas">
      <p className="text-sm text-muted-foreground">Total a pagar</p>
      <p className="mt-2 text-[40px] font-semibold leading-none tracking-tight">{formatBRL(total)}</p>
      <p className="mt-3 text-sm font-medium text-primary">
        {pagasMes > 0 ? "+" : ""}
        {formatBRL(pagasMes)} pagas em {mesNome}
      </p>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {acoes.map(({ rotulo, Icone, onClick, destaque }) => (
          <button
            key={rotulo}
            type="button"
            onClick={onClick}
            className="group flex flex-col items-center gap-2 text-center text-xs text-muted-foreground"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full transition group-active:scale-95 ${
                destaque ? "bg-gradient-brand text-primary-foreground" : "bg-secondary text-foreground group-hover:bg-muted"
              }`}
            >
              <Icone size={20} aria-hidden="true" />
            </span>
            {rotulo}
          </button>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2) Abas (Contas | Pagamentos)                                       */
/* ------------------------------------------------------------------ */
export function Abas<T extends string>({
  valor,
  opcoes,
  onChange,
  rotulo,
}: {
  valor: T;
  opcoes: { id: T; rotulo: string }[];
  onChange: (id: T) => void;
  rotulo: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className="grid gap-1 rounded-full bg-card p-1"
      style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}
    >
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={valor === o.id}
          onClick={() => onChange(o.id)}
          className={`h-10 rounded-full text-sm font-medium transition ${
            valor === o.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3) Linhas das listas                                                */
/* ------------------------------------------------------------------ */
const estilos: Record<SituacaoConta, { rotulo: string; chip: string; avatar: string }> = {
  paga: { rotulo: "Paga", chip: "bg-success/15 text-success", avatar: "bg-success/15 text-success" },
  atrasada: { rotulo: "Atrasada", chip: "bg-destructive/15 text-destructive", avatar: "bg-destructive/15 text-destructive" },
  vencendo: { rotulo: "Vencendo", chip: "bg-primary/15 text-primary", avatar: "bg-primary/15 text-primary" },
  pendente: { rotulo: "Pendente", chip: "bg-secondary text-muted-foreground", avatar: "bg-secondary text-foreground" },
};

export function LinhaConta({
  conta,
  hoje,
  ocupado,
  onPagar,
  onReabrir,
  onExcluir,
}: {
  conta: Conta;
  hoje: string;
  ocupado: boolean;
  onPagar: () => void;
  onReabrir: () => void;
  onExcluir: () => void;
}) {
  const sit = situacao(conta, hoje);
  const e = estilos[sit];
  return (
    <li className="rounded-[22px] bg-card p-3.5">
      <div className="flex items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${e.avatar}`}>
          {iniciais(conta.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{conta.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{legendaConta(conta, hoje)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">{formatBRL(numero(conta.amount))}</p>
          <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${e.chip}`}>{e.rotulo}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        {sit === "paga" ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={onReabrir}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
          >
            <RotateCcw size={14} aria-hidden="true" /> Reabrir
          </button>
        ) : (
          <button
            type="button"
            disabled={ocupado}
            onClick={onPagar}
            className="bg-gradient-brand inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-primary-foreground transition active:scale-[0.97] disabled:opacity-50"
          >
            <Check size={14} aria-hidden="true" /> Marcar como paga
          </button>
        )}
        <button
          type="button"
          disabled={ocupado}
          onClick={onExcluir}
          aria-label={`Excluir ${conta.name}`}
          title={`Excluir ${conta.name}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export function LinhaPagamento({
  pagamento,
  ocupado,
  onExcluir,
}: {
  pagamento: Pagamento;
  ocupado: boolean;
  onExcluir: () => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-[22px] bg-card p-3.5">
      <span className="bg-gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground">
        {iniciais(pagamento.funcionario_nome)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{pagamento.funcionario_nome}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {rotuloTipo(pagamento.tipo)} · {dataCurta(pagamento.pago_em)}
        </p>
      </div>
      <p className="text-sm font-semibold">−{formatBRL(numero(pagamento.valor))}</p>
      <button
        type="button"
        disabled={ocupado}
        onClick={onExcluir}
        aria-label={`Excluir pagamento de ${pagamento.funcionario_nome}`}
        title="Excluir pagamento"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* 4) Cartões de análise (coluna da direita)                           */
/* ------------------------------------------------------------------ */
function Barra({ rotulo, valor, pct, classe }: { rotulo: string; valor: number; pct: number; classe: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{rotulo}</span>
        <strong className="font-semibold">{formatBRL(valor)}</strong>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface-dark">
        <div className={`h-full rounded-full ${classe}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

export function CartaoMes({ mesNome, pagas, abertas }: { mesNome: string; pagas: number; abertas: number }) {
  const total = pagas + abertas;
  const pct = total > 0 ? (pagas / total) * 100 : 0;
  return (
    <section className="animate-float-in rounded-[28px] bg-card p-5 sm:p-6" aria-label={`Contas de ${mesNome}`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm text-muted-foreground">Contas de {mesNome}</p>
        {total > 0 && <span className="text-xs text-muted-foreground">{Math.round(pct)}% pagas</span>}
      </div>
      <p className="mt-2 text-2xl font-semibold">{formatBRL(total)}</p>
      {total === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nenhuma conta com vencimento neste mês.</p>
      ) : (
        <div className="mt-5 space-y-3.5">
          <Barra rotulo="Pagas" valor={pagas} pct={pct} classe="bg-gradient-brand" />
          <Barra rotulo="A pagar" valor={abertas} pct={100 - pct} classe="bg-chart-1" />
        </div>
      )}
    </section>
  );
}

export function CartaoPagamentos({
  meses,
  mesNome,
}: {
  meses: { chave: string; rotulo: string; total: number }[];
  mesNome: string;
}) {
  const atual = meses[meses.length - 1]?.total ?? 0;
  const maior = Math.max(1, ...meses.map((m) => m.total));
  return (
    <section className="animate-float-in rounded-[28px] bg-card p-5 sm:p-6" aria-label="Pagamentos a funcionários">
      <p className="text-sm text-muted-foreground">Pago a funcionários em {mesNome}</p>
      <p className="mt-2 text-2xl font-semibold">{formatBRL(atual)}</p>
      <div className="mt-5 flex items-end gap-2">
        {meses.map((m, i) => {
          const altura = m.total > 0 ? Math.max(8, (m.total / maior) * 100) : 0;
          const ultimo = i === meses.length - 1;
          return (
            <div key={m.chave} className="flex flex-1 flex-col items-center gap-2">
              <div
                className="flex h-24 w-full items-end overflow-hidden rounded-2xl bg-surface-dark"
                title={`${m.rotulo}: ${formatBRL(m.total)}`}
              >
                <div
                  className={`w-full rounded-2xl ${ultimo ? "bg-gradient-brand" : "bg-chart-2/50"}`}
                  style={{ height: `${altura}%` }}
                />
              </div>
              <span className={`text-[11px] ${ultimo ? "text-foreground" : "text-muted-foreground"}`}>{m.rotulo}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5) Formulário: nova conta                                           */
/* ------------------------------------------------------------------ */
export function FormNovaConta({
  ocupado,
  onSalvar,
}: {
  ocupado: boolean;
  onSalvar: (conta: { name: string; due_date: string; amount: number }) => void;
}) {
  const [nome, setNome] = useState("");
  const [vencimento, setVencimento] = useState("");
  const [valor, setValor] = useState("");

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const amount = lerValor(valor);
    if (!nome.trim() || !vencimento || amount <= 0) return;
    onSalvar({ name: nome.trim(), due_date: vencimento, amount });
  };

  return (
    <form onSubmit={enviar} className="space-y-3">
      <input
        required
        maxLength={80}
        placeholder="Descrição (ex.: Energia elétrica)"
        aria-label="Descrição da conta"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        className={campo}
      />
      <input
        required
        type="date"
        aria-label="Vencimento"
        value={vencimento}
        onChange={(e) => setVencimento(e.target.value)}
        className={campo}
      />
      <input
        required
        inputMode="decimal"
        placeholder="Valor (ex.: 380,00)"
        aria-label="Valor da conta"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        className={campo}
      />
      <button type="submit" disabled={ocupado} className={botaoPrincipal}>
        {ocupado ? "Salvando…" : "Salvar conta"}
      </button>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* 6) Formulário: pagar funcionário (estilo "Send money")              */
/* ------------------------------------------------------------------ */
export function FormPagarFuncionario({
  funcionarios,
  ocupado,
  onPagar,
  lancamentos,
  pagamentos,
  hoje,
  erroLancamentos,
  onAdicionarLancamento,
  onExcluirLancamento,
}: {
  funcionarios: Funcionario[];
  ocupado: boolean;
  onPagar: (pagamento: { funcionario: Funcionario; valor: number; tipo: TipoPagamento }) => void;
  lancamentos: LancFuncionario[];
  pagamentos: Pagamento[];
  hoje: string;
  erroLancamentos: string | null;
  onAdicionarLancamento: (l: { funcionario: Funcionario; tipo: TipoLancFuncionario; valor: number; descricao: string }) => void;
  onExcluirLancamento: (l: LancFuncionario) => void;
}) {
  const [selecionado, setSelecionado] = useState<string | null>(funcionarios.length === 1 ? funcionarios[0]?.id ?? null : null);
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState<TipoPagamento>("salario");

  // aceita também o teclado do computador
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // não rouba as teclas de quem está digitando em um campo (vale, descrição…)
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable)) return;
      if (/^\d$/.test(e.key)) setTexto((t) => digitar(t, e.key));
      else if (e.key === "," || e.key === ".") setTexto((t) => digitar(t, ","));
      else if (e.key === "Backspace") setTexto((t) => digitar(t, "apagar"));
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  const funcionario = funcionarios.find((f) => f.id === selecionado) ?? null;
  const valor = lerValor(texto);
  const podePagar = !!funcionario && valor > 0 && !ocupado;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!funcionario || valor <= 0) return;
    onPagar({ funcionario, valor, tipo });
  };

  const teclas = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "apagar"];

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1" aria-label="Funcionários">
        {funcionarios.map((f) => {
          const ativo = f.id === selecionado;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={ativo}
              onClick={() => setSelecionado(f.id)}
              className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-xs"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full text-sm font-semibold transition ${
                  ativo ? "bg-gradient-brand text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-card" : "bg-secondary text-foreground"
                }`}
              >
                {iniciais(f.name)}
              </span>
              <span className={`w-full truncate text-center ${ativo ? "text-foreground" : "text-muted-foreground"}`}>
                {f.name.split(" ")[0]}
              </span>
            </button>
          );
        })}
        <Link to="/funcionarios" className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-xs text-muted-foreground">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-muted-foreground/60">
            <Plus size={18} aria-hidden="true" />
          </span>
          Adicionar
        </Link>
      </div>

      {funcionarios.length === 0 && (
        <p className="rounded-2xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
          Cadastre um funcionário em Funcionários para poder registrar pagamentos.
        </p>
      )}

      <div className="rounded-[24px] bg-surface-dark p-5 text-center">
        <span className="inline-block max-w-full truncate rounded-full bg-secondary px-3 py-1 text-xs text-muted-foreground">
          {funcionario ? `${funcionario.name}${funcionario.role ? ` · ${funcionario.role}` : ""}` : "Selecione um funcionário"}
        </span>
        <p className="mt-3 text-5xl font-semibold tracking-tight" aria-live="polite" aria-label={`Valor ${mostrarDigitado(texto)} reais`}>
          <span className="mr-1 text-2xl font-medium text-muted-foreground">R$</span>
          {mostrarDigitado(texto)}
          <span className="ml-0.5 inline-block h-9 w-0.5 translate-y-1 animate-pulse bg-primary" aria-hidden="true" />
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Digite o valor</p>
      </div>

            {funcionario && (
        <BalancoFuncionario
          funcionario={funcionario}
          lancamentos={lancamentos}
          pagamentos={pagamentos}
          hoje={hoje}
          ocupado={ocupado}
          erro={erroLancamentos}
          onAdicionar={(l) => onAdicionarLancamento({ funcionario, ...l })}
          onExcluir={onExcluirLancamento}
          onUsarValor={(v) => {
            setTexto(String(v).replace(".", ","));
            setTipo("comissao");
          }}
        />
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de pagamento">
        {tiposPagamento.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tipo === t.id}
            onClick={() => setTipo(t.id)}
            className={`h-8 rounded-full px-3.5 text-xs font-medium transition ${
              tipo === t.id ? "bg-primary/15 text-primary ring-1 ring-primary/50" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.rotulo}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Valores rápidos">
        {valoresRapidos.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setTexto(String(v))}
            className="h-8 rounded-full bg-secondary px-3.5 text-xs font-medium transition hover:bg-muted"
          >
            R$ {v.toLocaleString("pt-BR")}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Teclado numérico">
        {teclas.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTexto((atual) => digitar(atual, t))}
            aria-label={t === "apagar" ? "Apagar" : t === "," ? "Vírgula" : t}
            className="flex h-12 items-center justify-center rounded-2xl bg-secondary text-lg font-medium transition hover:bg-muted active:scale-95"
          >
            {t === "apagar" ? <Delete size={20} aria-hidden="true" /> : t}
          </button>
        ))}
      </div>

      <button type="submit" disabled={!podePagar} className={botaoPrincipal}>
        {ocupado ? "Registrando…" : valor > 0 ? `Pagar ${formatBRL(valor)}` : "Pagar"}
      </button>
    </form>
  );
}
