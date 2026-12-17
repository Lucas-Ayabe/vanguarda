import "server-only";

import { criarUsuariosSupabase } from "./infra/usuarios.supabase";
import type {
  CredenciaisLogin,
  SessaoUsuario,
} from "./domain/entidades";
import type { UsuariosGateway } from "./use-cases/contratos";

const gateway: UsuariosGateway = criarUsuariosSupabase();

export function obterSessao(): Promise<SessaoUsuario | null> {
  return gateway.obterSessao();
}

export function autenticar(credenciais: CredenciaisLogin): Promise<SessaoUsuario> {
  return gateway.autenticar(credenciais);
}

export function sair(): Promise<void> {
  return gateway.sair();
}
