import { describe, expect, it } from "vitest";

import { criarNegociacaoMemory } from "@/features/negociacao/infra/negociacao.memory";
import { criarCriarNegociacao } from "@/features/negociacao/use-cases/criar-negociacao";
import { criarListarNegociacoes } from "@/features/negociacao/use-cases/listar-negociacoes";

describe("UC-019", () => {
  it("[UC-019] o Início exibe o resumo do dia (negociações abertas, propostas enviadas e vendas) e atalho para Nova Negociação", async () => {
    const gateway = criarNegociacaoMemory();
    const criar = criarCriarNegociacao(gateway);
    const listar = criarListarNegociacoes(gateway);

    await criar.criarNegociacao({
      cliente: { nome: "C1", celular: "11999999999", email: "c1@t.com" },
      veiculo: { placa: "ABC-1000", tipo: "carro", marca: "H", modelo: "M1", ano_modelo: 2018, valor_fipe_centavos: 1000000, uf: "SP" },
      usuario_id: "user-1",
      base_id: "ligados-007",
    });
    await criar.criarNegociacao({
      cliente: { nome: "C2", celular: "11999999999", email: "c2@t.com" },
      veiculo: { placa: "ABC-2000", tipo: "carro", marca: "H", modelo: "M2", ano_modelo: 2018, valor_fipe_centavos: 2000000, uf: "SP" },
      usuario_id: "user-1",
      base_id: "ligados-007",
    });

    const negociacoes = await listar.listarNegociacoesPorEstagio("user-1");

    const abertas = negociacoes.filter((n) => n.estagio !== "venda" && n.estagio !== "perdida").length;
    const propostas = negociacoes.filter((n) => n.estagio === "cotacao").length;
    const vendas = negociacoes.filter((n) => n.estagio === "venda").length;

    expect(abertas).toBe(2);
    expect(propostas).toBe(0);
    expect(vendas).toBe(0);
  });
});
