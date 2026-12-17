export { cotar } from "./domain/cotar";
export { criarErro, MENSAGENS_ERROS } from "./domain/erros";
export { criarGerarCotacao } from "./use-cases/gerar-cotacao";
export type {
  CodigoErro,
  CotacaoErroOutput,
  CotacaoInput,
  CotacaoOkOutput,
  CotacaoOutput,
  DadosClienteRetrato,
  DadosVendedorRetrato,
  GerarCotacaoInput,
  MotivoForaDaTabela,
  PlanoCotadoOutput,
  ParticipacaoOutput,
} from "./domain/contratos";
export type { CotacaoRepository } from "./use-cases/gerar-cotacao";
export type { RetratoCotacao } from "./domain/retrato";
