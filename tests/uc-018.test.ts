import { describe, expect, it } from "vitest";

import { clienteAdmin } from "./helpers/integracao";

describe("UC-018", () => {
  it("[UC-018] seed carrega todos os dados e permite cotar imediatamente", async () => {
    const admin = clienteAdmin();

    const { count: regionais, error: erroRegionais } = await admin
      .from("regionais")
      .select("*", { count: "exact", head: true });
    expect(erroRegionais).toBeNull();
    expect(regionais).toBe(5);

    const { count: faixas, error: erroFaixas } = await admin
      .from("faixas")
      .select("*", { count: "exact", head: true });
    expect(erroFaixas).toBeNull();
    expect(faixas).toBe(298);

    const { count: modelos, error: erroModelos } = await admin
      .from("lista_veiculos_modelos")
      .select("*", { count: "exact", head: true });
    expect(erroModelos).toBeNull();
    expect(modelos).toBe(14209);

    const { count: perfis, error: erroPerfis } = await admin
      .from("perfis")
      .select("*", { count: "exact", head: true });
    expect(erroPerfis).toBeNull();
    expect(perfis).toBe(2);
  });
});
