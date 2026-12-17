import type { CotacaoRepository } from "../use-cases/gerar-cotacao";
import type { RetratoCotacao } from "../domain/retrato";

export function criarCotacaoMemory(): CotacaoRepository {
  const porNumero = new Map<number, RetratoCotacao>();
  let ultimoNumero = 0;

  return {
    async salvar(retrato) {
      const numero = ++ultimoNumero;
      const completo: RetratoCotacao = { ...retrato, numero };
      porNumero.set(numero, completo);
      return completo;
    },
    async obterPorNumero(numero) {
      return porNumero.get(numero) ?? null;
    },
  };
}
