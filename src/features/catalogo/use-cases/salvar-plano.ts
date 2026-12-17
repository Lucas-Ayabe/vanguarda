import type {
  ComposicaoRegional,
  Plano,
} from "../domain/entidades";
import type { CatalogoGateway, PlanoEntrada } from "./contratos";
import { ErroNaoEncontrado, ErroReferenciaInvalida } from "./contratos";

function composicoesPorRegional(
  composicao: Record<string, ComposicaoRegional>,
): Map<string, ComposicaoRegional> {
  return new Map(Object.entries(composicao));
}

export function criarSalvarPlano(gateway: CatalogoGateway) {
  return {
    async salvarPlano(entrada: PlanoEntrada): Promise<Plano> {
      const {
        id,
        nome,
        descricao,
        tipo_veiculo,
        ordem,
        regionais,
        composicao,
      } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome do plano.");
      }
      if (!tipo_veiculo) {
        throw new ErroReferenciaInvalida("Informe o tipo de veiculo do plano.");
      }
      if (!Number.isInteger(ordem)) {
        throw new ErroReferenciaInvalida("A ordem do plano deve ser numerica.");
      }
      if (!Array.isArray(regionais) || regionais.length === 0) {
        throw new ErroReferenciaInvalida("Informe ao menos uma regional atendida pelo plano.");
      }

      const regionaisCadastradas = await gateway.listarRegionais();
      const regionalIds = new Set(regionaisCadastradas.map((r) => r.id));
      for (const regionalId of regionais) {
        if (!regionalIds.has(regionalId)) {
          throw new ErroNaoEncontrado(`Regional nao encontrada: ${regionalId}`);
        }
      }

      const servicos = await gateway.listarServicos();
      const servicoIds = new Set(servicos.map((s) => s.id));
      const adicionais = await gateway.listarAdicionais();
      const adicionalIds = new Set(adicionais.map((a) => a.id));

      const porRegional = composicoesPorRegional(composicao);
      for (const [regionalId, itens] of porRegional) {
        if (!regionalIds.has(regionalId)) {
          throw new ErroReferenciaInvalida(
            `Composicao em regional nao atendida pelo plano: ${regionalId}`,
          );
        }
        for (const servico of itens.servicos) {
          if (!servicoIds.has(servico.servico)) {
            throw new ErroNaoEncontrado(
              `Composicao referencia servico inexistente: ${servico.servico}`,
            );
          }
        }
        for (const adicional of itens.adicionais) {
          if (!adicionalIds.has(adicional.adicional)) {
            throw new ErroNaoEncontrado(
              `Composicao referencia adicional inexistente: ${adicional.adicional}`,
            );
          }
        }
      }

      return gateway.salvarPlano({
        id,
        nome: nome.trim(),
        descricao: descricao.trim(),
        tipo_veiculo,
        ordem,
        regionais: [...regionais],
        composicao: Object.fromEntries(
          [...porRegional].map(([regionalId, itens]) => [
            regionalId,
            {
              servicos: itens.servicos.map((s) => ({ servico: s.servico, detalhe: s.detalhe })),
              adicionais: itens.adicionais.map((a) => ({
                adicional: a.adicional,
                preco_centavos: a.preco_centavos,
              })),
            },
          ]),
        ),
      });
    },
  };
}
