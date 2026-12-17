import type { Servico } from "../domain/entidades";
import type { CatalogoGateway } from "./contratos";
import { ErroReferenciaInvalida } from "./contratos";

export function criarSalvarServico(gateway: CatalogoGateway) {
  return {
    async salvarServico(entrada: {
      id: string;
      nome: string;
      tipo: string;
    }): Promise<Servico> {
      const { id, nome, tipo } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome do servico.");
      }
      if (!tipo || tipo.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o tipo do servico.");
      }

      return gateway.salvarServico({
        id,
        nome: nome.trim(),
        tipo: tipo.trim(),
      });
    },
  };
}
