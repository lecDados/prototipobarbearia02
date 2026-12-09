import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Plus, Trash2, X } from "lucide-react";
import { AppShell, PageHeader, PrimaryButton, pageHead } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";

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
    const { data, error } = await db
      .from("servicos")
      .insert({
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        duration_min: Number(form.duration_min),
        color: colorKeys[services.length % colorKeys.length],
      })
      .select()
      .single();
    if (error) return alert("Erro ao salvar: " + error.message);
    setServices((s) => [...s, data as Service]);
    setForm(emptyForm);
    setOpen(false);
  };

  const removeService = async (id: string) => {
    const { data, error } = await db.from("servicos").delete().eq("id", id).select();
    if (error) return alert("Erro ao excluir: " + error.message);
    if (!data || data.length === 0) return alert("Nada foi apagado no banco.");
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

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.length === 0 && (
            <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
              Nenhum serviço cadastrado. Clique em "Novo serviço" para adicionar.
            </p>
          )}
          {services.map((s, i) => (
            <article
              key={s.id}
              className="glass-panel animate-float-in group relative rounded-lg border border-border p-5 shadow-soft transition hover:-translate-y-1"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <button
                onClick={() => removeService(s.id)}
                aria-label={`Apagar ${s.name}`}
                className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 size={15} />
              </button>
              <div className="flex items-center justify-between">
                <span className={`h-2 w-10 rounded-full ${colorClass[s.color] ?? "bg-primary"}`} />
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{s.category}</span>
              </div>
              <h3 className="mt-6 text-lg font-semibold">{s.name}</h3>
              <div className="mt-3 flex items-end justify-between">
                <strong className="text-2xl font-semibold">{money(s.price)}</strong>
                <span className="flex items-center text-xs text-muted-foreground">
                  <Clock3 size={14} className="mr-1" />{s.duration_min} min
                </span>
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
            className="glass-panel animate-float-in w-full max-w-md rounded-xl border border-border p-6 shadow-soft"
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
              <input required type="number" min="1" step="1" placeholder="Duração (minutos)" value={form.duration_min} onChange={(e) => setForm((f) => ({ ...f, duration_min: e.target.value }))} className={inputClass} />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                Cancelar
              </button>
              <PrimaryButton type="submit">Salvar</PrimaryButton>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
