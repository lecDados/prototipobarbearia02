import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { tempoEstimado, useFilaRealtime } from "@/lib/fila";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilaEspera } from "@/components/FilaEspera";
import { chaveProgresso, identidadeFila } from "@/lib/fila-identidade";
import { Checkbox } from "@/components/ui/checkbox";
import { diaSaoPaulo, horaReserva, reservaDisponivel, type HorarioFila } from "@/lib/fila-horarios";
import { entradaComServico } from "@/lib/fila-servico";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useServerFn } from "@tanstack/react-start";
import { chavePublicaPush } from "@/lib/fila-painel.functions";
import { PlanosMensaisCard, PromocoesCard } from "@/components/PlanosBarbearia";
import { CombosCard, rotuloCombo } from "@/components/CombosBarbearia";
import { lerPersonalizacao, personalizacaoPadrao } from "@/lib/personalizacao";

// Quando o cliente escolhe só entrar na fila, o serviço fica "a definir" (o banco exige um texto de 2 a 60 letras).
const SERVICO_A_DEFINIR = "Serviço a definir";
export const Route = createFileRoute("/fila_/$codigo")({
  head: () => ({
    meta: [
      { title: "Fila online · Black Studio" },
      { name: "description", content: "Entre na fila da barbearia e acompanhe sua vez em tempo real." },
      { property: "og:title", content: "Fila online · Black Studio" },
      { property: "og:description", content: "Entre na fila da barbearia e acompanhe sua vez em tempo real." },
      { name: "robots", content: "noindex" },
      { name: "google", content: "notranslate" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  ssr: false,
  component: FilaPublica,
  errorComponent: () => <Tela><p className="text-sm">Não foi possível abrir a fila. Reabra o link recebido.</p></Tela>,
  notFoundComponent: () => <Tela><p className="text-sm">Fila não encontrada. Confira o link recebido.</p></Tela>,
});

type Dados = {
  nome: string;
  aberta: boolean;
  minutos: number;
  clientes: { id: string; nome: string; status: string }[];
};
type Minha = { id: string; token: string };

function chaveParaBytes(valor: string) {
  const chave = valor.trim();
  if (!/^[A-Za-z0-9_-]{87}$/.test(chave)) {
    throw new Error(
      `Chave pública inválida: tem ${chave.length} caracteres e deveria ter 87 (só letras, números, - e _).`,
    );
  }
  const b64 = chave.replace(/-/g, "+").replace(/_/g, "/") + "=";
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function mesmaChavePush(sub: PushSubscription, chave: Uint8Array) {
  const atual = sub.options.applicationServerKey;
  if (!atual) return false;
  const bytes = new Uint8Array(atual);
  return bytes.length === chave.length && bytes.every((b, i) => b === chave[i]);
}

async function registrarSub(sub: PushSubscription, m: { id: string; token: string }) {
  const j = sub.toJSON();
  const { error } = await (supabase as any).rpc("registrar_push", {
    _id: m.id,
    _token: m.token,
    _endpoint: j.endpoint,
    _p256dh: j.keys?.['p256dh'],
    _auth: j.keys?.['auth'],
  });
  if (error) throw error;
}

function FilaPublica() {
  const obterChavePush = useServerFn(chavePublicaPush);
  const { codigo } = Route.useParams();
  const chave = `fila:${codigo}`;
  const [dados, setDados] = useState<Dados | null | undefined>(undefined);
  const [personalizacao, setPersonalizacao] = useState(personalizacaoPadrao);
  const [minha, setMinha] = useState<Minha | null>(null);
  const [nome, setNome] = useState("");
  const [whats, setWhats] = useState("");
  const [servico, setServico] = useState("");
  const [semServico, setSemServico] = useState(false);
  const [servicos, setServicos] = useState<string[]>([]);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushAtivo, setPushAtivo] = useState(false);
  const [pushMensagem, setPushMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [identificada, setIdentificada] = useState(false);
  const [agendar, setAgendar] = useState(false);
  const [dia, setDia] = useState(diaSaoPaulo);
  const [inicio, setInicio] = useState("");
  const [horarios, setHorarios] = useState<HorarioFila[]>([]);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [reserva, setReserva] = useState<{ inicio: string; status: string } | null>(null);

  const carregarHorarios = useCallback(async () => {
    setCarregandoHorarios(true);
    try {
      const { data, error } = await supabase.rpc("horarios_fila", { _slug: codigo, _dia: dia });
      if (error) throw error;
      setHorarios((data as HorarioFila[] | null) ?? []);
    } catch { setHorarios([]); setErro("Não foi possível consultar os horários. Tente novamente."); }
    finally { setCarregandoHorarios(false); }
  }, [codigo, dia]);
  useEffect(() => { setInicio(""); if (agendar) void carregarHorarios(); }, [agendar, carregarHorarios]);
  useEffect(() => {
    if (!agendar) return;
    const timer = setInterval(carregarHorarios, 10000);
    return () => clearInterval(timer);
  }, [agendar, carregarHorarios]);

  useEffect(() => {
    let ativa = true;
    setIdentificada(false);
    setMinha(null);
    setReserva(null);
    async function restaurar() {
      try {
        const entrada = identidadeFila(JSON.parse(localStorage.getItem(chave) ?? "null"));
        if (entrada) {
          const { data, error } = await supabase.rpc("fila_cliente", { _slug: codigo, _id: entrada.id, _token: entrada.token });
          if (error) throw error;
          if (ativa && data) {
            const { data: agendamento, error: erroReserva } = await supabase.rpc("fila_agendamento_cliente", { _slug: codigo, _id: entrada.id, _token: entrada.token });
            if (erroReserva) throw erroReserva;
            if (ativa) { setReserva(agendamento as { inicio: string; status: string } | null); setMinha(entrada); }
          }
          else if (!data) localStorage.removeItem(chave);
        }
      } catch { if (ativa) setErro("Não foi possível recuperar sua entrada. Reabra o link para tentar novamente."); }
      finally { if (ativa) setIdentificada(true); }
    }
    void restaurar();
    return () => { ativa = false; };
  }, [chave, codigo]);

  // carrega os serviços cadastrados da barbearia deste link
  useEffect(() => {
    (supabase as any)
      .rpc("servicos_fila", { _slug: codigo })
      .then(({ data, error }: any) => {
        if (error) { setErro("Não foi possível carregar os serviços."); return; }
        setServicos(
          ((data ?? []) as { name: string }[])
            .map((s) => s.name)
            .filter((n) => n && n.trim() !== ""),
        );
      });
  }, [codigo]);

  // avisos no celular (Web Push)
  const ios = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true);

  async function ativarNotificacoes() {
    if (!minha || pushBusy) return;
    setPushBusy(true);
    setPushMensagem(null);
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setPushMensagem(
          ios && !instalado
            ? "No iPhone, toque em Compartilhar e em Adicionar à Tela de Início, abra o site pelo ícone criado e tente de novo."
            : "Este navegador não suporta avisos no celular.",
        );
        return;
      }
      const { chave: chavePush } = await obterChavePush();
      if (!chavePush) {
        setPushMensagem("VAPID_PUBLIC_KEY não está disponível no servidor.");
        return;
      }
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setPushMensagem("Os avisos estão bloqueados. Libere as notificações deste site nas configurações do navegador.");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      const bytesChave = chaveParaBytes(chavePush);
      if (sub && !mesmaChavePush(sub, bytesChave)) { await sub.unsubscribe(); sub = null; }
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytesChave as unknown as BufferSource,
        });
      }
      await registrarSub(sub, minha);
      setPushAtivo(true);
      setPushMensagem("Avisos ativados. Você será notificado quando for o próximo.");
    } catch (e: any) {
      console.error("Erro ao ativar avisos:", e);
      setPushMensagem("Não foi possível ativar os avisos: " + String(e?.message ?? e));
    } finally {
      setPushBusy(false);
    }
  }

  // se o aparelho já tem aviso ativado, liga automaticamente à nova entrada na fila
  useEffect(() => {
    if (!minha) { setPushAtivo(false); setPushMensagem(null); return; }
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    let ativa = true;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = await reg?.pushManager.getSubscription();
        if (!sub) return;
        const { chave: chavePush } = await obterChavePush();
        if (!chavePush || !mesmaChavePush(sub, chaveParaBytes(chavePush))) {
          if (ativa) { setPushAtivo(false); setPushMensagem("Ative os avisos novamente para atualizar a inscrição deste aparelho."); }
          return;
        }
        await registrarSub(sub, minha);
        if (ativa) { setPushAtivo(true); setPushMensagem("Avisos ativados. Você será notificado quando for o próximo."); }
      } catch {}
    })();
    return () => { ativa = false; };
  }, [minha, obterChavePush]);

  const carregar = useCallback(async () => {
    const { data } = await supabase.rpc("fila_publica", { _slug: codigo });
    setDados((data as Dados | null) ?? null);
  }, [codigo]);

  const carregarPersonalizacao = useCallback(async () => {
    const { data, error } = await supabase.rpc("personalizacao_fila", { _slug: codigo });
    if (!error) setPersonalizacao(lerPersonalizacao(data));
  }, [codigo]);
  useEffect(() => {
    void carregarPersonalizacao();
    const timer = setInterval(carregarPersonalizacao, 10000);
    const aoFocar = () => void carregarPersonalizacao();
    window.addEventListener("focus", aoFocar);
    return () => { clearInterval(timer); window.removeEventListener("focus", aoFocar); };
  }, [carregarPersonalizacao]);

  useEffect(() => {
    carregar();
  }, [carregar]);
  useFilaRealtime(codigo, carregar);

  const minhaPos = minha && dados ? dados.clientes.findIndex((c) => c.id === minha.id) : -1;
  // Saiu da lista (concluído/cancelado): limpa o estado local
  useEffect(() => {
    if (minha && dados && minhaPos === -1 && !reserva) {
      localStorage.removeItem(chave);
      localStorage.removeItem(`${chaveProgresso(codigo, minha.id)}:tempo`);
      setMinha(null);
    }
  }, [minha, dados, minhaPos, chave, codigo, reserva]);

  useEffect(() => {
    if (!minha || !reserva) return;
    const timer = setInterval(async () => {
      const { data, error } = await supabase.rpc("fila_agendamento_cliente", { _slug: codigo, _id: minha.id, _token: minha.token });
      if (!error) setReserva(data as { inicio: string; status: string } | null);
    }, 10000);
    return () => clearInterval(timer);
  }, [minha, reserva, codigo]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    const servicoEscolhido = semServico ? SERVICO_A_DEFINIR : servico;
    if (!servicoEscolhido) { setErro("Selecione um serviço ou marque \"Apenas entrar na fila\"."); return; }
    if (agendar && !reservaDisponivel(horarios, inicio)) { setErro("Escolha um horário disponível."); return; }
    setBusy(true);
    setErro(null);
    const entrada = entradaComServico(codigo, nome, whats, servicoEscolhido);
    const { data, error } = agendar
      ? await supabase.rpc("reservar_fila", { ...entrada, _inicio: inicio })
      : await supabase.rpc("entrar_fila", entrada);
    if (error) { setErro(error.message); if (agendar) { setInicio(""); await carregarHorarios(); } }
    else {
      const m = identidadeFila(data);
      if (!m) {
        setErro("Não foi possível confirmar sua entrada.");
        setBusy(false);
        return;
      }
      localStorage.setItem(chave, JSON.stringify(m));
      if (agendar) setReserva({ inicio, status: "aguardando" });
      await carregar();
      setMinha(m);
    }
    setBusy(false);
  }

  async function sair() {
    if (!minha) return;
    const { error } = await supabase.rpc("sair_fila", { _id: minha.id, _token: minha.token });
    if (error) { setErro("Não foi possível sair da fila. Tente novamente."); return; }
    localStorage.removeItem(chave);
    localStorage.removeItem(`${chaveProgresso(codigo, minha.id)}:tempo`);
    setMinha(null);
    setReserva(null);
    carregar();
  }
    // Os combos entram como opções de serviço (ex.: "Combo Corte + Barba").
  const opcoesServico = [...servicos, ...personalizacao.combos.map((c) => rotuloCombo(c.nome))];
  function escolherCombo(rotulo: string) {
    setSemServico(false);
    setServico(rotulo);
    setErro(null);
    document.getElementById("servico-cliente")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  if (dados === undefined || !identificada) return <TelaCarregando />;
  if (dados === null) return <Tela><p className="text-center text-sm">Fila não encontrada. Confira o link.</p></Tela>;

  const aFrente = minhaPos;
  const eu = minhaPos >= 0 ? dados.clientes[minhaPos] : null;

  return (
    <Tela>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Fila online</p>
      <h1 className="mt-1 text-2xl font-semibold">{dados.nome}</h1>
      <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground shadow-soft">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        {dados.clientes.length} na fila agora
      </p>

      {reserva ? (
        <div className="mt-5 rounded-lg bg-primary/10 p-5">
          <p role="status" className="flex items-center gap-2 font-semibold text-primary"><BadgeCheck size={22} /> Horário reservado</p>
          <p className="mt-4 text-3xl font-semibold">{horaReserva(reserva.inicio)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{new Date(reserva.inicio).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "long", year: "numeric" })}</p>
          {reserva.status === "atendendo" && <p className="mt-3 text-success">Você está sendo atendido.</p>}
          <Button variant="outline" onClick={sair} className="mt-5 w-full">Cancelar reserva</Button>
        </div>
      ) : eu ? (
        <div className="bg-gradient-brand mt-5 rounded-lg p-5 text-primary-foreground">
          <p role="status" className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <BadgeCheck size={22} className="shrink-0" aria-hidden="true" /> Entrada confirmada
          </p>
          {eu.status === "atendendo" ? (
            <p className="text-xl font-semibold">É a sua vez! Você está sendo atendido.</p>
          ) : (
            <>
              <p className="text-sm opacity-80">Sua posição</p>
              <p className="text-5xl font-semibold">{minhaPos + 1}º</p>
              <p className="mt-2 text-sm opacity-80">{aFrente} à sua frente</p>
              <FilaEspera
                chave={chaveProgresso(codigo, eu.id)}
                assinatura={`${eu.id}:${dados.minutos}:${dados.clientes.slice(0, minhaPos + 1).map((c) => `${c.id}:${c.status}`).join(",")}`}
                minutos={tempoEstimado(minhaPos + 1, dados.minutos)}
              />
            </>
          )}
          <Button onClick={sair} variant="ghost" className="mt-4 h-11 w-full bg-glass/25 text-primary-foreground hover:bg-glass/30 hover:text-primary-foreground">Sair da fila</Button>
        </div>
      ) : dados.aberta ? (
        <form onSubmit={entrar} className="mt-5 space-y-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Cadastro</p>
          <input required maxLength={60} placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3 py-3 text-base" />
          <input required inputMode="tel" placeholder="WhatsApp com DDD" value={whats} onChange={(e) => setWhats(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-3 text-base" />
          <label
  htmlFor="sem-servico"
  className={`bg-gradient-brand brand-card flex cursor-pointer items-start gap-3 rounded-xl border p-3 shadow-soft transition ${semServico ? "border-brand-card-foreground ring-2 ring-brand-card-foreground/40" : "border-brand-edge"}`}
>
  <Checkbox id="sem-servico" checked={semServico} onCheckedChange={(checked) => { setSemServico(checked === true); setErro(null); }} disabled={busy} className="mt-0.5" />
  <span className="min-w-0">
    <span className="block text-sm font-semibold">Apenas entrar na fila</span>
    <span className="mt-0.5 block text-xs text-brand-card-muted">Sem precisar escolher serviço. Você combina com o barbeiro na hora.</span>
  </span>
</label>
<div className={`space-y-2 transition-opacity ${semServico ? "opacity-50" : ""}`}>
  <label htmlFor="servico-cliente" className="block text-sm font-medium">Tipo de serviço</label>
  <Select value={servico} onValueChange={setServico} required={!semServico} disabled={busy || semServico}>
              <SelectTrigger id="servico-cliente" className="h-12 bg-background text-base"><SelectValue placeholder="Selecione o serviço" /></SelectTrigger>
              <SelectContent className="bg-background">
                {opcoesServico.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">Nenhum serviço disponível</div>}
                {opcoesServico.map((n, i) => <SelectItem key={`${n}-${i}`} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3 py-2">
            <Checkbox id="reservar" checked={agendar} onCheckedChange={(checked) => { setAgendar(checked === true); setErro(null); }} disabled={busy} />
            <label htmlFor="reservar" className="cursor-pointer text-sm font-medium">Quero reservar um horário específico</label>
          </div>
          {agendar && (
            <div className="space-y-3 border-t border-border pt-3">
              <label htmlFor="dia-reserva" className="block text-sm font-semibold">Data</label>
              <input id="dia-reserva" type="date" required min={diaSaoPaulo()} max={diaSaoPaulo(new Date(Date.now() + 30 * 86400000))} value={dia} onChange={(e) => setDia(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base dark:scheme-dark" />
              <div className="flex justify-between text-xs text-muted-foreground"><span>9h às 20h</span><span>Ocupados indisponíveis</span></div>
              {carregandoHorarios && horarios.length === 0 ? <p className="text-sm text-muted-foreground">Consultando horários…</p> : (
                <div className="grid grid-cols-4 gap-2" role="group" aria-label="Horários disponíveis">
                  {horarios.map((h) => <Button key={h.inicio} type="button" variant={inicio === h.inicio ? "default" : "outline"} disabled={!h.disponivel || busy} aria-pressed={inicio === h.inicio} aria-label={`${horaReserva(h.inicio)}${h.disponivel ? " disponível" : " indisponível"}`} onClick={() => setInicio(h.inicio)} className="h-11 px-1 tabular-nums">{horaReserva(h.inicio)}</Button>)}
                </div>
              )}
            </div>
          )}
          <Button type="submit" disabled={busy || !servico || (agendar && !reservaDisponivel(horarios, inicio))} className="bg-gradient-brand h-12 w-full text-base font-semibold text-primary-foreground shadow-glow">{busy ? (agendar ? "Reservando…" : "Entrando…") : agendar ? "Reservar horário" : "Entrar na fila"}</Button>
        </form>
      ) : (
        <p className="mt-5 rounded-2xl bg-card p-5 text-center text-sm shadow-soft">A fila está fechada no momento.</p>
      )}
      {minha && (
        <div className="mt-4 space-y-2">
          <Button
            type="button"
            onClick={ativarNotificacoes}
            disabled={pushBusy || pushAtivo}
            variant={pushAtivo ? "secondary" : "outline"}
            className="w-full"
          >
            {pushBusy
              ? "Ativando avisos…"
              : pushAtivo
                ? "Avisos ativados"
                : "Ativar avisos no celular"}
          </Button>
          {pushMensagem && (
            <p
              role="status"
              className={`text-center text-sm ${pushAtivo ? "text-success" : "text-destructive"}`}
            >
              {pushMensagem}
            </p>
          )}
        </div>
      )}

      {erro && <p role="alert" className="mt-3 text-sm text-destructive">{erro}</p>}

      <CombosCard conteudo={personalizacao} selecionado={semServico ? "" : servico} onEscolher={!minha && dados.aberta ? escolherCombo : undefined} />
<PlanosMensaisCard conteudo={personalizacao} slug={codigo} />
<PromocoesCard conteudo={personalizacao} />

      {dados.clientes.length > 0 && (
        <ol className="mt-6 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-soft">
          {dados.clientes.map((c, i) => (
            <li key={c.id} className={`flex items-center gap-3 px-4 py-3 text-sm ${c.id === minha?.id ? "font-semibold text-primary" : ""}`}>
              <span className="w-6 text-muted-foreground">{i + 1}º</span>
              <span className="flex-1">{c.nome}{c.id === minha?.id ? " (você)" : ""}</span>
              {c.status === "atendendo" && <span className="text-xs text-success">atendendo</span>}
            </li>
          ))}
        </ol>
      )}
    </Tela>
  );
}

function TelaCarregando() {
  return (
    <Tela>
      <div className="flex min-h-[70svh] flex-col items-center justify-center">
        <p role="status" className="sr-only">Carregando…</p>
        <p aria-hidden="true" className="text-shine text-center text-4xl font-semibold tracking-tight sm:text-5xl">Fila online</p>
      </div>
    </Tela>
  );
}

function Tela({ children }: { children: React.ReactNode }) {
  return (
    <main translate="no" className="min-h-svh bg-background px-4 py-8">
      <div className="mx-auto max-w-md">{children}</div>
    </main>
  );
}
