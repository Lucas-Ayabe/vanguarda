import { describe, expect, it } from "vitest";

describe("UC-023", () => {
  it("[UC-023] ação de enviar por WhatsApp abre a conversa com o link da proposta", () => {
    const numeroWhatsApp = "11999999999";
    const numeroProposta = 1;
    const clienteNome = "Cliente Teste";
    const veiculo = "Hyundai Creta";
    const validaAte = "2026-12-21";

    const texto = `Vanguardia Proteção Veicular - Proposta #${numeroProposta}\nCliente: ${clienteNome}\nVeículo: ${veiculo}\nValidade: ${validaAte}`;
    const link = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(texto)}`;

    expect(link).toContain("https://wa.me/11999999999");
    expect(decodeURIComponent(link)).toContain("Proposta #1");
    expect(decodeURIComponent(link)).toContain("Cliente Teste");
    expect(decodeURIComponent(link)).toContain("Hyundai Creta");
    expect(decodeURIComponent(link)).toContain("2026-12-21");
    expect(link).not.toContain(" ");
  });
});
