"use server";

import { redirect } from "next/navigation";

import type { CredenciaisLogin } from "../domain/entidades";
import { autenticar, sair } from "../server";
import type { EstadoLogin } from "../use-cases/contratos";

export async function loginAction(
  _estadoAnterior: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "");
  const senha = String(formData.get("senha") ?? "");

  if (!email || !senha) {
    return { erro: "Informe e-mail e senha." };
  }

  try {
    const credenciais: CredenciaisLogin = { email, senha };
    await autenticar(credenciais);
  } catch {
    return { erro: "E-mail ou senha inválidos." };
  }

  redirect("/painel");
}

export async function sairAction(): Promise<void> {
  await sair();
  redirect("/login");
}
