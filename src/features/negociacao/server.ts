import "server-only";

import { criarNegociacaoMemory } from "./infra/negociacao.memory";
import { criarCriarNegociacao } from "./use-cases/criar-negociacao";
import { criarMoverNegociacao } from "./use-cases/mover-negociacao";
import { criarListarNegociacoes } from "./use-cases/listar-negociacoes";
import type { NegociacaoGateway } from "./use-cases/contratos";

const gateway: NegociacaoGateway = criarNegociacaoMemory();

const criarNegociacaoUC = criarCriarNegociacao(gateway);
const moverNegociacaoUC = criarMoverNegociacao(gateway);
const listarNegociacoesUC = criarListarNegociacoes(gateway);

export { gateway };
export const criarNegociacao = criarNegociacaoUC.criarNegociacao;
export const moverNegociacao = moverNegociacaoUC.moverNegociacao;
export const listarNegociacoes = listarNegociacoesUC.listarNegociacoesPorEstagio;
