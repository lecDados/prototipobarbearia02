import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ItemEstoque } from "@/lib/estoque-regras";

// a tabela nova ainda não está nos tipos gerados, por isso o "as any" (mesmo padrão de Serviços)
const db = supabase as any;
const BUCKET = "estoque";

export const CHAVE_ESTOQUE = ["estoque"] as const;

export type DadosItem = { nome: string; preco: number; quantidade: number; minimo: number };

export function useEstoque(ativo = true) {
  return useQuery({
    queryKey: CHAVE_ESTOQUE,
    enabled: ativo,
    refetchInterval: 60_000,
    queryFn: async (): Promise<ItemEstoque[]> => {
      const { data, error } = await db.from("estoque_itens").select("*").order("created_at");
      if (error) throw new Error("Não foi possível carregar o estoque.");
      return ((data ?? []) as any[]).map((r) => ({
        id: r.id,
        nome: r.nome,
        preco: Number(r.preco),
        quantidade: Number(r.quantidade),
        minimo: Number(r.minimo),
        image_url: r.image_url ?? null,
      }));
    },
  });
}

async function enviarImagem(foto: File): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Sessão indisponível. Entre novamente.");
  const ext = foto.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, foto, { contentType: foto.type });
  if (error) throw new Error("Não foi possível enviar a imagem.");
  return path;
}

const apagarImagem = (path: string) => supabase.storage.from(BUCKET).remove([path]);

export async function criarItem(dados: DadosItem, foto: File | null) {
  const image_url = foto ? await enviarImagem(foto) : null;
  const { error } = await db.from("estoque_itens").insert({ ...dados, image_url });
  if (error) {
    if (image_url) await apagarImagem(image_url);
    throw new Error("Não foi possível salvar o produto.");
  }
}

export async function editarItem(item: ItemEstoque, dados: DadosItem, opcoes: { foto: File | null; removerImagem: boolean }) {
  let image_url = item.image_url;
  let nova: string | null = null;
  if (opcoes.foto) {
    nova = await enviarImagem(opcoes.foto);
    image_url = nova;
  } else if (opcoes.removerImagem) {
    image_url = null;
  }
  const { data, error } = await db.from("estoque_itens").update({ ...dados, image_url }).eq("id", item.id).select();
  if (error || !data?.length) {
    if (nova) await apagarImagem(nova);
    throw new Error("Não foi possível salvar o produto.");
  }
  if (item.image_url && item.image_url !== image_url) await apagarImagem(item.image_url);
}

export async function ajustarQuantidade(item: ItemEstoque, quantidade: number) {
  const { data, error } = await db.from("estoque_itens").update({ quantidade: Math.max(0, quantidade) }).eq("id", item.id).select();
  if (error || !data?.length) throw new Error("Não foi possível atualizar a quantidade.");
}

export async function apagarItem(item: ItemEstoque) {
  const { data, error } = await db.from("estoque_itens").delete().eq("id", item.id).select();
  if (error || !data?.length) throw new Error("Não foi possível apagar o produto.");
  if (item.image_url) await apagarImagem(item.image_url);
}

// Links temporários (24h) para mostrar as fotos do bucket privado.
export function useImagensEstoque(itens: readonly ItemEstoque[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const paths = itens.map((i) => i.image_url).filter((p): p is string => !!p && !urls[p]);
    if (paths.length === 0) return;
    let cancelado = false;
    supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 24).then(({ data }) => {
      if (cancelado || !data) return;
      setUrls((atual) => {
        const novo = { ...atual };
        data.forEach((d) => {
          if (d.path && d.signedUrl) novo[d.path] = d.signedUrl;
        });
        return novo;
      });
    });
    return () => {
      cancelado = true;
    };
  }, [itens]); // eslint-disable-line react-hooks/exhaustive-deps
  return urls;
}

// ---- Itens de estoque consumidos por cada serviço ----
export const CHAVE_VINCULOS = ["servico-estoque"] as const;

export type VinculoServico = { servico_id: string; item_id: string; quantidade: number };

export function useVinculosServicos() {
  return useQuery({
    queryKey: CHAVE_VINCULOS,
    queryFn: async (): Promise<VinculoServico[]> => {
      const { data, error } = await db.from("servico_estoque").select("servico_id,item_id,quantidade");
      if (error) throw new Error("Não foi possível carregar os itens dos serviços.");
      return ((data ?? []) as any[]).map((r) => ({ servico_id: r.servico_id, item_id: r.item_id, quantidade: Number(r.quantidade) }));
    },
  });
}

export async function salvarVinculos(servicoId: string, itens: { item_id: string; quantidade: number }[]) {
  const { error } = await db
    .from("servico_estoque")
    .insert(itens.map((i) => ({ servico_id: servicoId, item_id: i.item_id, quantidade: i.quantidade })));
  if (error) throw new Error("Não foi possível ligar os itens de estoque ao serviço.");
}
