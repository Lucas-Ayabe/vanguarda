import type { CredenciaisLogin, SessaoUsuario } from "../domain/entidades";

export interface EstadoLogin {
  erro: string | null;
}

export interface UsuariosGateway {
  obterSessao(): Promise<SessaoUsuario | null>;
  autenticar(credenciais: CredenciaisLogin): Promise<SessaoUsuario>;
  sair(): Promise<void>;
}

export class ErroAutenticacao extends Error {
  constructor() {
    super("E-mail ou senha inválidos.");
    this.name = "ErroAutenticacao";
  }
}
