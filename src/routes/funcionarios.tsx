import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Mail, Pencil, Phone, Plus, Star, Trash2, X } from "lucide-react";
import { AppShell, PageHeader, PrimaryButton, pageHead } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { lerPorcentagem } from "@/lib/contas";

export const Route = createFileRoute("/funcionarios")({
  head: () => pageHead("Funcionários", "Equipe da barbearia, atendimentos e comissões."),
  component: Funcionarios,
});

type Employee = {
  id: string;
  name: string;
  role: string;
  email: string;
  cpf: string;
  phone: string;
  clients: number;
  rating: string;
  commission: string;
  comissao_pct: number | string | null;
  online: boolean;
};

const emptyForm = { name: "", role: "", email: "", cpf: "", phone: "", comissao: "" };

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// a tabela nova ainda não está nos tipos gerados, por isso o "as any"
const db = supabase as any;

function Funcionarios() {
  const [semBarbeiro, setSemBarbeiro] = useState(0);
  const [team, setTeam] = useState<Employee[]>([]);
  const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [pctEdit, setPctEdit] = useState("");

  useEffect(() => {
    supabase.from("fila").select("id", { count: "exact", head: true })
      .eq("status", "concluido").is("funcionario_id", null)
      .then(({ count, error }) => { if (!error) setSemBarbeiro(count ?? 0); });
    db.from("funcionarios")
      .select("*")
      .order("created_at")
      .then(({ data, error }: any) => {
        if (error) return alert("Erro ao carregar: " + error.message);
        setTeam((data ?? []) as Employee[]);
      });
  }, []);

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const addEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const { data, error } = await db
      .from("funcionarios")
      .insert({
        name: form.name.trim(),
        role: form.role.trim() || "Barbeiro",
        email: form.email.trim(),
        cpf: form.cpf.trim(),
                phone: form.phone.trim(),
        comissao_pct: lerPorcentagem(form.comissao),
      })
      .select()
      .single();
    if (error) return alert("Erro ao salvar: " + error.message);
    setTeam((t) => [...t, data as Employee]);
    setForm(emptyForm);
    setOpen(false);
  };

  const salvarComissao = async (id: string) => {
    const pct = lerPorcentagem(pctEdit);
    const { data, error } = await db.from("funcionarios").update({ comissao_pct: pct }).eq("id", id).select();
    if (error) return alert("Erro ao salvar a porcentagem: " + error.message);
    if (!data || data.length === 0) return alert("Nada foi alterado no banco.");
    setTeam((t) => t.map((p) => (p.id === id ? { ...p, comissao_pct: pct } : p)));
    setEditandoId(null);
  };

  const removeEmployee = async (id: string) => {
    const { data, error } = await db.from("funcionarios").delete().eq("id", id).select();
    if (error) return alert("Erro ao excluir: " + error.message);
    if (!data || data.length === 0) return alert("Nada foi apagado no banco.");
    setTeam((t) => t.filter((p) => p.id !== id));
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <PageHeader
          eyebrow="Equipe"
          title="Funcionários"
          action={
            <PrimaryButton onClick={() => setOpen(true)}>
              <Plus size={16} className="mr-1" />Adicionar
            </PrimaryButton>
          }
        />
        {semBarbeiro > 0 && <p role="status" className="mt-4 text-xs text-muted-foreground">{semBarbeiro} atendimentos sem barbeiro</p>}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {team.map((p, i) => (
            <article key={p.id} className="glass-panel animate-float-in group relative rounded-lg border border-border p-5 text-center shadow-soft" style={{ animationDelay: `${i * 70}ms` }}>
              <button
                onClick={() => removeEmployee(p.id)}
                aria-label={`Apagar ${p.name}`}
                className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 size={15} />
              </button>
              <div className="relative mx-auto w-fit">
                <div className="bg-gradient-brand flex h-16 w-16 items-center justify-center rounded-full text-lg font-bold text-primary-foreground shadow-glow">
                  {p.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <span className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-background ${p.online ? "bg-success" : "bg-muted-foreground"}`} />
              </div>
              <h3 className="mt-4 font-semibold">{p.name}</h3>
              <p className="text-xs text-muted-foreground">{p.role}</p>
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <p className="flex items-center justify-center gap-1 truncate"><Mail size={11} />{p.email}</p>
                <p className="flex items-center justify-center gap-1"><Phone size={11} />{p.phone || "—"}</p>
                <p>CPF: {p.cpf || "—"}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-4 text-xs">
                <div><p className="font-semibold">{p.clients}</p><p className="text-muted-foreground">Clientes</p></div>
                <div><p className="flex items-center justify-center font-semibold"><Star size={12} className="mr-0.5 text-chart-1" />{p.rating}</p><p className="text-muted-foreground">Nota</p></div>
                                <div>
                  {editandoId === p.id ? (
                    <form
                      onSubmit={(e) => { e.preventDefault(); void salvarComissao(p.id); }}
                      className="flex items-center justify-center gap-1"
                    >
                      <input
                        autoFocus
                        inputMode="decimal"
                        aria-label="Comissão em porcentagem"
                        value={pctEdit}
                        onChange={(e) => setPctEdit(e.target.value)}
                        className="w-12 rounded-md border border-border bg-background/60 px-1 py-0.5 text-center text-xs outline-none focus:border-primary"
                      />
                      <button type="submit" aria-label="Salvar porcentagem" className="text-success"><Check size={14} /></button>
                      <button type="button" aria-label="Cancelar" onClick={() => setEditandoId(null)} className="text-muted-foreground"><X size={14} /></button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setEditandoId(p.id); setPctEdit(String(lerPorcentagem(p.comissao_pct)).replace(".", ",")); }}
                      aria-label={`Editar comissão de ${p.name}`}
                      className="mx-auto flex items-center gap-1 font-semibold hover:text-primary"
                    >
                      {lerPorcentagem(p.comissao_pct)}% <Pencil size={11} className="text-muted-foreground" />
                    </button>
                  )}
                  <p className="text-muted-foreground">Comissão</p>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <form
            onSubmit={addEmployee}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel animate-float-in w-full max-w-md rounded-xl border border-border p-6 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Novo funcionário</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
                <X size={16} />
              </button>
            </div>
            <div className="mt-5 space-y-3">
              <input required placeholder="Nome completo" value={form.name} onChange={set("name")} className={inputClass} maxLength={80} />
              <input placeholder="Cargo (ex.: Barbeiro)" value={form.role} onChange={set("role")} className={inputClass} maxLength={40} />
              <input required type="email" placeholder="E-mail" value={form.email} onChange={set("email")} className={inputClass} maxLength={120} />
              <input placeholder="CPF (000.000.000-00)" value={form.cpf} onChange={set("cpf")} className={inputClass} maxLength={14} />
                            <input placeholder="Telefone ((11) 90000-0000)" value={form.phone} onChange={set("phone")} className={inputClass} maxLength={15} />
              <input inputMode="decimal" placeholder="Comissão em % (ex.: 40)" aria-label="Comissão em porcentagem" value={form.comissao} onChange={set("comissao")} className={inputClass} maxLength={6} />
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
