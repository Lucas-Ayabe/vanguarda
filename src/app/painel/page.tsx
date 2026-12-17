import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";

export default async function PaginaPainel() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }
  redirect("/inicio");
}
