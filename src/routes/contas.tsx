import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader, pageHead } from "@/components/AppShell";
import {
  Abas,
  CartaoMes,
  CartaoPagamentos,
  CartaoTotal,
  FormNovaConta,
  FormPagarFuncionario,
  LinhaConta,
  LinhaPagamento,
} from "@/components/ContasUI";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL } from "@/lib/financeiro";
import { diaSaoPaulo } from "@/lib/fila-horarios";
import {
  nomeMes,
  ordenarContas,
  pagamentosPorMes,
  resumoContas,
  type Conta,
  type Funcionario,
  type LancFuncionario,
  type Pagamento,
  type TipoLancFuncionario,
  type TipoPagamento,
} from "@/lib/contas";

export const Route = createFileRoute("/contas")({
  head: () => pageHead("Contas", "Contas a pagar e pagamentos de funcionários da barbearia."),
  component: Contas,
});

// as tabelas novas ainda não estão nos tipos gerados, por isso o "as any"
const db = supabase as any;

type Aba = "contas" | "pagamentos";
const abas: { id: Aba; rotulo: string }[] = [
  { id: "contas", rotulo: "Contas" },
  { id: "pagamentos", rotulo: "Pagamentos" },
];

const dialogo = "max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-[28px] border-0 bg-card p-5 sm:p-6";

function Contas() {
  const hoje = diaSaoPaulo();
  const mesNome = nomeMes(hoje);

  const [contas, setContas] = useState<Conta[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
    const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [lancFunc, setLancFunc] = useState<LancFuncionario[]>([]);
  const [erroLancFunc, setErroLancFunc] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [erroPagamentos, setErroPagamentos] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [aba, setAba] = useState<Aba>("contas");
  const [abrirConta, setAbrirConta] = useState(false);
  const [abrirPagamento, setAbrirPagamento] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
      const [c, p, f, l] = await Promise.all([
      db.from("contas").select("*").order("due_date"),
      db.from("pagamentos_funcionarios").select("*").order("pago_em", { ascending: false }).order("created_at", { ascending: false }),
      db.from("funcionarios").select("id,name,role,comissao_pct").order("name"),
      db.from("lancamentos_funcionarios").select("*").order("data", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    if (c.error) setErro("Não foi possível carregar as contas: " + c.error.message);
    else {
      setErro(null);
      setContas((c.data ?? []) as Conta[]);
    }
    if (p.error) setErroPagamentos(p.error.message);
    else {
      setErroPagamentos(null);
      setPagamentos((p.data ?? []) as Pagamento[]);
    }
        if (!f.error) setFuncionarios((f.data ?? []) as Funcionario[]);
    if (l.error) setErroLancFunc("Vales e faturamento indisponíveis: rode o SQL da tabela lancamentos_funcionarios. (" + l.error.message + ")");
    else {
      setErroLancFunc(null);
      setLancFunc((l.data ?? []) as LancFuncionario[]);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // a mensagem de sucesso some sozinha
  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(timer);
  }, [aviso]);

  // executa uma gravação, mostra o erro se falhar e recarrega a tela
  async function gravar(acao: () => PromiseLike<{ data?: unknown; error?: { message: string } | null }>, sucesso?: string) {
    setOcupado(true);
    setErro(null);
    try {
      const { data, error } = await acao();
      if (error) throw new Error(error.message);
      if (Array.isArray(data) && data.length === 0) throw new Error("Nada foi alterado no banco (verifique as permissões).");
      await carregar();
      if (sucesso) setAviso(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
      return false;
    } finally {
      setOcupado(false);
    }
  }

    const adicionarConta = async (nova: { name: string; due_date: string; amount: number; fixa: boolean }) => {
    const { fixa, ...dados } = nova;
    const dia = Number(dados.due_date.slice(8, 10));
    const ok = await gravar(
      () => db.from("contas").insert({ ...dados, status: "pendente", ...(fixa ? { dia_fixo: dia } : {}) }).select(),
      `Conta “${nova.name}” adicionada${fixa ? ` (fixa, todo dia ${dia})` : ""}.`,
    );
    if (ok) setAbrirConta(false);
  };

  const marcarPaga = (conta: Conta) =>
    gravar(
      () => db.from("contas").update({ status: "paga", pago_em: hoje }).eq("id", conta.id).select(),
      `“${conta.name}” marcada como paga.`,
    );

  const reabrir = (conta: Conta) =>
    gravar(() => db.from("contas").update({ status: "pendente", pago_em: null }).eq("id", conta.id).select());

  const excluirConta = (conta: Conta) => {
    if (!window.confirm(`Excluir a conta “${conta.name}”?`)) return;
    void gravar(() => db.from("contas").delete().eq("id", conta.id).select());
  };

  const pagarFuncionario = async (p: { funcionario: Funcionario; valor: number; tipo: TipoPagamento }) => {
    const ok = await gravar(
      () =>
        db
          .from("pagamentos_funcionarios")
          .insert({
            funcionario_id: p.funcionario.id,
            funcionario_nome: p.funcionario.name,
            tipo: p.tipo,
            valor: p.valor,
            pago_em: hoje,
          })
          .select(),
      `Pagamento de ${formatBRL(p.valor)} a ${p.funcionario.name} registrado.`,
    );
    if (ok) setAba("pagamentos");
  };

    const adicionarLancFunc = (l: { funcionario: Funcionario; tipo: TipoLancFuncionario; valor: number; descricao: string }) =>
    gravar(
      () =>
        db
          .from("lancamentos_funcionarios")
          .insert({ funcionario_id: l.funcionario.id, tipo: l.tipo, valor: l.valor, descricao: l.descricao || null, data: hoje })
          .select(),
      l.tipo === "vale"
        ? `Vale de ${formatBRL(l.valor)} para ${l.funcionario.name} registrado.`
        : `Faturamento de ${formatBRL(l.valor)} de ${l.funcionario.name} registrado.`,
    );

  const excluirLancFunc = (l: LancFuncionario) => {
    if (!window.confirm("Excluir este lançamento?")) return;
    void gravar(() => db.from("lancamentos_funcionarios").delete().eq("id", l.id).select());
  };

  const excluirPagamento = (p: Pagamento) => {
    if (!window.confirm(`Excluir o pagamento a ${p.funcionario_nome}?`)) return;
    void gravar(() => db.from("pagamentos_funcionarios").delete().eq("id", p.id).select());
  };

  const resumo = resumoContas(contas, hoje);
  const meses = pagamentosPorMes(pagamentos, hoje);
  const lista = ordenarContas(contas);

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl pb-28">
        <PageHeader eyebrow="Financeiro" title="Contas" />

        {erro && (
          <p role="alert" className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {erro}
          </p>
        )}
        {aviso && (
          <p role="status" className="mt-4 rounded-2xl bg-primary/10 px-4 py-3 text-sm text-primary">
            {aviso}
          </p>
        )}

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <CartaoTotal
              total={resumo.aPagar}
              pagasMes={resumo.pagasMes}
              mesNome={mesNome}
              onNovaConta={() => setAbrirConta(true)}
              onPagarFuncionario={() => setAbrirPagamento(true)}
              onHistorico={() => setAba("pagamentos")}
            />

            <Abas valor={aba} opcoes={abas} onChange={setAba} rotulo="Contas e pagamentos" />

            {carregando ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Carregando…</p>
            ) : aba === "contas" ? (
              lista.length === 0 ? (
                <p className="rounded-[22px] bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                  Nenhuma conta cadastrada. Toque em “Nova conta” para adicionar.
                </p>
              ) : (
                <ul className="space-y-3" aria-label="Contas">
                  {lista.map((c) => (
                    <LinhaConta
                      key={c.id}
                      conta={c}
                      hoje={hoje}
                      ocupado={ocupado}
                      onPagar={() => void marcarPaga(c)}
                      onReabrir={() => void reabrir(c)}
                      onExcluir={() => excluirConta(c)}
                    />
                  ))}
                </ul>
              )
            ) : erroPagamentos ? (
              <p role="alert" className="rounded-[22px] bg-destructive/10 px-4 py-4 text-sm text-destructive">
                Não foi possível carregar os pagamentos: {erroPagamentos}
              </p>
            ) : pagamentos.length === 0 ? (
              <p className="rounded-[22px] bg-card px-4 py-8 text-center text-sm text-muted-foreground">
                Nenhum pagamento registrado. Toque em “Pagar funcionário” para registrar.
              </p>
            ) : (
              <ul className="space-y-3" aria-label="Pagamentos a funcionários">
                {pagamentos.map((p) => (
                  <LinhaPagamento key={p.id} pagamento={p} ocupado={ocupado} onExcluir={() => excluirPagamento(p)} />
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-5">
            <CartaoMes mesNome={mesNome} pagas={resumo.mesPagas} abertas={resumo.mesAbertas} />
            <CartaoPagamentos meses={meses} mesNome={mesNome} />
          </div>
        </div>
      </div>

      <Dialog open={abrirConta} onOpenChange={setAbrirConta}>
        <DialogContent className={dialogo}>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Nova conta</DialogTitle>
            <DialogDescription>Informe a descrição, o vencimento e o valor.</DialogDescription>
          </DialogHeader>
          <FormNovaConta ocupado={ocupado} onSalvar={(c) => void adicionarConta(c)} />
        </DialogContent>
      </Dialog>

      <Dialog open={abrirPagamento} onOpenChange={setAbrirPagamento}>
        <DialogContent className={dialogo}>
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Pagar funcionário</DialogTitle>
            <DialogDescription>Escolha quem recebe, o tipo e o valor.</DialogDescription>
          </DialogHeader>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          {aviso && <p role="status" className="text-sm text-primary">{aviso}</p>}
          <FormPagarFuncionario
            funcionarios={funcionarios}
            ocupado={ocupado}
                        onPagar={(p) => void pagarFuncionario(p)}
            lancamentos={lancFunc}
            pagamentos={pagamentos}
            hoje={hoje}
            erroLancamentos={erroLancFunc}
            onAdicionarLancamento={(l) => void adicionarLancFunc(l)}
            onExcluirLancamento={excluirLancFunc}
          />
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
