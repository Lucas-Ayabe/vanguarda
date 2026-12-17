import type { DadosReferencia, GerarCotacaoInput } from "../domain/contratos";
import type { PlanoRetrato, RetratoCotacao, ServicoRetrato } from "../domain/retrato";
import { cotar } from "../domain/cotar";
import { somandoDias } from "@/shared/domain/data";

export interface CotacaoRepository {
  salvar(retrato: Omit<RetratoCotacao, "numero">): Promise<RetratoCotacao>;
  obterPorNumero(numero: number): Promise<RetratoCotacao | null>;
}

function montarRetrato(
  input: GerarCotacaoInput,
  saida: ReturnType<typeof cotar>,
  contexto: DadosReferencia,
): Omit<RetratoCotacao, "numero"> {
  if (saida.status === "erro") {
    throw new Error(`Não é possível retratar uma cotação com erro: ${saida.erro}`);
  }

  const { entrada } = input;
  const planoPorId = new Map(contexto.planos.map((plano) => [plano.id, plano]));
  const servicoPorId = new Map(contexto.servicos.map((servico) => [servico.id, servico]));
  const adicionalPorId = new Map(contexto.adicionais.map((adicional) => [adicional.id, adicional]));

  const planos: PlanoRetrato[] = [];
  let adesaoOriginalRaiz: number | null = null;

  if (saida.status === "ok") {
    for (const planoSaida of saida.planos) {
      const plano = planoPorId.get(planoSaida.plano);
      const composicao = plano?.composicao[saida.regional];
      const servicos: ServicoRetrato[] = (composicao?.servicos ?? []).map((item) => ({
        nome: servicoPorId.get(item.servico)?.nome ?? item.servico,
        detalhe: item.detalhe,
      }));
      const adicionais_oferecidos = (composicao?.adicionais ?? []).map((item) => ({
        nome: adicionalPorId.get(item.adicional)?.nome ?? item.adicional,
        preco_centavos: item.preco_centavos,
        marcado: planoSaida.adicionais_marcados.includes(item.adicional),
      }));

      if (planoSaida.selecionado) {
        adesaoOriginalRaiz = planoSaida.adesao_original_centavos;
      }

      planos.push({
        plano: planoSaida.plano,
        nome: plano?.nome ?? "",
        selecionado: planoSaida.selecionado,
        qtd_servicos: planoSaida.qtd_servicos,
        servicos,
        adicionais_oferecidos,
        adicionais_marcados: [...planoSaida.adicionais_marcados],
        mensalidade_original_centavos: planoSaida.mensalidade_original_centavos,
        adesao_original_centavos: planoSaida.adesao_original_centavos,
        adesao_final_centavos: planoSaida.adesao_final_centavos,
        mensalidade_final_centavos: planoSaida.mensalidade_final_centavos,
        cupom_pct: entrada.cupom_pct ?? null,
      });
    }
  }

  if (saida.status === "ok" && saida.planos.length > 0 && adesaoOriginalRaiz === null) {
    adesaoOriginalRaiz = saida.planos[0].adesao_original_centavos;
  }

  return {
    emitido_em: new Date().toISOString(),
    usuario_id: input.vendedor.usuario_id,
    vendedor_nome: input.vendedor.nome,
    vendedor_whatsapp: input.vendedor.whatsapp,
    cliente: input.cliente,
    regional: saida.regional,
    tabela: saida.tabela,
    categoria: saida.categoria,
    faixa: saida.status === "ok" ? saida.faixa : null,
    tipo: entrada.tipo,
    marca: entrada.marca,
    modelo: entrada.modelo,
    ano_modelo: entrada.ano_modelo ?? null,
    valor_fipe_centavos: entrada.valor_fipe_centavos,
    uf: entrada.uf ?? "",
    participacao:
      saida.status === "ok"
        ? {
            tipo: saida.participacao.tipo,
            bps: saida.participacao.bps,
            valor_centavos: saida.participacao.valor_centavos,
          }
        : null,
    cobra_rastreador: saida.status === "ok" ? saida.cobra_rastreador : false,
    adesao_original_centavos: adesaoOriginalRaiz,
    adesao_final_centavos:
      saida.status === "ok" ? saida.adesao_final_centavos : null,
    valida_ate: somandoDias(entrada.data, 7),
    status: saida.status,
    motivo:
      saida.status === "fora_da_tabela" ? saida.motivo : null,
    teto_centavos:
      saida.status === "fora_da_tabela" ? saida.teto_centavos : null,
    cobre_desde:
      saida.status === "fora_da_tabela" ? saida.cobre_desde : null,
    planos,
  };
}

export function criarGerarCotacao(repositorio: CotacaoRepository) {
  return {
    async gerarCotacao(
      input: GerarCotacaoInput,
      contexto: DadosReferencia,
    ): Promise<RetratoCotacao> {
      const saida = cotar(input.entrada, contexto);
      const retrato = montarRetrato(input, saida, contexto);
      return repositorio.salvar(retrato);
    },
  };
}
