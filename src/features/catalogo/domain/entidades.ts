import type { PublicoBase, TipoVeiculo } from "./tipos";

export interface Regional {
  id: string;
  nome: string;
  ufs: string[];
}

export interface Base {
  id: string;
  nome: string;
  publico: PublicoBase;
  regionais: string[];
}

export interface Categoria {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  desempate: number;
}

export interface Servico {
  id: string;
  nome: string;
  tipo: string;
}

export interface Adicional {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
}

export interface ComposicaoRegional {
  servicos: Array<{ servico: string; detalhe?: string }>;
  adicionais: Array<{ adicional: string; preco_centavos: number }>;
}

export interface Plano {
  id: string;
  nome: string;
  descricao: string;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, ComposicaoRegional>;
}

export type ParticipacaoFaixa =
  | { tipo: "fixa"; centavos: number }
  | { tipo: "percentual"; bps: number };

export interface Faixa {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: ParticipacaoFaixa;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
}

export interface Tabela {
  id: string;
  regional: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  faixas: Faixa[];
}

export interface MarcaLista {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
}

export type ListasDeVeiculos = Record<string, Record<string, MarcaLista[]>>;

export interface DadosReferencia {
  regionais: Regional[];
  bases: Base[];
  categorias: Categoria[];
  servicos: Servico[];
  adicionais: Adicional[];
  planos: Plano[];
  tabelas: Tabela[];
  listas_de_veiculos: ListasDeVeiculos;
}
