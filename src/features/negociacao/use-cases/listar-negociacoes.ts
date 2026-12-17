import type { NegociacaoGateway } from "./contratos";

export function criarListarNegociacoes(gateway: NegociacaoGateway) {
  return {
    async listarNegociacoesPorEstagio(usuario_id: string) {
      return gateway.listarNegociacoesPorEstagio(usuario_id);
    },
  };
}
