export {
  criarAdicional,
  criarBase,
  criarCategoria,
  criarDadosReferencia,
  criarFaixa,
  criarListasDeVeiculos,
  criarPlano,
  criarRegional,
  criarServico,
  criarTabela,
} from "./domain/factories";
export type {
  Adicional,
  Base,
  Categoria,
  ComposicaoRegional,
  DadosReferencia,
  Faixa,
  ListasDeVeiculos,
  MarcaLista,
  Plano,
  Regional,
  Servico,
  Tabela,
} from "./domain/entidades";
export { normalizarTexto } from "./domain/normalizar";
export type { PublicoBase, TipoVeiculo } from "./domain/tipos";
