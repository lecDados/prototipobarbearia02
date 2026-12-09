import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const mocks = vi.hoisted(() => ({ from: vi.fn(), send: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
vi.mock("./web-push.server", () => ({ enviarWebPush: mocks.send }));
import { avisarFila } from "./fila-push.server";

const destino = { resultado: "enviar", id: "11111111-1111-4111-8111-111111111111", quando: "2026-12-01T21:00:00Z", slug: "teste", nome: "Black Studio" };
const config = { publicKey: "test-public", privateKey: "test-private", subject: "mailto:test@example.com" };
function dono(resultado = destino) {
  const query = { update: vi.fn(), eq: vi.fn() };
  query.update.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  const rpc = vi.fn().mockResolvedValue({ data: resultado, error: null });
  const from = vi.fn().mockReturnValue(query);
  return { client: { rpc, from } as unknown as SupabaseClient<Database>, rpc, from, query };
}
function inscricoes(subs: { id: string; endpoint: string; p256dh: string; auth: string }[]) {
  const removal = { eq: vi.fn() };
  removal.eq.mockReturnValue(removal);
  const query = { select: vi.fn(), eq: vi.fn().mockResolvedValue({ data: subs, error: null }), delete: vi.fn().mockReturnValue(removal) };
  query.select.mockReturnValue(query);
  mocks.from.mockReturnValue(query);
  return { query, removal };
}
const sub = { id: "device", endpoint: "https://fcm.googleapis.com/test", p256dh: "test", auth: "test" };

describe("envio sem bloquear atendimento", () => {
  beforeEach(() => vi.clearAllMocks());
  it("explica secrets ausentes sem reservar nem enviar aviso", async () => {
    const d = dono();
    expect(await avisarFila(d.client, "barb", "proximo", { publicKey: undefined, privateKey: undefined, subject: undefined })).toContain("VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT");
    expect(d.rpc).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("não envia novamente um aviso já reservado para o cliente", async () => {
    const d = dono({ ...destino, resultado: "ja_enviado" });
    await avisarFila(d.client, "barb", "proximo", config);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("sem inscrição, informa o dono e libera a marca para tentar depois", async () => {
    const d = dono(); inscricoes([]);
    expect(await avisarFila(d.client, "barb", "proximo", config)).toBe("O próximo cliente não ativou os avisos no celular");
    expect(d.query.update).toHaveBeenCalledWith({ avisado_proximo_em: null });
    expect(d.query.eq).toHaveBeenCalledWith("avisado_proximo_em", destino.quando);
  });
  it.each([404, 410])("exclui inscrição vencida HTTP %i e retorna a falha", async status => {
    const d = dono(); const { query, removal } = inscricoes([sub]);
    mocks.send.mockResolvedValue({ enviado: false, status });
    expect(await avisarFila(d.client, "barb", "vez", config)).toContain(`HTTP ${status}`);
    expect(query.delete).toHaveBeenCalledOnce();
    expect(removal.eq).toHaveBeenCalledWith("id", "device");
    expect(d.query.update).toHaveBeenCalledWith({ avisado_vez_em: null });
  });
  it("mantém a marca de envio aceito para não duplicar", async () => {
    const d = dono(); inscricoes([sub]);
    mocks.send.mockResolvedValue({ enviado: true, status: 201 });
    expect(await avisarFila(d.client, "barb", "vez", config)).toBe("Aviso enviado ao próximo cliente");
    expect(d.rpc).toHaveBeenCalledWith("reservar_aviso_fila", { _barbearia_id: "barb", _evento: "vez" });
    expect(d.query.update).not.toHaveBeenCalled();
  });
  it("falhas de rede não lançam exceção nem expõem credenciais", async () => {
    const d = dono(); inscricoes([sub]);
    mocks.send.mockRejectedValue(new Error("private endpoint credentials"));
    const resultado = await avisarFila(d.client, "barb", "proximo", config);
    expect(resultado).toContain("Falha de conexão");
    expect(resultado).not.toContain("private endpoint credentials");
  });
});