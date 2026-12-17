import type { DadosReferencia, TipoVeiculo } from "@/features/catalogo";

export type CodigoErro =
  | "uf_sem_regional"
  | "uf_obrigatoria"
  | "regional_fora_da_base"
  | "base_inexistente"
  | "sem_tabela_vigente"
  | "sem_plano_na_faixa"
  | "plano_indisponivel"
  | "adicionais_conflitantes"
  | "entrada_invalida";

export type MotivoForaDaTabela =
  | "nao_coberto"
  | "ano_nao_coberto"
  | "sem_faixa"
  | "acima_do_teto";

export interface CotacaoInput {
  data: string;
  base: string;
  uf?: string | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Record<string, string[]>;
  adesoes?: Record<string, number>;
  cupom_pct?: number | null;
}

export interface ParticipacaoOutput {
  tipo: "fixa" | "percentual";
  bps: number | null;
  valor_centavos: number;
}

export interface PlanoCotadoOutput {
  plano: string;
  selecionado: boolean;
  qtd_servicos: number;
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
}

export interface CotacaoOkOutput {
  status: "ok";
  regional: string;
  tabela: string;
  categoria: string;
  faixa: [number, number];
  participacao: ParticipacaoOutput;
  cobra_rastreador: boolean;
  adesao_final_centavos: number;
  planos: PlanoCotadoOutput[];
  valida_ate: string;
}

export interface CotacaoForaDaTabelaOutput {
  status: "fora_da_tabela";
  regional: string;
  tabela: string;
  categoria: string | null;
  motivo: MotivoForaDaTabela;
  teto_centavos: number | null;
  cobre_desde: number | null;
}

export interface CotacaoErroOutput {
  status: "erro";
  erro: CodigoErro;
  mensagem: string;
}

export type CotacaoOutput =
  | CotacaoOkOutput
  | CotacaoForaDaTabelaOutput
  | CotacaoErroOutput;

export interface DadosClienteRetrato {
  nome: string;
  celular: string;
  email: string;
}

export interface DadosVendedorRetrato {
  usuario_id: string;
  nome: string;
  whatsapp: string;
}

export interface GerarCotacaoInput {
  negociacao_id: string;
  entrada: CotacaoInput;
  cliente: DadosClienteRetrato;
  vendedor: DadosVendedorRetrato;
}

export type { DadosReferencia, TipoVeiculo };
