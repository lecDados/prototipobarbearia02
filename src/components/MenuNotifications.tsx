import { createContext, useContext, useState, type ReactNode } from "react";
import { apagarNotificacao, initialNotifications, temNotificacao, type Notification } from "@/lib/notificacoes";
import { useAvisosMenu, type AvisosMenu } from "@/hooks/use-avisos-menu";

const NotificationsContext = createContext<{
  notifications: Notification[];
  dismiss: (id: string) => void;
  avisos: AvisosMenu; // pontos reais do menu: Fila online, Contas e Assinantes
} | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const avisos = useAvisosMenu();
  const dismiss = (id: string) => setNotifications((prev) => apagarNotificacao(prev, id));
  return <NotificationsContext.Provider value={{ notifications, dismiss, avisos }}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("NotificationsProvider is required");
  return context;
}

export function MenuNotificationDot({ path }: { path: string }) {
  const { notifications, avisos } = useNotifications();
  // Fila online, Contas e Assinantes usam dados reais (some ao abrir a seção); os demais seguem os avisos de exemplo.
  const ativo = path in avisos ? avisos[path] === true : temNotificacao(notifications, path);
  if (!ativo) return null;
  return <span role="status" aria-label="Notificações pendentes" className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-notification ring-2 ring-background" />;
}
