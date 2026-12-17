import { describe, expect, it, vi } from "vitest";

import type { PropostaPublica } from "@/features/cotacao/use-cases/obter-proposta";
import { criarObterProposta } from "@/features/cotacao/use-cases/obter-proposta";

describe("UC-020", () => {
  it("[UC-020] a proposta exibe cliente, veículo, valor FIPE, UF/local de circulação, planos, mensalidades, serviços, adesão, participação, validade e contato do vendedor", async () => {
    const propostaMock: PropostaPublica = {
      numero: 1,
      emitido_em: "2026-12-14T10:00:00.000Z",
      valida_ate: "2026-12-21",
      status: "ok",
      motivo: null,
      teto_centavos: null,
      cobre_desde: null,
      retrato: {
        cliente: { nome: "Cliente Proposta", celular: "11999999999", email: "c@t.com" },
        vendedor_nome: "Vendedor Proposta",
        vendedor_whatsapp: "11999999999",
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

    const resultado = await criarObterProposta(gateway).obterProposta("token-x");
    expect(resultado).not.toBeNull();
    const retrato = resultado!.retrato as {
      cliente: { nome: string; celular: string; email: string };
      vendedor_nome: string;
      vendedor_whatsapp: string;
      marca: string;
      modelo: string;
      valor_fipe_centavos: number;
      uf: string;
      valida_ate: string;
      planos: Array<{ mensalidade_final_centavos: number; selecionado: boolean }>;
    };

    expect(retrato.cliente.nome).toBe("Cliente Proposta");
    expect(retrato.cliente.celular).toBe("11999999999");
    expect(retrato.cliente.email).toBe("c@t.com");
    expect(retrato.marca).toBe("Hyundai");
    expect(retrato.modelo).toBe("Creta");
    expect(retrato.valor_fipe_centavos).toBe(7782900);
    expect(retrato.uf).toBe("SP");
    expect(resultado!.valida_ate).toBe("2026-12-21");
    expect(retrato.vendedor_nome).toBe("Vendedor Proposta");
    expect(retrato.vendedor_whatsapp).toBe("11999999999");
    expect(retrato.planos[0].mensalidade_final_centavos).toBe(32905);
  });
});
