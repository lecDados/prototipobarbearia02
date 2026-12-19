import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Clock3, ImagePlus, Plus, Scissors, Trash2, X } from "lucide-react";
import { AppShell, PageHeader, PrimaryButton, pageHead } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { CHAVE_VINCULOS, salvarVinculos, useEstoque, useVinculosServicos } from "@/lib/estoque";
import { lerInteiro } from "@/lib/estoque-regras";

export const Route = createFileRoute("/servicos")({
  head: () => pageHead("Serviços", "Catálogo de serviços, preços e durações."),
  component: Servicos,
});

type Service = {
  id: string;
  name: string;
  category: string;
  price: number;
  duration_min: number;
  color: string;
  image_url: string | null;
};

// classes escritas por extenso para o Tailwind reconhecer
const colorClass: Record<string, string> = {
  primary: "bg-primary",
  "chart-3": "bg-chart-3",
  "chart-1": "bg-chart-1",
  success: "bg-success",
  "chart-2": "bg-chart-2",
  accent: "bg-accent",
};
const colorKeys = Object.keys(colorClass);

const categories = ["Cabelo", "Barba", "Combinado", "Acabamento"];

const money = (v: number) =>
  Number(v).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const emptyForm = { name: "", category: "Cabelo", price: "", duration_min: "" };

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// a tabela nova ainda não está nos tipos gerados, por isso o "as any"
const db = supabase as any;

function Servicos() {
  const [services, setServices] = useState<Service[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [foto, setFoto] = useState<File | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const queryClient = useQueryClient();
  const estoque = useEstoque();
  const vinculos = useVinculosServicos();
  const [usos, setUsos] = useState<{ item_id: string; quantidade: string }[]>([]);

  // "Usa: Gilete, 2× Toalha" para mostrar no cartão do serviço
  const textoUsos = (servicoId: string) =>
    (vinculos.data ?? [])
      .filter((v) => v.servico_id === servicoId)
      .flatMap((v) => {
        const item = (estoque.data ?? []).find((i) => i.id === v.item_id);
        return item ? [`${v.quantidade > 1 ? `${v.quantidade}× ` : ""}${item.nome}`] : [];
      })
      .join(", ");

  useEffect(() => {
    const paths = services.map((s) => s.image_url).filter((p): p is string => !!p && !urls[p]);
    if (paths.length === 0) return;
    supabase.storage.from("servicos").createSignedUrls(paths, 60 * 60 * 24).then(({ data }) => {
      if (!data) return;
      setUrls((u) => {
        const n = { ...u };
        data.forEach((d) => { if (d.path && d.signedUrl) n[d.path] = d.signedUrl; });
        return n;
      });
    });
  }, [services]);

  useEffect(() => {
    db.from("servicos")
      .select("*")
      .order("created_at")
      .then(({ data, error }: any) => {
        if (error) return alert("Erro ao carregar: " + error.message);
        setServices((data ?? []) as Service[]);
      });
  }, []);

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || form.price === "" || form.duration_min === "") return;
    setSalvando(true);
    let image_url: string | null = null;
    if (foto) {
      const { data: u } = await supabase.auth.getUser();
      const ext = foto.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${u.user?.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("servicos").upload(path, foto, { contentType: foto.type });
      if (upErr) { setSalvando(false); return alert("Erro ao enviar imagem: " + upErr.message); }
      image_url = path;
    }
    const { data, error } = await db
      .from("servicos")
      .insert({
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        duration_min: Number(form.duration_min),
        color: colorKeys[services.length % colorKeys.length],
        image_url,
      })
      .select()
      .single();
    setSalvando(false);
    if (error) return alert("Erro ao salvar: " + error.message);
    setServices((s) => [...s, data as Service]);

    // liga os itens de estoque escolhidos (um item só entra uma vez)
    const itensUsados = usos.flatMap((u, i) => {
      const q = lerInteiro(u.quantidade);
      const repetido = usos.findIndex((o) => o.item_id === u.item_id) !== i;
      return u.item_id && q && q > 0 && !repetido ? [{ item_id: u.item_id, quantidade: q }] : [];
    });
    if (itensUsados.length > 0) {
      try {
        await salvarVinculos((data as Service).id, itensUsados);
        await queryClient.invalidateQueries({ queryKey: CHAVE_VINCULOS });
      } catch {
        alert("Serviço salvo, mas não foi possível ligar os itens de estoque. Confira se o SQL do estoque foi rodado.");
      }
    }
    setUsos([]);
    setForm(emptyForm);
    setFoto(null);
    setOpen(false);
  };

  const removeService = async (id: string) => {
    const { data, error } = await db.from("servicos").delete().eq("id", id).select();
    if (error) return alert("Erro ao excluir: " + error.message);
    if (!data || data.length === 0) return alert("Nada foi apagado no banco.");
    const img = (data[0] as Service).image_url;
    if (img) supabase.storage.from("servicos").remove([img]);
    setServices((s) => s.filter((x) => x.id !== id));
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <PageHeader
          eyebrow="Catálogo"
          title="Serviços"
          action={
            <PrimaryButton onClick={() => setOpen(true)}>
              <Plus size={16} className="mr-1" />Novo serviço
            </PrimaryButton>
          }
        />

        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.length === 0 && (
            <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
              Nenhum serviço cadastrado. Clique em "Novo serviço" para adicionar.
            </p>
          )}
          {services.map((s, i) => (
            <article
              key={s.id}
              className="glass-panel animate-float-in group relative flex aspect-square flex-col overflow-hidden rounded-lg border border-border shadow-soft transition hover:-translate-y-1"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="relative min-h-0 flex-1 bg-secondary/40">
                {s.image_url && urls[s.image_url] ? (
                  <img src={urls[s.image_url]} alt={s.name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground/60">
                    <Scissors size={28} />
                  </div>
                )}
                <span className={`absolute left-3 top-3 h-2 w-10 rounded-full ${colorClass[s.color] ?? "bg-primary"}`} />
                <span className="absolute bottom-2 left-2 rounded-full bg-background/80 px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm">{s.category}</span>
                <button
                  onClick={() => removeService(s.id)}
                  aria-label={`Apagar ${s.name}`}
                  className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 text-muted-foreground transition hover:text-destructive md:opacity-0 md:group-hover:opacity-100"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="shrink-0 p-3">
                <h3 className="truncate text-base font-semibold">{s.name}</h3>
                {textoUsos(s.id) && <p className="mt-0.5 truncate text-[11px] text-muted-foreground" title={textoUsos(s.id)}>Usa: {textoUsos(s.id)}</p>}
                <div className="mt-1 flex items-end justify-between gap-2">
                  <strong className="text-lg font-semibold">{money(s.price)}</strong>
                  <span className="flex shrink-0 items-center text-xs text-muted-foreground">
                    <Clock3 size={13} className="mr-1" />{s.duration_min} min
                  </span>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <form
            onSubmit={addService}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel animate-float-in max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-border p-6 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Novo serviço</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
                <X size={16} />
              </button>
            </div>
            <div className="mt-5 space-y-3">
              <input required placeholder="Nome do serviço" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputClass} maxLength={60} />
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={inputClass}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input required type="number" min="0" step="0.01" placeholder="Preço (R$)" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className={inputClass} />
              <label className={`${inputClass} flex cursor-pointer items-center gap-2 text-muted-foreground`}>
                <ImagePlus size={16} />
                <span className="truncate">{foto ? foto.name : "Imagem (opcional)"}</span>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
              </label>
              <input required type="number" min="1" step="1" placeholder="Duração (minutos)" value={form.duration_min} onChange={(e) => setForm((f) => ({ ...f, duration_min: e.target.value }))} className={inputClass} />

              <div className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Itens de estoque usados</p>
                  <span className="text-[11px] text-muted-foreground">opcional</span>
                </div>
                <p className="text-xs text-muted-foreground">A cada serviço feito, a quantidade abaixo é descontada do estoque.</p>
                {(estoque.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Nenhum produto no estoque ainda. Cadastre em <Link to="/estoque" className="underline">Estoque</Link>.
                  </p>
                ) : (
                  <>
                    {usos.map((u, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <select
                          aria-label="Item de estoque"
                          value={u.item_id}
                          onChange={(e) => setUsos((l) => l.map((x, j) => (j === i ? { ...x, item_id: e.target.value } : x)))}
                          className={`${inputClass} min-w-0 flex-1`}
                        >
                          <option value="">Escolha o item</option>
                          {(estoque.data ?? [])
                            .filter((it) => it.id === u.item_id || !usos.some((o) => o.item_id === it.id))
                            .map((it) => (
                              <option key={it.id} value={it.id}>{it.nome}</option>
                            ))}
                        </select>
                        <input
                          inputMode="numeric"
                          aria-label="Quantidade usada por serviço"
                          value={u.quantidade}
                          onChange={(e) => setUsos((l) => l.map((x, j) => (j === i ? { ...x, quantidade: e.target.value } : x)))}
                          className={`${inputClass} w-16 text-center`}
                        />
                        <button type="button" onClick={() => setUsos((l) => l.filter((_, j) => j !== i))} aria-label="Remover item" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {usos.length < (estoque.data ?? []).length && (
                      <button type="button" onClick={() => setUsos((l) => [...l, { item_id: "", quantidade: "1" }])} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        <Plus size={13} />Adicionar item de estoque
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                Cancelar
              </button>
              <PrimaryButton type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</PrimaryButton>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
