import { describe, expect, it, vi } from "vitest";

import type { PropostaPublica } from "@/features/cotacao/use-cases/obter-proposta";
import { criarObterProposta } from "@/features/cotacao/use-cases/obter-proposta";

describe("UC-011", () => {
  it("[UC-011] abrir proposta gerada por URL pública sem autenticação e exibir conteúdo da cotação salva, sem recalcular", async () => {
    const propostaMock: PropostaPublica = {
      numero: 1,
      emitido_em: "2026-12-14T10:00:00.000Z",
      valida_ate: "2026-12-21",
      status: "ok",
      motivo: null,
      teto_centavos: null,
      cobre_desde: null,
      retrato: {
        cliente: { nome: "Cliente Teste", celular: "11999999999", email: "c@t.com" },
        vendedor_nome: "Vendedor Teste",
        vendedor_whatsapp: "11888888888",
        tipo: "carro",
        marca: "Hyundai",
        modelo: "Creta",
        ano_modelo: 2018,
        valor_fipe_centavos: 7782900,
        uf: "SP",
        regional: "sudeste",
        tabela: "sudeste-2026-09-30",
        categoria: "carro",
        cobra_rastreador: false,
        participacao: { tipo: "percentual", valor_centavos: 544803 },
        adesao_final_centavos: 24999,
        planos: [
          {
            plano: "principal",
            nome: "Principal",
            selecionado: true,
            qtd_servicos: 21,
            mensalidade_original_centavos: 32905,
            adicionais_centavos: 0,
            mensalidade_final_centavos: 32905,
            adesao_original_centavos: 24999,
            adesao_final_centavos: 24999,
            adicionais_marcados: [],
          },
        ],
      },
    };

    const gateway = {
      obterPropostaPorToken: vi.fn().mockResolvedValue(propostaMock),
    };

    const obterProposta = criarObterProposta(gateway).obterProposta;
    const resultado = await obterProposta("token-publico-123");

    expect(resultado).not.toBeNull();
    expect(resultado!.numero).toBe(1);
    expect(resultado!.status).toBe("ok");
    expect((resultado!.retrato as { cliente: { nome: string } }).cliente.nome).toBe("Cliente Teste");
    expect((resultado!.retrato as { vendedor_nome: string }).vendedor_nome).toBe("Vendedor Teste");
    expect((resultado!.retrato as { vendedor_whatsapp: string }).vendedor_whatsapp).toBe("11888888888");
    expect(gateway.obterPropostaPorToken).toHaveBeenCalledWith("token-publico-123");
  });
});
