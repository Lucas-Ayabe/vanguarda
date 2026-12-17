"use client";

import { useActionState } from "react";

import { loginAction } from "./actions";
import type { EstadoLogin } from "../use-cases/contratos";

const estadoInicial: EstadoLogin = { erro: null };

export function LoginForm() {
  const [estado, formAction, pendente] = useActionState(
    loginAction,
    estadoInicial,
  );

  return (
    <form action={formAction} className="formulario">
      <label className="campo">
        <span>E-mail</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="campo">
        <span>Senha</span>
        <input
          name="senha"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      {estado.erro ? (
        <p className="erro" role="alert">
          {estado.erro}
        </p>
      ) : null}
      <button type="submit" disabled={pendente}>
        {pendente ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
