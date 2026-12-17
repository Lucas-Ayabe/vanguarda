import { describe, expect, it } from "vitest";

import { cotar } from "@/features/cotacao";
import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";

function referencia() {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

describe("UC-005", () => {
  it("[UC-005] exibe de forma distinta erro de entrada e veículo fora da tabela; orienta com código/motivo e teto ou ano mínimo quando aplicável", () => {
    const contexto = referencia();

    // Erro de entrada: base inexistente
    const erroEntrada = cotar(
      { ...{ data: "2026-12-14", base: "inexistente", uf: "SP", tipo: "carro" as const, marca: "Hyundai", modelo: "Creta", valor_fipe_centavos: 7782900 } },
      contexto,
    );
    expect(erroEntrada.status).toBe("erro");
    if (erroEntrada.status === "erro") {
      expect(erroEntrada.erro).toBe("base_inexistente");
    }

    // Fora da tabela: acima do teto
    const foraTabela = cotar(
      {
        data: "2026-12-14",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro" as const,
        marca: "BMW",
        modelo: "X2",
        ano_modelo: 2021,
        valor_fipe_centavos: 16736800,
      },
      contexto,
    );
    expect(foraTabela.status).toBe("fora_da_tabela");
    if (foraTabela.status === "fora_da_tabela") {
      expect(foraTabela.motivo).toBe("acima_do_teto");
      expect(foraTabela.teto_centavos).toBe(15000000);
    }
  });
});
