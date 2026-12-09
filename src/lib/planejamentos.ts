import { useSyncExternalStore } from "react";

export type Planejamento = { id: string; nome: string; meta: number; guardado: number };

// v2: nesta versão o "guardado" sai do saldo da carteira, então os dados antigos (sem esse vínculo) são ignorados.
const STORAGE_KEY = "blackstudio:planejamentos:v2";
const exemplo: Planejamento[] = [{ id: "plan-exemplo", nome: "Equipamentos", meta: 5000, guardado: 0 }];

export const arredondar = (valor: number) => Math.round(valor * 100) / 100;

function lerLista(raw: string): Planejamento[] {
  try {
    const dados: unknown = JSON.parse(raw);
    if (!Array.isArray(dados)) return exemplo;
    return dados.filter(
      (p): p is Planejamento =>
        typeof p?.id === "string" && typeof p?.nome === "string" &&
        typeof p?.meta === "number" && Number.isFinite(p.meta) && p.meta > 0 &&
        typeof p?.guardado === "number" && Number.isFinite(p.guardado) && p.guardado >= 0,
    );
  } catch {
    return exemplo;
  }
}

// Armazenamento compartilhado: o card e o saldo da carteira leem a mesma lista e atualizam juntos.
let lista: Planejamento[] = exemplo;
let carregado = false;
let escutando = false;
const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

function carregar() {
  if (carregado || typeof window === "undefined") return;
  carregado = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) lista = lerLista(raw);
  } catch {
    /* sem armazenamento: funciona só nesta sessão */
  }
}

function gravar(nova: Planejamento[]) {
  lista = nova;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nova));
  } catch {
    /* sem armazenamento: funciona só nesta sessão */
  }
  avisar();
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  if (!escutando) {
    escutando = true;
    // Mantém abas abertas em sincronia.
    window.addEventListener("storage", (evento) => {
      if (evento.key !== STORAGE_KEY) return;
      lista = evento.newValue === null ? exemplo : lerLista(evento.newValue);
      avisar();
    });
  }
  return () => {
    ouvintes.delete(ouvinte);
  };
}

const lerAtual = () => {
  carregar();
  return lista;
};
const lerNoServidor = () => exemplo;

export function adicionarPlanejamento(nome: string, meta: number) {
  carregar();
  gravar([...lista, { id: crypto.randomUUID(), nome, meta, guardado: 0 }]);
}

/** Guarda um valor no planejamento. O valor sai do saldo da carteira (ver use-financeiro). */
export function guardarNoPlanejamento(id: string, valor: number) {
  carregar();
  gravar(lista.map((p) => (p.id === id ? { ...p, guardado: arredondar(p.guardado + valor) } : p)));
}

/** Apaga o planejamento; o que estava guardado nele volta para o saldo da carteira. */
export function apagarPlanejamento(id: string) {
  carregar();
  gravar(lista.filter((p) => p.id !== id));
}

export function usePlanejamentos() {
  const itens = useSyncExternalStore(assinar, lerAtual, lerNoServidor);
  const reservado = arredondar(itens.reduce((total, p) => total + p.guardado, 0));
  return { itens, reservado };
}
