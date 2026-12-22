// Nome e iniciais mostrados no card de perfil. O nome vem da conta logada (campo "Nome" em Editar perfil).

export function nomeExibicao(metadata: Record<string, unknown> | null | undefined, email: string | null | undefined) {
  const salvo = [metadata?.["full_name"], metadata?.["name"]].find((v): v is string => typeof v === "string" && v.trim() !== "");
  if (salvo) return salvo.trim();
  // sem nome salvo: usa a parte do e-mail antes do @ ("vanio.black@x.com" -> "Vanio Black")
  const local = (email ?? "").split("@")[0] ?? "";
  return local
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (letra) => letra.toUpperCase());
}

export function iniciaisDe(nome: string) {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = palavras[0];
  if (!primeira) return "?";
  const letra = (p: string) => Array.from(p)[0]?.toUpperCase() ?? "";
  const ultima = palavras.length > 1 ? palavras[palavras.length - 1] : undefined;
  return ultima ? letra(primeira) + letra(ultima) : letra(primeira);
}
