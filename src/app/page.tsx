import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";

export default async function PaginaInicial() {
  const sessao = await obterSessao();
  redirect(sessao ? "/painel" : "/login");
  return null;
}
