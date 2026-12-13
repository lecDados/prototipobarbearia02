import { createFileRoute, redirect } from "@tanstack/react-router";

// A página inicial (com o botão "Iniciar") foi removida:
// quem abre o endereço do sistema cai direto no dashboard.
// Se não estiver logado, o dashboard já leva para a tela de login.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
});
