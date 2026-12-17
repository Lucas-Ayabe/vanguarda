import "server-only";

import { criarClienteSupabaseServer } from "@/shared/infra/supabase/server";
import type {
  PerfilComBase,
  SessaoUsuario,
} from "../domain/entidades";
import {
  ErroAutenticacao,
  type UsuariosGateway,
} from "../use-cases/contratos";

interface PerfilRow {
  id: string;
  nome: string;
  whatsapp: string;
  base_id: string;
  perfil: "admin" | "vendedor";
  bases: { id: string; nome: string } | null;
}

async function obterSessaoDoCliente(
  cliente: Awaited<ReturnType<typeof criarClienteSupabaseServer>>,
): Promise<SessaoUsuario | null> {
  const {
    data: dadosSessao,
    error: usuarioError,
  } = await cliente.auth.getUser();
  const usuario = dadosSessao.user;

  if (usuarioError || !usuario) {
    return null;
  }

  const { data: perfil, error: perfilError } = await cliente
    .from("perfis")
    .select("id, nome, whatsapp, base_id, perfil, bases(id, nome)")
    .eq("id", usuario.id)
    .maybeSingle<PerfilRow>();

  if (perfilError || !perfil || !perfil.bases) {
    return null;
  }

  const perfilComBase: PerfilComBase = {
    id: perfil.id,
    nome: perfil.nome,
    whatsapp: perfil.whatsapp,
    base_id: perfil.base_id,
    perfil: perfil.perfil,
    base: { id: perfil.bases.id, nome: perfil.bases.nome },
  };

  return {
    usuario: { id: usuario.id, email: usuario.email ?? "" },
    perfil: perfilComBase,
  };
}

export function criarUsuariosSupabase(): UsuariosGateway {
  return {
    async obterSessao() {
      const cliente = await criarClienteSupabaseServer();
      return obterSessaoDoCliente(cliente);
    },
    async autenticar(credenciais) {
      const cliente = await criarClienteSupabaseServer();
      const { data, error } = await cliente.auth.signInWithPassword({
        email: credenciais.email,
        password: credenciais.senha,
      });

      if (error || !data.session) {
        throw new ErroAutenticacao();
      }

      const sessao = await obterSessaoDoCliente(cliente);
      if (!sessao) {
        throw new ErroAutenticacao();
      }

      return sessao;
    },
    async sair() {
      const cliente = await criarClienteSupabaseServer();
      await cliente.auth.signOut();
    },
  };
}
