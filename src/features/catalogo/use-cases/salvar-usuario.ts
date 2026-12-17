import type { PerfilComBase, PerfilInput } from "@/features/usuarios";
import type { CatalogoGateway } from "./contratos";
import { ErroNaoEncontrado, ErroReferenciaInvalida } from "./contratos";

export function criarSalvarUsuario(gateway: CatalogoGateway) {
  return {
    async salvarUsuario(entrada: PerfilInput & { senha?: string }): Promise<PerfilComBase> {
      const { email, nome, whatsapp, base_id, perfil } = entrada;

      if (!email || email.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o e-mail do usuario.");
      }
      if (!nome || nome.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o nome do usuario.");
      }
      if (!whatsapp || whatsapp.trim().length === 0) {
        throw new ErroReferenciaInvalida("Informe o WhatsApp do usuario.");
      }
      if (perfil !== "admin" && perfil !== "vendedor") {
        throw new ErroReferenciaInvalida("O perfil deve ser 'admin' ou 'vendedor'.");
      }

      const bases = await gateway.listarBases();
      if (!bases.some((b) => b.id === base_id)) {
        throw new ErroNaoEncontrado(`Base nao encontrada: ${base_id}`);
      }

      return gateway.salvarUsuario({
        email: email.trim(),
        nome: nome.trim(),
        whatsapp: whatsapp.trim(),
        base_id,
        perfil,
        senha: entrada.senha,
      });
    },
  };
}
