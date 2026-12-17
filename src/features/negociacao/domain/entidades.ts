import type { TipoVeiculo } from "@/features/catalogo";

export type EstagioNegociacao =
  | "novo_lead"
  | "cotacao"
  | "em_negociacao"
  | "venda"
  | "perdida";

export interface EstagioRotulo {
  valor: EstagioNegociacao;
  rotulo: string;
}

export const ESTAGIOS: EstagioRotulo[] = [
  { valor: "novo_lead", rotulo: "Novo lead" },
  { valor: "cotacao", rotulo: "Cotação" },
  { valor: "em_negociacao", rotulo: "Em negociação" },
  { valor: "venda", rotulo: "Venda" },
  { valor: "perdida", rotulo: "Perdida" },
];

export interface Cliente {
  id: string;
  nome: string;
  celular: string;
  email: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  uf: string;
}

export interface ClienteDados {
  nome: string;
  celular: string;
  email: string;
}

export interface VeiculoDados {
  placa: string;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  uf: string;
}

export interface Negociacao {
  id: string;
  cliente_id: string;
  veiculo_id: string;
  usuario_id: string;
  base_id: string;
  estagio: EstagioNegociacao;
  criada_em: string;
  atualizada_em: string;
}

export interface NovaNegociacaoInput {
  cliente: ClienteDados;
  veiculo: VeiculoDados;
  usuario_id: string;
  base_id: string;
}

export interface NegociacaoResumo {
  id: string;
  cliente_nome: string;
  veiculo_marca: string;
  veiculo_modelo: string;
  estagio: EstagioNegociacao;
  criada_em: string;
}
