import { describe, expect, it } from "vitest";
import { apagarNotificacao, initialNotifications, temNotificacao } from "./notificacoes";

describe("notificações do menu", () => {
  it("indica estoque apenas quando há aviso de estoque", () => {
    expect(temNotificacao(initialNotifications, "/estoque")).toBe(true);
    expect(temNotificacao(initialNotifications.filter((n) => n.tone !== "stock"), "/estoque")).toBe(false);
  });
  it("indica contas apenas quando há aviso de despesa", () => {
    expect(temNotificacao(initialNotifications, "/contas")).toBe(true);
    expect(temNotificacao(initialNotifications.filter((n) => n.tone !== "bill"), "/contas")).toBe(false);
  });
  it("não indica itens sem avisos correspondentes", () => {
    for (const path of ["/dashboard", "/servicos", "/funcionarios", "/fila", "/assinantes", "/personalizar"]) {
      expect(temNotificacao(initialNotifications, path)).toBe(false);
    }
  });
  it("mantém o indicador até apagar o último aviso do item", () => {
    const remaining = apagarNotificacao(initialNotifications, "n1");
    expect(temNotificacao(remaining, "/estoque")).toBe(true);
    const cleared = apagarNotificacao(remaining, "n2");
    expect(temNotificacao(cleared, "/estoque")).toBe(false);
    expect(temNotificacao(cleared, "/contas")).toBe(true);
  });
});