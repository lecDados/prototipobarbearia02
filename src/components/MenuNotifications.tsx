import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Notification } from "@/lib/notificacoes";
import { useAvisosMenu, type AvisosMenu } from "@/hooks/use-avisos-menu";

const NotificationsContext = createContext<{
  notifications: Notification[]; // lista do sino: estoque e contas reais
  dismiss: (id: string) => void;
  avisos: AvisosMenu; // pontos do menu: Fila online, Contas, Assinantes e Estoque
} | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { avisos, notificacoes } = useAvisosMenu();
  const [apagadas, setApagadas] = useState<string[]>([]);
  const notifications = useMemo(() => notificacoes.filter((n) => !apagadas.includes(n.id)), [notificacoes, apagadas]);
  const dismiss = (id: string) => setApagadas((prev) => [...prev, id]);
  return <NotificationsContext.Provider value={{ notifications, dismiss, avisos }}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("NotificationsProvider is required");
  return context;
}

export function MenuNotificationDot({ path }: { path: string }) {
  const { avisos } = useNotifications();
  // Ponto real: aparece com novidade e some ao abrir a seção.
  if (avisos[path] !== true) return null;
  return <span role="status" aria-label="Notificações pendentes" className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-notification ring-2 ring-background" />;
}
