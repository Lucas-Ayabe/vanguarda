import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";
import { listarNegociacoes } from "@/features/negociacao/server";

export default async function PaginaInicio() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  const negociacoes = await listarNegociacoes(sessao.perfil.id);

  const abertas = negociacoes.filter(
    (n) => n.estagio !== "venda" && n.estagio !== "perdida",
  ).length;
  const propostas = negociacoes.filter((n) => n.estagio === "cotacao").length;
  const vendas = negociacoes.filter((n) => n.estagio === "venda").length;

  return (
    <main className="pagina-inicio">
      <section className="cartao">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Início</h1>
        <p className="texto">
          Bem-vindo(a), {sessao.perfil.nome} ({sessao.perfil.perfil}).
        </p>
        <dl className="resumo">
          <dt>Negociações abertas</dt>
          <dd>{abertas}</dd>
          <dt>Propostas enviadas</dt>
          <dd>{propostas}</dd>
          <dt>Vendas fechadas</dt>
          <dd>{vendas}</dd>
        </dl>
        <form action="/nova-negociacao" className="acao">
          <button type="submit">Nova Negociação</button>
        </form>
      </section>
    </main>
  );
}
