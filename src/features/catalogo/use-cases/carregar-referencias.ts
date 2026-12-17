import type { DadosReferencia } from "../domain/entidades";
import type { CatalogoGateway } from "./contratos";

export function criarCarregarReferencias(gateway: CatalogoGateway) {
  return {
    async carregarReferencias(): Promise<DadosReferencia> {
      return gateway.carregarDadosReferencia();
    },
  };
}
