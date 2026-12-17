import { describe, expect, it } from "vitest";

import { clientePublico } from "./helpers/integracao";

async function entrar(email: string, senha: string) {
  const cliente = clientePublico();
  const { data, error } = await cliente.auth.signInWithPassword({
    email,
    password: senha,
  });
  return { cliente, data, error };
}

describe("SEC-007", () => {
  it("[SEC-007] credenciais de teste autenticam cada perfil e recusam credenciais inválidas", async () => {
    const admin = await entrar(
      "admin@liga.test",
      process.env.SEED_ADMIN_PASSWORD!,
    );
    expect(admin.error).toBeNull();
    expect(admin.data.session).not.toBeNull();

    const { data: perfilAdmin, error: erroPerfilAdmin } = await admin.cliente
      .from("perfis")
      .select("perfil, base_id")
      .eq("id", admin.data.session!.user.id)
      .single();
    expect(erroPerfilAdmin).toBeNull();
    expect(perfilAdmin).toMatchObject({
      perfil: "admin",
      base_id: "ligados-007",
    });

    const vendedor = await entrar(
      "vendedor@liga.test",
      process.env.SEED_SELLER_PASSWORD!,
    );
    expect(vendedor.error).toBeNull();
    expect(vendedor.data.session).not.toBeNull();

    const { data: perfilVendedor, error: erroPerfilVendedor } = await vendedor.cliente
      .from("perfis")
      .select("perfil, base_id")
      .eq("id", vendedor.data.session!.user.id)
      .single();
    expect(erroPerfilVendedor).toBeNull();
    expect(perfilVendedor).toMatchObject({
      perfil: "vendedor",
      base_id: "parceiros-a",
    });

    const senhaIncorreta = await entrar(
      "vendedor@liga.test",
      "senha-incorreta",
    );
    const emailInexistente = await entrar(
      "nao-existe@liga.test",
      "qualquer-senha",
    );
    expect(senhaIncorreta.error).not.toBeNull();
    expect(emailInexistente.error).not.toBeNull();
    expect(senhaIncorreta.error?.message).toBe(
      emailInexistente.error?.message,
    );
  });
});
