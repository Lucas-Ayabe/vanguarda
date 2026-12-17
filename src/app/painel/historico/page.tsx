import { obterSessao } from "@/features/usuarios/server";
import { redirect } from "next/navigation";

export default async function PaginaHistorico() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  const admin = (await import("@/shared/infra/supabase/admin")).default;
  const usuarioId = sessao.perfil.id;

  const { data: cotacoes, error } = await admin.from("cotacoes").select("*").eq("usuario_id", usuarioId);

  if (error) {
    return (
      <main className="pagina-historico">
        <section className="cartao">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <h1>Histórico de Cotações</h1>
          <p>Erro ao carregar histórico</p>
        </section>
      </main>
    );
  }

  return (
    <main className="pagina-historico">
      <section className="cartao">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Histórico de Cotações</h1>
        {cotacoes.length === 0 ? (
          <p>Nenhuma cotação gerada ainda.</p>
        ) : (
          <ul>
            {cotacoes.map((c) => (
              <li key={c.numero}>
                <div className="dados-cotacao">
                  <span>Número: {c.numero}</span>
                  <span>Cliente: {c.cliente ?? "—"}</span>
                  <span>
                    Veículo:{" "}
                    {c.retrato?.marca ?? "—"} {c.retrato?.modelo ?? "—"}
                  </span>
                  <span>Data: {c.emitido_em ?? "—"}</span>
                  <span>Válida até: {c.valida_ate ?? "—"}</span>
                  <a
                    href={`/proposta/${c.numero}-${Date.now()}`}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Ver proposta
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}