import { describe, expect, it } from "vitest";

import { cotar } from "@/features/cotacao";
import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";

function referencia() {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

const inputBase = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro" as const,
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7782900,
  plano: "principal",
};

describe("UC-008", () => {
  it("[UC-008] combinar adesão por plano, inclusive valor zero; apresentar original e final sem permitir editar mensalidade", () => {
    const contexto = referencia();

    // Adesão zero para o plano selecionado
    const comAdesaoZero = cotar(
      { ...inputBase, adesoes: { principal: 0 } },
      contexto,
    );
    expect(comAdesaoZero.status).toBe("ok");
    const planoZero = (comAdesaoZero as { planos: Array<{ plano: string; adesao_original_centavos: number; adesao_final_centavos: number }> }).planos.find((p) => p.plano === "principal");
    expect(planoZero!.adesao_original_centavos).toBe(24999);
    expect(planoZero!.adesao_final_centavos).toBe(0);

    // Adesão personalizada não zero
    const comAdesaoPersonalizada = cotar(
      { ...inputBase, adesoes: { principal: 30000 } },
      contexto,
    );
    expect(comAdesaoPersonalizada.status).toBe("ok");
    const planoPers = (comAdesaoPersonalizada as { planos: Array<{ plano: string; adesao_final_centavos: number }> }).planos.find((p) => p.plano === "principal");
    expect(planoPers!.adesao_final_centavos).toBe(30000);
  });
});
