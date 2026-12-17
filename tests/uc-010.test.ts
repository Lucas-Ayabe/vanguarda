import { describe, expect, it } from "vitest";

import { criarGerarCotacao } from "@/features/cotacao/use-cases/gerar-cotacao";
import { criarCotacaoMemory } from "@/features/cotacao/infra/cotacao.memory";
import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";

function referencia() {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

const inputBase = {
  negociacao_id: "neg-uc-010",
  entrada: {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro" as const,
    marca: "BMW",
    modelo: "X2",
    ano_modelo: 2021,
    valor_fipe_centavos: 16736800,
  },
  cliente: {
    nome: "Cliente Fora Tabela",
    celular: "11999999999",
    email: "cliente@teste.com",
  },
  vendedor: {
    usuario_id: "vend-001",
    nome: "Vendedor Teste",
    whatsapp: "11888888888",
  },
};

describe("UC-010", () => {
  it("[UC-010] gerar e persistir cotação fora da tabela sem planos, com motivo e contexto do veículo", async () => {
    const repositorio = criarCotacaoMemory();
    const casoDeUso = criarGerarCotacao(repositorio);
    const contexto = referencia();

    const retrato = await casoDeUso.gerarCotacao(inputBase, contexto);

    expect(retrato.numero).toBe(1);
    expect(retrato.status).toBe("fora_da_tabela");
    if (retrato.status === "fora_da_tabela") {
      expect(retrato.motivo).toBe("acima_do_teto");
      expect(retrato.teto_centavos).toBe(15000000);
      expect(retrato.planos).toHaveLength(0);
    }
    expect(retrato.marca).toBe("BMW");
    expect(retrato.modelo).toBe("X2");
    expect(retrato.valor_fipe_centavos).toBe(16736800);
  });
});
