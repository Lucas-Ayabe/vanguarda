import type { Base } from "../domain/entidades";
import type { CatalogoGateway } from "./contratos";
import { ErroNaoEncontrado, ErroReferenciaInvalida } from "./contratos";

export function criarSalvarBase(gateway: CatalogoGateway) {
  return {
    async salvarBase(entrada: {
      id: string;
      nome: string;
      publico: Base["publico"];
      regionais: string[];
    }): Promise<Base> {
      const { id, nome, publico, regionais } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome da base.");
      }
      if (publico !== "interno" && publico !== "externo") {
        throw new ErroReferenciaInvalida("O publico da base deve ser 'interno' ou 'externo'.");
      }
      if (!Array.isArray(regionais) || regionais.length === 0) {
        throw new ErroReferenciaInvalida("Informe ao menos uma regional para a base.");
      }

      const regionaisCadastradas = await gateway.listarRegionais();
      const regionalIds = new Set(regionaisCadastradas.map((r) => r.id));
      for (const regionalId of regionais) {
        if (!regionalIds.has(regionalId)) {
          throw new ErroNaoEncontrado(`Regional nao encontrada: ${regionalId}`);
        }
      }

      return gateway.salvarBase({
        id,
        nome: nome.trim(),
        publico,
        regionais: [...regionais],
      });
    },
  };
}
