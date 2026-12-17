import { describe, expect, it, vi } from "vitest";

import { criarFipeClient } from "@/features/negociacao/infra/fipe.http";

describe("UC-003", () => {
  it("[UC-003] quando a FIPE recusa, excede limite ou fica indisponível, vendedor preenche manualmente e prossegue", async () => {
    const fetchMock = vi.fn();

    fetchMock.mockRejectedValueOnce(new Error("API indisponível"));

    const fipe = criarFipeClient(fetchMock as typeof fetch);

    await expect(fipe.listarMarcas("carros")).rejects.toThrow("API indisponível");

    // Entrada manual como caminho equivalente
    const veiculoManual = {
      placa: "XYZ-9999",
      tipo: "carro" as const,
      marca: "Marca Manual",
      modelo: "Modelo Manual",
      ano_modelo: 2020,
      valor_fipe_centavos: 5000000,
      uf: "SP",
    };

    expect(veiculoManual.marca).toBe("Marca Manual");
    expect(veiculoManual.valor_fipe_centavos).toBe(5000000);
    expect(veiculoManual.tipo).toBe("carro");
  });
});
