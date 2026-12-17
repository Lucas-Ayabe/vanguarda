import type { NegociacaoGateway } from "./contratos";

const ESTAGIOS_VALIDOS = [
  "novo_lead",
  "cotacao",
  "em_negociacao",
  "venda",
  "perdida",
];

export function criarMoverNegociacao(gateway: NegociacaoGateway) {
  return {
    async moverNegociacao(entrada: { id: string; estagio: string; usuario_id: string }) {
      const { id, estagio, usuario_id } = entrada;

      if (!ESTAGIOS_VALIDOS.includes(estagio)) {
        throw new Error("Estágio inválido.");
      }

      return gateway.moverNegociacao({ id, estagio, usuario_id });
    },
  };
}
