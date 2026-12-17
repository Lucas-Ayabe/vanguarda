import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { sairAction } from "@/features/usuarios/ui/actions";
import { obterSessao } from "@/features/usuarios/server";

export default async function LayoutPainel({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  return (
    <div className="painel">
      <header className="topo-painel">
        <div>
          <strong>Vanguardia Proteção Veicular</strong>
          <span>
            {sessao.perfil.nome} · {sessao.perfil.perfil} ·{" "}
            {sessao.perfil.base.nome}
          </span>
        </div>
        <form action={sairAction}>
          <button type="submit">Sair</button>
        </form>
      </header>
      {children}
    </div>
  );
}
