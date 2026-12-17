import { describe, expect, it } from "vitest";

import { cotar } from "@/features/cotacao";
import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";

function referencia() {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

const inputBase = {
  data: "2026-12-14",
  base: "parceiros-a",
  uf: "GO",
  tipo: "carro" as const,
  marca: "Toyota",
  modelo: "ETIOS XLS Sedan 1.5 Flex 16V 4p Mec.",
  ano_modelo: 2014,
  valor_fipe_centavos: 4298500,
};

describe("UC-006", () => {
  it("[UC-006] selecionar um plano e marcar/desmarcar adicionais individualmente em cada plano; preço é recalculado pelo motor", () => {
    const contexto = referencia();

    // Sem adicionais
    const semAdicionais = cotar(
      { ...inputBase, plano: "essencial" },
      contexto,
    );
    expect(semAdicionais.status).toBe("ok");
    const planoEssencialSem = (semAdicionais as { planos: Array<{ plano: string; adicionais_centavos: number; mensalidade_final_centavos: number }> }).planos.find((p) => p.plano === "essencial");
    expect(planoEssencialSem!.adicionais_centavos).toBe(0);

    // Com adicionais
    const comAdicionais = cotar(
      {
        ...inputBase,
        plano: "essencial",
        adicionais: { essencial: ["vidros_75", "carro_reserva_mais_15_dias"] },
      },
      contexto,
    );
    expect(comAdicionais.status).toBe("ok");
    const planoEssencialCom = (comAdicionais as { planos: Array<{ plano: string; adicionais_centavos: number; mensalidade_final_centavos: number }> }).planos.find((p) => p.plano === "essencial");
    expect(planoEssencialCom!.adicionais_centavos).toBe(11000);
    expect(planoEssencialCom!.mensalidade_final_centavos).toBe(26094);
  });
});
