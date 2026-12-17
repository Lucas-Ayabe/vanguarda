import type {
  Adicional,
  Base,
  Categoria,
  DadosReferencia,
  Faixa,
  ListasDeVeiculos,
  Plano,
  Regional,
  Servico,
  Tabela,
} from "./entidades";

export function criarRegional(
  id: string,
  nome: string,
  ufs: string[],
): Regional {
  return { id, nome, ufs: [...ufs] };
}

export function criarBase(
  id: string,
  nome: string,
  publico: Base["publico"],
  regionais: string[],
): Base {
  return { id, nome, publico, regionais: [...regionais] };
}

export function criarCategoria(
  id: string,
  nome: string,
  tipo_veiculo: Categoria["tipo_veiculo"],
  desempate: number,
): Categoria {
  return { id, nome, tipo_veiculo, desempate };
}

export function criarServico(id: string, nome: string, tipo: string): Servico {
  return { id, nome, tipo };
}

export function criarAdicional(
  id: string,
  nome: string,
  preco_centavos: number,
  conflita_com: string[] = [],
): Adicional {
  return { id, nome, preco_centavos, conflita_com: [...conflita_com] };
}

export function criarPlano(plano: Plano): Plano {
  const composicao: Plano["composicao"] = {};

  for (const [regional, itens] of Object.entries(plano.composicao)) {
    composicao[regional] = {
      servicos: itens.servicos.map((servico) => ({ ...servico })),
      adicionais: itens.adicionais.map((adicional) => ({ ...adicional })),
    };
  }

  return {
    ...plano,
    regionais: [...plano.regionais],
    composicao,
  };
}

export function criarFaixa(faixa: Faixa): Faixa {
  return {
    ...faixa,
    participacao: { ...faixa.participacao },
    mensalidades: { ...faixa.mensalidades },
  };
}

export function criarTabela(tabela: Tabela): Tabela {
  return { ...tabela, faixas: tabela.faixas.map(criarFaixa) };
}

export function criarListasDeVeiculos(
  listas: ListasDeVeiculos,
): ListasDeVeiculos {
  return structuredClone(listas);
}

export function criarDadosReferencia(
  dados: DadosReferencia,
): DadosReferencia {
  return {
    regionais: dados.regionais.map((regional) => criarRegional(regional.id, regional.nome, regional.ufs)),
    bases: dados.bases.map((base) => criarBase(base.id, base.nome, base.publico, base.regionais)),
    categorias: dados.categorias.map((categoria) => ({ ...categoria })),
    servicos: dados.servicos.map((servico) => ({ ...servico })),
    adicionais: dados.adicionais.map((adicional) =>
      criarAdicional(adicional.id, adicional.nome, adicional.preco_centavos, adicional.conflita_com),
    ),
    planos: dados.planos.map(criarPlano),
    tabelas: dados.tabelas.map(criarTabela),
    listas_de_veiculos: criarListasDeVeiculos(dados.listas_de_veiculos),
  };
}
