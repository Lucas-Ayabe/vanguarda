import { notFound } from "next/navigation";

import { obterProposta } from "@/features/cotacao/server";

interface PlanoResumo {
  plano: string;
  nome: string;
  selecionado: boolean;
  qtd_servicos: number;
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  adicionais_marcados: string[];
  servicos?: Array<{ nome: string; detalhe?: string }>;
}

interface RetratoProposta {
  cliente: { nome: string; celular: string; email: string };
  vendedor_nome: string;
  vendedor_whatsapp: string;
  tipo: string;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  uf: string;
  regional: string;
  tabela: string;
  categoria: string | null;
  plano_selecionado: string | null;
  cobra_rastreador: boolean;
  participacao: { tipo: string; valor_centavos: number } | null;
  adesao_final_centavos: number;
  planos: PlanoResumo[];
}

export default async function PaginaProposta({
  params,
}: Readonly<{
  params: { token: string };
}>) {
  const proposta = await obterProposta(params.token);
  if (!proposta) {
    notFound();
  }

  const retrato = ((proposta.retrato as unknown) as RetratoProposta) ?? {};
  const planos = retrato.planos ?? [];
  const cliente = retrato.cliente ?? { nome: "", celular: "", email: "" };
  const validaAte = new Date(proposta.valida_ate);
  const expirada = validaAte < new Date();

  const linkWhatsApp = `https://wa.me/${retrato.vendedor_whatsapp ?? ""}?text=${encodeURIComponent(
    `Vanguardia Proteção Veicular - Proposta #${proposta.numero}\nCliente: ${cliente.nome ?? ""}\nVeículo: ${retrato.marca ?? ""} ${retrato.modelo ?? ""}\nValidade: ${proposta.valida_ate}`,
  )}`;

  return (
    <main className="pagina-proposta">
      <section className="cartao proposta">
        <div className="cabecalho-proposta">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <span className="numero">Proposta #{proposta.numero}</span>
        </div>

        {expirada ? (
          <p className="aviso expirada">
            Esta proposta expirou em {proposta.valida_ate}. Ainda está visível, mas os preços podem não estar mais vigentes.
          </p>
        ) : null}

        <dl className="dados-proposta">
          <dt>Cliente</dt>
          <dd>{cliente.nome}</dd>
          <dt>Celular</dt>
          <dd>{cliente.celular}</dd>
          <dt>E-mail</dt>
          <dd>{cliente.email}</dd>
          <dt>Veículo</dt>
          <dd>{retrato.marca} {retrato.modelo}</dd>
          <dt>Ano</dt>
          <dd>{retrato.ano_modelo ?? "não informado"}</dd>
          <dt>Valor FIPE</dt>
          <dd>R$ {retrato.valor_fipe_centavos / 100}</dd>
          <dt>UF</dt>
          <dd>{retrato.uf}</dd>
          <dt>Regional</dt>
          <dd>{retrato.regional}</dd>
          <dt>Tabela</dt>
          <dd>{retrato.tabela}</dd>
          <dt>Categoria</dt>
          <dd>{retrato.categoria ?? "—"}</dd>
          <dt>Status</dt>
          <dd>{proposta.status}</dd>
          {proposta.motivo ? (
            <>
              <dt>Motivo</dt>
              <dd>{proposta.motivo}</dd>
            </>
          ) : null}
          {proposta.teto_centavos !== null ? (
            <>
              <dt>Teto FIPE</dt>
              <dd>R$ {proposta.teto_centavos / 100}</dd>
            </>
          ) : null}
          <dt>Válida até</dt>
          <dd>{proposta.valida_ate}</dd>
        </dl>

        <h2>Planos</h2>
        <ul className="lista-planos">
          {planos.map((plano) => (
            <li key={plano.plano} className={plano.selecionado ? "selecionado" : ""}>
              <strong>{plano.nome}</strong>
              <ul>
                <li>Mensalidade original: R$ {plano.mensalidade_original_centavos / 100}</li>
                <li>Adicionais: R$ {plano.adicionais_centavos / 100}</li>
                <li>Mensalidade final: R$ {plano.mensalidade_final_centavos / 100}</li>
                <li>Adesão original: R$ {plano.adesao_original_centavos / 100}</li>
                <li>Adesão final: R$ {plano.adesao_final_centavos / 100}</li>
                <li>Serviços: {plano.qtd_servicos}</li>
                {plano.adicionais_marcados.length > 0 ? (
                  <li>Adicionais marcados: {plano.adicionais_marcados.join(", ")}</li>
                ) : null}
              </ul>
            </li>
          ))}
        </ul>

        <dl className="resumo-financeiro">
          <dt>Participação</dt>
          <dd>
            {retrato.participacao?.tipo ?? "—"}: R$ {retrato.participacao?.valor_centavos ?? 0 / 100}
          </dd>
          <dt>Adesão final</dt>
          <dd>R$ {retrato.adesao_final_centavos / 100}</dd>
          <dt>Cobra rastreador</dt>
          <dd>{retrato.cobra_rastreador ? "Sim" : "Não"}</dd>
        </dl>

        <p className="contato-vendedor">
          Vendedor: {retrato.vendedor_nome} · WhatsApp: {retrato.vendedor_whatsapp}
        </p>

        <a href={linkWhatsApp} rel="noopener noreferrer" target="_blank" className="botao whatsapp">
          Enviar por WhatsApp
        </a>
      </section>
    </main>
  );
}
