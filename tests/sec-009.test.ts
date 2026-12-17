import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { clientePublico } from "./helpers/integracao";

function ler(caminho: string): string {
  return readFileSync(new URL(caminho, import.meta.url), "utf8");
}

describe("SEC-009", () => {
  it("[SEC-009] logout encerra sessão e redireciona ao login", async () => {
    const cliente = clientePublico();
    const { data, error } = await cliente.auth.signInWithPassword({
      email: "vendedor@liga.test",
      password: process.env.SEED_SELLER_PASSWORD!,
    });
    expect(error).toBeNull();
    expect(data.session).not.toBeNull();

    const { error: erroSair } = await cliente.auth.signOut();
    expect(erroSair).toBeNull();

    const { error: erroSessao } = await cliente.auth.getUser();
    expect(erroSessao).not.toBeNull();

    const acoes = ler("../src/features/usuarios/ui/actions.ts");
    expect(acoes).toContain("await sair()");
    expect(acoes).toContain('redirect("/login")');

    const layout = ler("../src/app/painel/layout.tsx");
    expect(layout).toContain("action={sairAction}");
  });
});
