import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

function ler(caminho: string): string {
  return readFileSync(new URL(caminho, import.meta.url), "utf8");
}

describe("SEC-008", () => {
  it("[SEC-008] tela de login e repositório não expõem nem preenchem credenciais", () => {
    const login = ler("../src/app/login/page.tsx");
    const formulario = ler("../src/features/usuarios/ui/login-form.tsx");
    const exemplo = ler("../.env.example");

    expect(formulario).not.toMatch(/value\s*=/);
    expect(formulario).not.toMatch(/defaultValue\s*=/);
    expect(login).not.toContain("SEED_ADMIN_PASSWORD");
    expect(login).not.toContain("SEED_SELLER_PASSWORD");
    expect(formulario).not.toContain("SEED_ADMIN_PASSWORD");
    expect(formulario).not.toContain("SEED_SELLER_PASSWORD");

    for (const linha of exemplo.split("\n")) {
      if (!linha.startsWith("SEED_")) continue;
      const [, valor] = linha.split("=");
      expect(valor.trim()).toBe("");
    }

    let rastro = "";
    try {
      rastro = execSync("git ls-files .env", { encoding: "utf8" });
    } catch {
      rastro = "";
    }
    expect(rastro.trim()).toBe("");
    expect(ler("../.gitignore")).toMatch(/^\.env/m);
  });
});
