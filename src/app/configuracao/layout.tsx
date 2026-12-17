import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { sairAction } from "@/features/usuarios/ui/actions";
import { obterSessao } from "@/features/usuarios/server";

export default async function LayoutConfiguracao({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const sessao = await obterSessao();
  if (!sessao || sessao.perfil.perfil !== "admin") {
    redirect("/login");
  }

  return (
    <div className="configuracao">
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
      <nav className="menu-configuracao">
        <a href="/configuracao">Catálogo</a>
      </nav>
      {children}
    </div>
  );
}
