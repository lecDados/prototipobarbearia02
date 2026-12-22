import { z } from "zod";

const planoSchema = z.object({
  nome: z.string().trim().min(1).max(60),
  preco: z.number().finite().min(0).max(100000),
  beneficios: z.array(z.string().trim().min(1).max(120)).min(1).max(10),
});
// Planos além do básico e do Pro (o barbeiro pode adicionar mais cards em Personalizar).
const planoExtraSchema = planoSchema.extend({ selo: z.string().trim().max(40).default("") });
export const MAX_PLANOS_EXTRAS = 4;

const comboSchema = z.object({
  nome: z.string().trim().min(2).max(40),
  preco: z.number().finite().min(0).max(100000),
  descricao: z.string().trim().min(1).max(600),
});

export const MAX_COMBOS = 20;

// Exemplos iniciais: o barbeiro edita tudo em Personalizar.
const combosPadrao = [
  { nome: "Corte + Barba", preco: 60, descricao: "Corte completo na máquina e tesoura, barba modelada com toalha quente e finalização com produto." },
  { nome: "Corte + Sobrancelha", preco: 45, descricao: "Corte do seu jeito com acabamento e design de sobrancelha na navalha." },
  { nome: "Barba + Hidratação", preco: 50, descricao: "Barba alinhada com toalha quente, esfoliação leve e hidratação para pele e fios." },
  { nome: "Corte + Barba + Acabamento", preco: 75, descricao: "O pacote completo: corte, barba, acabamento na navalha e finalização com pomada." },
  { nome: "Day Barber", preco: 110, descricao: "Corte, barba, sobrancelha, hidratação e massagem relaxante. O dia de cuidado completo." },
];
export const personalizacaoSchema = z.object({
  basico: planoSchema,
  pro: planoSchema,
  selo: z.string().trim().max(40),
  planosExtras: z.array(planoExtraSchema).max(MAX_PLANOS_EXTRAS).default([]),
  promocao: z.object({ titulo: z.string().trim().min(1).max(80), 
  texto: z.string().trim().max(2000) }),  combos: z.array(comboSchema).max(MAX_COMBOS).default(combosPadrao),
});

export type Personalizacao = z.infer<typeof personalizacaoSchema>;
export const personalizacaoPadrao: Personalizacao = {
  basico: { nome: "Plano básico", preco: 80, beneficios: ["Até 2 cortes", "Barba"] },
  pro: { nome: "Plano Pro", preco: 120, beneficios: ["Até 3 cortes", "Até 2 barbas", "Acabamento"] },
  selo: "Mais escolhido",
  planosExtras: [],
  promocao: { titulo: "Promoções e anúncios", texto: "Ofertas e novidades da barbearia aparecem aqui." },
  combos: combosPadrao,
};

export function lerPersonalizacao(valor: unknown): Personalizacao {
  const resultado = personalizacaoSchema.safeParse(valor);
  return resultado.success ? resultado.data : personalizacaoPadrao;
}
