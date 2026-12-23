import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Minus, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell, PageHeader, Panel, PrimaryButton, pageHead } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatBRL } from "@/lib/financeiro";
import {
  ajustarQuantidade,
  apagarItem,
  criarItem,
  editarItem,
  CHAVE_ESTOQUE,
  useEstoque,
  useImagensEstoque,
} from "@/lib/estoque";
import { estoqueBaixo, lerInteiro, lerPreco, type ItemEstoque } from "@/lib/estoque-regras";

export const Route = createFileRoute("/estoque")({
  head: () => pageHead("Estoque", "Controle de produtos e insumos da barbearia."),
  component: Estoque,
});

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

function Estoque() {
  const queryClient = useQueryClient();
  const consulta = useEstoque();
  const itens = consulta.data ?? [];
  const urls = useImagensEstoque(itens);

  const [editando, setEditando] = useState<ItemEstoque | "novo" | null>(null);
  const [apagando, setApagando] = useState<ItemEstoque | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const atualizar = () => {
    window.dispatchEvent(new Event("avisos-menu:atualizar"));
    return queryClient.invalidateQueries({ queryKey: CHAVE_ESTOQUE });
  };
  const emAlerta = itens.filter(estoqueBaixo).length;

  const executar = async (id: string, acao: () => Promise<void>) => {
    setOcupado(id);
    setErroAcao(null);
    try {
      await acao();
      await atualizar();
    } catch (e) {
      setErroAcao(e instanceof Error ? e.message : "Algo deu errado. Tente de novo.");
    } finally {
      setOcupado(null);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <PageHeader
          eyebrow="Produtos"
          title="Estoque"
          action={
            <PrimaryButton type="button" onClick={() => setEditando("novo")}>
              <Plus size={16} className="mr-1" />Novo produto
            </PrimaryButton>
          }
        />

        <Panel eyebrow="Inventário" title="Produtos cadastrados" className="mt-8">
          {itens.length > 0 && (
            <p className="-mt-1 mb-2 text-xs text-muted-foreground">
              {itens.length} produto{itens.length === 1 ? "" : "s"}
              {emAlerta > 0 && <span className="text-destructive"> · {emAlerta} em alerta</span>}
            </p>
          )}

          {erroAcao && (
            <p role="alert" className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {erroAcao}
            </p>
          )}

          {consulta.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Carregando…</p>
          ) : consulta.isError ? (
            <p role="alert" className="py-6 text-center text-sm text-destructive">
              Não foi possível carregar o estoque. Confira se a tabela de estoque foi criada no banco.
            </p>
          ) : itens.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhum produto cadastrado. Clique em "Novo produto" para adicionar.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {itens.map((item) => {
                const baixo = estoqueBaixo(item);
                const url = item.image_url ? urls[item.image_url] : undefined;
                const trabalhando = ocupado === item.id;
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary/60 text-muted-foreground/60">
                      {url ? (
                        <img src={url} alt={item.nome} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <Package size={20} aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-[8rem] flex-1">
                      <p className="truncate text-sm font-semibold">{item.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBRL(item.preco)} / un.
                        {item.minimo > 0 && ` · mín. ${item.minimo}`}
                      </p>
                      {baixo && (
                        <span className="mt-1 inline-block rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-medium text-destructive">
                          {item.quantidade <= 0 ? "Sem estoque" : "Estoque baixo"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5" role="group" aria-label={`Quantidade de ${item.nome}`}>
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        disabled={trabalhando || item.quantidade <= 0}
                        onClick={() => executar(item.id, () => ajustarQuantidade(item, item.quantidade - 1))}
                        aria-label={`Diminuir ${item.nome}`}
                        className="h-8 w-8 rounded-full bg-secondary hover:bg-muted"
                      >
                        <Minus size={14} aria-hidden="true" />
                      </Button>
                      <span className={`min-w-10 text-center text-sm font-semibold ${baixo ? "text-destructive" : ""}`}>
                        {item.quantidade} un.
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        disabled={trabalhando}
                        onClick={() => executar(item.id, () => ajustarQuantidade(item, item.quantidade + 1))}
                        aria-label={`Aumentar ${item.nome}`}
                        className="h-8 w-8 rounded-full bg-secondary hover:bg-muted"
                      >
                        <Plus size={14} aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        disabled={trabalhando}
                        onClick={() => setEditando(item)}
                        aria-label={`Editar ${item.nome}`}
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        disabled={trabalhando}
                        onClick={() => setApagando(item)}
                        aria-label={`Apagar ${item.nome}`}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Dialog open={editando !== null} onOpenChange={(aberto) => !aberto && setEditando(null)}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-lg">
          {editando && (
            <FormProduto
              key={editando === "novo" ? "novo" : editando.id}
              item={editando === "novo" ? null : editando}
              urlAtual={editando !== "novo" && editando.image_url ? urls[editando.image_url] ?? null : null}
              onFechar={() => setEditando(null)}
              onSalvo={async () => {
                setEditando(null);
                await atualizar();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={apagando !== null} onOpenChange={(aberto) => !aberto && setApagando(null)}>
        <AlertDialogContent className="w-[calc(100%-1.5rem)] max-w-sm rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar produto?</AlertDialogTitle>
            <AlertDialogDescription>
              {apagando ? `"${apagando.nome}" será removido do estoque e deixará de ser descontado nos serviços. Essa ação não pode ser desfeita.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const alvo = apagando;
                setApagando(null);
                if (alvo) void executar(alvo.id, () => apagarItem(alvo));
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

function FormProduto({
  item,
  urlAtual,
  onFechar,
  onSalvo,
}: {
  item: ItemEstoque | null;
  urlAtual: string | null;
  onFechar: () => void;
  onSalvo: () => Promise<void>;
}) {
  const [nome, setNome] = useState(item?.nome ?? "");
  const [preco, setPreco] = useState(item ? String(item.preco).replace(".", ",") : "");
  const [quantidade, setQuantidade] = useState(item ? String(item.quantidade) : "");
  const [minimo, setMinimo] = useState(item ? String(item.minimo) : "");
  const [foto, setFoto] = useState<File | null>(null);
  const [removerImagem, setRemoverImagem] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const previa = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto]);
  useEffect(() => () => {
    if (previa) URL.revokeObjectURL(previa);
  }, [previa]);
  const imagem = previa ?? (removerImagem ? null : urlAtual);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const n = nome.trim();
    const p = lerPreco(preco);
    const q = lerInteiro(quantidade);
    const m = minimo.trim() === "" ? 0 : lerInteiro(minimo);
    if (!n) return setErro("Informe o nome do produto.");
    if (p === null) return setErro("Informe um preço válido, por exemplo 35,50.");
    if (q === null) return setErro("Informe a quantidade em estoque (número inteiro).");
    if (m === null) return setErro("A quantidade mínima deve ser um número inteiro.");

    setSalvando(true);
    setErro(null);
    try {
      const dados = { nome: n, preco: p, quantidade: q, minimo: m };
      if (item) await editarItem(item, dados, { foto, removerImagem });
      else await criarItem(dados, foto);
      await onSalvo();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Algo deu errado. Tente de novo.");
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{item ? "Editar produto" : "Novo produto"}</DialogTitle>
        <DialogDescription>
          Defina a quantidade mínima para o Wako avisar quando o estoque estiver acabando.
        </DialogDescription>
      </DialogHeader>

      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">Nome</span>
        <input required maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Gilete" className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-muted-foreground">Preço (R$)</span>
          <input inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="35,50" className={inputClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-muted-foreground">Quantidade</span>
          <input inputMode="numeric" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} placeholder="24" className={inputClass} />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">Quantidade mínima (para o alerta)</span>
        <input inputMode="numeric" value={minimo} onChange={(e) => setMinimo(e.target.value)} placeholder="10" className={inputClass} />
        <span className="block text-[11px] text-muted-foreground">
          O Wako avisa quando a quantidade for igual ou menor que esse valor. Deixe vazio para só avisar quando acabar.
        </span>
      </label>

      <div className="space-y-2">
        <span className="text-xs text-muted-foreground">Imagem (opcional)</span>
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary/60 text-muted-foreground/60">
            {imagem ? <img src={imagem} alt="" className="h-full w-full object-cover" /> : <Package size={22} aria-hidden="true" />}
          </div>
          <label className={`${inputClass} flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-muted-foreground`}>
            <ImagePlus size={16} aria-hidden="true" />
            <span className="truncate">{foto ? foto.name : imagem ? "Trocar imagem" : "Escolher imagem"}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                setFoto(e.target.files?.[0] ?? null);
                setRemoverImagem(false);
              }}
            />
          </label>
        </div>
        {imagem && (
          <button
            type="button"
            onClick={() => {
              setFoto(null);
              setRemoverImagem(true);
            }}
            className="text-xs text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
          >
            Remover imagem
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {erro}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onFechar} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
          Cancelar
        </button>
        <PrimaryButton type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar"}
        </PrimaryButton>
      </div>
    </form>
  );
}
