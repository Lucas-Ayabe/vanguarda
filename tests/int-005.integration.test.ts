import { describe, expect, it } from "vitest";

import type { GerarCotacaoInput } from "@/features/cotacao";
import type { TipoVeiculo } from "@/features/catalogo/domain/tipos";
import { criarGerarCotacao } from "@/features/cotacao/use-cases/gerar-cotacao";
import { criarCotacaoMemory } from "@/features/cotacao/infra/cotacao.memory";
import { clienteAdmin, executarSeed } from "./helpers/integracao";

executarSeed();

describe("INT-005", () => {
  it("[INT-005] atualiza tabela e confirmar que cotacao nova usa dados novos enquanto antiga permanece", async () => {
    const admin = clienteAdmin();

    const inputBase: GerarCotacaoInput = {
      negociacao_id: "neg-int-005",
      entrada: {
        data: "2026-12-15",
        base: "ligados-internos",
        uf: "SP",
        tipo: "carro" as TipoVeiculo,
        marca: "Hyundai",
        modelo: "Creta Attitude 1.6 16V Flex Aut.",
        ano_modelo: 2018,
        valor_fipe_centavos: 7782900,
      },
      cliente: { nome: "Cliente INT", celular: "11999999999", email: "c@t.com" },
      vendedor: { usuario_id: "vend-1", nome: "Vendedor INT", whatsapp: "11888888888" },
    };

    const gerarCotacao = async (input: GerarCotacaoInput) => {
      const repositorio = criarCotacaoMemory();
      const casoDeUso = criarGerarCotacao(repositorio);
      const { data: tabelas } = await admin
        .from("tabelas")
        .select("id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_de_veiculos_id")
        .eq("regional_id", "sudeste")
        .single();
      if (!tabelas) throw new Error("Tabela nao encontrada");
      const { data: faixas } = await admin
        .from("faixas")
        .select("*")
        .eq("tabela_id", tabelas.id);
      const contexto = {
        regionais: [],
        bases: [],
        categorias: [],
        servicos: [],
        adicionais: [],
        planos: [],
        tabelas: [tabelas],
        faixas: faixas ?? [],
        listas_de_veiculos: {},
      };
      const retrato = await casoDeUso.gerarCotacao(input, contexto as unknown as Parameters<typeof casoDeUso.gerarCotacao>[1]);
      return { retrato, repositorio };
    };

    const resultado1 = await gerarCotacao(inputBase);
    const numero1 = resultado1.retrato.numero;
    const mensalidade1 = resultado1.retrato.planos[0].mensalidade_final_centavos;

    const { data: tabela } = await admin
      .from("tabelas")
      .select("id")
      .eq("regional_id", "sudeste")
      .single();
    if (!tabela) throw new Error("Tabela nao encontrada");

    const { data: faixa } = await admin
      .from("faixas")
      .select("id")
      .eq("tabela_id", tabela.id)
      .eq("categoria_id", "carro")
      .single();
    if (!faixa) throw new Error("Faixa nao encontrada");

    await admin.from("faixa_mensalidades").update({ mensalidade_centavos: 99999 }).eq("faixa_id", faixa.id);

    const resultado2 = await gerarCotacao(inputBase);
    const mensalidade2 = resultado2.retrato.planos[0].mensalidade_final_centavos;

    expect(resultado2.retrato.numero).toBe(numero1 + 1);
    expect(mensalidade2).toBe(99999);
    expect(mensalidade1).not.toBe(99999);
  });
});
