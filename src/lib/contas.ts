// Lógica da tela de Contas: funções puras, sem React e sem banco.

export type StatusConta = "pendente" | "vencendo" | "paga";
export type SituacaoConta = "paga" | "atrasada" | "vencendo" | "pendente";
export type TipoPagamento = "salario" | "comissao" | "adiantamento" | "outro";

export type Conta = {
  id: string;
  name: string;
  due_date: string; // AAAA-MM-DD
  amount: number | string;
  status: StatusConta;
  pago_em?: string | null; // AAAA-MM-DD
  dia_fixo?: number | null; // conta fixa: dia do mês em que vence
};

export type Pagamento = {
  id: string;
  funcionario_id: string | null;
  funcionario_nome: string;
  tipo: TipoPagamento;
  valor: number | string;
  pago_em: string; // AAAA-MM-DD
};

export type Funcionario = { id: string; name: string; role: string | null; comissao_pct?: number | string | null };

export type TipoLancFuncionario = "vale" | "faturamento";
export type LancFuncionario = {
  id: string;
  funcionario_id: string;
  tipo: TipoLancFuncionario;
  valor: number | string;
  descricao: string | null;
  data: string; // AAAA-MM-DD
};

export const tiposPagamento: { id: TipoPagamento; rotulo: string }[] = [
  { id: "salario", rotulo: "Salário" },
  { id: "comissao", rotulo: "Comissão" },
  { id: "adiantamento", rotulo: "Adiantamento" },
  { id: "outro", rotulo: "Outro" },
];

export const rotuloTipo = (tipo: string) =>
  tiposPagamento.find((t) => t.id === tipo)?.rotulo ?? "Pagamento";

export const valoresRapidos = [50, 100, 200, 500, 1000];

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const DIA_MS = 86_400_000;
const arredondar = (n: number) => Math.round(n * 100) / 100;

export const numero = (v: number | string | null | undefined) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const nomeMes = (hoje: string) => MESES[Number(hoje.slice(5, 7)) - 1] ?? "";

export function dataCurta(iso: string) {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${d} ${MESES_CURTOS[Number(m) - 1] ?? ""}`.trim();
}

export function diasAte(vencimento: string, hoje: string) {
  return Math.round(
    (Date.parse(`${vencimento.slice(0, 10)}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / DIA_MS,
  );
}

// A situação das contas abertas é calculada pela data, não pelo que foi gravado.
export function situacao(conta: Pick<Conta, "status" | "due_date">, hoje: string): SituacaoConta {
  if (conta.status === "paga") return "paga";
  const dias = diasAte(conta.due_date, hoje);
  if (dias < 0) return "atrasada";
  if (dias <= 3) return "vencendo";
  return "pendente";
}

export function legendaConta(conta: Conta, hoje: string) {
  if (situacao(conta, hoje) === "paga") return `Paga em ${dataCurta(conta.pago_em ?? conta.due_date)}`;
  const dias = diasAte(conta.due_date, hoje);
  const quando =
    dias === 0 ? "vence hoje"
    : dias === 1 ? "vence amanhã"
    : dias > 1 ? `vence em ${dias} dias`
    : dias === -1 ? "venceu ontem"
    : `venceu há ${-dias} dias`;
  return `${dataCurta(conta.due_date)} · ${quando}`;
}

// Abertas primeiro (vencimento mais próximo no topo), depois as pagas (mais recentes primeiro).
export function ordenarContas(contas: Conta[]) {
  const abertas = contas
    .filter((c) => c.status !== "paga")
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const pagas = contas
    .filter((c) => c.status === "paga")
    .sort((a, b) => (b.pago_em ?? b.due_date).localeCompare(a.pago_em ?? a.due_date));
  return [...abertas, ...pagas];
}

export function resumoContas(contas: Conta[], hoje: string) {
  const mes = hoje.slice(0, 7);
  const r = {
    aPagar: 0, qtdAbertas: 0, atrasadas: 0, vencendo: 0,
    pagasMes: 0, qtdPagasMes: 0, mesPagas: 0, mesAbertas: 0,
  };
  for (const c of contas) {
    const valor = numero(c.amount);
    const sit = situacao(c, hoje);
    if (sit === "paga") {
      if ((c.pago_em ?? c.due_date).slice(0, 7) === mes) {
        r.pagasMes += valor;
        r.qtdPagasMes += 1;
      }
    } else {
      r.aPagar += valor;
      r.qtdAbertas += 1;
      if (sit === "atrasada") r.atrasadas += 1;
      if (sit === "vencendo") r.vencendo += 1;
    }
    if (c.due_date.slice(0, 7) === mes) {
      if (sit === "paga") r.mesPagas += valor;
      else r.mesAbertas += valor;
    }
  }
  return {
    ...r,
    aPagar: arredondar(r.aPagar),
    pagasMes: arredondar(r.pagasMes),
    mesPagas: arredondar(r.mesPagas),
    mesAbertas: arredondar(r.mesAbertas),
  };
}

// Total pago a funcionários nos últimos meses (o último item é o mês atual).
export function pagamentosPorMes(pagamentos: Pagamento[], hoje: string, quantidade = 6) {
  let ano = Number(hoje.slice(0, 4));
  let mes = Number(hoje.slice(5, 7));
  const meses: { chave: string; rotulo: string }[] = [];
  for (let i = 0; i < quantidade; i++) {
    meses.unshift({ chave: `${ano}-${String(mes).padStart(2, "0")}`, rotulo: MESES_CURTOS[mes - 1] ?? "" });
    mes -= 1;
    if (mes === 0) {
      mes = 12;
      ano -= 1;
    }
  }
  const totais = new Map(meses.map((m) => [m.chave, 0]));
  for (const p of pagamentos) {
    const chave = p.pago_em.slice(0, 7);
    if (totais.has(chave)) totais.set(chave, (totais.get(chave) ?? 0) + numero(p.valor));
  }
  return meses.map((m) => ({ ...m, total: arredondar(totais.get(m.chave) ?? 0) }));
}

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const primeira = (partes[0] ?? "")[0] ?? "";
  const segunda = partes.length > 1 ? ((partes[partes.length - 1] ?? "")[0] ?? "") : ((partes[0] ?? "")[1] ?? "");
  return (primeira + segunda).toUpperCase();
}

// "1.200,50", "1200,5", "380" e "1.200" viram número. Valor inválido ou zero vira 0.
export function lerValor(texto: string) {
  const t = texto.trim().replace(/\s/g, "").replace(/^R\$/i, "");
  let limpo = t;
  if (t.includes(",")) limpo = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) limpo = t.replace(/\./g, "");
  const n = Number(limpo);
  return Number.isFinite(n) && n > 0 ? arredondar(n) : 0;
}

// Teclado numérico do pagamento: guarda o valor como texto ("1250,5").
export function digitar(atual: string, tecla: string) {
  if (tecla === "apagar") return atual.slice(0, -1);
  if (tecla === ",") {
    if (atual.includes(",")) return atual;
    return `${atual === "" ? "0" : atual},`;
  }
  if (!/^\d$/.test(tecla)) return atual;
  if (atual.includes(",")) {
    const decimais = atual.split(",")[1] ?? "";
    return decimais.length >= 2 ? atual : atual + tecla;
  }
  if (atual.length >= 9) return atual;
  if (atual === "0") return tecla === "0" ? atual : tecla;
  return atual + tecla;
}

export function mostrarDigitado(texto: string) {
  if (texto === "") return "0";
  const [inteiro = "", decimal] = texto.split(",");
  const agrupado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return texto.includes(",") ? `${agrupado},${decimal ?? ""}` : agrupado;
}

// Porcentagem de comissão (0 a 100). Aceita número ou texto ("40", "12,5").
export function lerPorcentagem(v: number | string | null | undefined) {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v ?? 0);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, arredondar(n))) : 0;
}

// Balanço do funcionário em um período:
// comissão = faturamento × %, pegou = vales + o que já foi pago, a pagar = comissão − pegou.
export function balancoFuncionario(
  funcionarioId: string,
  pct: number,
  lancamentos: LancFuncionario[],
  pagamentos: Pagamento[],
  intervalo: { inicio: string; fim: string },
) {
  const dentro = (d: string) => d.slice(0, 10) >= intervalo.inicio && d.slice(0, 10) <= intervalo.fim;
  let faturou = 0;
  let vales = 0;
  for (const l of lancamentos) {
    if (l.funcionario_id !== funcionarioId || !dentro(l.data)) continue;
    if (l.tipo === "faturamento") faturou += numero(l.valor);
    else vales += numero(l.valor);
  }
  let recebido = 0;
  for (const p of pagamentos) {
    if (p.funcionario_id === funcionarioId && dentro(p.pago_em)) recebido += numero(p.valor);
  }
  const comissao = arredondar((faturou * pct) / 100);
  const pegou = arredondar(vales + recebido);
  return {
    faturou: arredondar(faturou),
    comissao,
    vales: arredondar(vales),
    recebido: arredondar(recebido),
    pegou,
    aPagar: arredondar(comissao - pegou),
  };
}

// Atendimentos concluídos (fila) que entram no balanço do barbeiro.
export type AtendimentoFuncionario = {
  id: string;
  nome: string;
  servico: string | null;
  valor_atendimento: number | string | null;
  concluido_em: string; // ISO
};

// Limites UTC de um intervalo de dias em São Paulo (UTC-3, sem horário de verão).
export function limitesSaoPaulo({ inicio, fim }: { inicio: string; fim: string }) {
  const depois = new Date(Date.parse(`${fim}T00:00:00Z`) + DIA_MS).toISOString().slice(0, 10);
  return { de: `${inicio}T03:00:00.000Z`, ate: `${depois}T03:00:00.000Z` };
}

// Balanço com os atendimentos: Faturou = atendimentos + ajustes manuais; A pagar = comissão − vales − já pago.
export function balancoComAtendimentos(
  funcionarioId: string,
  pct: number,
  atendimentos: AtendimentoFuncionario[],
  lancamentos: LancFuncionario[],
  pagamentos: Pagamento[],
  intervalo: { inicio: string; fim: string },
) {
  const base = balancoFuncionario(funcionarioId, pct, lancamentos, pagamentos, intervalo);
  const deAtendimentos = atendimentos.reduce((s, a) => s + numero(a.valor_atendimento), 0);
  const faturou = arredondar(base.faturou + deAtendimentos);
  const comissao = arredondar((faturou * pct) / 100);
  return {
    faturou,
    comissao,
    vales: base.vales,
    recebido: base.recebido,
    aPagar: arredondar(comissao - base.vales - base.recebido),
    atendimentos: atendimentos.length,
  };
}
