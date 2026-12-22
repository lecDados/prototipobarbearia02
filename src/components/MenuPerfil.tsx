import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, Pencil, Repeat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CHAVE_PERFIL, usePerfil } from "@/hooks/use-perfil";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Card de perfil da barra superior (só aparência): ao clicar abre Editar, Trocar de usuário e Sair.
export function MenuPerfilView({
  nome,
  iniciais,
  email,
  onEditar,
  onTrocar,
  onSair,
  aberto,
}: {
  nome: string;
  iniciais: string;
  email: string;
  onEditar: () => void;
  onTrocar: () => void;
  onSair: () => void;
  aberto?: boolean;
}) {
  return (
    <DropdownMenu defaultOpen={aberto} modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="desktop-profile-pill" aria-label={`Menu do perfil de ${nome}`}>
          <span className="desktop-avatar h-6 w-6 text-[10px]">{iniciais}</span>
          <span className="desktop-profile-name">{nome}</span>
          <ChevronDown size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-semibold">{nome}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onEditar}>
          <Pencil size={15} aria-hidden="true" /> Editar perfil
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onTrocar}>
          <Repeat size={15} aria-hidden="true" /> Trocar de usuário
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSair} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
          <LogOut size={15} aria-hidden="true" /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FormEditarPerfil({ nomeAtual, email, onFechar }: { nomeAtual: string; email: string; onFechar: () => void }) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState(nomeAtual);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const limpo = nome.trim();
    if (limpo.length < 2) return setErro("Informe seu nome (mínimo 2 letras).");
    setSalvando(true);
    setErro("");
    const { error } = await supabase.auth.updateUser({ data: { full_name: limpo } });
    if (error) {
      setErro("Não foi possível salvar. Tente novamente.");
      setSalvando(false);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: CHAVE_PERFIL });
    onFechar();
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Editar perfil</DialogTitle>
        <DialogDescription>O nome aparece no card do topo e no menu.</DialogDescription>
      </DialogHeader>
      <label className="block space-y-1">
        <span className="text-xs text-muted-foreground">Nome</span>
        <input
          autoFocus
          required
          maxLength={60}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Seu nome"
          className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
      </label>
      {email && (
        <label className="block space-y-1">
          <span className="text-xs text-muted-foreground">E-mail (não pode ser alterado aqui)</span>
          <input value={email} readOnly disabled className="w-full cursor-not-allowed rounded-lg border border-border bg-background/30 px-3 py-2 text-sm text-muted-foreground" />
        </label>
      )}
      {erro && <p role="alert" className="text-xs text-destructive">{erro}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onFechar}>Cancelar</Button>
        <Button type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</Button>
      </div>
    </form>
  );
}

export function MenuPerfil() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const perfil = usePerfil();
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState("");

  // "Trocar de usuário" e "Sair" encerram a sessão e levam para a tela de login
  const encerrarSessao = async () => {
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
      await navigate({ to: "/auth", replace: true });
    } catch {
      setErro("Não foi possível sair da conta.");
    }
  };

  return (
    <>
      <MenuPerfilView nome={perfil.nome} iniciais={perfil.iniciais} email={perfil.email} onEditar={() => setEditando(true)} onTrocar={() => void encerrarSessao()} onSair={() => void encerrarSessao()} />
      {erro && <span role="alert" className="sr-only">{erro}</span>}
      <Dialog open={editando} onOpenChange={setEditando}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-sm rounded-lg">
          {editando && <FormEditarPerfil nomeAtual={perfil.nomeSalvo} email={perfil.email} onFechar={() => setEditando(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
