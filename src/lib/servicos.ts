import { supabase } from "@/integrations/supabase/client";

export type Service = {
  name: string;
  price: string;
  time: string;
  cat: string;
  tone: string;
};

// Lista antiga: continua exportada porque outros arquivos podem importá-la,
// e serve de reserva para serviços que não estão no banco.
export const initialServices: Service[] = [
  { name: "Corte clássico", price: "R$ 45", time: "30 min", cat: "Cabelo", tone: "bg-primary" },
  { name: "Degradê", price: "R$ 55", time: "40 min", cat: "Cabelo", tone: "bg-chart-3" },
  { name: "Barba premium", price: "R$ 40", time: "30 min", cat: "Barba", tone: "bg-chart-1" },
  { name: "Corte + Barba", price: "R$ 80", time: "60 min", cat: "Combo", tone: "bg-success" },
  { name: "Corte executivo", price: "R$ 65", time: "45 min", cat: "Cabelo", tone: "bg-chart-2" },
  { name: "Sobrancelha", price: "R$ 20", time: "15 min", cat: "Acabamento", tone: "bg-accent" },
];

// a tabela nova ainda não está nos tipos gerados, por isso o "as any"
const db = supabase as any;

// compara nomes sem diferença de maiúsculas, acentos ou espaços
const normalizar = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

let catalogo: Map<string, number> | null = null;
let carregando = false;
let ultimaTentativa = 0;

// busca os preços da tabela "servicos" e guarda na memória
export async function carregarCatalogo() {
  if (carregando) return;
  carregando = true;
  ultimaTentativa = Date.now();
  try {
    const { data, error } = await db.from("servicos").select("name, price");
    if (error) return;
    const mapa = new Map<string, number>();
    for (const s of (data ?? []) as { name: string; price: number | string }[]) {
      const valor = Number(s.price);
      if (Number.isFinite(valor) && valor > 0) mapa.set(normalizar(s.name), valor);
    }
    catalogo = mapa;
  } catch {
    // mantém o que já estava carregado
  } finally {
    carregando = false;
  }
}

if (typeof window !== "undefined") {
  void carregarCatalogo();
  // recarrega quando o login é restaurado ou muda
  supabase.auth.onAuthStateChange(() => {
    setTimeout(() => void carregarCatalogo(), 0);
  });
  // recarrega quando a aba volta a ficar em foco (pega serviços novos)
  window.addEventListener("focus", () => void carregarCatalogo());
}

export function precoServico(nome: string | null): number | null {
  const chave = normalizar(nome);
  if (!chave) return null;

  // 1) preço da tabela "servicos"
  const doBanco = catalogo?.get(chave);
  if (doBanco !== undefined) return doBanco;

  // se não achou, tenta atualizar em segundo plano (no máximo a cada 5 s)
  if (Date.now() - ultimaTentativa > 5000) void carregarCatalogo();

  // 2) reserva: lista antiga
  const antigo = initialServices.find((s) => normalizar(s.name) === chave);
  if (!antigo) return null;
  const valor = Number(antigo.price.replace(/[^\d,.-]/g, "").replace(",", "."));
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}
