import { describe, expect, it } from "vitest";

import { criarGerarCotacao } from "@/features/cotacao/use-cases/gerar-cotacao";
import { criarCotacaoMemory } from "@/features/cotacao/infra/cotacao.memory";
import dados from "../dados.json";
import { criarDadosReferencia } from "@/features/catalogo";

function referencia() {
  return criarDadosReferencia(JSON.parse(JSON.stringify(dados)));
}

const inputBase = {
  negociacao_id: "neg-uc-009",
  entrada: {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro" as const,
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7782900,
    plano: "principal",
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

describe("UC-009", () => {
  it("[UC-009] gerar cotação numerada e persistir retrato imutável; retornar referência para a proposta pública", async () => {
    const repositorio = criarCotacaoMemory();
    const casoDeUso = criarGerarCotacao(repositorio);
    const contexto = referencia();

    const retrato = await casoDeUso.gerarCotacao(inputBase, contexto);

    expect(retrato.numero).toBe(1);
    expect(typeof retrato.emitido_em).toBe("string");
    expect(retrato.usuario_id).toBe("vend-001");
    expect(retrato.vendedor_nome).toBe("Vendedor Teste");
    expect(retrato.vendedor_whatsapp).toBe("11888888888");
    expect(retrato.cliente.nome).toBe("Cliente Teste");
    expect(retrato.status).toBe("ok");
    if (retrato.status === "ok") {
      expect(retrato.planos).toHaveLength(2);
      expect(retrato.planos.find((p) => p.selecionado)?.plano).toBe("principal");
    }
    expect(retrato.valida_ate).toBe("2026-12-21");
  });
});
