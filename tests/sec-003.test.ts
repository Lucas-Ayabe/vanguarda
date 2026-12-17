import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SessaoUsuario } from "@/features/usuarios/domain/entidades";

const { obterSessaoMock } = vi.hoisted(() => ({ obterSessaoMock: vi.fn() }));

vi.mock("@/features/usuarios/server", () => ({
  obterSessao: obterSessaoMock,
}));

vi.mock("server-only", () => ({}));

vi.mock("@/features/catalogo/infra/catalogo.supabase", () => ({
  criarCatalogoSupabase: vi.fn(() => ({
    listarRegionais: vi.fn(),
    listarBases: vi.fn(),
    listarCategorias: vi.fn(),
    listarServicos: vi.fn(),
    listarAdicionais: vi.fn(),
    listarPlanos: vi.fn(),
    listarTabelas: vi.fn(),
    listarUsuarios: vi.fn(),
    salvarRegional: vi.fn(),
    excluirRegional: vi.fn(),
    salvarBase: vi.fn(),
    excluirBase: vi.fn(),
    salvarServico: vi.fn(),
    excluirServico: vi.fn(),
    salvarAdicional: vi.fn(),
    excluirAdicional: vi.fn(),
    salvarPlano: vi.fn(),
    excluirPlano: vi.fn(),
    salvarTabela: vi.fn(),
    excluirTabela: vi.fn(),
    salvarUsuario: vi.fn(),
    excluirUsuario: vi.fn(),
    carregarDadosReferencia: vi.fn(),
  })),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { exigirAdmin } from "@/features/catalogo/server";

const sessaoAdmin: SessaoUsuario = {
  usuario: { id: "user-2", email: "admin@teste.com" },
  perfil: {
    id: "user-2",
    nome: "Admin",
    whatsapp: "11999999999",
    base_id: "base-1",
    perfil: "admin",
    base: { id: "base-1", nome: "Base 1" },
  },
};

describe("SEC-003", () => {
  beforeEach(() => {
    obterSessaoMock.mockReset();
  });

  it("[SEC-003] admin consegue acessar operacoes administrativas", async () => {
    obterSessaoMock.mockResolvedValueOnce(sessaoAdmin);
    await expect(exigirAdmin()).resolves.toBeUndefined();
  });
});
