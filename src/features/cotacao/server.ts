import "server-only";

import { criarGerarCotacao } from "./use-cases/gerar-cotacao";
import { criarObterProposta } from "./use-cases/obter-proposta";
import { criarCotacaoSupabase } from "./infra/cotacao.supabase";
import type { CotacaoRepository } from "./use-cases/gerar-cotacao";

export const repositorioCotacaoSupabase = criarCotacaoSupabase();
export const gerarCotacao = criarGerarCotacao(repositorioCotacaoSupabase).gerarCotacao;

export const obterProposta = criarObterProposta(repositorioCotacaoSupabase).obterProposta;

export type { CotacaoRepository } from "./use-cases/gerar-cotacao";
export type { RetratoCotacao } from "./domain/retrato";
