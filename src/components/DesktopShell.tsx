import { Component, Suspense, useEffect, useState, type ReactNode } from "react";
import { ClientOnly, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, CalendarDays, Clock3, Crown, Menu, PanelRightClose, PanelRightOpen, Scissors, Users, X } from "lucide-react";
import wakoImg from "@/assets/wako.png";
import { useFinanceiro } from "@/hooks/use-financeiro";
import { useDashboard } from "@/hooks/use-dashboard";
import { usePlanejamentos } from "@/lib/planejamentos";
import { useAssinantes } from "@/hooks/use-assinantes";
import { formatBRL } from "@/lib/financeiro";
import { diaSaoPaulo, horaReserva } from "@/lib/fila-horarios";
import { diaDe } from "@/lib/periodos";
import { Lancamentos } from "@/components/Lancamentos";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DesktopDashboard } from "@/components/DesktopDashboard";
import { getBotReply, navigation, NotificationBell, type ChatMessage, type OpcaoChat } from "@/components/AppShell";
import { ChatWako } from "@/components/WakoChat";
import { useDadosWako } from "@/hooks/use-dados-wako";
import { MenuNotificationDot } from "@/components/MenuNotifications";
import { WakoAlerts } from "@/components/WakoAlerts";
import { WakoAcenando } from "@/components/WakoAcenando";
import { BuscaGlobal } from "@/components/BuscaGlobal";
import { MenuPerfil } from "@/components/MenuPerfil";
import { usePerfil } from "@/hooks/use-perfil";


/** true só no navegador e quando a largura bate com a media query. */
export function useMidia(query: string) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const atualizar = () => setOk(m.matches);
    atualizar();
    m.addEventListener("change", atualizar);
    return () => m.removeEventListener("change", atualizar);
  }, [query]);
  return ok;
}

class Seguro extends Component<{ fallback: ReactNode; children: ReactNode }, { erro: boolean }> {
  override state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  override render() { return this.state.erro ? this.props.fallback : this.props.children; }
}

function ComAgenda({ render }: { render: (agenda?: ReturnType<typeof useDashboard>) => ReactNode }) {
  const fallback = render(undefined);
  return <ClientOnly fallback={fallback}><Seguro fallback={fallback}><Suspense fallback={fallback}><ComAgendaInterno render={render} /></Suspense></Seguro></ClientOnly>;
}
function ComAgendaInterno({ render }: { render: (agenda?: ReturnType<typeof useDashboard>) => ReactNode }) {
  return <>{render(useDashboard())}</>;
}

const mensagemInicial: ChatMessage = { from: "bot", text: "Olá, Vanio! Posso ajudar com **métricas, ganhos, perdas, estoque e agenda**. O que você quer saber?" };

function Perfil({ financeiro, compacto = false }: { financeiro: ReturnType<typeof useFinanceiro>; compacto?: boolean }) {
  const { itens } = usePlanejamentos();
  const meta = itens.reduce((t, p) => t + p.meta, 0);
  const guardado = itens.reduce((t, p) => t + p.guardado, 0);
  const pct = meta > 0 ? Math.min(100, Math.round((guardado / meta) * 100)) : 0;
  const perfil = usePerfil();
  if (compacto) return <div className="bg-gradient-brand flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-primary-foreground" aria-label={perfil.nome}>{perfil.iniciais}</div>;
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <div className="bg-gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-primary-foreground">{perfil.iniciais}</div>
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{perfil.nome}</p><p className="text-xs text-muted-foreground">Barbeiro</p></div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Saldo total</p>
      <p className="text-2xl font-semibold">{financeiro.pronto ? formatBRL(financeiro.saldo) : "—"}</p>
      {meta > 0 && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-muted-foreground"><span>Metas</span><span>{pct}%</span></div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progresso das metas" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="bg-gradient-brand h-full rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}

function ChatWakoAntigo({ messages, onSend }: { messages: ChatMessage[]; onSend: (t: string) => void }) {
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft" aria-label="Chat do Wako">
      <div className="bg-gradient-brand flex items-center gap-3 px-4 py-3 text-primary-foreground">
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[#e8e8e8]/90 bg-black">
          <img src={wakoImg} alt="Wako" draggable={false} className="h-full w-full scale-[1.08] object-cover object-[50%_30%]" />
        </div>
        <div><p className="text-sm font-semibold">Wako</p><p className="text-xs opacity-80">Assistente pessoal</p></div>
      </div>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="gap-3 p-4">
          {messages.map((m, i) => (
            <Message key={`${m.from}-${i}`} from={m.from === "bot" ? "assistant" : "user"}>
              <MessageContent className={m.pro ? "w-full rounded-lg border border-pro-border bg-pro px-3.5 py-3 text-pro-foreground" : m.from === "user" ? "bg-gradient-brand rounded-2xl px-3.5 py-2 text-primary-foreground" : "px-0 py-1"}>
                {m.pro && <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase"><Crown size={15} aria-hidden="true" /> Recurso Pro</div>}
                <MessageResponse>{m.text}</MessageResponse>
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para a mensagem mais recente" />
      </Conversation>
      <div className="border-t border-border p-3">
        <PromptInput onSubmit={({ text }) => onSend(text)} className="border-border bg-background/60">
          <PromptInputTextarea placeholder="Pergunte sobre sua barbearia..." className="min-h-12 py-2.5" />
          <PromptInputFooter className="justify-end py-2">
            <PromptInputSubmit aria-label="Enviar mensagem" className="bg-gradient-brand rounded-full text-primary-foreground" />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </section>
  );
}

function ContratarPlano() {
  const [aberto, setAberto] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setAberto((v) => !v)} className="flex h-12 w-full items-center rounded-lg border border-pro-border bg-pro/70 px-4 text-sm font-semibold text-pro-foreground transition active:scale-[0.97]">
        <Crown size={19} className="mr-3" aria-hidden="true" /> Contratar plano
        <span className="ml-auto rounded-full bg-pro-foreground/15 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase">Pro</span>
      </button>
      {aberto && <p className="mt-2 rounded-lg border border-pro-border/60 bg-pro/50 px-3.5 py-2.5 text-xs text-pro-foreground">A conexão com o WhatsApp está disponível apenas no plano Pro.</p>}
    </div>
  );
}

function VisaoGeral({ agenda, financeiro }: { agenda: ReturnType<typeof useDashboard> | undefined; financeiro: ReturnType<typeof useFinanceiro> }) {
  const [periodo, setPeriodo] = useState<"dia" | "mes">("dia");
  const { pronto: assinantesPronto, resumo: resumoAssinantes } = useAssinantes();
  const hoje = diaSaoPaulo();
  const atendidos = financeiro.lancamentos.filter((l) => {
    if (l.tipo !== "entrada") return false;
    const d = diaDe(l.criadoEm);
    return periodo === "dia" ? d === hoje : d.slice(0, 7) === hoje.slice(0, 7);
  }).length;
  const proximos = agenda ? agenda.agenda.filter((a) => a.agendado_em).slice(0, 3) : [];
  const card = "min-w-0 rounded-lg border border-border bg-card p-4 shadow-soft";
  return (
    <section aria-label="Visão geral" className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
      <article className={card}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={15} /> Agendamentos</div>
        <p className="mt-2 text-2xl font-semibold">{agenda ? agenda.agenda.length : "—"}</p>
        <p className="text-xs text-muted-foreground">{agenda ? `${agenda.agendamentosHoje} horários hoje` : "—"}</p>
      </article>
      <article className={card}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2 truncate text-xs text-muted-foreground"><Users size={15} className="shrink-0" /> Clientes atendidos</span>
          <div role="tablist" aria-label="Período" className="grid shrink-0 grid-cols-2 gap-1 rounded-full bg-secondary p-0.5">
            {(["dia", "mes"] as const).map((p) => (
              <button key={p} type="button" role="tab" aria-selected={periodo === p} onClick={() => setPeriodo(p)} className={`h-6 rounded-full px-2 text-[11px] font-medium ${periodo === p ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{p === "dia" ? "Dia" : "Mês"}</button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-2xl font-semibold">{financeiro.pronto ? atendidos : "—"}</p>
        <p className="text-xs text-muted-foreground">{periodo === "dia" ? "Hoje" : "Neste mês"}</p>
      </article>
      <article className={card}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock3 size={15} /> Próximos horários</div>
        {proximos.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Sem horários reservados</p> : (
          <ul className="mt-2 space-y-1">
            {proximos.map((a) => <li key={a.id} className="flex gap-2 text-sm"><strong className="tabular-nums">{a.agendado_em ? horaReserva(a.agendado_em) : ""}</strong><span className="truncate text-muted-foreground">{a.nome}</span></li>)}
          </ul>
        )}
      </article>
      <Link
        to="/assinantes"
        aria-label="Ir para a seção de assinantes"
        className={`${card} flex flex-col transition hover:bg-secondary/40`}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Crown size={15} className="shrink-0" /> <span className="truncate">Assinantes</span>
          <ArrowUpRight size={15} className="ml-auto shrink-0" aria-hidden="true" />
        </div>
        <p className="mt-2 text-2xl font-semibold">{assinantesPronto ? resumoAssinantes.quantidade : "—"}</p>
        <p className="text-xs text-muted-foreground">{assinantesPronto ? `${formatBRL(resumoAssinantes.totalMensal)}/mês` : "—"}</p>
      </Link>
    </section>
  );
}

function AcessoRapido() {
  return (
    <nav aria-label="Acesso rápido" className="flex gap-1.5 overflow-x-auto rounded-full border border-border bg-card p-1.5 shadow-soft">
      {navigation.map((item) => (
        <Link key={item.to} to={item.to} className="flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-medium whitespace-nowrap transition"
          activeProps={{ className: "bg-gradient-brand text-primary-foreground shadow-glow" }}
          inactiveProps={{ className: "text-foreground hover:bg-secondary/70" }}>
          <item.icon size={15} /> {item.label.replace(" e Carteira", "").replace("Catálogo de serviços", "Serviços")}
        </Link>
      ))}
    </nav>
  );
}

const CHAVE_LANC = "painel:lancamentos-aberto";

function LegacyDesktopShell({ children }: { children: ReactNode }) {
  const financeiro = useFinanceiro();
  const largo = useMidia("(min-width: 1024px)");
  const path = useRouterState({ select: (s) => s.location.pathname });
  const fixa = largo && (path === "/dashboard" || path === "/contas");
  const [lancAberto, setLancAberto] = useState(false);
  const [chatAberto, setChatAberto] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([mensagemInicial]);
  useEffect(() => { setLancAberto(sessionStorage.getItem(CHAVE_LANC) === "1"); }, []);
  const alternarLanc = () => setLancAberto((v) => { sessionStorage.setItem(CHAVE_LANC, v ? "0" : "1"); return !v; });
  const mostrarLanc = fixa || lancAberto;

  return (
    <ComAgenda render={(agenda) => {
      const enviar = (valor: string) => {
        const text = valor.trim();
        if (!text) return;
        setMessages((prev) => [...prev, { from: "user", text }, getBotReply(text, financeiro, agenda)]);
      };
      return (
        <div className="relative z-10 flex h-dvh overflow-hidden">
          {largo ? (
            <aside className="flex w-[300px] shrink-0 flex-col gap-3 border-r border-border p-4">
              <Perfil financeiro={financeiro} />
              <ChatWako messages={messages} onSend={enviar} />
              <ContratarPlano />
            </aside>
          ) : (
            <aside className="flex w-[72px] shrink-0 flex-col items-center gap-4 border-r border-border py-4">
              <Perfil financeiro={financeiro} compacto />
              <button type="button" aria-label="Abrir chat do Wako" onClick={() => setChatAberto(true)} className="h-11 w-11 overflow-hidden rounded-full border-2 border-[#e8e8e8]/90 bg-black shadow-glow">
                <img src={wakoImg} alt="" draggable={false} className="h-full w-full scale-[1.08] object-cover object-[50%_30%]" />
              </button>
            </aside>
          )}
          {!largo && chatAberto && (
            <>
              <div className="fixed inset-0 z-40 bg-black/55" onClick={() => setChatAberto(false)} aria-hidden="true" />
              <div className="fixed inset-y-0 left-0 z-50 flex w-[340px] flex-col gap-3 bg-background p-4 shadow-soft">
                <button type="button" aria-label="Fechar chat" onClick={() => setChatAberto(false)} className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-border"><X size={18} /></button>
                <Perfil financeiro={financeiro} />
                <ChatWako messages={messages} onSend={enviar} />
                <ContratarPlano />
              </div>
            </>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            <VisaoGeral agenda={agenda} financeiro={financeiro} />
            <AcessoRapido />
            <div className="min-h-0 flex-1 overflow-y-auto rounded-lg px-1 pb-10 [&>*:first-child]:mt-0">{children}</div>
          </div>

          {fixa ? (
            <aside aria-label="Lançamentos" className="w-[320px] shrink-0 overflow-y-auto border-l border-border p-4 [&>section]:mt-0">
              <Lancamentos financeiro={financeiro} />
            </aside>
          ) : (
            <>
              <aside className="flex w-10 shrink-0 flex-col items-center border-l border-border pt-4">
                <button type="button" onClick={alternarLanc} aria-label={mostrarLanc ? "Fechar lançamentos" : "Abrir lançamentos"} aria-expanded={mostrarLanc} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
                  {mostrarLanc ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}
                </button>
              </aside>
              {mostrarLanc && (largo ? (
                <aside aria-label="Lançamentos" className="w-[320px] shrink-0 overflow-y-auto border-l border-border p-4 [&>section]:mt-0"><Lancamentos financeiro={financeiro} /></aside>
              ) : (
                <>
                  <div className="fixed inset-0 z-40 bg-black/55" onClick={alternarLanc} aria-hidden="true" />
                  <aside aria-label="Lançamentos" className="fixed inset-y-0 right-0 z-50 w-[340px] overflow-y-auto bg-background p-4 shadow-soft [&>section]:mt-0"><Lancamentos financeiro={financeiro} /></aside>
                </>
              ))}
            </>
          )}
        </div>
      );
    }} />
  );
}


function PlanoVidro({ compacto }: { compacto: boolean }) {
  const [aberto, setAberto] = useState(false);
  return <section className="desktop-glass desktop-plan">
    {!compacto && <div className="flex items-center gap-2"><Crown size={17} className="shrink-0" /><p className="text-sm font-medium">Contratar plano</p></div>}
    {!compacto && <p className="mt-2 text-[11px] text-muted-foreground">Desbloqueie todos os recursos</p>}
    <Button variant="outline" title="Contratar plano" aria-expanded={aberto} className={compacto ? "desktop-pill w-full" : "desktop-pill mt-3 w-full"} onClick={() => setAberto((v) => !v)}>{compacto ? <Crown size={15} /> : "Upgrade"}</Button>
    {aberto && <p role="status" className={compacto ? "desktop-plan-notice" : "mt-3 text-xs text-muted-foreground"}>A conexão com o WhatsApp está disponível apenas no plano Pro.</p>}
  </section>;
}

export function DesktopShell({ children, showChat = true }: { children: ReactNode; showChat?: boolean }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  // The public welcome screen keeps the exact previous presentation.
  if (path === "/") return <LegacyDesktopShell>{children}</LegacyDesktopShell>;
  return <GlassDesktopShell showChat={showChat}>{children}</GlassDesktopShell>;
}

function GlassDesktopShell({ children, showChat }: { children: ReactNode; showChat: boolean }) {
  const financeiro = useFinanceiro();
  const largo = useMidia("(min-width: 1024px)");
  const path = useRouterState({ select: (s) => s.location.pathname });
  const dashboard = path === "/dashboard";
    const navigate = useNavigate();
    const dadosWako = useDadosWako();
  const [menuAberto, setMenuAberto] = useState(false);
  useEffect(() => setMenuAberto(false), [path]);
  const [avisoNovo, setAvisoNovo] = useState(0);
  const [chatAberto, setChatAberto] = useState(false);
  const [lancAberto, setLancAberto] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([mensagemInicial]);
  useEffect(() => { setLancAberto(sessionStorage.getItem(CHAVE_LANC) === "1"); }, []);
  const alternarLanc = () => setLancAberto((v) => { sessionStorage.setItem(CHAVE_LANC, v ? "0" : "1"); return !v; });
  return <ComAgenda render={(agenda) => {
    const enviar = (valor: string) => {
      const text = valor.trim();
           if (text) setMessages((prev) => [...prev, { from: "user", text }, getBotReply(text, financeiro, agenda, dadosWako)]);
    };
        const escolher = (o: OpcaoChat) => {
      if (o.enviar) { enviar(o.enviar); return; }
      const resposta: ChatMessage[] = o.resposta ? [{ from: "bot", text: o.resposta }] : [];
      setMessages((prev) => [...prev, { from: "user", text: o.label }, ...resposta]);
      if (o.to) {
        void navigate({ to: o.to });
        if (!largo) setChatAberto(false);
      }
    };
    const menu = (expandido: boolean) => <>
      {expandido ? <Link to="/dashboard" onClick={() => setMenuAberto(false)} className="desktop-logo"><Scissors size={24} className="shrink-0" /><span className="text-sm font-semibold">Black Studio</span></Link> : <Button variant="ghost" aria-label="Expandir menu" onClick={() => setMenuAberto(true)} className="desktop-logo"><Menu size={22} /></Button>}
      <nav aria-label={expandido ? "Menu principal" : "Menu compacto"} className="desktop-navigation">
        {navigation.map((item) => <Link key={item.to} to={item.to} onClick={() => setMenuAberto(false)} title={item.label} aria-label={item.label} className="desktop-nav-item" activeProps={{ className: "desktop-nav-active" }}><span className="relative shrink-0"><item.icon size={18} strokeWidth={1.5} /><MenuNotificationDot path={item.to} /></span>{expandido && <span className="truncate">{item.to === "/dashboard" ? "Dashboard" : item.to === "/servicos" ? "Catálogo" : item.label}</span>}</Link>)}
      </nav>
      <PlanoVidro compacto={!expandido} />
    </>;
    return <div className="desktop-workspace" data-dashboard={dashboard}>
      <div className="desktop-window">
        <aside className="desktop-sidebar" aria-label="Navegação do painel">
          {menu(largo)}
        </aside>
        <div className="desktop-main">
          <header className="desktop-topbar">
            <div className="desktop-mobile-brand"><Button variant="ghost" size="icon" aria-label="Abrir menu" onClick={() => setMenuAberto(true)}><Menu size={20} /></Button><Link to="/dashboard" className="text-sm font-semibold">Black Studio</Link></div>
           <BuscaGlobal />
            <div className="desktop-topbar-widgets">
              <MenuPerfil />
              <div className="desktop-balance-pill"><span className="desktop-balance-label text-muted-foreground">Saldo total</span><strong className="font-semibold">{financeiro.pronto ? formatBRL(financeiro.saldo) : "—"}</strong></div>
              <NotificationBell />
              {!dashboard && <Button variant="outline" size="icon" title="Lançamentos" aria-label={lancAberto ? "Fechar lançamentos" : "Abrir lançamentos"} aria-expanded={lancAberto} onClick={alternarLanc} className="desktop-pill h-9 w-9 shrink-0">{lancAberto ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}</Button>}
            </div>
          </header>
          <div className="desktop-scroll" aria-label="Conteúdo do painel">
            {dashboard && <DesktopDashboard agenda={agenda} financeiro={financeiro} />}
            <div className="desktop-page-content">{children}</div>
            {dashboard && <div className="desktop-dashboard-wallet"><section className="desktop-glass flex items-center justify-between gap-4 p-6"><p className="text-sm text-muted-foreground">Saldo da carteira</p><strong className="desktop-key-number">{financeiro.pronto ? formatBRL(financeiro.saldo) : "—"}</strong></section><Lancamentos financeiro={financeiro} /></div>}
          </div>
        </div>
      </div>
      <Dialog open={menuAberto} onOpenChange={setMenuAberto}><DialogContent className="desktop-menu-dialog"><DialogTitle className="sr-only">Menu do painel</DialogTitle><DialogDescription className="sr-only">Black Studio</DialogDescription>{menu(true)}</DialogContent></Dialog>
      {showChat && <div className="desktop-wako-anchor">
                <Button variant="ghost" aria-label={chatAberto ? "Fechar chat do Wako" : "Abrir chat do Wako"} aria-expanded={chatAberto} onClick={() => setChatAberto((v) => !v)} className="desktop-wako-trigger"><WakoAcenando sinal={messages.length + avisoNovo} /></Button>
                <WakoAlerts financeiro={financeiro} aberto={chatAberto} onOpen={() => setChatAberto((v) => !v)} onNovoAviso={() => setAvisoNovo((n) => n + 1)} />
                {largo && chatAberto && <div className="desktop-chat-panel"><Button variant="ghost" size="icon" aria-label="Fechar chat" className="desktop-chat-close" onClick={() => setChatAberto(false)}><X size={17} /></Button><ChatWako messages={messages} onSend={enviar} onOpcao={escolher} /></div>}
      </div>}
            {showChat && !largo && <Dialog open={chatAberto} onOpenChange={setChatAberto}><DialogContent className="desktop-chat-sheet"><DialogTitle className="sr-only">Chat do Wako</DialogTitle><DialogDescription className="sr-only">Assistente pessoal</DialogDescription><ChatWako messages={messages} onSend={enviar} onOpcao={escolher} /></DialogContent></Dialog>}
      {!dashboard && lancAberto && <><Button variant="ghost" aria-label="Fechar painel de lançamentos" className="desktop-panel-scrim" onClick={alternarLanc} /><div className="desktop-ledger-panel desktop-glass" aria-label="Lançamentos"><div className="flex justify-end"><Button variant="ghost" size="icon" aria-label="Fechar lançamentos" onClick={alternarLanc}><X size={18} /></Button></div><Lancamentos financeiro={financeiro} /></div></>}
    </div>;
  }} />;
}
