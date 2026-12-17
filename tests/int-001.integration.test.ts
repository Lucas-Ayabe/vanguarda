import { describe, expect, it } from "vitest";

import dados from "../dados.json";
import { clienteAdmin } from "./helpers/integracao";

describe("INT-001", () => {
  it("[INT-001] seed preserva IDs, referências, centavos, datas e vínculo tabela/lista", async () => {
    const admin = clienteAdmin();

    const { data: tabela, error: erroTabela } = await admin
      .from("tabelas")
      .select("*")
      .eq("id", "sul-2026-09-30")
      .single();
    expect(erroTabela).toBeNull();
    expect(tabela).toMatchObject({
      regional_id: "sul",
      vigente_de: "2026-09-30",
      vigente_ate: null,
      adesao_padrao_centavos: 24999,
      lista_de_veiculos_id: "sul-2026-09-30",
    });

    const { data: faixa, error: erroFaixa } = await admin
      .from("faixas")
      .select("*")
      .eq("tabela_id", "sul-2026-09-30")
      .eq("categoria_id", "carro")
      .eq("fipe_de_centavos", 0)
      .eq("fipe_ate_centavos", 1500000)
      .single();
    expect(erroFaixa).toBeNull();
    expect(faixa).toMatchObject({
      adesao_centavos: null,
      cobra_rastreador: false,
    });

    const { data: participacao, error: erroParticipacao } = await admin
      .from("faixa_participacoes")
      .select("*")
      .eq("faixa_id", faixa.id)
      .single();
    expect(erroParticipacao).toBeNull();
    expect(participacao).toMatchObject({
      tipo: "fixa",
      centavos: 150000,
      bps: null,
    });

    const { data: mensalidades, error: erroMensalidades } = await admin
      .from("faixa_mensalidades")
      .select("*")
      .eq("faixa_id", faixa.id);
    expect(erroMensalidades).toBeNull();
    expect(mensalidades).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          plano_id: "essencial",
          mensalidade_centavos: 8200,
        }),
        expect.objectContaining({
          plano_id: "principal",
          mensalidade_centavos: 12192,
        }),
      ]),
    );

    expect(dados.tabelas[0].faixas[0]).toMatchObject({
      categoria: "carro",
      fipe_de_centavos: 0,
      fipe_ate_centavos: 1500000,
    });
  });
});
