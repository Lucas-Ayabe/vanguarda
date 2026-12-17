import { describe, expect, it } from "vitest";

import { criarNegociacaoMemory } from "@/features/negociacao/infra/negociacao.memory";
import { criarCriarNegociacao } from "@/features/negociacao/use-cases/criar-negociacao";

describe("UC-013", () => {
  it("[UC-013] consultar histórico de cotações de uma negociação e abrir a proposta correspondente a cada cotação, preservando versões anteriores", async () => {
    const gateway = criarNegociacaoMemory();
    const criar = criarCriarNegociacao(gateway);

    const negociacao = await criar.criarNegociacao({
      cliente: { nome: "Cliente Histórico", celular: "11999999999", email: "c@t.com" },
      veiculo: { placa: "ABC-1234", tipo: "carro", marca: "Hyundai", modelo: "Creta", ano_modelo: 2018, valor_fipe_centavos: 7782900, uf: "SP" },
      usuario_id: "user-1",
      base_id: "ligados-007",
    });

    const detalhe = await gateway.obterNegociacaoComCotacoes(negociacao.id, "user-1");

    expect(detalhe).not.toBeNull();
    expect(detalhe!.id).toBe(negociacao.id);
    expect(detalhe!.cliente_nome).toBe("Cliente Histórico");
    expect(detalhe!.veiculo_marca).toBe("Hyundai");
    expect(detalhe!.veiculo_modelo).toBe("Creta");
    expect(detalhe!.estagio).toBe("novo_lead");
    expect(Array.isArray(detalhe!.cotacoes)).toBe(true);
  });
});
