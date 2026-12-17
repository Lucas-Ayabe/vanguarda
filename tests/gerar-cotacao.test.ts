import { describe, expect, it } from "vitest";

import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";
import type { GerarCotacaoInput } from "@/features/cotacao";
import type { DadosReferencia } from "@/features/cotacao/domain/contratos";
import { criarGerarCotacao } from "@/features/cotacao/use-cases/gerar-cotacao";
import { criarCotacaoMemory } from "@/features/cotacao/infra/cotacao.memory";

function referencia(): DadosReferencia {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

const inputBase: GerarCotacaoInput = {
  negociacao_id: "neg-001",
  entrada: {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7782900,
  },
  cliente: {
    nome: "Cliente Teste",
    celular: "11999999999",
    email: "cliente@teste.com",
  },
  vendedor: {
    usuario_id: "vend-001",
    nome: "Vendedor Teste",
    whatsapp: "11888888888",
  },
};

async function gerar(input: GerarCotacaoInput = inputBase) {
  const repositorio = criarCotacaoMemory();
  const casoDeUso = criarGerarCotacao(repositorio);
  const contexto = referencia();
  const retrato = await casoDeUso.gerarCotacao(input, contexto);
  return { retrato, repositorio };
}

describe("R26 — persistência do retrato da cotação", () => {
  it("[RULE-043] persiste número sequencial, emitido_em, autor, regional, tabela, faixa, categoria, veículo, FIPE, adesão original/final, participação e cobra_rastreador", async () => {
    const { retrato } = await gerar();
    expect(retrato.numero).toBe(1);
    expect(typeof retrato.emitido_em).toBe("string");
    expect(new Date(retrato.emitido_em).getTime()).toBeGreaterThan(0);
    expect(retrato.usuario_id).toBe("vend-001");
    expect(retrato.vendedor_nome).toBe("Vendedor Teste");
    expect(retrato.vendedor_whatsapp).toBe("11888888888");
    expect(retrato.regional).toBe("sudeste");
    expect(retrato.tabela).toBe("sudeste-2026-09-30");
    expect(retrato.categoria).toBe("carro");
    expect(retrato.faixa).toEqual([7000001, 8000000]);
    expect(retrato.marca).toBe("Hyundai");
    expect(retrato.modelo).toBe("Creta Attitude 1.6 16V Flex Aut.");
    expect(retrato.valor_fipe_centavos).toBe(7782900);
    expect(retrato.adesao_original_centavos).toBe(24999);
    expect(retrato.adesao_final_centavos).toBe(24999);
    expect(retrato.participacao).toEqual({
      tipo: "percentual",
      bps: 700,
      valor_centavos: 544803,
    });
    expect(retrato.cobra_rastreador).toBe(false);
    expect(retrato.valida_ate).toBe("2026-12-21");
  });

  it("[RULE-044] retrato por plano preserva nome, serviços como texto, adicionais oferecidos com nome/preço/marcação, mensalidade original, cupom, mensalidade final, adesão original/final e plano escolhido", async () => {
    const { retrato } = await gerar();
    expect(retrato.status).toBe("ok");
    expect(retrato.planos).toHaveLength(2);

    const essencial = retrato.planos.find((p) => p.plano === "essencial")!;
    expect(essencial.nome).toBe("Essencial");
    expect(essencial.selecionado).toBe(false);
    expect(essencial.qtd_servicos).toBeGreaterThan(0);
    expect(essencial.servicos.length).toBe(essencial.qtd_servicos);
    for (const servico of essencial.servicos) {
      expect(typeof servico.nome).toBe("string");
      expect(servico.nome.length).toBeGreaterThan(0);
    }
    expect(essencial.adicionais_oferecidos.length).toBeGreaterThan(0);
    for (const adicional of essencial.adicionais_oferecidos) {
      expect(typeof adicional.nome).toBe("string");
      expect(typeof adicional.preco_centavos).toBe("number");
      expect(typeof adicional.marcado).toBe("boolean");
    }
    expect(essencial.mensalidade_original_centavos).toBeGreaterThan(0);
    expect(essencial.cupom_pct).toBe(null);
    expect(essencial.mensalidade_final_centavos).toBeGreaterThan(0);
    expect(essencial.adesao_original_centavos).toBe(24999);
    expect(essencial.adesao_final_centavos).toBe(24999);

    const principal = retrato.planos.find((p) => p.plano === "principal")!;
    expect(principal.selecionado).toBe(false);
    expect(principal.mensalidade_original_centavos).toBeGreaterThan(0);
    expect(principal.mensalidade_final_centavos).toBeGreaterThan(0);
  });

  it("[RULE-045] cotação anterior não muda quando dados são alterados; nova cotação usa novos dados", async () => {
    const repositorio = criarCotacaoMemory();
    const casoDeUso = criarGerarCotacao(repositorio);
    const contexto = referencia();

    const primeira = await casoDeUso.gerarCotacao(inputBase, contexto);
    const numeroPrimeira = primeira.numero;

    const inputAlterado: GerarCotacaoInput = {
      ...inputBase,
      entrada: { ...inputBase.entrada, valor_fipe_centavos: 15000000 },
    };
    const segunda = await casoDeUso.gerarCotacao(inputAlterado, contexto);

    const primeiraNovamente = await repositorio.obterPorNumero(numeroPrimeira);
    expect(primeiraNovamente).not.toBeNull();
    expect(primeiraNovamente!.valor_fipe_centavos).toBe(7782900);
    expect(primeiraNovamente!.faixa).toEqual([7000001, 8000000]);

    expect(segunda.numero).toBe(numeroPrimeira + 1);
    expect(segunda.valor_fipe_centavos).toBe(15000000);
    expect(segunda.faixa).toEqual([14000001, 15000000]);
  });

  it("[RULE-046] veículo fora da tabela é persistido sem planos, com motivo e dados de contexto", async () => {
    const { retrato } = await gerar({
      ...inputBase,
      entrada: {
        ...inputBase.entrada,
        marca: "MARCA-INEEXISTENTE",
        modelo: "MODELO-INEEXISTENTE",
      },
    });
    expect(retrato.status).toBe("fora_da_tabela");
    expect(retrato.planos).toEqual([]);
    expect(retrato.motivo).toBe("nao_coberto");
    expect(retrato.categoria).toBeNull();
    expect(retrato.regional).toBe("sudeste");
    expect(retrato.tabela).toBe("sudeste-2026-09-30");
    expect(retrato.valor_fipe_centavos).toBe(7782900);
    expect(retrato.adesao_original_centavos).toBeNull();
    expect(retrato.adesao_final_centavos).toBeNull();
  });

  it("[RULE-048] retrato guarda cliente e nome/WhatsApp do vendedor recebidos via input", async () => {
    const { retrato } = await gerar();
    expect(retrato.cliente).toEqual({
      nome: "Cliente Teste",
      celular: "11999999999",
      email: "cliente@teste.com",
    });
    expect(retrato.vendedor_nome).toBe("Vendedor Teste");
    expect(retrato.vendedor_whatsapp).toBe("11888888888");
    expect(retrato.usuario_id).toBe("vend-001");
  });

  it("[RULE-043] número sequencial incrementa em cada salvamento", async () => {
    const repositorio = criarCotacaoMemory();
    const casoDeUso = criarGerarCotacao(repositorio);
    const contexto = referencia();

    const primeira = await casoDeUso.gerarCotacao(inputBase, contexto);
    const segunda = await casoDeUso.gerarCotacao(inputBase, contexto);
    const terceira = await casoDeUso.gerarCotacao(inputBase, contexto);

    expect(primeira.numero).toBe(1);
    expect(segunda.numero).toBe(2);
    expect(terceira.numero).toBe(3);

    const obtida = await repositorio.obterPorNumero(2);
    expect(obtida).not.toBeNull();
    expect(obtida!.numero).toBe(2);
    expect(obtida!.vendedor_nome).toBe("Vendedor Teste");
  });
});
