import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { dataCurta, situacao, type StatusConta } from "@/lib/contas";
import { estoqueBaixo } from "@/lib/estoque-regras";
import { diaSaoPaulo } from "@/lib/fila-horarios";
import type { Notification } from "@/lib/notificacoes";

// Pontos vermelhos do menu: { "/fila": true, "/contas": false, ... }
export type AvisosMenu = Record<string, boolean>;
// Pontos do menu + lista do sino (estoque e contas reais).
export type DadosAvisos = { avisos: AvisosMenu; notificacoes: Notification[] };

const SEM_AVISOS: AvisosMenu = { "/fila": false, "/contas": false, "/assinantes": false, "/estoque": false };
const SECOES = Object.keys(SEM_AVISOS);
const INICIO = "1970-01-01T00:00:00+00:00";
const INTERVALO_MS = 30_000;
// Qualquer tela pode pedir atualização imediata disparando este evento (ex.: depois de mexer no estoque).
export const EVENTO_ATUALIZAR_AVISOS = "avisos-menu:atualizar";

// O AppShell é montado de novo a cada página: guardamos o último resultado para os pontos não piscarem.
const cache: { conta: string | null; dados: DadosAvisos } = { conta: null, dados: { avisos: SEM_AVISOS, notificacoes: [] } };

// "Visto" fica no aparelho (localStorage), separado por conta e por seção.
const chave = (conta: string, secao: string) => `barbearia:visto:${conta}:${secao}`;
function lerVisto(conta: string, secao: string): string | null {
  try { return window.localStorage.getItem(chave(conta, secao)); } catch { return null; }
}
function gravarVisto(conta: string, secao: string, valor: string) {
  try { window.localStorage.setItem(chave(conta, secao), valor); } catch { /* sem armazenamento: o ponto volta no próximo ciclo */ }
}

// Compara com o último registro já visto (texto do banco, sem converter data, para não perder precisão).
// 1º acesso ou seção aberta: só marca como visto e não avisa.
function compararComVisto(conta: string, secao: string, ultima: string, naSecao: boolean, haNovos: (visto: string) => Promise<boolean>) {
  const visto = lerVisto(conta, secao);
  if (visto === null || naSecao) {
    gravarVisto(conta, secao, ultima);
    return Promise.resolve(false);
  }
  return haNovos(visto);
}

// Para seções com alertas (contas, estoque): avisa se existe algum alerta que ainda não foi visto.
function alertasNaoVistos(conta: string, secao: string, alertas: string[], naSecao: boolean) {
  if (naSecao) {
    gravarVisto(conta, secao, JSON.stringify(alertas));
    return false;
  }
  let vistos: string[] = [];
  try {
    const salvo: unknown = JSON.parse(lerVisto(conta, secao) ?? "[]");
    if (Array.isArray(salvo)) vistos = salvo.map(String);
  } catch { /* lista inválida: trata como nada visto */ }
  return alertas.some((a) => !vistos.includes(a));
}

// Fila online: alguém novo aguardando desde a última vez que a seção foi aberta.
async function filaTemNovidade(conta: string, naSecao: boolean) {
  const { data } = await supabase.from("fila").select("criado_em").eq("barbearia_id", conta).order("criado_em", { ascending: false }).limit(1);
  const ultima = data?.[0]?.criado_em ?? INICIO;
  return compararComVisto(conta, "/fila", ultima, naSecao, async (visto) => {
    const { count } = await supabase.from("fila").select("id", { count: "exact", head: true }).eq("barbearia_id", conta).eq("status", "aguardando").gt("criado_em", visto);
    return (count ?? 0) > 0;
  });
}

// Assinantes: novo assinante ou pedido de plano desde a última visita.
async function assinantesTemNovidade(conta: string, naSecao: boolean) {
  const { data } = await supabase.from("assinaturas").select("criado_em").eq("barbearia_id", conta).order("criado_em", { ascending: false }).limit(1);
  const ultima = data?.[0]?.criado_em ?? INICIO;
  return compararComVisto(conta, "/assinantes", ultima, naSecao, async (visto) => {
    const { count } = await supabase.from("assinaturas").select("id", { count: "exact", head: true }).eq("barbearia_id", conta).in("status", ["ativa", "pendente"]).gt("criado_em", visto);
    return (count ?? 0) > 0;
  });
}

type Resultado = { novo: boolean; notificacoes: Notification[] };

// Contas: vencendo (até 3 dias) ou atrasadas. Mudou de situação, é um alerta novo.
async function contasDoMenu(conta: string, naSecao: boolean): Promise<Resultado> {
  const { data, error } = await supabase.from("contas").select("id,name,due_date,status").neq("status", "paga").order("due_date").limit(500);
  if (error) throw error;
  const hoje = diaSaoPaulo();
  const notificacoes = (data ?? []).flatMap((c): Notification[] => {
    const s = situacao({ status: c.status as StatusConta, due_date: c.due_date }, hoje);
    if (s !== "vencendo" && s !== "atrasada") return [];
    return [{
      id: `conta:${c.id}:${s}`,
      tone: "bill",
      title: s === "atrasada" ? "Conta atrasada" : "Conta a vencer",
      detail: s === "atrasada" ? `${c.name} — atrasada desde ${dataCurta(c.due_date)}.` : `${c.name} — vence ${dataCurta(c.due_date)}.`,
    }];
  });
  return { novo: alertasNaoVistos(conta, "/contas", notificacoes.map((n) => n.id), naSecao), notificacoes };
}

// Estoque: produtos zerados ou no mínimo definido (mesma regra da tela de Estoque).
async function estoqueDoMenu(conta: string, naSecao: boolean): Promise<Resultado> {
  // a tabela de estoque não está nos tipos gerados (mesmo padrão de lib/estoque.ts)
  const { data, error } = await (supabase as any).from("estoque_itens").select("id,nome,quantidade,minimo").limit(500);
  if (error) throw error;
  const itens = ((data ?? []) as { id: string; nome: string; quantidade: number | string; minimo: number | string }[])
    .map((i) => ({ id: i.id, nome: i.nome, quantidade: Number(i.quantidade), minimo: Number(i.minimo) }))
    .filter(estoqueBaixo)
    .sort((a, b) => a.quantidade - b.quantidade || a.nome.localeCompare(b.nome, "pt-BR"));
  const notificacoes = itens.map((i): Notification => {
    const zerado = i.quantidade <= 0;
    return {
      id: `estoque:${i.id}:${zerado ? "zerado" : "baixo"}`,
      tone: "stock",
      title: zerado ? "Estoque zerado" : "Estoque baixo",
      detail: zerado ? `${i.nome}: sem estoque.` : `${i.nome}: apenas ${i.quantidade} un. restantes.`,
    };
  });
  return { novo: alertasNaoVistos(conta, "/estoque", notificacoes.map((n) => n.id), naSecao), notificacoes };
}

// Usado uma vez, dentro do NotificationsProvider. Atualiza ao trocar de página, a cada 30 s, ao voltar para a aba
// e quando alguma tela dispara EVENTO_ATUALIZAR_AVISOS.
export function useAvisosMenu(): DadosAvisos {
  const [dados, setDados] = useState<DadosAvisos>(cache.dados);
  const conta = useRef<string | null>(cache.conta);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const secaoAtual = SECOES.find((s) => pathname === s || pathname === `${s}/`);
    // Abriu a seção: o ponto some na hora, sem esperar a consulta.
    if (secaoAtual) {
      cache.dados = { ...cache.dados, avisos: { ...cache.dados.avisos, [secaoAtual]: false } };
      setDados(cache.dados);
    }
    let cancelado = false;
    let emAndamento = false; // evita consultas empilhadas se a rede estiver lenta

    async function atualizar() {
      if (document.visibilityState === "hidden" || emAndamento) return;
      emAndamento = true;
      try {
        if (!conta.current) {
          const { data } = await supabase.rpc("minha_barbearia");
          conta.current = data?.id ?? null;
        }
        const id = conta.current;
        if (!id) return;
        if (cache.conta !== id) cache.dados = { avisos: SEM_AVISOS, notificacoes: [] }; // trocou de conta
        cache.conta = id;
        // Se uma consulta falhar (null), mantém o que já estava na tela.
        const [fila, contas, assinantes, estoque] = await Promise.all([
          filaTemNovidade(id, secaoAtual === "/fila").catch(() => null),
          contasDoMenu(id, secaoAtual === "/contas").catch(() => null),
          assinantesTemNovidade(id, secaoAtual === "/assinantes").catch(() => null),
          estoqueDoMenu(id, secaoAtual === "/estoque").catch(() => null),
        ]);
        if (cancelado) return;
        const anterior = cache.dados;
        cache.dados = {
          avisos: {
            "/fila": fila ?? anterior.avisos["/fila"] ?? false,
            "/contas": contas?.novo ?? anterior.avisos["/contas"] ?? false,
            "/assinantes": assinantes ?? anterior.avisos["/assinantes"] ?? false,
            "/estoque": estoque?.novo ?? anterior.avisos["/estoque"] ?? false,
          },
          notificacoes: [
            ...(contas ? contas.notificacoes : anterior.notificacoes.filter((n) => n.tone === "bill")),
            ...(estoque ? estoque.notificacoes : anterior.notificacoes.filter((n) => n.tone === "stock")),
          ],
        };
        setDados(cache.dados);
      } catch { /* sem conexão: tenta de novo no próximo ciclo */ } finally {
        emAndamento = false;
      }
    }

    void atualizar();
    const timer = window.setInterval(() => void atualizar(), INTERVALO_MS);
    const aoVoltar = () => { if (document.visibilityState === "visible") void atualizar(); };
    const aoPedir = () => void atualizar();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener(EVENTO_ATUALIZAR_AVISOS, aoPedir);
    return () => {
      cancelado = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener(EVENTO_ATUALIZAR_AVISOS, aoPedir);
    };
  }, [pathname]);

  return dados;
}
