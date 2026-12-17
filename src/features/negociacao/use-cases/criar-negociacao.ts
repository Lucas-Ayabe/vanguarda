import type { NegociacaoGateway } from "./contratos";

export function criarCriarNegociacao(gateway: NegociacaoGateway) {
  return {
    async criarNegociacao(entrada: {
      cliente: { nome: string; celular: string; email: string };
      veiculo: { placa: string; tipo: string; marca: string; modelo: string; ano_modelo: number | null; valor_fipe_centavos: number; uf: string };
      usuario_id: string;
      base_id: string;
    }) {
      const { cliente, veiculo, usuario_id, base_id } = entrada;

      if (!cliente.nome || !cliente.celular || !cliente.email) {
        throw new Error("Informe nome, celular e e-mail do cliente.");
      }
      if (!veiculo.placa || !veiculo.marca || !veiculo.modelo) {
        throw new Error("Informe placa, marca e modelo do veículo.");
      }
      if (!usuario_id || !base_id) {
        throw new Error("Usuário e base são obrigatórios.");
      }

      return gateway.criarNegociacao(entrada);
    },
  };
}
