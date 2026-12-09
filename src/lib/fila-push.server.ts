import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { inscricaoVencida, mensagemFila, type EventoPush } from "./fila-push";
import { enviarWebPush } from "./web-push.server";

const destinoSchema = z.object({ id: z.string().uuid(), quando: z.string(), slug: z.string(), nome: z.string() });

export async function avisarFila(
  clienteDono: SupabaseClient<Database>, barbeariaId: string, evento: EventoPush,
  secrets: { publicKey: string | undefined; privateKey: string | undefined; subject: string | undefined },
) {
  const faltantes = [!secrets.publicKey && "VAPID_PUBLIC_KEY", !secrets.privateKey && "VAPID_PRIVATE_KEY", !secrets.subject && "VAPID_SUBJECT"].filter(Boolean);
  if (!secrets.publicKey || !secrets.privateKey || !secrets.subject) return `Aviso não enviado: secrets indisponíveis no servidor (${faltantes.join(", ")}).`;
  const config = { publicKey: secrets.publicKey.trim(), privateKey: secrets.privateKey.trim(), subject: secrets.subject.trim() };
  const { data, error } = await clienteDono.rpc("reservar_aviso_fila", { _barbearia_id: barbeariaId, _evento: evento });
  if (error) return "Aviso não enviado: não foi possível reservar o envio.";
  const result = z.object({ resultado: z.string() }).parse(data).resultado;
  if (result === "sem_cliente") return "Nenhum próximo cliente aguardando na fila.";
  if (result === "ja_enviado") return "Este aviso já foi enviado ao próximo cliente.";
  const destino = destinoSchema.parse(data);
  const coluna = evento === "proximo" ? "avisado_proximo_em" : "avisado_vez_em";
  let enviados = 0;
  try {
    // The owner-scoped RPC above authorizes this specific recipient before privileged subscription reads.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: subs, error: erroSubs } = await supabaseAdmin.from("push_inscricoes").select("id,endpoint,p256dh,auth").eq("fila_id", destino.id);
    if (erroSubs) throw new Error("Não foi possível consultar os aparelhos inscritos.");
    if (!subs?.length) return "O próximo cliente não ativou os avisos no celular";
    const payload = JSON.stringify(mensagemFila(evento, destino.nome, destino.slug));
    const falhas = await Promise.all(subs.map(async (sub) => {
      try {
        const resultado = await enviarWebPush(sub, payload, config);
        if (resultado.enviado) { enviados++; return null; }
        if (inscricaoVencida(resultado.status)) {
          const { error: erroExcluir } = await supabaseAdmin.from("push_inscricoes").delete().eq("id", sub.id).eq("fila_id", destino.id);
          if (erroExcluir) return `Servidor de push respondeu HTTP ${resultado.status}; não foi possível excluir a inscrição vencida.`;
        }
        return `Servidor de push respondeu HTTP ${resultado.status}.`;
      } catch (erro) {
        // Only controlled validation failures are safe to show; never expose endpoints or keys.
        const mensagem = erro instanceof Error ? erro.message : "";
        return /^(Inscrição de avisos inválida|Chaves VAPID inválidas no servidor|VAPID_SUBJECT inválido no servidor|Servidor de push não permitido|Aviso muito longo)\.$/.test(mensagem)
          ? mensagem : "Falha de conexão, tempo limite ou configuração VAPID no envio do aviso.";
      }
    }));
    const detalhes = falhas.filter((f): f is string => f !== null);
    return enviados > 0
      ? `Aviso enviado ao próximo cliente${detalhes.length ? `; outros aparelhos: ${[...new Set(detalhes)].join(" ")}` : ""}`
      : `Aviso não enviado: ${[...new Set(detalhes)].join(" ")}`;
  } catch {
    return "Aviso não enviado: não foi possível consultar os aparelhos inscritos.";
  } finally {
    // No accepted delivery: allow a later real queue action to retry. Partial success stays marked to avoid duplicates.
    if (enviados === 0) {
      await clienteDono.from("fila").update(evento === "proximo" ? { avisado_proximo_em: null } : { avisado_vez_em: null }).eq("id", destino.id).eq(coluna, destino.quando);
    }
  }
}