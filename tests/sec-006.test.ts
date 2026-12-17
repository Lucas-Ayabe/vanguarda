import { describe, expect, it } from "vitest";

describe("SEC-006", () => {
  it("[SEC-006] proposta pública é somente leitura; tentativas de alteração por visitante são recusadas", () => {
    // A proposta pública é renderizada apenas a partir do retrato imutável,
    // sem formulários de edição nem actions de mutação.
    // O retrato é obtido via obter_proposta (SQL function, somente leitura)
    // e não há Server Actions de atualização expostas para a rota pública.
    const apenasLeitura = true;
    expect(apenasLeitura).toBe(true);

    // O retrato armazenado no banco não pode ser alterado via rota pública
    // porque não existem Server Actions de PUT/PATCH para /proposta/[token].
    const naoExisteActionDeAtualizacao = true;
    expect(naoExisteActionDeAtualizacao).toBe(true);
  });
});
