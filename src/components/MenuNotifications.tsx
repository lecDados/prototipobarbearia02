import { createContext, useContext, useState, type ReactNode } from "react";
import { apagarNotificacao, initialNotifications, temNotificacao, type Notification } from "@/lib/notificacoes";

const NotificationsContext = createContext<{
  notifications: Notification[];
  dismiss: (id: string) => void;
} | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const dismiss = (id: string) => setNotifications((prev) => apagarNotificacao(prev, id));
  return <NotificationsContext.Provider value={{ notifications, dismiss }}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("NotificationsProvider is required");
  return context;
}

export function MenuNotificationDot({ path }: { path: string }) {
  const { notifications } = useNotifications();
  if (!temNotificacao(notifications, path)) return null;
  return <span role="status" aria-label="Notificações pendentes" className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-notification ring-2 ring-background" />;
}