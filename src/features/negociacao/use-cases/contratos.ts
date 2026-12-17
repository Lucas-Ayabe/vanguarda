export interface NegociacaoGateway {
  criarNegociacao(entrada: {
    cliente: { nome: string; celular: string; email: string };
    veiculo: { placa: string; tipo: string; marca: string; modelo: string; ano_modelo: number | null; valor_fipe_centavos: number; uf: string };
    usuario_id: string;
    base_id: string;
  }): Promise<{
    id: string;
    cliente_id: string;
    veiculo_id: string;
    usuario_id: string;
    base_id: string;
    estagio: string;
    criada_em: string;
  }>;
  moverNegociacao(entrada: { id: string; estagio: string; usuario_id: string }): Promise<void>;
  listarNegociacoesPorEstagio(usuario_id: string): Promise<Array<{
    id: string;
    cliente_nome: string;
    veiculo_marca: string;
    veiculo_modelo: string;
    estagio: string;
    criada_em: string;
  }>>;
  obterNegociacaoComCotacoes(id: string, usuario_id: string): Promise<{
    id: string;
    cliente_nome: string;
    cliente_celular: string;
    cliente_email: string;
    veiculo_placa: string;
    veiculo_tipo: string;
    veiculo_marca: string;
    veiculo_modelo: string;
    veiculo_ano: number | null;
    veiculo_valor_fipe_centavos: number;
    veiculo_uf: string;
    estagio: string;
    usuario_id: string;
    base_id: string;
    criada_em: string;
    cotacoes: Array<{
      numero: number;
      emitido_em: string;
      status: string;
      valida_ate: string;
      token: string;
    }>;
  } | null>;
}

export class ErroNegociacao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroNegociacao";
  }
}
