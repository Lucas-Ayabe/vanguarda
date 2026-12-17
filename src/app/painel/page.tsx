import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";

export default async function PaginaPainel() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  return (
    <main className="pagina-painel">
      <section className="cartao">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Painel</h1>
        <p className="texto">{sessao.perfil.nome}</p>
        <dl className="dados-perfil">
          <dt>Perfil</dt>
          <dd>{sessao.perfil.perfil}</dd>
          <dt>Base</dt>
          <dd>{sessao.perfil.base.nome}</dd>
          <dt>WhatsApp</dt>
          <dd>{sessao.perfil.whatsapp}</dd>
          <dt>E-mail</dt>
          <dd>{sessao.usuario.email}</dd>
        </dl>
      </section>
    </main>
  );
}
