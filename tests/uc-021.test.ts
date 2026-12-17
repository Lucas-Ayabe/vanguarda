import { describe, expect, it, vi } from "vitest";

import type { PropostaPublica } from "@/features/cotacao/use-cases/obter-proposta";
import { criarObterProposta } from "@/features/cotacao/use-cases/obter-proposta";

describe("UC-021", () => {
  it("[UC-021] exibir claramente qual plano foi escolhido, sem esconder as alternativas cotadas", async () => {
    const propostaMock: PropostaPublica = {
      numero: 1,
      emitido_em: "2026-12-14T10:00:00.000Z",
      valida_ate: "2026-12-21",
      status: "ok",
      motivo: null,
      teto_centavos: null,
      cobre_desde: null,
      retrato: {
        cliente: { nome: "C", celular: "11999999999", email: "c@t.com" },
        vendedor_nome: "V",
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
        planos: [
          {
            plano: "essencial",
            nome: "Essencial",
            selecionado: false,
            qtd_servicos: 19,
            mensalidade_original_centavos: 27505,
            adicionais_centavos: 0,
            mensalidade_final_centavos: 27505,
            adesao_original_centavos: 24999,
            adesao_final_centavos: 24999,
            adicionais_marcados: [],
          },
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

    const resultado = await criarObterProposta(gateway).obterProposta("token-y");
    const planos = (resultado!.retrato as { planos: Array<{ plano: string; selecionado: boolean }> }).planos;

    const escolhido = planos.find((p) => p.selecionado);
    const naoEscolhidos = planos.filter((p) => !p.selecionado);

    expect(escolhido).not.toBeUndefined();
    expect(escolhido!.plano).toBe("principal");
    expect(naoEscolhidos).toHaveLength(1);
    expect(naoEscolhidos[0].plano).toBe("essencial");
  });
});
