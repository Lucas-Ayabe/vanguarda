import type { Tabela } from "../domain/entidades";
import type { CatalogoGateway, TabelaEntrada } from "./contratos";
import { ErroNaoEncontrado, ErroReferenciaInvalida } from "./contratos";

export function criarSalvarTabela(gateway: CatalogoGateway) {
  return {
    async salvarTabela(entrada: TabelaEntrada): Promise<Tabela> {
      const {
        id,
        regional,
        nome,
        vigente_de,
        vigente_ate,
        adesao_padrao_centavos,
        lista_de_veiculos,
        faixas,
      } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome da tabela.");
      }
      if (!regional) {
        throw new ErroReferenciaInvalida("Informe a regional da tabela.");
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(vigente_de)) {
        throw new ErroReferenciaInvalida("A vigencia_de deve estar no formato AAAA-MM-DD.");
      }
      if (
        vigente_ate !== null &&
        vigente_ate !== undefined &&
        !/^\d{4}-\d{2}-\d{2}$/.test(vigente_ate)
      ) {
        throw new ErroReferenciaInvalida("A vigencia_ate deve estar no formato AAAA-MM-DD.");
      }
      if (
        vigente_ate !== null &&
        vigente_ate !== undefined &&
        vigente_ate < vigente_de
      ) {
        throw new ErroReferenciaInvalida("A vigencia_ate nao pode ser anterior a vigencia_de.");
      }
      if (!Number.isInteger(adesao_padrao_centavos) || adesao_padrao_centavos < 0) {
        throw new ErroReferenciaInvalida("A adesao padrao deve ser um inteiro nao negativo.");
      }

      const regionais = await gateway.listarRegionais();
      const regionalIds = new Set(regionais.map((r) => r.id));
      if (!regionalIds.has(regional)) {
        throw new ErroNaoEncontrado(`Regional nao encontrada: ${regional}`);
      }

      const tabelas = await gateway.listarTabelas();
      const duplicada = tabelas.find(
        (t) =>
          t.id !== id &&
          t.regional === regional &&
          t.vigente_de === vigente_de,
      );
      if (duplicada) {
        throw new ErroReferenciaInvalida(
          `Ja existe uma tabela vigente nesta regional a partir de ${vigente_de}.`,
        );
      }

      const categorias = await gateway.listarCategorias();
      const categoriaIds = new Set(categorias.map((c) => c.id));
      const planos = await gateway.listarPlanos();
      const planoIds = new Set(planos.map((p) => p.id));
      for (const faixa of faixas) {
        if (!categoriaIds.has(faixa.categoria)) {
          throw new ErroNaoEncontrado(
            `Faixa referencia categoria inexistente: ${faixa.categoria}`,
          );
        }
        if (!Number.isInteger(faixa.fipe_de_centavos) || faixa.fipe_de_centavos < 0) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: fipe_de_centavos invalido.`,
          );
        }
        if (!Number.isInteger(faixa.fipe_ate_centavos) || faixa.fipe_ate_centavos < 0) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: fipe_ate_centavos invalido.`,
          );
        }
        if (faixa.fipe_ate_centavos < faixa.fipe_de_centavos) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: limite superior inferior ao inferior.`,
          );
        }
        if (
          faixa.adesao_centavos !== null &&
          faixa.adesao_centavos !== undefined &&
          (!Number.isInteger(faixa.adesao_centavos) || faixa.adesao_centavos < 0)
        ) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: adesao_centavos invalido.`,
          );
        }
        if (typeof faixa.cobra_rastreador !== "boolean") {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: cobra_rastreador deve ser booleano.`,
          );
        }
        if (
          faixa.participacao.tipo === "fixa" &&
          (!Number.isInteger(faixa.participacao.centavos) ||
            faixa.participacao.centavos < 0)
        ) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: participacao fixa invalida.`,
          );
        }
        if (
          faixa.participacao.tipo === "percentual" &&
          (!Number.isInteger(faixa.participacao.bps) || faixa.participacao.bps <= 0)
        ) {
          throw new ErroReferenciaInvalida(
            `Faixa ${faixa.categoria}: participacao percentual invalida.`,
          );
        }
        for (const [planoId, mensalidade] of Object.entries(faixa.mensalidades)) {
          if (!planoIds.has(planoId)) {
            throw new ErroNaoEncontrado(
              `Faixa ${faixa.categoria}: plano inexistente ${planoId}.`,
            );
          }
          if (
            !Number.isInteger(mensalidade) ||
            mensalidade < 0
          ) {
            throw new ErroReferenciaInvalida(
              `Faixa ${faixa.categoria}: mensalidade do plano ${planoId} invalida.`,
            );
          }
        }
      }

      return gateway.salvarTabela({
        id,
        regional,
        nome: nome.trim(),
        vigente_de,
        vigente_ate,
        adesao_padrao_centavos,
        lista_de_veiculos,
        faixas: faixas.map((f) => ({
          categoria: f.categoria,
          fipe_de_centavos: f.fipe_de_centavos,
          fipe_ate_centavos: f.fipe_ate_centavos,
          adesao_centavos: f.adesao_centavos,
          participacao: { ...f.participacao },
          cobra_rastreador: f.cobra_rastreador,
          mensalidades: { ...f.mensalidades },
        })),
      });
    },
  };
}
