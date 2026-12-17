import type {
  CodigoErro,
  CotacaoErroOutput,
  CotacaoForaDaTabelaOutput,
  CotacaoInput,
  CotacaoOkOutput,
  CotacaoOutput,
  DadosReferencia,
  MotivoForaDaTabela,
  ParticipacaoOutput,
  PlanoCotadoOutput,
} from "./contratos";
import { criarErro } from "./erros";
import { normalizarTexto } from "@/features/catalogo";
import { arredondarMeioCentavoParaCima } from "@/shared/domain/money";
import { somandoDias } from "@/shared/domain/data";

const CUPOM_VALIDO: readonly number[] = [5, 10, 15];

const CATEGORIAS_POR_TIPO: Record<string, string[]> = {
  carro: ["carro", "importado", "caminhonete_especial", "van"],
  moto: ["moto"],
  caminhao: ["caminhao"],
};

type EscolhaCategoria = {
  categoria: { id: string; desempate: number };
  tipo: "versao" | "familia";
  familiaLength: number;
};

function erro(codigo: CodigoErro, mensagem: string): CotacaoErroOutput {
  return criarErro(codigo);
}

function foraDaTabela(
  regional: string,
  tabela: string,
  categoria: string | null,
  motivo: MotivoForaDaTabela,
  teto: number | null,
  cobre_desde: number | null,
): CotacaoForaDaTabelaOutput {
  return {
    status: "fora_da_tabela",
    regional,
    tabela,
    categoria,
    motivo,
    teto_centavos: teto,
    cobre_desde,
  };
}

export function cotar(entrada: CotacaoInput, contexto: DadosReferencia): CotacaoOutput {
  // Passo 1 — validação preliminar (R22, R23, R3)
  if (
    entrada.cupom_pct !== null &&
    entrada.cupom_pct !== undefined &&
    !CUPOM_VALIDO.includes(entrada.cupom_pct)
  ) {
    return erro("entrada_invalida", "Cupom de desconto inválido. Use 5, 10 ou 15.");
  }

  if (entrada.adesoes) {
    for (const valor of Object.values(entrada.adesoes)) {
      if (valor < 0 || !Number.isInteger(valor)) {
        return erro(
          "entrada_invalida",
          "Adesão combinada deve ser um número inteiro não negativo.",
        );
      }
    }
  }

  const base = contexto.bases.find((b) => b.id === entrada.base);
  if (!base) {
    return erro("base_inexistente", "A base informada não existe.");
  }

  // Passo 2 — resolução da regional (R1, R2, R3)
  let regionalId: string;
  if (entrada.uf) {
    const uf = entrada.uf.trim().toUpperCase();
    const regional = contexto.regionais.find((r) => r.ufs.includes(uf));
    if (!regional) {
      return erro("uf_sem_regional", "O estado informado não pertence a nenhuma regional.");
    }
    regionalId = regional.id;
  } else if (base.regionais.length === 1) {
    regionalId = base.regionais[0];
  } else {
    return erro("uf_obrigatoria", "Informe o estado de circulação.");
  }

  if (!base.regionais.includes(regionalId)) {
    return erro(
      "regional_fora_da_base",
      "A regional não está habilitada para a base selecionada.",
    );
  }

  const regional = contexto.regionais.find((r) => r.id === regionalId)!;

  // Passo 3 — tabela de preços vigente (R4)
  const vigentes = contexto.tabelas.filter(
    (t) =>
      t.regional === regionalId &&
      t.vigente_de <= entrada.data &&
      (t.vigente_ate === null || entrada.data <= t.vigente_ate),
  );

  if (vigentes.length === 0) {
    return erro("sem_tabela_vigente", "Não há tabela de preços vigente para a data informada.");
  }

  vigentes.sort(
    (a, b) => (a.vigente_de < b.vigente_de ? 1 : a.vigente_de > b.vigente_de ? -1 : 0),
  );
  const tabela = vigentes[0];

  // Passo 4 — categoria e ano mínimo (R5, R6, R7, R8, R9)
  const categoriaPorId = new Map(contexto.categorias.map((c) => [c.id, c]));
  const candidatos = CATEGORIAS_POR_TIPO[entrada.tipo];
  const marcaNorm = normalizarTexto(entrada.marca);
  const modeloNorm = normalizarTexto(entrada.modelo);
  const listas = contexto.listas_de_veiculos[tabela.lista_de_veiculos];

  let categoriaId: string;

  if (entrada.tipo === "caminhao") {
    categoriaId = "caminhao";
  } else {
    const escolhas: EscolhaCategoria[] = [];

    for (const catId of candidatos) {
      const categoria = categoriaPorId.get(catId);
      if (!categoria) continue;
      const marcas = listas?.[catId] ?? [];
      const marcaEntry = marcas.find((m) => normalizarTexto(m.marca) === marcaNorm);
      if (!marcaEntry) continue;

      const versoesNorm = marcaEntry.versoes.map((v) => normalizarTexto(v));
      if (versoesNorm.includes(modeloNorm)) {
        escolhas.push({ categoria, tipo: "versao", familiaLength: 0 });
        continue;
      }

      let melhorFamilia = "";
      for (const familia of marcaEntry.familias) {
        const familiaNorm = normalizarTexto(familia);
        if (
          familiaNorm.length > 0 &&
          modeloNorm.startsWith(familiaNorm) &&
          familiaNorm.length > melhorFamilia.length
        ) {
          melhorFamilia = familiaNorm;
        }
      }

      if (melhorFamilia.length > 0) {
        escolhas.push({ categoria, tipo: "familia", familiaLength: melhorFamilia.length });
      }
    }

    if (escolhas.length === 0) {
      return foraDaTabela(
        regional.id,
        tabela.id,
        null,
        "nao_coberto",
        null,
        null,
      );
    }

    escolhas.sort((a, b) => {
      if (a.tipo !== b.tipo) return a.tipo === "versao" ? -1 : 1;
      if (b.familiaLength !== a.familiaLength) return b.familiaLength - a.familiaLength;
      return a.categoria.desempate - b.categoria.desempate;
    });
    categoriaId = escolhas[0].categoria.id;
  }

  const categoria = categoriaPorId.get(categoriaId)!;

  const marcaEntry =
    entrada.tipo === "caminhao"
      ? undefined
      : (listas?.[categoriaId] ?? []).find(
          (m) => normalizarTexto(m.marca) === marcaNorm,
        );

  if (
    marcaEntry &&
    marcaEntry.ano_minimo != null &&
    entrada.ano_modelo != null &&
    entrada.ano_modelo !== undefined &&
    entrada.ano_modelo < marcaEntry.ano_minimo
  ) {
    return foraDaTabela(
      regional.id,
      tabela.id,
      categoriaId,
      "ano_nao_coberto",
      null,
      marcaEntry.ano_minimo,
    );
  }

  // Passo 5 — faixa de preço e teto (R10, R11)
  const faixasCategoria = contexto.tabelas
    .find((t) => t.id === tabela.id)!
    .faixas.filter((f) => f.categoria === categoriaId);

  if (faixasCategoria.length === 0) {
    return foraDaTabela(regional.id, tabela.id, categoriaId, "sem_faixa", null, null);
  }

  const teto = Math.max(...faixasCategoria.map((f) => f.fipe_ate_centavos));
  if (entrada.valor_fipe_centavos > teto) {
    return foraDaTabela(
      regional.id,
      tabela.id,
      categoriaId,
      "acima_do_teto",
      teto,
      null,
    );
  }

  const faixa = faixasCategoria.find(
    (f) => f.fipe_de_centavos <= entrada.valor_fipe_centavos && entrada.valor_fipe_centavos <= f.fipe_ate_centavos,
  );

  if (!faixa) {
    return foraDaTabela(regional.id, tabela.id, categoriaId, "sem_faixa", null, null);
  }

  // Passo 6 — planos ofertados e seleção (R12, R13)
  const ofertados = contexto.planos.filter(
    (p) =>
      p.regionais.includes(regionalId) &&
      Object.prototype.hasOwnProperty.call(faixa.mensalidades, p.id),
  );
  ofertados.sort((a, b) => a.ordem - b.ordem);

  if (ofertados.length === 0) {
    return erro("sem_plano_na_faixa", "Nenhum plano é ofertado para este veículo e faixa.");
  }

  if (
    entrada.plano !== null &&
    entrada.plano !== undefined &&
    entrada.plano !== "" &&
    !ofertados.some((p) => p.id === entrada.plano)
  ) {
    return erro(
      "plano_indisponivel",
      "O plano selecionado não está disponível para este veículo.",
    );
  }

  // Passo 7 — adesão de tabela, participação e rastreador (R14, R15, R16, R17)
  const adesaoTabela = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;

  const participacao: ParticipacaoOutput =
    faixa.participacao.tipo === "fixa"
      ? {
          tipo: "fixa",
          bps: null,
          valor_centavos: faixa.participacao.centavos,
        }
      : {
          tipo: "percentual",
          bps: faixa.participacao.bps,
          valor_centavos: arredondarMeioCentavoParaCima(
            entrada.valor_fipe_centavos * faixa.participacao.bps,
            10000,
          ),
        };

  const cobra_rastreador = Boolean(faixa.cobra_rastreador);

  // Passo 8 — serviços, adicionais, desconto e valores combinados (R18 a R25)
  // Conflitos de adicionais (R21) são verificados para todos os planos antes
  // de montar as saídas; o erro prevalece sobre qualquer cálculo.
  const adicionalPorId = new Map(contexto.adicionais.map((a) => [a.id, a]));

  for (const plano of ofertados) {
    const composicao = plano.composicao[regionalId];
    const precoPorAdicional = new Map(
      composicao.adicionais.map((a) => [a.adicional, a.preco_centavos]),
    );
    const validos = [
      ...new Set(
        (entrada.adicionais?.[plano.id] ?? []).filter((id) =>
          precoPorAdicional.has(id),
        ),
      ),
    ];

    for (const id of validos) {
      const adicional = adicionalPorId.get(id);
      for (const conflito of adicional?.conflita_com ?? []) {
        if (validos.includes(conflito)) {
          return erro(
            "adicionais_conflitantes",
            "Os adicionais selecionados se excluem.",
          );
        }
      }
    }
  }

  const planosSaida: PlanoCotadoOutput[] = ofertados.map((plano) => {
    const composicao = plano.composicao[regionalId];
    const qtd_servicos = composicao.servicos.length;

    const precoPorAdicional = new Map(
      composicao.adicionais.map((a) => [a.adicional, a.preco_centavos]),
    );

    const validos = [
      ...new Set(
        (entrada.adicionais?.[plano.id] ?? []).filter((id) =>
          precoPorAdicional.has(id),
        ),
      ),
    ];

    const adicionais_centavos = validos.reduce(
      (soma, id) => soma + (precoPorAdicional.get(id) ?? 0),
      0,
    );
    const adicionais_marcados = [...validos].sort();

    const mensalidade_original_centavos = faixa.mensalidades[plano.id];
    const subtotal = mensalidade_original_centavos + adicionais_centavos;

    const mensalidade_final_centavos =
      entrada.cupom_pct != null
        ? arredondarMeioCentavoParaCima(
            subtotal * (100 - entrada.cupom_pct),
            100,
          )
        : subtotal;

    const adesao_original_centavos = adesaoTabela;
    const adesao_final_centavos = entrada.adesoes?.[plano.id] ?? adesaoTabela;
    const selecionado = entrada.plano === plano.id;

    return {
      plano: plano.id,
      selecionado,
      qtd_servicos,
      adicionais_marcados,
      mensalidade_original_centavos,
      adicionais_centavos,
      mensalidade_final_centavos,
      adesao_original_centavos,
      adesao_final_centavos,
    };
  });

  const selecionadoPlano = planosSaida.find((p) => p.selecionado);
  const adesao_final_centavos = selecionadoPlano
    ? selecionadoPlano.adesao_final_centavos
    : adesaoTabela;

  const ok: CotacaoOkOutput = {
    status: "ok",
    regional: regional.id,
    tabela: tabela.id,
    categoria: categoriaId,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos],
    participacao,
    cobra_rastreador,
    adesao_final_centavos,
    planos: planosSaida,
    valida_ate: somandoDias(entrada.data, 7),
  };

  return ok;
}

export type { CotacaoOutput };
