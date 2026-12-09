export type EventoPush = "proximo" | "vez";

export function mensagemFila(evento: EventoPush, nome: string, slug: string) {
  return {
    title: evento === "vez" ? "É a sua vez!" : "Você é o próximo!",
    body: evento === "vez"
      ? `Pode vir! A ${nome} já pode te atender.`
      : `Vá se encaminhando para a ${nome}. Sua vez está chegando.`,
    url: `/fila/${encodeURIComponent(slug)}`,
  };
}

export function inscricaoVencida(status: number) {
  return status === 404 || status === 410;
}