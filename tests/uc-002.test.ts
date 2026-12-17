import { describe, expect, it, vi } from "vitest";

import { criarFipeClient } from "@/features/negociacao/infra/fipe.http";

describe("UC-002", () => {
  it("[UC-002] vendedor consulta marca, modelo, ano e valor pela API FIPE", async () => {
    const fetchMock = vi.fn();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { codigo: "21", nome: "Hyundai" },
        { codigo: "22", nome: "Toyota" },
      ],
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        modelos: [
          { codigo: "5451", nome: "Creta Attitude 1.6 16V Flex Aut." },
        ],
      }),
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { codigo: "6324", nome: "2018" },
      ],
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        Valor: "R$ 77.829,00",
        Marca: "Hyundai",
        Modelo: "Creta Attitude 1.6 16V Flex Aut.",
        AnoModelo: "2018",
        Combustivel: "Flex",
        CodigoFipe: "021054-5",
        MesReferencia: "dezembro/2026",
        TipoVeiculo: 1,
        SiglaCombustivel: "Flex",
      }),
    });

    const fipe = criarFipeClient(fetchMock as typeof fetch);

    const marcas = await fipe.listarMarcas("carros");
    expect(marcas).toHaveLength(2);
    expect(marcas[0].nome).toBe("Hyundai");

    const modelos = await fipe.listarModelos("carros", "21");
    expect(modelos).toHaveLength(1);
    expect(modelos[0].nome).toBe("Creta Attitude 1.6 16V Flex Aut.");

    const anos = await fipe.listarAnos("carros", "21", "5451");
    expect(anos).toHaveLength(1);

    const valor = await fipe.obterValor("carros", "21", "5451", "6324");
    expect(valor).not.toBeNull();
    expect(valor!.Valor).toBe("R$ 77.829,00");
    expect(valor!.Marca).toBe("Hyundai");
  });
});
