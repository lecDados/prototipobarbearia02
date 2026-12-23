import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Crown, Send } from "lucide-react";
import wakoImg from "@/assets/wako.png";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Button } from "@/components/ui/button";
import type { ChatMessage, OpcaoChat } from "@/components/AppShell";

const SUGESTOES = ["Contas", "Assinantes", "Metas", "Estratégias", "Ganhos de hoje", "Estoque", "Agenda de hoje"];

export function ChatWako({
  messages,
  onSend,
  onOpcao,
}: {
  messages: ChatMessage[];
  onSend: (t: string) => void;
  onOpcao?: (o: OpcaoChat) => void;
}) {
  const [texto, setTexto] = useState("");

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    onSend(t);
    setTexto("");
  };
  const aoEnviar = (e: FormEvent) => {
    e.preventDefault();
    enviar();
  };
  const aoTeclar = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  };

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
          {messages.map((m, i) => {
            const ultima = i === messages.length - 1;
            return (
              <Message key={`${m.from}-${i}`} from={m.from === "bot" ? "assistant" : "user"}>
                <MessageContent
                  className={
                    m.pro
                      ? "w-full rounded-lg border border-pro-border bg-pro px-3.5 py-3 text-pro-foreground"
                      : m.from === "user"
                        ? "bg-gradient-brand rounded-2xl rounded-br-sm px-3.5 py-2 text-primary-foreground"
                        : "rounded-2xl rounded-tl-sm bg-accent/15 px-3.5 py-2.5 ring-1 ring-accent/30"
                  }
                >
                  {m.pro && <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase"><Crown size={15} aria-hidden="true" /> Recurso Pro</div>}
                  <MessageResponse>{m.text}</MessageResponse>
                  {ultima && m.opcoes && onOpcao && (
                    <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="Opções de resposta">
                      {m.opcoes.map((o) => (
                        <Button
                          key={o.label}
                          type="button"
                          variant="ghost"
                          onClick={() => onOpcao(o)}
                          className="h-8 rounded-full bg-primary/15 px-3.5 text-xs font-semibold text-primary ring-1 ring-primary/40 transition hover:bg-primary/25"
                        >
                          {o.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </MessageContent>
              </Message>
            );
          })}
        </ConversationContent>
        <ConversationScrollButton aria-label="Ir para a mensagem mais recente" />
      </Conversation>
      <div className="space-y-2 border-t border-border p-3">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Sugestões">
          {SUGESTOES.map((s) => (
            <Button
              key={s}
              type="button"
              variant="ghost"
              onClick={() => onSend(s)}
              className="h-8 shrink-0 rounded-full bg-secondary px-3.5 text-xs font-medium transition hover:bg-muted"
            >
              {s}
            </Button>
          ))}
        </div>
        <form onSubmit={aoEnviar} className="flex items-end gap-2">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={aoTeclar}
            rows={1}
            maxLength={500}
            placeholder="Pergunte sobre sua barbearia..."
            aria-label="Mensagem para o Wako"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl bg-background/60 px-3.5 py-2.5 text-sm outline-none ring-1 ring-border transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Enviar mensagem"
            disabled={!texto.trim()}
            className="bg-gradient-brand h-10 w-10 shrink-0 rounded-full text-primary-foreground disabled:opacity-40"
          >
            <Send size={17} aria-hidden="true" />
          </Button>
        </form>
      </div>
    </section>
  );
}
