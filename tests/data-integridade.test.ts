import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const caminho = resolve(process.cwd(), "dados.json");
const dados = JSON.parse(readFileSync(caminho, "utf8"));

function centavosInteiros(valor: unknown, caminho: string): boolean {
  if (typeof valor === "number") {
    const chave = caminho.split(".").pop() ?? caminho;
    if (chave.endsWith("_centavos") || chave === "preco_centavos") {
      return Number.isInteger(valor);
    }
    return true;
  }
  if (Array.isArray(valor)) {
    return valor.every((item, indice) =>
      centavosInteiros(item, `${caminho}[${indice}]`),
    );
  }
  if (valor !== null && typeof valor === "object") {
    return Object.entries(valor as Record<string, unknown>).every(
      ([chave, item]) => centavosInteiros(item, `${caminho}.${chave}`),
    );
  }
  return true;
}

function ehData(valor: unknown): boolean {
  if (typeof valor !== "string") {
    return true;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [ano, mes, dia] = valor.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  );
}

describe("integridade dos dados de referência", () => {
  it("[DATA-002] regionais: IDs únicos, nomes e cada UF pertence a uma única regional (R1)", () => {
    const ids = dados.regionais.map((r: { id: string }) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.regionais.length).toBe(5);
    for (const regional of dados.regionais) {
      expect(typeof regional.nome).toBe("string");
      expect(regional.nome.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(regional.ufs) && regional.ufs.length > 0).toBe(true);
      for (const uf of regional.ufs) {
        expect(/^[A-Z]{2}$/.test(uf)).toBe(true);
      }
    }

    const ufsPorRegional = new Map<string, string>();
    for (const regional of dados.regionais) {
      for (const uf of regional.ufs) {
        expect(ufsPorRegional.has(uf)).toBe(false);
        ufsPorRegional.set(uf, regional.id);
      }
    }
    expect(ufsPorRegional.size).toBeGreaterThan(0);
  });

  it("[DATA-003] bases: IDs únicos, público válido e regionais existentes", () => {
    const regionalIds = new Set(dados.regionais.map((r: { id: string }) => r.id));
    const ids = dados.bases.map((b: { id: string }) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.bases.length).toBe(8);
    for (const base of dados.bases) {
      expect(["interno", "externo"]).toContain(base.publico);
      expect(Array.isArray(base.regionais) && base.regionais.length > 0).toBe(true);
      for (const regionalId of base.regionais) {
        expect(regionalIds.has(regionalId)).toBe(true);
      }
    }
  });

  it("[DATA-004] categorias: IDs únicos, tipo de veículo e desempate numérico", () => {
    const ids = dados.categorias.map((c: { id: string }) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.categorias.length).toBe(6);
    for (const categoria of dados.categorias) {
      expect(["carro", "moto", "caminhao"]).toContain(categoria.tipo_veiculo);
      expect(Number.isInteger(categoria.desempate)).toBe(true);
    }
  });

  it("[DATA-005] serviços: IDs únicos, nome/tipo não vazios", () => {
    const ids = dados.servicos.map((s: { id: string }) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.servicos.length).toBe(26);
    for (const servico of dados.servicos) {
      expect(servico.nome.trim().length).toBeGreaterThan(0);
      expect(servico.tipo.trim().length).toBeGreaterThan(0);
    }
  });

  it("[DATA-006] adicionais: IDs únicos, preço inteiro não negativo, conflitos referenciam adicionais existentes", () => {
    const ids = dados.adicionais.map((a: { id: string }) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.adicionais.length).toBe(5);
    const adicionalIds = new Set(ids);
    for (const adicional of dados.adicionais) {
      expect(Number.isInteger(adicional.preco_centavos) && adicional.preco_centavos >= 0).toBe(
        true,
      );
      for (const conflito of adicional.conflita_com) {
        expect(conflito).not.toBe(adicional.id);
        expect(adicionalIds.has(conflito)).toBe(true);
      }
    }
  });

  it("[DATA-007] planos: IDs, tipo, ordem, regionais e composições por regional com referências válidas", () => {
    const servicoIds = new Set(dados.servicos.map((s: { id: string }) => s.id));
    const adicionalIds = new Set(dados.adicionais.map((a: { id: string }) => a.id));
    const regionalIds = new Set(dados.regionais.map((r: { id: string }) => r.id));
    const ids = dados.planos.map((p: { id: string }) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(dados.planos.length).toBe(3);
    for (const plano of dados.planos) {
      expect(["carro", "moto", "caminhao"]).toContain(plano.tipo_veiculo);
      expect(Number.isInteger(plano.ordem)).toBe(true);
      expect(Array.isArray(plano.regionais) && plano.regionais.length > 0).toBe(true);
      for (const regionalId of plano.regionais) {
        expect(regionalIds.has(regionalId)).toBe(true);
      }
      for (const regionalId of Object.keys(plano.composicao)) {
        expect(regionalIds.has(regionalId)).toBe(true);
      }
      for (const composicao of Object.values(plano.composicao)) {
        for (const servico of composicao.servicos) {
          expect(servicoIds.has(servico.servico)).toBe(true);
        }
        for (const adicional of composicao.adicionais) {
          expect(adicionalIds.has(adicional.adicional)).toBe(true);
          expect(Number.isInteger(adicional.preco_centavos) && adicional.preco_centavos >= 0).toBe(
            true,
          );
        }
      }
    }
  });

  it("[DATA-008] tabelas: regional, vigência, adesão padrão e lista de veículos existentes", () => {
    const regionalIds = new Set(dados.regionais.map((r: { id: string }) => r.id));
    const listaIds = new Set(Object.keys(dados.listas_de_veiculos));
    expect(dados.tabelas.length).toBe(6);
    for (const tabela of dados.tabelas) {
      expect(regionalIds.has(tabela.regional)).toBe(true);
      expect(listaIds.has(tabela.lista_de_veiculos)).toBe(true);
      expect(ehData(tabela.vigente_de)).toBe(true);
      if (tabela.vigente_ate) {
        expect(ehData(tabela.vigente_ate)).toBe(true);
        expect(tabela.vigente_ate >= tabela.vigente_de).toBe(true);
      }
      expect(Number.isInteger(tabela.adesao_padrao_centavos) && tabela.adesao_padrao_centavos >= 0).toBe(
        true,
      );
    }
  });

  it("[DATA-009] faixas: limites inteiros não invertidos, participação, rastreador e mensalidades por plano", () => {
    const categoriaIds = new Set(dados.categorias.map((c: { id: string }) => c.id));
    const planoIds = new Set(dados.planos.map((p: { id: string }) => p.id));
    let total = 0;
    for (const tabela of dados.tabelas) {
      const porCategoria = new Map<string, typeof tabela.faixas>();
      for (const faixa of tabela.faixas) {
        total += 1;
        expect(categoriaIds.has(faixa.categoria)).toBe(true);
        expect(Number.isInteger(faixa.fipe_de_centavos) && faixa.fipe_de_centavos >= 0).toBe(true);
        expect(Number.isInteger(faixa.fipe_ate_centavos) && faixa.fipe_ate_centavos >= 0).toBe(true);
        expect(faixa.fipe_ate_centavos >= faixa.fipe_de_centavos).toBe(true);
        expect(typeof faixa.cobra_rastreador).toBe("boolean");
        if (faixa.participacao.tipo === "fixa") {
          expect(Number.isInteger(faixa.participacao.centavos) && faixa.participacao.centavos >= 0).toBe(
            true,
          );
        } else {
          expect(
            Number.isInteger(faixa.participacao.bps) && faixa.participacao.bps > 0,
          ).toBe(true);
        }
        for (const [planoId, mensalidade] of Object.entries(faixa.mensalidades)) {
          expect(planoIds.has(planoId)).toBe(true);
          expect(
            Number.isInteger(mensalidade) && mensalidade >= 0,
          ).toBe(true);
        }
        if (!porCategoria.has(faixa.categoria)) {
          porCategoria.set(faixa.categoria, []);
        }
        porCategoria.get(faixa.categoria)!.push(faixa);
      }
      for (const faixas of porCategoria.values()) {
        faixas.sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos);
        expect(faixas[0].fipe_de_centavos).toBe(0);
        for (let i = 1; i < faixas.length; i += 1) {
          expect(faixas[i].fipe_de_centavos).toBe(
            faixas[i - 1].fipe_ate_centavos + 1,
          );
        }
      }
    }
    expect(total).toBe(298);
  });

  it("[DATA-010] teto por categoria confere com o maior fipe_ate das faixas", () => {
    for (const tabela of dados.tabelas) {
      const porCategoria = new Map<string, number[]>();
      for (const faixa of tabela.faixas) {
        if (!porCategoria.has(faixa.categoria)) {
          porCategoria.set(faixa.categoria, []);
        }
        porCategoria.get(faixa.categoria)!.push(faixa.fipe_ate_centavos);
      }
      for (const [categoriaId, limites] of porCategoria) {
        const teto = Math.max(...limites);
        expect(tabela.teto_centavos[categoriaId]).toBe(teto);
      }
      for (const categoriaId of Object.keys(tabela.teto_centavos)) {
        expect(porCategoria.has(categoriaId)).toBe(true);
      }
    }
  });

  it("[DATA-011] listas de veículos: categorias, marcas, famílias, versões e ano_minimo", () => {
    const categoriaIds = new Set(dados.categorias.map((c: { id: string }) => c.id));
    const listaIds = new Set(Object.keys(dados.listas_de_veiculos));
    expect(listaIds.size).toBe(6);
    for (const listaId of listaIds) {
      expect(listaIds.has(listaId)).toBe(true);
      const categorias = dados.listas_de_veiculos[listaId];
      expect(Object.keys(categorias).length).toBeGreaterThan(0);
      for (const categoriaId of Object.keys(categorias)) {
        expect(categoriaIds.has(categoriaId)).toBe(true);
        const marcas = categorias[categoriaId];
        expect(marcas.length).toBeGreaterThan(0);
        for (const marca of marcas) {
          expect(marca.marca.trim().length).toBeGreaterThan(0);
          expect(
            marca.ano_minimo === null ||
              (Number.isInteger(marca.ano_minimo) && marca.ano_minimo > 0),
          ).toBe(true);
          for (const familia of marca.familias) {
            expect(familia.trim().length).toBeGreaterThan(0);
          }
          for (const versao of marca.versoes) {
            expect(versao.trim().length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("[DATA-012] referências cruzadas: regionais, planos, categorias, serviços, adicionais, tabelas e listas resolvem", () => {
    const regionalIds = new Set(dados.regionais.map((r: { id: string }) => r.id));
    const categoriaIds = new Set(dados.categorias.map((c: { id: string }) => c.id));
    const servicoIds = new Set(dados.servicos.map((s: { id: string }) => s.id));
    const adicionalIds = new Set(dados.adicionais.map((a: { id: string }) => a.id));
    const planoIds = new Set(dados.planos.map((p: { id: string }) => p.id));
    const listaIds = new Set(Object.keys(dados.listas_de_veiculos));

    for (const plano of dados.planos) {
      for (const regionalId of plano.regionais) {
        expect(regionalIds.has(regionalId)).toBe(true);
      }
      for (const composicao of Object.values(plano.composicao)) {
        for (const servico of composicao.servicos) {
          expect(servicoIds.has(servico.servico)).toBe(true);
        }
        for (const adicional of composicao.adicionais) {
          expect(adicionalIds.has(adicional.adicional)).toBe(true);
        }
      }
    }
    for (const adicional of dados.adicionais) {
      for (const conflito of adicional.conflita_com) {
        expect(adicionalIds.has(conflito)).toBe(true);
      }
    }
    for (const tabela of dados.tabelas) {
      expect(regionalIds.has(tabela.regional)).toBe(true);
      expect(listaIds.has(tabela.lista_de_veiculos)).toBe(true);
      for (const faixa of tabela.faixas) {
        expect(categoriaIds.has(faixa.categoria)).toBe(true);
        for (const planoId of Object.keys(faixa.mensalidades)) {
          expect(planoIds.has(planoId)).toBe(true);
        }
      }
    }
    for (const [listaId, categorias] of Object.entries(dados.listas_de_veiculos)) {
      expect(listaIds.has(listaId)).toBe(true);
      for (const [categoriaId] of Object.entries(categorias)) {
        expect(categoriaIds.has(categoriaId)).toBe(true);
      }
    }
  });

  it("[DATA-013] valores monetários inteiros em centavos, datas AAAA-MM-DD e bps válidos", () => {
    expect(centavosInteiros(dados, "dados")).toBe(true);
    for (const tabela of dados.tabelas) {
      expect(ehData(tabela.vigente_de)).toBe(true);
      if (tabela.vigente_ate) expect(ehData(tabela.vigente_ate)).toBe(true);
      for (const faixa of tabela.faixas) {
        if (faixa.participacao.tipo === "percentual") {
          expect(Number.isInteger(faixa.participacao.bps) && faixa.participacao.bps > 0).toBe(true);
        }
      }
    }
    for (const caso of dados.casos_de_conferencia.casos) {
      expect(ehData(caso.entrada.data)).toBe(true);
      expect(ehData(caso.esperado.valida_ate)).toBe(true);
    }
  });

  it("[DATA-014] casos de conferência: 10 casos P01 a P10, IDs únicos e entrada/esperado válidos", () => {
    const casos = dados.casos_de_conferencia.casos;
    expect(casos.length).toBe(10);
    const ids = casos.map((c: { id: string }) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["P01", "P02", "P03", "P04", "P05", "P06", "P07", "P08", "P09", "P10"]) {
      expect(ids).toContain(id);
    }
    for (const caso of casos) {
      expect(typeof caso.entrada.data).toBe("string");
      expect(typeof caso.entrada.base).toBe("string");
      expect(typeof caso.entrada.tipo).toBe("string");
      expect(typeof caso.entrada.marca).toBe("string");
      expect(typeof caso.entrada.modelo).toBe("string");
      expect(Number.isInteger(caso.entrada.valor_fipe_centavos)).toBe(true);
      expect(typeof caso.esperado.status).toBe("string");
    }
  });

  it("[DATA-015] contagens do seed 2026-12-14: 5 regionais, 8 bases, 6 categorias, 26 serviços, 5 adicionais, 3 planos, 6 tabelas, 298 faixas, 6 listas", () => {
    expect(dados.regionais.length).toBe(5);
    expect(dados.bases.length).toBe(8);
    expect(dados.categorias.length).toBe(6);
    expect(dados.servicos.length).toBe(26);
    expect(dados.adicionais.length).toBe(5);
    expect(dados.planos.length).toBe(3);
    expect(dados.tabelas.length).toBe(6);
    const totalFaixas = dados.tabelas.reduce(
      (soma: number, tabela: { faixas: unknown[] }) => soma + tabela.faixas.length,
      0,
    );
    expect(totalFaixas).toBe(298);
    expect(Object.keys(dados.listas_de_veiculos).length).toBe(6);
    for (const tabela of dados.tabelas) {
      expect(Object.keys(dados.listas_de_veiculos)).toContain(tabela.lista_de_veiculos);
    }
  });
});
