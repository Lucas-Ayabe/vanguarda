import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

interface DadosReferencias {
  versao: string;
  moeda: string;
  regionais: unknown[];
  bases: unknown[];
  categorias: unknown[];
  servicos: unknown[];
  adicionais: unknown[];
  planos: unknown[];
  tabelas: unknown[];
  listas_de_veiculos: Record<string, unknown>;
  casos_de_conferencia: { casos: unknown[] };
}

function lerDados(): DadosReferencias {
  const caminho = resolve(process.cwd(), "dados.json");
  return JSON.parse(readFileSync(caminho, "utf8")) as DadosReferencias;
}

function centavosInteiros(valor: unknown, caminho: string): boolean {
  if (typeof valor === "number") {
    return !caminho.endsWith("_centavos") || Number.isInteger(valor);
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

describe("dados de referência", () => {
  it("[DATA-001] dados.json é parseável, declara versão, coleções e dinheiro inteiro em centavos", () => {
    const dados = lerDados();

    expect(dados.versao).toBe("2026-12-14");
    expect(dados.moeda).toContain("centavos de real");
    expect(Array.isArray(dados.regionais)).toBe(true);
    expect(Array.isArray(dados.bases)).toBe(true);
    expect(Array.isArray(dados.categorias)).toBe(true);
    expect(Array.isArray(dados.servicos)).toBe(true);
    expect(Array.isArray(dados.adicionais)).toBe(true);
    expect(Array.isArray(dados.planos)).toBe(true);
    expect(Array.isArray(dados.tabelas)).toBe(true);
    expect(typeof dados.listas_de_veiculos).toBe("object");
    expect(Array.isArray(dados.casos_de_conferencia.casos)).toBe(true);
    expect(centavosInteiros(dados, "dados")).toBe(true);
  });
});