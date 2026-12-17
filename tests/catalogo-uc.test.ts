import { describe, expect, it } from "vitest";

import { criarSalvarRegional } from "@/features/catalogo/use-cases/salvar-regional";
import { criarSalvarBase } from "@/features/catalogo/use-cases/salvar-base";
import { criarSalvarServico } from "@/features/catalogo/use-cases/salvar-servico";
import { criarSalvarAdicional } from "@/features/catalogo/use-cases/salvar-adicional";
import { criarSalvarPlano } from "@/features/catalogo/use-cases/salvar-plano";
import { criarSalvarTabela } from "@/features/catalogo/use-cases/salvar-tabela";
import { criarSalvarUsuario } from "@/features/catalogo/use-cases/salvar-usuario";
import { criarCatalogoMemory } from "@/features/catalogo/infra/catalogo-memory";
import {
  ErroDuplicado,
  ErroNaoEncontrado,
  ErroReferenciaInvalida,
} from "@/features/catalogo/use-cases/contratos";

function gatewayComDados() {
  const gw = criarCatalogoMemory({
    regionais: [
      { id: "sudeste", nome: "Sudeste", ufs: ["SP", "RJ"] },
      { id: "sul", nome: "Sul", ufs: ["PR", "SC", "RS"] },
    ],
    bases: [
      { id: "base-1", nome: "Base 1", publico: "interno", regionais: ["sudeste"] },
    ],
    categorias: [
      { id: "carro", nome: "Carro", tipo_veiculo: "carro", desempate: 1 },
    ],
    servicos: [
      { id: "serv-rcf", nome: "RCF", tipo: "cobertura" },
    ],
    adicionais: [
      { id: "add-rastreador", nome: "Rastreador", preco_centavos: 5000, conflita_com: [] },
    ],
    planos: [
      { id: "plano-1", nome: "Plano 1", descricao: "", tipo_veiculo: "carro", ordem: 1, regionais: ["sudeste"], composicao: {} },
    ],
    tabelas: [],
  });
  return gw;
}

describe("UC-014 — região/base", () => {
  it("[UC-014] salva regional com UFs unicas", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarRegional(gw);
    const regional = await salvar.salvarRegional({
      id: "nordeste",
      nome: "Nordeste",
      ufs: ["BA", "PE", "CE"],
    });
    expect(regional.id).toBe("nordeste");
    expect(regional.ufs).toEqual(["BA", "CE", "PE"]);
  });

  it("[UC-014] rejeita regional com UF duplicada em outra regional", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarRegional(gw);
    await expect(
      salvar.salvarRegional({ id: "nordeste", nome: "Nordeste", ufs: ["SP", "BA"] }),
    ).rejects.toBeInstanceOf(ErroDuplicado);
  });

  it("[UC-014] salva base vinculada a regionais existentes", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarBase(gw);
    const base = await salvar.salvarBase({
      id: "base-2",
      nome: "Base 2",
      publico: "externo",
      regionais: ["sudeste", "sul"],
    });
    expect(base.id).toBe("base-2");
    expect(base.regionais).toEqual(["sudeste", "sul"]);
  });

  it("[UC-014] rejeita base com regional inexistente", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarBase(gw);
    await expect(
      salvar.salvarBase({ id: "base-2", nome: "Base 2", publico: "interno", regionais: ["inexistente"] }),
    ).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });
});

describe("UC-015 — servico/adicional", () => {
  it("[UC-015] salva servico", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarServico(gw);
    const servico = await salvar.salvarServico({
      id: "serv-assistencia",
      nome: "Assistencia 24h",
      tipo: "servico",
    });
    expect(servico.id).toBe("serv-assistencia");
    expect(servico.nome).toBe("Assistencia 24h");
  });

  it("[UC-015] salva adicional com preco e conflitos", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarAdicional(gw);
    const adicional = await salvar.salvarAdicional({
      id: "add-vidro",
      nome: "Vidro",
      preco_centavos: 3000,
      conflita_com: ["add-rastreador"],
    });
    expect(adicional.id).toBe("add-vidro");
    expect(adicional.preco_centavos).toBe(3000);
    expect(adicional.conflita_com).toContain("add-rastreador");
  });

  it("[UC-015] rejeita adicional com conflito inexistente", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarAdicional(gw);
    await expect(
      salvar.salvarAdicional({
        id: "add-x",
        nome: "X",
        preco_centavos: 1000,
        conflita_com: ["inexistente"],
      }),
    ).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });
});

describe("UC-016 — plano com composicao regional", () => {
  it("[UC-016] salva plano com servicos e adicionais por regional", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarPlano(gw);
    const plano = await salvar.salvarPlano({
      id: "plano-1",
      nome: "Plano Basico",
      descricao: "Plano basico",
      tipo_veiculo: "carro",
      ordem: 1,
      regionais: ["sudeste", "sul"],
      composicao: {
        sudeste: {
          servicos: [{ servico: "serv-rcf", detalhe: "RCF completo" }],
          adicionais: [{ adicional: "add-rastreador", preco_centavos: 5000 }],
        },
        sul: {
          servicos: [{ servico: "serv-rcf", detalhe: "RCF sul" }],
          adicionais: [],
        },
      },
    });
    expect(plano.id).toBe("plano-1");
    expect(plano.composicao.sudeste.servicos).toHaveLength(1);
    expect(plano.composicao.sul.adicionais).toHaveLength(0);
  });

  it("[UC-016] rejeita plano com servico inexistente na composicao", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarPlano(gw);
    await expect(
      salvar.salvarPlano({
        id: "plano-1",
        nome: "Plano",
        descricao: "",
        tipo_veiculo: "carro",
        ordem: 1,
        regionais: ["sudeste"],
        composicao: {
          sudeste: {
            servicos: [{ servico: "serv-inexistente" }],
            adicionais: [],
          },
        },
      }),
    ).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });
});

describe("UC-017 — tabela com vigencia e faixas", () => {
  it("[UC-017] salva tabela com faixas e vigencia", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarTabela(gw);
    const tabela = await salvar.salvarTabela({
      id: "tab-sudeste-2026",
      regional: "sudeste",
      nome: "Sudeste 2026",
      vigente_de: "2026-01-01",
      vigente_ate: null,
      adesao_padrao_centavos: 10000,
      lista_de_veiculos: "lista-1",
      faixas: [
        {
          categoria: "carro",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 10000000,
          adesao_centavos: 10000,
          participacao: { tipo: "fixa", centavos: 5000 },
          cobra_rastreador: true,
          mensalidades: { "plano-1": 20000 },
        },
      ],
    });
    expect(tabela.id).toBe("tab-sudeste-2026");
    expect(tabela.faixas).toHaveLength(1);
    expect(tabela.faixas[0].cobra_rastreador).toBe(true);
  });

  it("[UC-017] rejeita tabela com vigencia_ate anterior a vigencia_de", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarTabela(gw);
    await expect(
      salvar.salvarTabela({
        id: "tab-x",
        regional: "sudeste",
        nome: "Tab X",
        vigente_de: "2026-06-01",
        vigente_ate: "2026-01-01",
        adesao_padrao_centavos: 0,
        lista_de_veiculos: "lista-1",
        faixas: [],
      }),
    ).rejects.toBeInstanceOf(ErroReferenciaInvalida);
  });

  it("[UC-017] rejeita tabela com faixa categoria inexistente", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarTabela(gw);
    await expect(
      salvar.salvarTabela({
        id: "tab-x",
        regional: "sudeste",
        nome: "Tab X",
        vigente_de: "2026-01-01",
        vigente_ate: null,
        adesao_padrao_centavos: 0,
        lista_de_veiculos: "lista-1",
        faixas: [
          {
            categoria: "caminhao",
            fipe_de_centavos: 0,
            fipe_ate_centavos: 10000000,
            adesao_centavos: null,
            participacao: { tipo: "fixa", centavos: 0 },
            cobra_rastreador: false,
            mensalidades: {},
          },
        ],
      }),
    ).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });
});

describe("UC-022 — usuario", () => {
  it("[UC-022] salva usuario admin vinculado a base existente", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarUsuario(gw);
    const usuario = await salvar.salvarUsuario({
      email: "admin@teste.com",
      nome: "Admin Teste",
      whatsapp: "11999999999",
      base_id: "base-1",
      perfil: "admin",
      senha: "senha123",
    });
    expect(usuario.id).toBe("admin@teste.com");
    expect(usuario.perfil).toBe("admin");
    expect(usuario.base.id).toBe("base-1");
  });

  it("[UC-022] rejeita usuario com base inexistente", async () => {
    const gw = gatewayComDados();
    const salvar = criarSalvarUsuario(gw);
    await expect(
      salvar.salvarUsuario({
        email: "v@teste.com",
        nome: "Vendedor",
        whatsapp: "11999999999",
        base_id: "base-inexistente",
        perfil: "vendedor",
      }),
    ).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });
});
