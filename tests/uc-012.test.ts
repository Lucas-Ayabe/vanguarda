import { describe, expect, it } from "vitest";

import { criarNegociacaoMemory } from "@/features/negociacao/infra/negociacao.memory";
import { criarCriarNegociacao } from "@/features/negociacao/use-cases/criar-negociacao";
import { criarMoverNegociacao } from "@/features/negociacao/use-cases/mover-negociacao";
import { criarListarNegociacoes } from "@/features/negociacao/use-cases/listar-negociacoes";

describe("UC-012", () => {
  it("[UC-012] listar negociações por etapa e movê-las entre estágios comerciais", async () => {
    const gateway = criarNegociacaoMemory();
    const criar = criarCriarNegociacao(gateway);
    const mover = criarMoverNegociacao(gateway);
    const listar = criarListarNegociacoes(gateway);

    const negociacao = await criar.criarNegociacao({
      cliente: { nome: "Cliente Funil", celular: "11999999999", email: "c@t.com" },
      veiculo: { placa: "ABC-1234", tipo: "carro", marca: "Hyundai", modelo: "Creta", ano_modelo: 2018, valor_fipe_centavos: 7782900, uf: "SP" },
      usuario_id: "user-1",
      base_id: "ligados-007",
    });

    // Inicialmente em novo_lead
    const listaInicial = await listar.listarNegociacoesPorEstagio("user-1");
    const itemInicial = listaInicial.find((n) => n.id === negociacao.id);
    expect(itemInicial!.estagio).toBe("novo_lead");

    // Mover para cotação
    await mover.moverNegociacao({ id: negociacao.id, estagio: "cotacao", usuario_id: "user-1" });

    const listaDepois = await listar.listarNegociacoesPorEstagio("user-1");
    const itemDepois = listaDepois.find((n) => n.id === negociacao.id);
    expect(itemDepois!.estagio).toBe("cotacao");

    // Mover para venda
    await mover.moverNegociacao({ id: negociacao.id, estagio: "venda", usuario_id: "user-1" });

    const listaFinal = await listar.listarNegociacoesPorEstagio("user-1");
    const itemFinal = listaFinal.find((n) => n.id === negociacao.id);
    expect(itemFinal!.estagio).toBe("venda");
  });

  it("[UC-012] estágio inválido é rejeitado", async () => {
    const gateway = criarNegociacaoMemory();
    const mover = criarMoverNegociacao(gateway);

    await expect(
      mover.moverNegociacao({ id: "qualquer", estagio: "estagio_inexistente", usuario_id: "user-1" }),
    ).rejects.toThrow("Estágio inválido.");
  });
});
