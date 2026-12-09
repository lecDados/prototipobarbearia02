import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  MENSAGEM_PAGAMENTO_PADRAO,
  PRECOS_PLANO,
  resumoAssinantes,
  type Assinante,
  type PedidoAssinatura,
  type PlanoAssinatura,
} from "@/lib/assinantes";

export function useAssinantes() {
  const [assinantes, setAssinantes] = useState<Assinante[]>([]);
  const [pendentes, setPendentes] = useState<PedidoAssinatura[]>([]);
  const [barbeariaId, setBarbeariaId] = useState<string | null>(null);
  const [mensagemPagamento, setMensagemPagamento] = useState(MENSAGEM_PAGAMENTO_PADRAO);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const { data: barbearia, error: erroBarbearia } = await supabase.rpc("minha_barbearia");
      if (erroBarbearia || !barbearia) throw new Error("Não foi possível abrir as assinaturas desta conta.");
      const { data, error } = await supabase
        .from("assinaturas")
        .select("id,nome,whatsapp,plano,valor_mensal,status,criado_em")
        .eq("barbearia_id", barbearia.id)
        .in("status", ["ativa", "pendente"])
        .order("criado_em", { ascending: false });
      if (error) throw new Error("Não foi possível carregar as assinaturas.");
      const converter = (item: (typeof data)[number]): Assinante => ({
        id: item.id,
        nome: item.nome,
        whatsapp: item.whatsapp,
        plano: item.plano as PlanoAssinatura,
        valorMensal: Number(item.valor_mensal),
      });
      setAssinantes((data ?? []).filter((item) => item.status === "ativa").map(converter));
      setPendentes((data ?? []).filter((item) => item.status === "pendente").map(converter));
      setBarbeariaId(barbearia.id);
      setMensagemPagamento(barbearia.mensagem_pagamento || MENSAGEM_PAGAMENTO_PADRAO);
      setErro("");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar as assinaturas.");
    } finally {
      setPronto(true);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const adicionar = async (nome: string, plano: PlanoAssinatura) => {
    const limpo = nome.trim();
    if (!limpo || !barbeariaId) return false;
    const { error } = await supabase.from("assinaturas").insert({
      barbearia_id: barbeariaId,
      nome: limpo,
      whatsapp: "",
      plano,
      valor_mensal: PRECOS_PLANO[plano],
      status: "ativa",
      confirmada_em: new Date().toISOString(),
    });
    if (error) {
      setErro("Não foi possível adicionar o assinante.");
      return false;
    }
    await carregar();
    return true;
  };

  const remover = async (id: string) => {
    if (!barbeariaId) return false;
    const { error } = await supabase.from("assinaturas").delete().eq("id", id).eq("barbearia_id", barbeariaId);
    if (error) {
      setErro("Não foi possível remover o assinante.");
      return false;
    }
    await carregar();
    return true;
  };

  const confirmar = async (id: string) => {
    if (!barbeariaId) return false;
    const { error } = await supabase
      .from("assinaturas")
      .update({ status: "ativa", confirmada_em: new Date().toISOString() })
      .eq("id", id)
      .eq("barbearia_id", barbeariaId)
      .eq("status", "pendente");
    if (error) {
      setErro("Não foi possível confirmar a assinatura.");
      return false;
    }
    await carregar();
    return true;
  };

  const recusar = async (id: string) => {
    if (!barbeariaId) return false;
    const { error } = await supabase
      .from("assinaturas")
      .update({ status: "recusada" })
      .eq("id", id)
      .eq("barbearia_id", barbeariaId)
      .eq("status", "pendente");
    if (error) {
      setErro("Não foi possível recusar o pedido.");
      return false;
    }
    await carregar();
    return true;
  };

  const salvarMensagemPagamento = async (mensagem: string) => {
    const limpa = mensagem.trim();
    if (!limpa || !barbeariaId) {
      setErro("Escreva a mensagem de pagamento antes de salvar.");
      return false;
    }
    const { error } = await supabase.from("barbearias").update({ mensagem_pagamento: limpa }).eq("id", barbeariaId);
    if (error) {
      setErro("Não foi possível salvar a mensagem de pagamento.");
      return false;
    }
    setMensagemPagamento(limpa);
    setErro("");
    return true;
  };

  const resumo = resumoAssinantes(assinantes);

  return {
    assinantes,
    pendentes,
    pronto,
    resumo,
    erro,
    mensagemPagamento,
    adicionar,
    remover,
    confirmar,
    recusar,
    salvarMensagemPagamento,
  };
}
