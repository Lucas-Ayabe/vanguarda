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
  uf: "PA",
  tipo: "carro" as const,
  marca: "VW - VolksWagen",
  modelo: "Polo Highline TSI 1.0 Flex 12V Aut.",
  ano_modelo: 2023,
  valor_fipe_centavos: 9095400,
  plano: "principal",
};

describe("UC-007", () => {
  it("[UC-007] aplicar e remover cupom permitido; todas as mensalidades refletem a alteração sem alterar adesão/participação", () => {
    const contexto = referencia();

    // Sem cupom
    const semCupom = cotar({ ...inputBase, cupom_pct: null }, contexto);
    expect(semCupom.status).toBe("ok");
    const planoSemCupom = (semCupom as { planos: Array<{ plano: string; mensalidade_final_centavos: number; adesao_final_centavos: number }> }).planos.find((p) => p.plano === "principal");
    expect(planoSemCupom!.mensalidade_final_centavos).toBe(33090);
    expect(planoSemCupom!.adesao_final_centavos).toBe(24999);

    // Com cupom 10%
    const comCupom = cotar({ ...inputBase, cupom_pct: 10 }, contexto);
    expect(comCupom.status).toBe("ok");
    const planoComCupom = (comCupom as { planos: Array<{ plano: string; mensalidade_final_centavos: number; adesao_final_centavos: number }> }).planos.find((p) => p.plano === "principal");
    expect(planoComCupom!.mensalidade_final_centavos).toBe(29781);
    expect(planoComCupom!.adesao_final_centavos).toBe(24999);
  });
});
