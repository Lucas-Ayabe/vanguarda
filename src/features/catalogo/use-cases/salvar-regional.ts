import type { Regional } from "../domain/entidades";
import type { CatalogoGateway } from "./contratos";
import { ErroDuplicado, ErroReferenciaInvalida } from "./contratos";

export function criarSalvarRegional(gateway: CatalogoGateway) {
  return {
    async salvarRegional(entrada: {
      id: string;
      nome: string;
      ufs: string[];
    }): Promise<Regional> {
      const { id, nome, ufs } = entrada;

      if (!id || !nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o id e o nome da regional.");
      }
      if (!Array.isArray(ufs) || ufs.length === 0) {
        throw new ErroReferenciaInvalida("Informe ao menos uma UF para a regional.");
      }
      for (const uf of ufs) {
        if (!/^[A-Z]{2}$/.test(uf)) {
          throw new ErroReferenciaInvalida(`UF invalida: ${uf}`);
        }
      }

      const regionais = await gateway.listarRegionais();
      const outra = regionais.find((r) => r.id !== id && r.ufs.some((uf) => ufs.includes(uf)));
      if (outra) {
        throw new ErroDuplicado(
          `As UFs ${ufs.join(", ")} ja pertencem a outra regional (${outra.id}).`,
        );
      }

      return gateway.salvarRegional({ id, nome: nome.trim(), ufs: [...ufs] });
    },
  };
}
