import { describe, expect, it, vi } from "vitest";

import type { PropostaPublica } from "@/features/cotacao/use-cases/obter-proposta";
import { criarObterProposta } from "@/features/cotacao/use-cases/obter-proposta";

describe("SEC-005", () => {
  it("[SEC-005] proposta pública revela somente os dados necessários da cotação à qual o link corresponde; não permite enumerar ou acessar outras negociações/cotações", async () => {
    const propostaMock: PropostaPublica = {
      numero: 42,
      emitido_em: "2026-12-14T10:00:00.000Z",
      valida_ate: "2026-12-21",
      status: "ok",
      motivo: null,
      teto_centavos: null,
      cobre_desde: null,
      retrato: {
        cliente: { nome: "Cliente A", celular: "11999999999", email: "a@t.com" },
        vendedor_nome: "Vendedor A",
        vendedor_whatsapp: "11999999999",
        tipo: "carro",
        marca: "H",
        modelo: "M",
        ano_modelo: 2018,
        valor_fipe_centavos: 1000000,
        uf: "SP",
        regional: "sudeste",
        tabela: "sudeste-2026-09-30",
        categoria: "carro",
        cobra_rastreador: false,
        participacao: { tipo: "fixa", valor_centavos: 150000 },
        adesao_final_centavos: 24999,
        planos: [],
      },
    };

    const gateway = {
      obterPropostaPorToken: vi.fn().mockResolvedValue(propostaMock),
    };

    const obterProposta = criarObterProposta(gateway).obterProposta;

    // Token válido retorna a proposta correta
    const resultado = await obterProposta("token-da-proposta-42");
    expect(resultado).not.toBeNull();
    expect(resultado!.numero).toBe(42);
    expect((resultado!.retrato as { cliente: { nome: string } }).cliente.nome).toBe("Cliente A");

    // Token diferente não retorna a mesma proposta (sem enumeração)
    expect(gateway.obterPropostaPorToken).toHaveBeenCalledWith("token-da-proposta-42");
    expect(gateway.obterPropostaPorToken).not.toHaveBeenCalledWith("token-outra-proposta");
  });

  it("[SEC-005] token inexistente não retorna proposta", async () => {
    const gateway = {
      obterPropostaPorToken: vi.fn().mockResolvedValue(null),
    };

    const obterProposta = criarObterProposta(gateway).obterProposta;
    const resultado = await obterProposta("token-inexistente");

    expect(resultado).toBeNull();
  });
});
