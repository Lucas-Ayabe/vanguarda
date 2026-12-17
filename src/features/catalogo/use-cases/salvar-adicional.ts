import type { Adicional } from "../domain/entidades";
import type { CatalogoGateway } from "./contratos";
import { ErroNaoEncontrado, ErroReferenciaInvalida } from "./contratos";

export function criarSalvarAdicional(gateway: CatalogoGateway) {
  return {
    async salvarAdicional(entrada: {
      id: string;
      nome: string;
      preco_centavos: number;
      conflita_com: string[];
    }): Promise<Adicional> {
      const { id, nome, preco_centavos, conflita_com } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome do adicional.");
      }
      if (!Number.isInteger(preco_centavos) || preco_centavos < 0) {
        throw new ErroReferenciaInvalida("O preco do adicional deve ser um inteiro nao negativo.");
      }
      if (!Array.isArray(conflita_com)) {
        throw new ErroReferenciaInvalida("conflita_com deve ser uma lista.");
      }

      const adicionais = await gateway.listarAdicionais();
      const adicionalIds = new Set(adicionais.map((a) => a.id));
      for (const conflito of conflita_com) {
        if (conflito === id) {
          throw new ErroReferenciaInvalida("O adicional nao pode conflitar consigo mesmo.");
        }
        if (!adicionalIds.has(conflito)) {
          throw new ErroNaoEncontrado(`Conflito referencia adicional inexistente: ${conflito}`);
        }
      }

      return gateway.salvarAdicional({
        id,
        nome: nome.trim(),
        preco_centavos,
        conflita_com: [...conflita_com],
      });
    },
  };
}
