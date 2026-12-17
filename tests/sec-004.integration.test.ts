import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { carregarEnv } from "./helpers/integracao";

function arquivosPasto(caminho: string): string[] {
  return readdirSync(caminho).flatMap((entrada) => {
    const atual = join(caminho, entrada);
    if (statSync(atual).isDirectory()) {
      return arquivosPasto(atual);
    }
    return [atual];
  });
}

describe("SEC-004", () => {
  beforeAll(() => {
    carregarEnv();
    execFileSync("npm run build", {
      stdio: "pipe",
      shell: true,
      env: process.env,
    });
  }, 120000);

  it("[SEC-004] chaves de serviço não aparecem no bundle do navegador", () => {
    const segredos = [
      "SUPABASE_SERVICE_ROLE_KEY",
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    ].filter((segredo) => segredo.length > 0);
    const expostos = arquivosPasto(resolve(".next/static")).filter((arquivo) => {
      const conteudo = readFileSync(arquivo, "utf8");
      return segredos.some((segredo) => conteudo.includes(segredo));
    });

    expect(expostos).toEqual([]);
  });
});
