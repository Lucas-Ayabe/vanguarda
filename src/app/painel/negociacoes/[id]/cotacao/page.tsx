"use client";

import { useRouter } from "next/router";
import { useState } from "react";

import { obterSessao } from "@/features/usuarios/server";
import { listarNegociacoes } from "@/features/negociacao/server";
import { moverNegociacao } from "@/features/negociacao/server";
import { cotar } from "@/features/cotacao/domain/cotar";
import { criarGerarCotacao } from "@/features/cotacao/use-cases/gerar-cotacao";
import { criarCotacaoMemory } from "@/features/cotacao/infra/cotacao.memory";
import { carregarDadosReferencia } from "@/features/catalogo/server";
import type { DadosReferencia } from "@/features/cotacao/domain/contratos";
import type { GerarCotacaoInput } from "@/features/cotacao";

export default async function PaginaCotacao() {
  const router = useRouter();
  const negociacaoId = router.query.id as string;

  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  const negociacoes = await listarNegociacoes(sessao.perfil.id);
  const negociacao = negociacoes.find((n) => n.id === negociacaoId);
  if (!negociacao) {
    redirect("/painel/negociacoes");
  }

  const dadosRef = await carregarDadosReferencia();
  const repositorio = criarCotacaoMemory();
  const gerarCotacaoUC = criarGerarCotacao(repositorio);

  const [status, setStatus] = useState<string | null>(null);
  const [retrato, setRetrato] = useState<any>(null);
  const [ajustes, setAjustes] = useState<{
    plano?: string;
    cupom_pct?: number;
    adesao?: number;
    adicionais?: string[];
  }>({});

  const entradaBase = {
    data: new Date().toISOString().split("T")[0],
    base: negociacao.base_id,
    uf: negociacao.veiculo_uf,
    tipo: negociacao.veiculo_tipo as "carro" | "moto" | "caminhao",
    marca: negociacao.veiculo_marca,
    modelo: negociacao.veiculo_modelo,
    ano_modelo: negociacao.veiculo_ano,
    valor_fipe_centavos: negociacao.veiculo_valor_fipe_centavos,
    cupom_pct: null,
    adesoes: {},
  };

  async function recalcular() {
    const planoRef =
      ajustes.plano ||
      (retrato?.planos.find((p) => p.selecionado)?.plano ?? "essencial");
    const entradaAjustada = {
      ...entradaBase,
      cupom_pct: ajustes.cupom_pct ?? null,
      adesoes:
        ajustes.adesao !== undefined
          ? { [planoRef]: ajustes.adesao }
          : {},
    };

    const saida = cotar(entradaAjustada, dadosRef);
    const retr = gerarCotacaoUC.gerarCotacao(entradaAjustada, dadosRef);
    setStatus(saida.status);
    setRetrato(retr);
  }

  async function handleGerar() {
    if (!negociacao) return;

    const input: GerarCotacaoInput = {
      negociacao_id: negociacao.id,
      entrada: {
        ...entradaBase,
        cupom_pct: ajustes.cupom_pct ?? null,
      },
      cliente: {
        nome: negociacao.cliente_nome,
        celular: negociacao.cliente_celular,
        email: "",
      },
      vendedor: {
        usuario_id: sessao.perfil.id,
        nome: sessao.perfil.nome,
        whatsapp: sessao.perfil.whatsapp,
      },
    };

    try {
      const retr = await gerarCotacaoUC.gerarCotacao(input, dadosRef);
      setStatus("sucesso");
      setRetrato(retr);

      await moverNegociacao({
        id: negociacao.id,
        estagio: "cotacao",
        usuario_id: sessao.perfil.id,
      });

      const numero = retr.numero;
      const token = `${numero}-${Date.now()}`;
      router.push(`/proposta/${token}`);
    } catch (e: any) {
      setStatus("erro");
      setRetrato({ erro: e.message });
    }
  }

  function handleAjuste(change: keyof typeof ajustes, value: any) {
    setAjustes((prev) => ({
      ...prev,
      [change]:
        change === "adesao" || change === "cupom_pct"
          ? value
          : typeof value === "string"
            ? value
            : value,
    }), recalcular);
  }

  if (!retrato && status !== "erro" && status !== "sucesso") {
    return (
      <main className="pagina-cotacao">
        <section className="cartao">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <h1>Cotação - {negociacao.cliente_nome}</h1>
          <p className="texto">
            Dados da negociação: {negociacao.veiculo_marca} {negociacao.veiculo_modelo}
            - {negociacao.veiculo_tipo}
          </p>

          <div className="contexto-dados">
            <label>
              Data:
              <input
                type="date"
                defaultValue={new Date().toISOString().split("T")[0]}
              />
            </label>
            <label>
              Base:
              <select
                defaultValue={negociacao.base_id}
                onChange={(e) => handleAjuste("base", e.target.value as string)}
              >
                {"sudeste", "norte", "nordeste", "sul", "noroeste"}
              </select>
            </label>
            <label>
              UF:
              <select
                defaultValue={negociacao.veiculo_uf}
                onChange={(e) => handleAjuste("uf", e.target.value as string)}
              >
                <option value="SP">SP</option>
                <option value="RJ">RJ</option>
                <option value="MG">MG</option>
              </select>
            </label>
          </div>

          <button className="botao-principal" onClick={handleGerar}>
            Gerar Cotação
          </button>
        </section>
      </main>
    );
  }

  if (status === "erro") {
    return (
      <main className="pagina-cotacao">
        <section className="cartao">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <h1>Cotação - {negociacao.cliente_nome}</h1>
          <div className="erro-output">
            <p>{retrato?.erro || status}</p>
          </div>
          <button className="botao-secundario" onClick={() => router.push("/painel/negociacoes/")}>
            Voltar ao funil
          </button>
        </section>
      </main>
    );
  }

  if (status === "fora_da_tabela") {
    return (
      <main className="pagina-cotacao">
        <section className="cartao">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <h1>Cotação - {negociacao.cliente_nome}</h1>
          <div className="fora-tabela-output">
            <p>Este veículo não está coberto pela tabela vigente.</p>
            <p>Motivo: {retrato?.motivo}</p>
            <p>Teto: R$ {retrato?.teto_centavos / 100}</p>
            <button className="botao-secundario" onClick={() => router.push("/painel/negociacoes/")}>
              Registrar assim mesmo
            </button>
          </div>
          <button className="botao-secundario" onClick={() => router.push("/painel/negociacoes/")}>
            Voltar ao funil
          </button>
        </section>
      </main>
    );
  }

  if (status === "ok" && retrato) {
    return (
      <main className="pagina-cotacao">
        <section className="cartao">
          <p className="marca">Vanguardia Proteção Veicular</p>
          <h1>Cotação - {negociacao.cliente_nome}</h1>

          <div className="planos-lista">
            {retrato.planos.map((plano) => (
              <div key={plano.plano} className="plano-item">
                <h3>{plano.nome}</h3>
                <dl className="dados-plano">
                  <dt>Mensalidade original</dt>
                  <dd>R$ {plano.mensalidade_original_centavos / 100}</dd>
                  <dt>Adicionais</dt>
                  <dd>R$ {plano.adicionais_centavos / 100}</dd>
                  <dt>Mensalidade final</dt>
                  <dd>R$ {plano.mensalidade_final_centavos / 100}</dd>
                  <dt>Adesão original</dt>
                  <dd>R$ {plano.adesao_original_centavos / 100}</dd>
                  <dt>Adesão final</dt>
                  <dd>R$ {plano.adesao_final_centavos / 100}</dd>
                </dl>

                <div className="ajustes-plano">
                  <label>
                    Plano:
                    <select
                      value={ajustes.plano || plano.plano}
                      onChange={(e) => handleAjuste("plano", e.target.value as string)}
                    >
                      {retrato.planos.map((p) => (
                        <option key={p.plano} value={p.plano}>
                          {p.nome}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Cupom (%):
                    <select
                      value={ajustes.cupom_pct ?? null}
                      onChange={(e) =>
                        handleAjuste(
                          "cupom_pct",
                          e.target.value === "" ? null : Number(e.target.value)
                        )
                      }
                    >
                      <option value="">Sem cupom</option>
                      <option value={5}>5%</option>
                      <option value={10}>10%</option>
                      <option value={15}>15%</option>
                    </select>
                  </label>

                  <label>
                    Adesão:
                    <input
                      type="number"
                      value={ajustes.adesao ?? plano.adesao_final_centavos}
                      onChange={(e) => handleAjuste("adesao", Number(e.target.value))}
                    />
                  </label>

                  <label>
                    Adicionais marcados:
                    {plano.adicionais_oferecidos?.map((adj) => (
                      <div key={adj.adicional} className="adicional-item">
                        <input
                          type="checkbox"
                          checked={ajustes.adicionais?.includes(adj.adicional)}
                          onChange={(e) =>
                            handleAjuste(
                              "adicionais",
                              e.target.checked
                                ? [...(ajustes.adicionais ?? []), adj.adicional]
                                : ajustes.adicionais?.filter((a) => a !== adj.adicional) ?? []
                            )
                          }
                        />
                        <span>{adj.nome} - R$ {adj.preco_centavos / 100}</span>
                      </div>
                    ))}
                  </label>

                  <div className="resumo-calculado">
                    <p>
                      Mensalidade com ajustes: R${" --"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  return null;
}