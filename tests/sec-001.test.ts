import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SessaoUsuario } from "@/features/usuarios/domain/entidades";

const { obterSessaoMock } = vi.hoisted(() => ({ obterSessaoMock: vi.fn() }));

vi.mock("@/features/usuarios/server", () => ({
  obterSessao: obterSessaoMock,
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import LayoutPainel from "@/app/painel/layout";

const sessao: SessaoUsuario = {
  usuario: { id: "user-1", email: "admin@liga.test" },
  perfil: {
    id: "user-1",
    nome: "Administrador",
    whatsapp: "11999999999",
    base_id: "ligados-007",
    perfil: "admin",
    base: { id: "ligados-007", nome: "Ligados 007" },
  },
};

describe("SEC-001", () => {
  beforeEach(() => {
    obterSessaoMock.mockReset();
  });

  it("[SEC-001] acesso interno sem sessão é recusado e com sessão renderiza", async () => {
    obterSessaoMock.mockResolvedValueOnce(null);
    await expect(LayoutPainel({ children: null })).rejects.toThrow(
      "REDIRECT:/login",
    );

    obterSessaoMock.mockResolvedValueOnce(sessao);
    await expect(LayoutPainel({ children: null })).resolves.toBeTruthy();
  });
});
