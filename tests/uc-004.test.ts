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
};

describe("UC-004", () => {
  it("[UC-004] para veículo cotável, apresenta lado a lado todos os planos disponíveis, com mensalidade, adesão, participação e serviços da regional", async () => {
    const contexto = referencia();
    const saida = cotar({ ...inputBase, plano: "principal" }, contexto);

    expect(saida.status).toBe("ok");
    if (saida.status === "ok") {
      expect(saida.planos).toHaveLength(2);
      expect(saida.planos[0].plano).toBe("essencial");
      expect(saida.planos[1].plano).toBe("principal");
      expect(saida.planos[0].mensalidade_original_centavos).toBeGreaterThan(0);
      expect(saida.planos[0].adesao_original_centavos).toBeGreaterThan(0);
      expect(saida.participacao.valor_centavos).toBeGreaterThan(0);
      expect(saida.planos[0].qtd_servicos).toBeGreaterThan(0);
    }
  });
});
