export type PlanoAssinatura = "Básico" | "Pro";

export type Assinante = {
  id: string;
  nome: string;
  whatsapp: string;
  plano: PlanoAssinatura;
  valorMensal: number;
};

export type PedidoAssinatura = Assinante;

export const PRECOS_PLANO: Record<PlanoAssinatura, number> = {
  Básico: 80,
  Pro: 120,
};

export const MENSAGEM_PAGAMENTO_PADRAO =
  "Olá, {nome}! Seu pedido do {plano} ({valor}/mês) foi recebido. Para ativar, pague pelo Pix: [cole aqui sua chave ou link]. Depois me avise por aqui.";

export function resumoAssinantes(lista: Assinante[]) {
  const totalMensal = lista.reduce((soma, item) => soma + item.valorMensal, 0);
  return { quantidade: lista.length, totalMensal };
}

export function linkWhatsAppPagamento(pedido: PedidoAssinatura, mensagem: string) {
  const digitos = pedido.whatsapp.replace(/\D/g, "");
  const numero = digitos.length >= 12 ? digitos : `55${digitos}`;
  const plano = `Plano ${pedido.plano}`;
  const valor = pedido.valorMensal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const texto = mensagem
    .replaceAll("{nome}", pedido.nome)
    .replaceAll("{plano}", plano)
    .replaceAll("{valor}", valor);
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
