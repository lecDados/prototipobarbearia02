import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { situacao, type StatusConta } from "@/lib/contas";
import { diaSaoPaulo } from "@/lib/fila-horarios";

// Pontos vermelhos reais do menu lateral: { "/fila": true, "/contas": false, ... }
export type AvisosMenu = Record<string, boolean>;

const SEM_AVISOS: AvisosMenu = { "/fila": false, "/contas": false, "/assinantes": false };
const SECOES = Object.keys(SEM_AVISOS);
const INICIO = "1970-01-01T00:00:00+00:00";
const INTERVALO_MS = 30_000;

// O AppShell é montado de novo a cada página: guardamos o último resultado para os pontos não piscarem.
const cache: { conta: string | null; avisos: AvisosMenu } = { conta: null, avisos: SEM_AVISOS };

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

// Contas: conta vencendo (até 3 dias) ou atrasada que ainda não foi vista. Mudou de situação, avisa de novo.
async function contasTemNovidade(conta: string, naSecao: boolean) {
  const { data, error } = await supabase.from("contas").select("id,due_date,status").neq("status", "paga");
  if (error) throw error;
  const hoje = diaSaoPaulo();
  const alertas = (data ?? []).flatMap((c) => {
    const s = situacao({ status: c.status as StatusConta, due_date: c.due_date }, hoje);
    return s === "vencendo" || s === "atrasada" ? [`${c.id}:${s}`] : [];
  });
  if (naSecao) {
    gravarVisto(conta, "/contas", JSON.stringify(alertas));
    return false;
  }
  let vistos: string[] = [];
  try {
    const salvo: unknown = JSON.parse(lerVisto(conta, "/contas") ?? "[]");
    if (Array.isArray(salvo)) vistos = salvo.map(String);
  } catch { /* lista inválida: trata como nada visto */ }
  return alertas.some((a) => !vistos.includes(a));
}

// Usado uma vez, dentro do NotificationsProvider. Atualiza ao trocar de página, a cada 30 s e ao voltar para a aba.
export function useAvisosMenu(): AvisosMenu {
  const [avisos, setAvisos] = useState<AvisosMenu>(cache.avisos);
  const conta = useRef<string | null>(cache.conta);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const secaoAtual = SECOES.find((s) => pathname === s || pathname === `${s}/`);
    // Abriu a seção: o ponto some na hora, sem esperar a consulta.
    if (secaoAtual) {
      cache.avisos = { ...cache.avisos, [secaoAtual]: false };
      setAvisos(cache.avisos);
    }
    let cancelado = false;

    async function atualizar() {
      if (document.visibilityState === "hidden") return;
      try {
        if (!conta.current) {
          const { data } = await supabase.rpc("minha_barbearia");
          conta.current = data?.id ?? null;
        }
        const id = conta.current;
        if (!id) return;
        if (cache.conta !== id) cache.avisos = SEM_AVISOS; // trocou de conta: não reaproveita os pontos da outra
        cache.conta = id;
        // Se uma consulta falhar, mantém o ponto como estava (null).
        const [fila, contas, assinantes] = await Promise.all([
          filaTemNovidade(id, secaoAtual === "/fila").catch(() => null),
          contasTemNovidade(id, secaoAtual === "/contas").catch(() => null),
          assinantesTemNovidade(id, secaoAtual === "/assinantes").catch(() => null),
        ]);
        if (cancelado) return;
        cache.avisos = {
          "/fila": fila ?? cache.avisos["/fila"] ?? false,
          "/contas": contas ?? cache.avisos["/contas"] ?? false,
          "/assinantes": assinantes ?? cache.avisos["/assinantes"] ?? false,
        };
        setAvisos(cache.avisos);
      } catch { /* sem conexão: tenta de novo no próximo ciclo */ }
    }

    void atualizar();
    const timer = window.setInterval(() => void atualizar(), INTERVALO_MS);
    const aoVoltar = () => { if (document.visibilityState === "visible") void atualizar(); };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      cancelado = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [pathname]);

  return avisos;
}
