import type { DadosClienteRetrato, MotivoForaDaTabela, TipoVeiculo } from "./contratos";

export interface ServicoRetrato {
  nome: string;
  detalhe?: string;
}

export interface AdicionalRetrato {
  nome: string;
  preco_centavos: number;
  marcado: boolean;
}

export interface PlanoRetrato {
  plano: string;
  nome: string;
  selecionado: boolean;
  qtd_servicos: number;
  servicos: ServicoRetrato[];
  adicionais_oferecidos: AdicionalRetrato[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  mensalidade_final_centavos: number;
  cupom_pct: number | null;
}

export interface RetratoCotacao {
  numero: number;
  emitido_em: string;
  usuario_id: string;
  vendedor_nome: string;
  vendedor_whatsapp: string;
  cliente: DadosClienteRetrato;
  regional: string;
  tabela: string;
  categoria: string | null;
  faixa: [number, number] | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  uf: string;
  participacao: {
    tipo: "fixa" | "percentual";
    bps: number | null;
    valor_centavos: number;
  } | null;
  cobra_rastreador: boolean;
  adesao_original_centavos: number | null;
  adesao_final_centavos: number | null;
  valida_ate: string;
  status: "ok" | "fora_da_tabela";
  motivo: MotivoForaDaTabela | null;
  teto_centavos: number | null;
  cobre_desde: number | null;
  planos: PlanoRetrato[];
}
