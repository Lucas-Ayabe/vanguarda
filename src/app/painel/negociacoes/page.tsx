import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";
import { listarNegociacoes } from "@/features/negociacao/server";
import { moverNegociacaoAction } from "@/features/negociacao/ui/actions";
import { ESTAGIOS } from "@/features/negociacao";

export default async function PaginaNegociacoes() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  const negociacoes = await listarNegociacoes(sessao.perfil.id);

  const porEstagio = ESTAGIOS.reduce(
    (acc, estagio) => {
      acc[estagio.valor] = negociacoes.filter((n) => n.estagio === estagio.valor);
      return acc;
    },
    {} as Record<string, typeof negociacoes>,
  );

  return (
    <main className="pagina-negociacoes">
      <section className="cartao">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Funil de Negociações</h1>
        <div className="funil">
          {ESTAGIOS.map((estagio) => (
            <section key={estagio.valor} className="coluna-estagio">
              <h3>{estagio.rotulo}</h3>
              <ul className="lista-negociacoes">
                {porEstagio[estagio.valor].map((n) => (
                  <li key={n.id} className="negociacao-item">
                    <strong>{n.cliente_nome}</strong> - {n.veiculo_marca} {n.veiculo_modelo}
                    <form action={moverNegociacaoAction} className="mover-estagio">
                      <input type="hidden" name="id" value={n.id} />
                      <input type="hidden" name="usuario_id" value={sessao.perfil.id} />
                      <select name="estagio" defaultValue={n.estagio}>
                        {ESTAGIOS.map((e) => (
                          <option key={e.valor} value={e.valor}>
                            {e.rotulo}
                          </option>
                        ))}
                      </select>
                      <button type="submit">Mover</button>
                    </form>
                    <a href={`/painel/negociacoes/${n.id}/cotacao`} className="botao-cotar">
                      Cotar
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}