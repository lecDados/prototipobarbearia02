import { TemaCard } from "@/components/TemaCard";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { AppShell, PageHeader, pageHead } from "@/components/AppShell";
import { PersonalizarEditor } from "@/components/PersonalizarEditor";
import { lerPersonalizacao, type Personalizacao } from "@/lib/personalizacao";
import { lerPersonalizacaoPainel } from "@/lib/fila-painel.functions";

export const Route = createFileRoute("/_authenticated/personalizar")({
  head: () => pageHead("Personalizar", "Edite os planos de assinatura, a promoção e os combos exibidos na fila online dos clientes."),
  component: Personalizar,
});

function Personalizar() {
  const consultar = useServerFn(lerPersonalizacaoPainel);
  const [valor, setValor] = useState<Personalizacao | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const resultado = await consultar({});
      setValor(lerPersonalizacao(resultado.personalizacao));
      setErro("");
    } catch {
      setErro("Não foi possível carregar a personalização. Tente novamente.");
    }
  }, [consultar]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <PageHeader eyebrow="Fila online" title="Personalizar" />
        {erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
        {!valor && !erro ? (
          <p className="mt-8 text-sm text-muted-foreground">Carregando…</p>
        ) : valor ? (
          <PersonalizarEditor valor={valor} onSaved={() => void carregar()} />
        ) : null}
        <TemaCard />
      </div>
    </AppShell>
  );
}
