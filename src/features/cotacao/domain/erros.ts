import type { CodigoErro, CotacaoErroOutput } from "./contratos";

export const MENSAGENS_ERROS: Record<CodigoErro, string> = {
  uf_sem_regional: "O estado informado não pertence a nenhuma regional.",
  uf_obrigatoria: "Informe o estado de circulação.",
  regional_fora_da_base: "A regional não está habilitada para a base selecionada.",
  base_inexistente: "A base selecionada não existe.",
  sem_tabela_vigente: "Não há tabela de preços vigente para a data informada.",
  sem_plano_na_faixa: "Nenhum plano é ofertado para este veículo e faixa.",
  plano_indisponivel: "O plano selecionado não está disponível para este veículo.",
  adicionais_conflitantes: "Os adicionais selecionados se excluem.",
  entrada_invalida: "Entrada inválida. Verifique os dados informados.",
};

export function criarErro(codigo: CodigoErro): CotacaoErroOutput {
  return {
    status: "erro",
    erro: codigo,
    mensagem: MENSAGENS_ERROS[codigo],
  };
}
