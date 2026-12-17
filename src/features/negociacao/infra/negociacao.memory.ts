import type { NegociacaoGateway } from "../use-cases/contratos";

export function criarNegociacaoMemory(): NegociacaoGateway {
  const negociacoes: Array<{
    id: string;
    cliente_id: string;
    veiculo_id: string;
    usuario_id: string;
    base_id: string;
    estagio: string;
    criada_em: string;
    atualizada_em: string;
  }> = [];
  const clientes: Array<{ id: string; nome: string; celular: string; email: string; usuario_id: string }> = [];
  const veiculos: Array<{ id: string; placa: string; tipo: string; marca: string; modelo: string; ano_modelo: number | null; valor_fipe_centavos: number; uf: string; usuario_id: string }> = [];
  let contador = 0;

  return {
    async criarNegociacao(entrada) {
      const { cliente, veiculo, usuario_id, base_id } = entrada;

      const clienteId = `cliente-${++contador}`;
      clientes.push({
        id: clienteId,
        nome: cliente.nome,
        celular: cliente.celular,
        email: cliente.email,
        usuario_id,
      });

      const veiculoId = `veiculo-${++contador}`;
      veiculos.push({
        id: veiculoId,
        placa: veiculo.placa,
        tipo: veiculo.tipo,
        marca: veiculo.marca,
        modelo: veiculo.modelo,
        ano_modelo: veiculo.ano_modelo,
        valor_fipe_centavos: veiculo.valor_fipe_centavos,
        uf: veiculo.uf,
        usuario_id,
      });

      const negociacaoId = `negociacao-${++contador}`;
      const agora = new Date().toISOString();
      const negociacao = {
        id: negociacaoId,
        cliente_id: clienteId,
        veiculo_id: veiculoId,
        usuario_id,
        base_id,
        estagio: "novo_lead",
        criada_em: agora,
        atualizada_em: agora,
      };
      negociacoes.push(negociacao);

      return {
        id: negociacao.id,
        cliente_id: negociacao.cliente_id,
        veiculo_id: negociacao.veiculo_id,
        usuario_id: negociacao.usuario_id,
        base_id: negociacao.base_id,
        estagio: negociacao.estagio,
        criada_em: negociacao.criada_em,
      };
    },

    async moverNegociacao(entrada) {
      const { id, estagio, usuario_id } = entrada;
      const negociacao = negociacoes.find((n) => n.id === id);
      if (!negociacao) {
        throw new Error("Negociação não encontrada.");
      }
      if (negociacao.usuario_id !== usuario_id) {
        throw new Error("Negociação não pertence a este usuário.");
      }
      negociacao.estagio = estagio;
      negociacao.atualizada_em = new Date().toISOString();
    },

    async listarNegociacoesPorEstagio(usuario_id) {
      return negociacoes
        .filter((n) => n.usuario_id === usuario_id)
        .map((n) => {
          const cliente = clientes.find((c) => c.id === n.cliente_id);
          const veiculo = veiculos.find((v) => v.id === n.veiculo_id);
          return {
            id: n.id,
            cliente_nome: cliente?.nome ?? "",
            veiculo_marca: veiculo?.marca ?? "",
            veiculo_modelo: veiculo?.modelo ?? "",
            estagio: n.estagio,
            criada_em: n.criada_em,
          };
        })
        .sort((a, b) => (b.criada_em > a.criada_em ? 1 : -1));
    },

    async obterNegociacaoComCotacoes(id, usuario_id) {
      const negociacao = negociacoes.find((n) => n.id === id);
      if (!negociacao) return null;
      if (negociacao.usuario_id !== usuario_id) return null;

      const cliente = clientes.find((c) => c.id === negociacao.cliente_id);
      const veiculo = veiculos.find((v) => v.id === negociacao.veiculo_id);

      return {
        id: negociacao.id,
        cliente_nome: cliente?.nome ?? "",
        cliente_celular: cliente?.celular ?? "",
        cliente_email: cliente?.email ?? "",
        veiculo_placa: veiculo?.placa ?? "",
        veiculo_tipo: veiculo?.tipo ?? "",
        veiculo_marca: veiculo?.marca ?? "",
        veiculo_modelo: veiculo?.modelo ?? "",
        veiculo_ano: veiculo?.ano_modelo ?? null,
        veiculo_valor_fipe_centavos: veiculo?.valor_fipe_centavos ?? 0,
        veiculo_uf: veiculo?.uf ?? "",
        estagio: negociacao.estagio,
        usuario_id: negociacao.usuario_id,
        base_id: negociacao.base_id,
        criada_em: negociacao.criada_em,
        cotacoes: [],
      };
    },
  };
}
