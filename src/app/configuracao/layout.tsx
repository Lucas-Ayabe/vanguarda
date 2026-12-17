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
        <nav className="menu-painel">
          <a href="/inicio">Início</a>
          <a href="/painel/negociacoes">Negociações</a>
          <a href="/nova-negociacao">Nova negociação</a>
          <a href="/configuracao">Configuração</a>
        </nav>
      </header>
      {children}
    </div>
  );
}
