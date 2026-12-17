import { describe, expect, it } from "vitest";

import { criarNegociacaoMemory } from "@/features/negociacao/infra/negociacao.memory";
import { criarCriarNegociacao } from "@/features/negociacao/use-cases/criar-negociacao";

describe("UC-001", () => {
  it("[UC-001] vendedor autenticado cria negociação com cliente e veículo; dados ficam associados", async () => {
    const gateway = criarNegociacaoMemory();
    const criar = criarCriarNegociacao(gateway);

    const negociacao = await criar.criarNegociacao({
      cliente: {
        nome: "Cliente Teste",
        celular: "11999999999",
        email: "cliente@teste.com",
      },
      veiculo: {
        placa: "ABC-1234",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta",
        ano_modelo: 2018,
        valor_fipe_centavos: 7782900,
        uf: "SP",
      },
      usuario_id: "user-vendedor-1",
      base_id: "ligados-007",
    });

    expect(negociacao.id).toBeDefined();
    expect(negociacao.cliente_id).toBeDefined();
    expect(negociacao.veiculo_id).toBeDefined();
    expect(negociacao.usuario_id).toBe("user-vendedor-1");
    expect(negociacao.base_id).toBe("ligados-007");
    expect(negociacao.estagio).toBe("novo_lead");
    expect(typeof negociacao.criada_em).toBe("string");
  });
});
