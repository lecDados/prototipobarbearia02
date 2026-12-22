import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { iniciaisDe, nomeExibicao } from "@/lib/perfil";

export const CHAVE_PERFIL = ["perfil"] as const;

// Dados da conta logada. Quando o nome é editado, o app já recarrega as consultas (evento USER_UPDATED).
export function usePerfil() {
  const consulta = useQuery({
    queryKey: CHAVE_PERFIL,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return null;
      return { nome: nomeExibicao(user.user_metadata, user.email), email: user.email ?? "" };
    },
  });
  const nome = consulta.data?.nome ?? "";
  return { nome: nome || "Perfil", iniciais: nome ? iniciaisDe(nome) : "·", email: consulta.data?.email ?? "", nomeSalvo: nome };
}
