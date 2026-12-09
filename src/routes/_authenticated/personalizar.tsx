import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { AppShell, PageHeader, Panel, pageHead } from "@/components/AppShell";
import { PersonalizarForm } from "@/components/PersonalizarForm";
import { lerPersonalizacao, type Personalizacao } from "@/lib/personalizacao";
import { lerPersonalizacaoPainel } from "@/lib/fila-painel.functions";

export const Route = createFileRoute("/_authenticated/personalizar")({
  head: () => pageHead("Personalizar", "Edite os planos mensais e as promoções exibidos na fila online dos clientes."),
  component: Personalizar,
});

function Personalizar() {
  const consultar = useServerFn(lerPersonalizacaoPainel);
  const [valor, setValor] = useState<Personalizacao | null>(null);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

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
      <div className="mx-auto max-w-4xl">
        <PageHeader eyebrow="Fila online" title="Personalizar" />
        {erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
        {!valor && !erro ? (
          <p className="mt-8 text-sm text-muted-foreground">Carregando…</p>
        ) : valor ? (
          <Panel eyebrow="Planos mensais e promoções" title="O que o cliente vê na fila" className="mt-8">
            <p className="-mt-2 text-sm text-muted-foreground">
              As alterações aparecem na tela do cliente assim que você salvar.
            </p>
            <div className="mt-5">
              <PersonalizarForm valor={valor} onSaved={() => { setSalvo(true); void carregar(); }} />
            </div>
            {salvo && <p role="status" className="mt-4 text-sm text-success">Alterações salvas no painel do cliente.</p>}
          </Panel>
        ) : null}
      </div>
    </AppShell>
  );
}
