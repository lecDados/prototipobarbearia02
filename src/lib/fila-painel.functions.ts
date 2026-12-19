import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { donoDaFila, novaBarbearia } from "./fila-permissao";
import { precoServico } from "./servicos";
import { lerPersonalizacao, personalizacaoSchema } from "./personalizacao";

export const salvarPersonalizacao = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(personalizacaoSchema)
  .handler(async ({ data, context }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { data: salvo, error } = await context.supabase.from("barbearias")
      .update({ personalizacao: data }).eq("owner_id", context.userId).select("id").single();
    if (error || !salvo) throw new Error("Não foi possível salvar a personalização.");
    return { salvo: true };
  });

// Lê só a personalização da própria conta; cria a fila no primeiro acesso, como no painel.
export const lerPersonalizacaoPainel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { supabase, userId } = context;
    const consultar = () => supabase.from("barbearias").select("owner_id,personalizacao").eq("owner_id", userId).maybeSingle();
    let { data: barb, error } = await consultar();
    if (error) throw new Error("Não foi possível consultar a barbearia.");
    if (!barb) {
      const { error: erroCriar } = await supabase.from("barbearias")
        .upsert(novaBarbearia(userId), { onConflict: "owner_id", ignoreDuplicates: true });
      if (erroCriar) throw new Error("Não foi possível preparar a fila desta conta.");
      ({ data: barb, error } = await consultar());
      if (error) throw new Error("Não foi possível consultar a barbearia.");
    }
    if (!barb || !donoDaFila(userId, barb.owner_id)) throw new Error("Esta conta não tem acesso à fila da barbearia.");
    return { personalizacao: barb.personalizacao ?? null };
  });

// compara nomes sem diferença de maiúsculas, acentos ou espaços
const normalizar = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Only the public VAPID key is intentionally returned to customers; private secrets stay in the handler.
export const chavePublicaPush = createServerFn({ method: "GET" }).handler(async () => {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "no-store");
  return { chave: process.env['VAPID_PUBLIC_KEY']?.trim() ?? null };
});

export const dadosDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { data: barb, error: erroBarb } = await context.supabase.from("barbearias").select("id,slug").eq("owner_id", context.userId).maybeSingle();
    if (erroBarb) throw new Error("Não foi possível carregar a agenda.");
    if (!barb) return { slug: null, clientes: [] };
    const { data, error } = await context.supabase.from("fila").select("id,nome,servico,status,criado_em,agendado_em").eq("barbearia_id", barb.id).order("criado_em");
    if (error) throw new Error("Não foi possível carregar a agenda.");
    return { slug: barb.slug, clientes: data ?? [] };
  });

export const painelFila = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    acao: z.enum(["ler", "status", "configurar"]),
    id: z.string().uuid().optional(),
    status: z.enum(["atendendo", "concluido"]).optional(),
    aberta: z.boolean().optional(),
        minutos: z.number().int().min(5).max(180).optional(),
    funcionarioId: z.string().uuid().optional(),
    servico: z.string().trim().min(2).max(60).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { supabase, userId } = context;
    const consultarBarbearia = () => supabase.from("barbearias")
      .select("id,owner_id,slug,fila_aberta,minutos_por_cliente,personalizacao")
      .eq("owner_id", userId).maybeSingle();
    let { data: barb, error: bError } = await consultarBarbearia();
    if (bError) throw new Error("Não foi possível consultar a barbearia.");
    if (!barb) {
      // RLS enforces ownership; concurrent first visits keep the same queue.
      const { error } = await supabase.from("barbearias")
        .upsert(novaBarbearia(userId), { onConflict: "owner_id", ignoreDuplicates: true });
      if (error) throw new Error("Não foi possível preparar a fila desta conta.");
      ({ data: barb, error: bError } = await consultarBarbearia());
    }
    if (bError || !barb || !donoDaFila(userId, barb.owner_id)) throw new Error("Esta conta não tem acesso à fila da barbearia.");
    let aviso: string | null = null;
    let mudouFila = false;
    if (data.acao === "status") {
      if (!data.id || !data.status) throw new Error("Atendimento inválido.");
            // registra quem atende e, se o cliente entrou sem serviço, o serviço realizado
      const extras: Record<string, string> = {};
      if (data.funcionarioId) {
        const { data: func } = await (supabase as any).from("funcionarios").select("id").eq("id", data.funcionarioId).maybeSingle();
        if (!func) throw new Error("Barbeiro não encontrado.");
        extras['funcionario_id'] = data.funcionarioId;
      }
      if (data.servico) extras['servico'] = data.servico;
      if (Object.keys(extras).length > 0) {
        const { data: gravado, error: erroExtras } = await (supabase as any).from("fila").update(extras)
          .eq("id", data.id).eq("barbearia_id", barb.id).in("status", ["aguardando", "atendendo"]).select("id");
        if (erroExtras || !gravado?.length) throw new Error("Não foi possível registrar o barbeiro e o serviço (confira se o SQL da coluna funcionario_id foi rodado).");
      }
      if (data.status === "concluido") {
        const { data: cliente, error: erroCliente } = await supabase.from("fila").select("servico,agendado_em").eq("id", data.id).eq("barbearia_id", barb.id).single();
        if (erroCliente || !cliente) throw new Error("Atendimento não encontrado.");

        // 1) preço da tabela "servicos" (catálogo cadastrado na tela Serviços)
        const { data: catalogo, error: erroCatalogo } = await (supabase as any)
          .from("servicos")
          .select("id, name, price");
        if (erroCatalogo) throw new Error("Não foi possível consultar o catálogo de serviços.");
        const alvo = normalizar(cliente.servico);
        const achado = ((catalogo ?? []) as { id: string; name: string; price: number | string }[])
          .find((s) => normalizar(s.name) === alvo);
               // combos (cadastrados em Personalizar) entram na fila como "Combo <nome>"
        const combo = (lerPersonalizacao(barb.personalizacao).combos ?? []).find((c) => normalizar(`Combo ${c.nome}`) === alvo);
        const precoBanco = achado ? Number(achado.price) : combo ? Number(combo.preco) : null;

        // 2) reserva: lista antiga
        const valor =
          precoBanco !== null && Number.isFinite(precoBanco) && precoBanco > 0
            ? precoBanco
            : precoServico(cliente.servico);

        if (valor === null) throw new Error("O serviço deste atendimento não tem preço no catálogo.");
        const { data: concluido, error } = await supabase.rpc("concluir_atendimento", { _id: data.id, _valor: valor });
        if (error) throw new Error("Não foi possível concluir e registrar o atendimento na carteira.");
        mudouFila = concluido === true && cliente.agendado_em === null;
                // desconta do estoque os itens ligados a este serviço (só quando o atendimento foi concluído agora)
        if (concluido === true && achado?.id) {
          await (supabase as any).rpc("baixar_estoque_servico", { _servico_id: achado.id });
        }
      } else {
        const { data: atualizado, error } = await supabase.from("fila").update({ status: data.status }).eq("id", data.id).eq("barbearia_id", barb.id).eq("status", "aguardando").select("id,agendado_em").maybeSingle();
        if (error) throw new Error("Não foi possível atualizar o atendimento.");
        mudouFila = !!atualizado && atualizado.agendado_em === null;
      }
      if (mudouFila) {
        try {
          const { avisarFila } = await import("./fila-push.server");
          aviso = await avisarFila(supabase, barb.id, data.status === "atendendo" ? "proximo" : "vez", {
            publicKey: process.env['VAPID_PUBLIC_KEY'], privateKey: process.env['VAPID_PRIVATE_KEY'], subject: process.env['VAPID_SUBJECT'],
          });
        } catch { aviso = "Aviso não enviado: falha no serviço de notificações. O atendimento foi atualizado."; }
      }
    }
    if (data.acao === "configurar") {
      const campos = { ...(data.aberta !== undefined ? { fila_aberta: data.aberta } : {}), ...(data.minutos !== undefined ? { minutos_por_cliente: data.minutos } : {}) };
      const { data: atual, error } = await supabase.from("barbearias").update(campos).eq("id", barb.id).select("fila_aberta,minutos_por_cliente").single();
      if (error || !atual) throw new Error("Não foi possível atualizar a fila.");
      Object.assign(barb, atual);
    }
    const { data: clientes, error } = await supabase.from("fila").select("id,nome,whatsapp,status,criado_em,agendado_em,servico,funcionario_id").eq("barbearia_id", barb.id).in("status", ["aguardando", "atendendo"]).order("criado_em");
    if (error) throw new Error("Não foi possível carregar os clientes.");
    return { autorizado: true as const, barb, clientes: clientes ?? [], aviso };
  });
