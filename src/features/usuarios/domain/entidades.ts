export type PerfilUsuario = "admin" | "vendedor";

export interface BaseResumo {
  id: string;
  nome: string;
}

export interface Perfil {
  id: string;
  nome: string;
  whatsapp: string;
  base_id: string;
  perfil: PerfilUsuario;
}

export interface PerfilComBase extends Perfil {
  base: BaseResumo;
}

export interface UsuarioAuth {
  id: string;
  email: string;
}

export interface SessaoUsuario {
  usuario: UsuarioAuth;
  perfil: PerfilComBase;
}

export interface CredenciaisLogin {
  email: string;
  senha: string;
}

export interface PerfilInput {
  email: string;
  nome: string;
  whatsapp: string;
  base_id: string;
  perfil: PerfilUsuario;
}
