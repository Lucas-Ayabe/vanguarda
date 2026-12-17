/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import dados from "../../../dados.json";
import { criarDadosReferencia, normalizarTexto } from "@/features/catalogo";
import type {
  CodigoErro,
  CotacaoInput,
  CotacaoOutput,
} from "@/features/cotacao";
import type { DadosReferencia } from "@/features/cotacao/domain/contratos";
import { cotar } from "./domain/cotar";

type SaidaOk = Extract<CotacaoOutput, { status: "ok" }>;
type SaidaErro = Extract<CotacaoOutput, { status: "erro" }>;
type SaidaFora = Extract<CotacaoOutput, { status: "fora_da_tabela" }>;

function referencia(mutar?: (dados: any) => void): DadosReferencia {
  const clone = JSON.parse(JSON.stringify(dados)) as any;
  if (mutar) {
    mutar(clone);
  }
  return criarDadosReferencia(clone);
}

function okDe(saida: CotacaoOutput): SaidaOk {
  expect(saida.status).toBe("ok");
  return saida as SaidaOk;
}

function erroDe(saida: CotacaoOutput, codigo: CodigoErro): SaidaErro {
  expect(saida.status).toBe("erro");
  const erro = saida as SaidaErro;
  expect(erro.erro).toBe(codigo);
  expect(typeof erro.mensagem).toBe("string");
  expect(erro.mensagem.length).toBeGreaterThan(0);
  return erro;
}

function foraDe(saida: CotacaoOutput): SaidaFora {
  expect(saida.status).toBe("fora_da_tabela");
  return saida as SaidaFora;
}

const entradaBase: CotacaoInput = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7782900,
};

const casos = (dados as any).casos_de_conferencia.casos as Array<{
  id: string;
  titulo: string;
  entrada: CotacaoInput;
  esperado: Record<string, unknown>;
}>;

describe("REF — casos oficiais de conferência (dados.json)", () => {
  for (const caso of casos) {
    it(`[${caso.id}] ${caso.titulo}`, () => {
      const saida = cotar(caso.entrada, referencia());
      expect(saida).toMatchObject(caso.esperado);
      if (saida.status === "ok") {
        expect(saida.faixa).toEqual((caso.esperado.faixa as unknown) as [number, number]);
        const planosEsperados = (caso.esperado.planos as unknown) as any[];
        expect(saida.planos).toHaveLength(planosEsperados.length);
        for (const [indice, esperadoPlano] of Object.entries(planosEsperados)) {
          expect(saida.planos[Number(indice)]).toMatchObject(esperadoPlano);
        }
      }
    });
  }
});

describe("RULE — regras de negócio", () => {
  it("[RULE-001] UF maiúscula e minúscula resolvem a mesma regional (R1)", () => {
    const ref = referencia();
    const a = cotar({ ...entradaBase, uf: "SP" }, ref);
    const b = cotar({ ...entradaBase, uf: "sp" }, ref);
    expect(okDe(a).regional).toBe(okDe(b).regional);
    expect(okDe(a).tabela).toBe(okDe(b).tabela);
  });

  it("[RULE-002] UF fora de qualquer regional retorna uf_sem_regional (ERR-001)", () => {
    const ref = referencia();
    erroDe(cotar({ ...entradaBase, uf: "XX" }, ref), "uf_sem_regional");
  });

  it("[RULE-003] sem UF e base com uma regional assume essa regional (R2)", () => {
    const ref = referencia((dados) => {
      const base = dados.bases.find((b: any) => b.id === "parceiros-a")!;
      base.regionais = ["sul"];
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      base: "parceiros-a",
      uf: undefined,
      marca: "CITROËN",
      modelo: "AIRCROSS 100 ANOS 1.6 FLEX 16V AUT.",
      valor_fipe_centavos: 1000000,
    };
    expect(okDe(cotar(entrada, ref)).regional).toBe("sul");
  });

  it("[RULE-004] sem UF e base com mais de uma regional retorna uf_obrigatoria (ERR-002)", () => {
    const ref = referencia();
    erroDe(cotar({ ...entradaBase, uf: undefined }, ref), "uf_obrigatoria");
  });

  it("[RULE-005] base existente e habilitada para a regional prossegue (R3)", () => {
    const ref = referencia();
    expect(okDe(cotar(entradaBase, ref)).status).toBe("ok");
  });

  it("[RULE-006] regional fora da base retorna regional_fora_da_base e base inexistente retorna base_inexistente (ERR-003, ERR-004)", () => {
    const ref = referencia((dados) => {
      const base = dados.bases.find((b: any) => b.id === "parceiros-a")!;
      base.regionais = ["sul"];
    });
    erroDe(
      cotar({ ...entradaBase, base: "parceiros-a", uf: "SP" }, ref),
      "regional_fora_da_base",
    );
    erroDe(
      cotar({ ...entradaBase, base: "nao-existe", uf: "SP" }, ref),
      "base_inexistente",
    );
  });

  it("[RULE-007] pontas de vigência da tabela são inclusivas (R4)", () => {
    const ref = referencia();
    const inicio = okDe(
      cotar({ ...entradaBase, uf: "SP", data: "2026-09-18" }, ref),
    );
    const fim = okDe(
      cotar({ ...entradaBase, uf: "SP", data: "2026-09-29" }, ref),
    );
    expect(inicio.tabela).toBe("sudeste-2026-09-18");
    expect(fim.tabela).toBe("sudeste-2026-09-18");
  });

  it("[RULE-008] com mais de uma tabela vigente vence a de vigente_de mais recente; vigente_ate vazio é sem fim (R4)", () => {
    const ref = referencia((dados) => {
      const baseTabela = dados.tabelas.find(
        (t: any) => t.id === "sudeste-2026-09-30",
      )!;
      dados.tabelas.push({
        id: "sudeste-2026-12-01",
        regional: "sudeste",
        nome: "Tabela 2026 — Sudeste (01/12)",
        vigente_de: "2026-12-01",
        vigente_ate: null,
        adesao_padrao_centavos: 24999,
        lista_de_veiculos: "sudeste-2026-09-30",
        faixas: baseTabela.faixas,
        teto_centavos: baseTabela.teto_centavos,
      });
    });
    const saida = okDe(cotar(entradaBase, ref));
    expect(saida.tabela).toBe("sudeste-2026-12-01");
  });

  it("[RULE-009] sem tabela vigente para a data retorna sem_tabela_vigente (ERR-005)", () => {
    const ref = referencia();
    erroDe(
      cotar({ ...entradaBase, data: "2026-01-01" }, ref),
      "sem_tabela_vigente",
    );
  });

  it("[RULE-010] tipo carro avalia quatro categorias, moto apenas moto, caminhao vai direto para caminhao sem lista (R5)", () => {
    const ref = referencia();
    expect(okDe(cotar(entradaBase, ref)).categoria).toBe("carro");

    const moto: CotacaoInput = {
      ...entradaBase,
      tipo: "moto",
      marca: "HONDA",
      modelo: "CB 500F",
      valor_fipe_centavos: 2946500,
      uf: "PE",
      base: "ligados-009",
    };
    expect(okDe(cotar(moto, ref)).categoria).toBe("moto");

    const caminhao: CotacaoInput = {
      ...entradaBase,
      tipo: "caminhao",
      marca: "MARCA-INEEXISTENTE",
      modelo: "MODELO-INEEXISTENTE",
      valor_fipe_centavos: 100000,
      uf: "SP",
    };
    const fora = foraDe(cotar(caminhao, ref));
    expect(fora.categoria).toBe("caminhao");
    expect(fora.motivo).toBe("sem_faixa");
  });

  it("[RULE-011] busca usa exclusivamente a lista da tabela selecionada (R6)", () => {
    const ref = referencia((dados) => {
      const tabela = dados.tabelas.find((t: any) => t.id === "sul-2026-09-30")!;
      tabela.lista_de_veiculos = "lista-inexistente";
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "RS",
      base: "ligados-externos-geral",
      valor_fipe_centavos: 1000000,
    };
    const fora = foraDe(cotar(entrada, ref));
    expect(fora.motivo).toBe("nao_coberto");
    expect(fora.categoria).toBeNull();
  });

  it("[RULE-012] normalização retira acentos, caixa alta e mantém apenas letras e números (R7)", () => {
    expect(normalizarTexto("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    expect(normalizarTexto("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
  });

  it("[RULE-013] versão exata vence qualquer família (R8)", () => {
    const ref = referencia((dados) => {
      const lista: any = dados.listas_de_veiculos["sudeste-2026-09-30"];
      const marca: any = {
        marca: "MARCA_TESTE",
        ano_minimo: null,
        familias: ["TESTE"],
        versoes: [],
      };
      lista.carro = lista.carro ?? [];
      lista.carro.push(marca);
      lista.importado = lista.importado ?? [];
      lista.importado.push({
        marca: "MARCA_TESTE",
        ano_minimo: null,
        familias: [],
        versoes: ["TESTEVERSAO"],
      });
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "SP",
      tipo: "carro",
      marca: "MARCA_TESTE",
      modelo: "TESTEVERSAO",
      valor_fipe_centavos: 1000000,
    };
    expect(okDe(cotar(entrada, ref)).categoria).toBe("importado");
  });

  it("[RULE-014] sem versão exata vence a família prefixo de maior comprimento (R8)", () => {
    const ref = referencia((dados) => {
      const lista: any = dados.listas_de_veiculos["sudeste-2026-09-30"];
      lista.carro = lista.carro ?? [];
      lista.carro.push({
        marca: "MARCA_TESTE",
        ano_minimo: null,
        familias: ["TE", "TESTE"],
        versoes: [],
      });
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "SP",
      tipo: "carro",
      marca: "MARCA_TESTE",
      modelo: "TESTEVERSAO",
      valor_fipe_centavos: 1000000,
    };
    expect(okDe(cotar(entrada, ref)).categoria).toBe("carro");
  });

  it("[RULE-015] empate entre categorias vence o menor desempate; sem correspondência é nao_coberto (R8, OUT-001)", () => {
    const ref = referencia((dados) => {
      const lista: any = dados.listas_de_veiculos["sudeste-2026-09-30"];
      const marca: any = {
        marca: "MARCA_TESTE",
        ano_minimo: null,
        familias: ["FAM"],
        versoes: [],
      };
      lista.carro = lista.carro ?? [];
      lista.carro.push(marca);
      lista.caminhonete_especial = lista.caminhonete_especial ?? [];
      lista.caminhonete_especial.push({ ...marca });
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "SP",
      tipo: "carro",
      marca: "MARCA_TESTE",
      modelo: "FAMX",
      valor_fipe_centavos: 5000000,
    };
    expect(okDe(cotar(entrada, ref)).categoria).toBe("caminhonete_especial");

    const fora = foraDe(
      cotar({ ...entradaBase, marca: "NAOEXISTEMARCA", modelo: "X" }, ref),
    );
    expect(fora.motivo).toBe("nao_coberto");
    expect(fora.categoria).toBeNull();
  });

  it("[RULE-016] ano abaixo do mínimo retorna ano_nao_coberto com cobre_desde; ano igual ao mínimo é aceito (R9, OUT-002)", () => {
    const ref = referencia();
    const ford: CotacaoInput = {
      ...entradaBase,
      uf: "RS",
      marca: "FORD",
      modelo: "COURIER 1.3I/FURGÃO",
      valor_fipe_centavos: 1000000,
      ano_modelo: 1992,
    };
    const abaixo = foraDe(cotar(ford, ref));
    expect(abaixo.categoria).toBe("carro");
    expect(abaixo.motivo).toBe("ano_nao_coberto");
    expect(abaixo.cobre_desde).toBe(1993);

    const igual = cotar({ ...ford, ano_modelo: 1993 }, ref);
    expect(okDe(igual).categoria).toBe("carro");
  });

  it("[RULE-017] ano_modelo não informado não executa verificação do ano mínimo (R9)", () => {
    const ref = referencia();
    const semAno: CotacaoInput = {
      ...entradaBase,
      uf: "RS",
      marca: "FORD",
      modelo: "COURIER 1.3I/FURGÃO",
      valor_fipe_centavos: 1000000,
      ano_modelo: undefined,
    };
    expect(okDe(cotar(semAno, ref)).categoria).toBe("carro");
  });

  it("[RULE-018] limites da faixa são inclusivos (R10)", () => {
    const ref = referencia();
    const inferior: CotacaoInput = {
      ...entradaBase,
      valor_fipe_centavos: 0,
      uf: "PR",
      base: "ligados-071",
    };
    expect(okDe(cotar(inferior, ref)).faixa).toEqual([0, 1500000]);
  });

  it("[RULE-019] categoria sem faixa retorna sem_faixa, sem inventar faixa (R10, OUT-003)", () => {
    const ref = referencia();
    const fora = foraDe(
      cotar({ ...entradaBase, tipo: "caminhao", valor_fipe_centavos: 100000 }, ref),
    );
    expect(fora.motivo).toBe("sem_faixa");
    expect(fora.categoria).toBe("caminhao");
  });

  it("[RULE-020] valor igual ao teto é cotado; um centavo acima retorna acima_do_teto com o teto (R11, OUT-004)", () => {
    const ref = referencia();
    const noTeto: CotacaoInput = { ...entradaBase, valor_fipe_centavos: 15000000 };
    expect(okDe(cotar(noTeto, ref)).faixa).toEqual([14000001, 15000000]);

    const acima: CotacaoInput = { ...entradaBase, valor_fipe_centavos: 15000001 };
    const fora = foraDe(cotar(acima, ref));
    expect(fora.motivo).toBe("acima_do_teto");
    expect(fora.teto_centavos).toBe(15000000);
  });

  it("[RULE-021] ofertam-se planos com mensalidade na faixa e na regional, ordenados por ordem (R12)", () => {
    const ref = referencia();
    const saida = okDe(cotar(entradaBase, ref));
    expect(saida.planos.map((p) => p.plano)).toEqual(["essencial", "principal"]);

    const moto: CotacaoInput = {
      ...entradaBase,
      tipo: "moto",
      uf: "PE",
      base: "ligados-009",
      marca: "HONDA",
      modelo: "CB 500F",
      valor_fipe_centavos: 2946500,
      plano: "motocicleta",
    };
    expect(okDe(cotar(moto, ref)).planos.map((p) => p.plano)).toEqual([
      "motocicleta",
    ]);
  });

  it("[RULE-022] faixa sem plano ofertável retorna sem_plano_na_faixa e plano escolhido fora dos ofertados retorna plano_indisponivel (ERR-006, ERR-007)", () => {
    const ref = referencia((dados) => {
      const faixa = dados.tabelas
        .find((t: any) => t.id === "sul-2026-09-30")!
        .faixas.find((f: any) => f.categoria === "carro" && f.fipe_de_centavos === 0)!;
      faixa.mensalidades = {};
    });
    erroDe(
      cotar({ ...entradaBase, uf: "RS", valor_fipe_centavos: 1000000 }, ref),
      "sem_plano_na_faixa",
    );

    const ref2 = referencia();
    erroDe(
      cotar({ ...entradaBase, plano: "motocicleta" }, ref2),
      "plano_indisponivel",
    );
  });

  it("[RULE-023] adesao_centavos da faixa, quando preenchida, vale para todos os planos (R14)", () => {
    const ref = referencia((dados) => {
      const faixa = dados.tabelas
        .find((t: any) => t.id === "sul-2026-09-30")!
        .faixas.find((f: any) => f.categoria === "carro" && f.fipe_de_centavos === 0)!;
      (faixa as any).adesao_centavos = 12345;
    });
    const saida = okDe(
      cotar({ ...entradaBase, uf: "RS", valor_fipe_centavos: 1000000 }, ref),
    );
    expect(saida.adesao_final_centavos).toBe(12345);
    for (const plano of saida.planos) {
      expect(plano.adesao_original_centavos).toBe(12345);
      expect(plano.adesao_final_centavos).toBe(12345);
    }
  });

  it("[RULE-024] adesão da faixa vazia usa adesao_padrao_centavos da tabela, igual para todos os planos (R14)", () => {
    const ref = referencia();
    const saida = okDe(cotar(entradaBase, ref));
    for (const plano of saida.planos) {
      expect(plano.adesao_original_centavos).toBe(24999);
      expect(plano.adesao_final_centavos).toBe(24999);
    }
    expect(saida.adesao_final_centavos).toBe(24999);
  });

  it("[RULE-025] participação fixa usa o valor em centavos sem cálculo percentual (R15)", () => {
    const ref = referencia();
    const saida = okDe(
      cotar(
        {
          ...entradaBase,
          uf: "PR",
          valor_fipe_centavos: 1500000,
          base: "ligados-071",
        },
        ref,
      ),
    );
    expect(saida.participacao).toEqual({
      tipo: "fixa",
      bps: null,
      valor_centavos: 150000,
    });
  });

  it("[RULE-026] participação percentual é a mesma em todos os planos (R15)", () => {
    const ref = referencia();
    const saida = okDe(cotar(entradaBase, ref));
    expect(saida.participacao).toEqual({
      tipo: "percentual",
      bps: 700,
      valor_centavos: 544803,
    });
  });

  it("[RULE-027] cobra_rastreador é o indicador da faixa, sem preço (R16)", () => {
    const ref = referencia((dados) => {
      const faixa = dados.tabelas
        .find((t: any) => t.id === "sudeste-2026-09-30")!
        .faixas.find((f: any) => f.categoria === "carro" && f.fipe_de_centavos === 0)!;
      (faixa as any).cobra_rastreador = true;
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      valor_fipe_centavos: 1000000,
    };
    expect(okDe(cotar(entrada, ref)).cobra_rastreador).toBe(true);

    const refPadrao = referencia();
    const entradaPadrao: CotacaoInput = {
      ...entradaBase,
      valor_fipe_centavos: 1000000,
    };
    expect(okDe(cotar(entradaPadrao, refPadrao)).cobra_rastreador).toBe(false);
  });

  it("[RULE-028] participação percentual com meio centavo arredonda para cima (R17)", () => {
    const ref = referencia((dados) => {
      const tabela = dados.tabelas.find((t: any) => t.id === "sudeste-2026-09-30")!;
      const faixa = tabela.faixas.find(
        (f: any) => f.categoria === "carro" && f.fipe_de_centavos === 0,
      )!;
      (faixa as any).fipe_de_centavos = 2580150;
      (faixa as any).fipe_ate_centavos = 2580150;
      (faixa as any).participacao = { tipo: "percentual", bps: 700 };
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      valor_fipe_centavos: 2580150,
    };
    const saida = okDe(cotar(entrada, ref));
    expect(saida.participacao).toEqual({
      tipo: "percentual",
      bps: 700,
      valor_centavos: 180611,
    });
  });

  it("[RULE-029] cupom com meio centavo arredonda para cima; aritmética inteira (R17)", () => {
    const ref = referencia((dados) => {
      const faixa = dados.tabelas
        .find((t: any) => t.id === "sul-2026-09-30")!
        .faixas.find((f: any) => f.categoria === "carro" && f.fipe_de_centavos === 0)!;
      (faixa as any).mensalidades = { essencial: 5, principal: 10 };
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "RS",
      valor_fipe_centavos: 1000000,
      cupom_pct: 10,
    };
    const saida = okDe(cotar(entrada, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    expect(essencial.mensalidade_final_centavos).toBe(5);
  });

  it("[RULE-030] serviços vêm da composição do plano na regional, na ordem, com detalhe (R18)", () => {
    const ref = referencia();
    const sudeste = okDe(cotar(entradaBase, ref));
    const essencialSudeste = sudeste.planos.find((p) => p.plano === "essencial")!;
    expect(essencialSudeste.qtd_servicos).toBe(19);

    const centroOeste: CotacaoInput = {
      ...entradaBase,
      uf: "GO",
      base: "parceiros-a",
    };
    const go = okDe(cotar(centroOeste, ref));
    const essencialGo = go.planos.find((p) => p.plano === "essencial")!;
    expect(essencialGo.qtd_servicos).toBe(21);
  });

  it("[RULE-032] adicionais oferecidos são os da composição regional, com o preço da composição (R19)", () => {
    const ref = referencia((dados) => {
      const plano = dados.planos.find((p: any) => p.id === "essencial")!;
      const centroOeste = plano.composicao["centro_oeste"];
      const vidros = centroOeste.adicionais.find(
        (a: any) => a.adicional === "vidros_75",
      )!;
      (vidros as any).preco_centavos = 9999;
    });
    const centroOeste: CotacaoInput = {
      ...entradaBase,
      uf: "GO",
      base: "parceiros-a",
      adicionais: { essencial: ["vidros_75"] },
    };
    const saida = okDe(cotar(centroOeste, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    expect(essencial.adicionais_centavos).toBe(9999);
    expect(essencial.mensalidade_final_centavos).toBe(20494 + 9999);
  });

  it("[RULE-033] adicional que não pertence à composição é ignorado (R19)", () => {
    const ref = referencia();
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "GO",
      base: "parceiros-a",
      adicionais: { essencial: ["vidros_75", "nao-existe"] },
    };
    const saida = okDe(cotar(entrada, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    expect(essencial.adicionais_marcados).toEqual(["vidros_75"]);
    expect(essencial.adicionais_centavos).toBe(6000);
  });

  it("[RULE-034] adicionais somam na mensalidade final do respectivo plano, sem tocar original nem adesão (R20)", () => {
    const ref = referencia();
    const entrada: CotacaoInput = {
      ...entradaBase,
      uf: "GO",
      base: "parceiros-a",
      plano: "essencial",
      adicionais: { essencial: ["vidros_75", "carro_reserva_mais_15_dias"] },
    };
    const saida = okDe(cotar(entrada, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    const principal = saida.planos.find((p) => p.plano === "principal")!;
    expect(essencial.adicionais_marcados).toEqual([
      "carro_reserva_mais_15_dias",
      "vidros_75",
    ]);
    expect(essencial.adicionais_centavos).toBe(11000);
    expect(essencial.mensalidade_original_centavos).toBe(20494);
    expect(essencial.mensalidade_final_centavos).toBe(31494);
    expect(essencial.adesao_original_centavos).toBe(24999);
    expect(essencial.adesao_final_centavos).toBe(24999);
    expect(principal.adicionais_centavos).toBe(0);
    expect(principal.mensalidade_final_centavos).toBe(28278);
  });

  it("[RULE-035] adicionais que se excluem no mesmo plano retornam adicionais_conflitantes (ERR-008)", () => {
    const ref = referencia((dados) => {
      const primeiro = dados.adicionais[0];
      const segundo = dados.adicionais[1];
      (primeiro as any).conflita_com = [segundo.id];
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      plano: "essencial",
      adicionais: {
        essencial: ["carro_reserva_mais_15_dias", "carro_reserva_mais_30_dias"],
      },
    };
    erroDe(cotar(entrada, ref), "adicionais_conflitantes");
  });

  it("[RULE-036] conflito de adicionais é por plano; planos diferentes não conflitam entre si (R21)", () => {
    const ref = referencia((dados) => {
      const primeiro = dados.adicionais[0];
      const segundo = dados.adicionais[1];
      (primeiro as any).conflita_com = [segundo.id];
    });
    const entrada: CotacaoInput = {
      ...entradaBase,
      adicionais: {
        essencial: ["carro_reserva_mais_15_dias"],
        principal: ["carro_reserva_mais_30_dias"],
      },
    };
    const saida = okDe(cotar(entrada, ref));
    expect(saida.planos).toHaveLength(2);
  });

  it("[RULE-037] cupom incide na mensalidade final de todos os planos após adicionais, sem mexer em adesão nem participação (R22)", () => {
    const ref = referencia();
    const entrada: CotacaoInput = { ...entradaBase, cupom_pct: 5 };
    const saida = okDe(cotar(entrada, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    const principal = saida.planos.find((p) => p.plano === "principal")!;
    expect(essencial.mensalidade_final_centavos).toBe(26130);
    expect(principal.mensalidade_final_centavos).toBe(31260);
    for (const plano of saida.planos) {
      expect(plano.adesao_original_centavos).toBe(24999);
      expect(plano.adesao_final_centavos).toBe(24999);
    }
    expect(saida.participacao.valor_centavos).toBe(544803);
  });

  it("[RULE-038] cupom diferente de 5, 10 ou 15 retorna entrada_invalida (ERR-009)", () => {
    const ref = referencia();
    erroDe(cotar({ ...entradaBase, cupom_pct: 7 }, ref), "entrada_invalida");
  });

  it("[RULE-039] adesão combinada aceita zero e qualquer valor não negativo, por plano (R23)", () => {
    const ref = referencia();
    const entrada: CotacaoInput = {
      ...entradaBase,
      plano: "principal",
      adesoes: { essencial: 0, principal: 50000 },
    };
    const saida = okDe(cotar(entrada, ref));
    const essencial = saida.planos.find((p) => p.plano === "essencial")!;
    const principal = saida.planos.find((p) => p.plano === "principal")!;
    expect(essencial.adesao_final_centavos).toBe(0);
    expect(principal.adesao_final_centavos).toBe(50000);
    expect(essencial.adesao_original_centavos).toBe(24999);
    expect(principal.adesao_original_centavos).toBe(24999);
  });

  it("[RULE-040] com plano escolhido a adesão da cotação é a final daquele plano; sem escolhido é a de tabela (R23)", () => {
    const ref = referencia();
    const escolhido = okDe(
      cotar(
        { ...entradaBase, plano: "principal", adesoes: { principal: 50000 } },
        ref,
      ),
    );
    expect(escolhido.adesao_final_centavos).toBe(50000);

    const semEscolha = okDe(cotar({ ...entradaBase, plano: null }, ref));
    expect(semEscolha.adesao_final_centavos).toBe(24999);
  });

  it("[RULE-042] valida_ate é data da cotação mais sete dias (R25)", () => {
    const ref = referencia();
    expect(okDe(cotar({ ...entradaBase, data: "2026-12-14" }, ref)).valida_ate).toBe(
      "2026-12-21",
    );
    expect(okDe(cotar({ ...entradaBase, data: "2026-12-28" }, ref)).valida_ate).toBe(
      "2027-01-04",
    );
    expect(okDe(cotar({ ...entradaBase, data: "2026-09-25" }, ref)).valida_ate).toBe(
      "2026-10-02",
    );
  });

  it("[RULE-047] após editar as faixas, o teto acompanha o maior fipe_ate_centavos (R11)", () => {
    const ref = referencia((dados) => {
      const tabela = dados.tabelas.find((t: any) => t.id === "sudeste-2026-09-30")!;
      tabela.faixas = [
        {
          categoria: "carro",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 10000000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 1000 },
          cobra_rastreador: false,
          mensalidades: { essencial: 10000, principal: 20000 },
        },
      ];
    });
    const noTeto = okDe(
      cotar({ ...entradaBase, valor_fipe_centavos: 10000000 }, ref),
    );
    expect(noTeto.faixa).toEqual([0, 10000000]);

    const acima = foraDe(
      cotar({ ...entradaBase, valor_fipe_centavos: 10000001 }, ref),
    );
    expect(acima.motivo).toBe("acima_do_teto");
    expect(acima.teto_centavos).toBe(10000000);
  });

  it("[RULE-049] valor até o teto mas fora de qualquer faixa (buraco) retorna sem_faixa, sem exceção (R10)", () => {
    const ref = referencia((dados) => {
      const tabela = dados.tabelas.find((t: any) => t.id === "sudeste-2026-09-30")!;
      tabela.faixas = [
        {
          categoria: "carro",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 5000000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 1000 },
          cobra_rastreador: false,
          mensalidades: { essencial: 10000, principal: 20000 },
        },
        {
          categoria: "carro",
          fipe_de_centavos: 6000001,
          fipe_ate_centavos: 10000000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 1000 },
          cobra_rastreador: false,
          mensalidades: { essencial: 10000, principal: 20000 },
        },
      ];
    });
    const buraco = foraDe(
      cotar({ ...entradaBase, valor_fipe_centavos: 5500000 }, ref),
    );
    expect(buraco.motivo).toBe("sem_faixa");
    expect(buraco.teto_centavos).toBeNull();
  });
});

describe("ERR — códigos de erro documentados", () => {
  it("[ERR-010] cupom inválido junto de base inexistente vence pela precedência e retorna entrada_invalida", () => {
    const ref = referencia();
    erroDe(
      cotar({ ...entradaBase, base: "nao-existe", cupom_pct: 7 }, ref),
      "entrada_invalida",
    );
  });

  it("[ERR-011] adesão combinada negativa ou não inteira retorna entrada_invalida", () => {
    const ref = referencia();
    erroDe(
      cotar({ ...entradaBase, adesoes: { essencial: -5 } }, ref),
      "entrada_invalida",
    );
    erroDe(
      cotar({ ...entradaBase, adesoes: { essencial: 2.5 } }, ref),
      "entrada_invalida",
    );
  });
});

describe("OUT — veículo fora da tabela", () => {
  it("[OUT-001] marca/modelo sem correspondência: nao_coberto, categoria null, sem planos", () => {
    const ref = referencia();
    const fora = foraDe(
      cotar({ ...entradaBase, marca: "NAOEXISTEMARCA", modelo: "X" }, ref),
    );
    expect(fora.motivo).toBe("nao_coberto");
    expect(fora.categoria).toBeNull();
  });

  it("[OUT-002] ano anterior ao mínimo: ano_nao_coberto e cobre_desde com o ano mínimo", () => {
    const ref = referencia();
    const ford: CotacaoInput = {
      ...entradaBase,
      uf: "RS",
      marca: "FORD",
      modelo: "COURIER 1.3I/FURGÃO",
      valor_fipe_centavos: 1000000,
      ano_modelo: 1992,
    };
    const fora = foraDe(cotar(ford, ref));
    expect(fora.motivo).toBe("ano_nao_coberto");
    expect(fora.cobre_desde).toBe(1993);
    expect(fora.categoria).toBe("carro");
  });

  it("[OUT-003] categoria sem faixas na tabela: sem_faixa, sem preço e sem planos", () => {
    const ref = referencia();
    const fora = foraDe(
      cotar({ ...entradaBase, tipo: "caminhao", valor_fipe_centavos: 100000 }, ref),
    );
    expect(fora.motivo).toBe("sem_faixa");
    expect(fora.teto_centavos).toBeNull();
  });

  it("[OUT-004] FIPE acima do teto: acima_do_teto com teto preenchido e sem planos", () => {
    const ref = referencia();
    const fora = foraDe(
      cotar({ ...entradaBase, valor_fipe_centavos: 16736800 }, ref),
    );
    expect(fora.motivo).toBe("acima_do_teto");
    expect(fora.teto_centavos).toBe(15000000);
  });
});
