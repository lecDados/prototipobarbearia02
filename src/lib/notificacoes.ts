export type Notification = { id: string; title: string; detail: string; tone: "stock" | "bill" };

export const initialNotifications: Notification[] = [
  { id: "n1", title: "Estoque crítico", detail: "Lâminas descartáveis: apenas 3 un. restantes.", tone: "stock" },
  { id: "n2", title: "Estoque baixo", detail: "Óleo para barba: apenas 6 un. restantes.", tone: "stock" },
  { id: "n3", title: "Despesa a pagar", detail: "Aluguel — vence dia 05/10.", tone: "bill" },
  { id: "n4", title: "Despesa a pagar", detail: "Conta de luz — vence dia 08/10.", tone: "bill" },
  { id: "n5", title: "Despesa a pagar", detail: "Conta de água — vence dia 10/10.", tone: "bill" },
];

export function temNotificacao(notifications: readonly Notification[], path: string) {
  return notifications.some((n) => (n.tone === "stock" ? "/estoque" : "/contas") === path);
}

export function apagarNotificacao(notifications: readonly Notification[], id: string) {
  return notifications.filter((n) => n.id !== id);
}