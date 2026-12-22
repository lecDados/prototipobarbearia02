// Lista de temas e persistência da escolha (por aparelho, via localStorage).
// Para liberar um tema no Pro, basta trocar `liberado` para true (ou ligar a um flag do plano).
export type TemaId =
  | "escuro" | "claro"
  | "rosa-escuro" | "rosa-claro"
  | "azul-escuro" | "azul-claro"
  | "verde-escuro" | "roxo-escuro" | "dourado-escuro";

export type Tema = { id: TemaId; nome: string; liberado: boolean };

export const TEMAS: Tema[] = [
  { id: "escuro", nome: "Escuro (principal)", liberado: true },
  { id: "claro", nome: "Claro", liberado: false },
  { id: "rosa-escuro", nome: "Rosa escuro", liberado: false },
  { id: "rosa-claro", nome: "Rosa claro", liberado: false },
  { id: "azul-escuro", nome: "Azul escuro", liberado: false },
  { id: "azul-claro", nome: "Azul claro", liberado: false },
  { id: "verde-escuro", nome: "Verde escuro", liberado: false },
  { id: "roxo-escuro", nome: "Roxo escuro", liberado: false },
  { id: "dourado-escuro", nome: "Dourado escuro", liberado: false },
];

export const TEMA_PADRAO: TemaId = "escuro";
const CHAVE = "barbearia:tema";

// Lê o tema salvo; qualquer valor inválido ou ainda bloqueado volta para o principal.
export function lerTema(): TemaId {
  try {
    const salvo = window.localStorage.getItem(CHAVE);
    const tema = TEMAS.find((t) => t.id === salvo);
    return tema?.liberado ? tema.id : TEMA_PADRAO;
  } catch {
    return TEMA_PADRAO;
  }
}

// Grava a escolha; falha silenciosa se o navegador bloquear o armazenamento.
export function salvarTema(id: TemaId) {
  try {
    window.localStorage.setItem(CHAVE, id);
  } catch {
    /* sem armazenamento disponível: o tema vale só nesta sessão */
  }
}

// Troca o tema do sistema inteiro pelo atributo data-tema no <html>.
export function aplicarTema(id: TemaId) {
  document.documentElement.setAttribute("data-tema", id);
}
