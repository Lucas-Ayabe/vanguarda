import { carregarDadosReferencia, listarUsuarios } from "@/features/catalogo/ui/actions";

export default async function PaginaConfiguracao() {
  const dados = await carregarDadosReferencia();
  const usuarios = await listarUsuarios();

  return (
    <main className="configuracao-page">
      <h1>Configuração do Catálogo</h1>
      <section className="cadastro regional">
        <h2>Regionais</h2>
        <ul>
          {dados.regionais.map((r) => (
            <li key={r.id}>{r.nome} ({r.ufs.join(", ")})</li>
          ))}
        </ul>
      </section>
      <section className="cadastro base">
        <h2>Bases</h2>
        <ul>
          {dados.bases.map((b) => (
            <li key={b.id}>{b.nome} ({b.publico})</li>
          ))}
        </ul>
      </section>
      <section className="cadastro servico">
        <h2>Serviços</h2>
        <ul>
          {dados.servicos.map((s) => (
            <li key={s.id}>{s.nome} ({s.tipo})</li>
          ))}
        </ul>
      </section>
      <section className="cadastro adicional">
        <h2>Adicionais</h2>
        <ul>
          {dados.adicionais.map((a) => (
            <li key={a.id}>{a.nome} - {a.preco_centavos} centavos</li>
          ))}
        </ul>
      </section>
      <section className="cadastro plano">
        <h2>Planos</h2>
        <ul>
          {dados.planos.map((p) => (
            <li key={p.id}>{p.nome} ({p.tipo_veiculo})</li>
          ))}
        </ul>
      </section>
      <section className="cadastro tabela">
        <h2>Tabelas</h2>
        <ul>
          {dados.tabelas.map((t) => (
            <li key={t.id}>{t.nome} ({t.regional})</li>
          ))}
        </ul>
      </section>
      <section className="cadastro usuario">
        <h2>Usuários</h2>
        <ul>
          {usuarios.map((u) => (
            <li key={u.id}>{u.nome} ({u.perfil}) - {u.base.nome}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
