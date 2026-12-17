import { readFile } from "node:fs/promises";

import { normalizarTexto } from "../src/features/catalogo/domain/normalizar";
import { createClient } from "@supabase/supabase-js";

import { obterEnvSupabaseServidor } from "../src/shared/infra/env";
import type {
  DadosReferencia,
  Faixa,
  Tabela,
} from "../src/features/catalogo/domain/entidades";

const { url, serviceRoleKey } = obterEnvSupabaseServidor();
const ADMIN = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const LOTE = 500;

interface TabelaComTeto extends Tabela {
  teto_centavos: Record<string, number>;
}

interface DadosJson extends DadosReferencia {
  versao: string;
  moeda: string;
  tabelas: TabelaComTeto[];
}

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) {
    throw new Error(`Seed inválido: ${mensagem}`);
  }
}

function inteiroNonNegativo(valor: unknown, mensagem: string): number {
  exigir(
    Number.isInteger(valor) && (valor as number) >= 0,
    `${mensagem} (recebido ${String(valor)})`,
  );
  return valor as number;
}

function dataValida(valor: unknown, mensagem: string): string {
  const texto = String(valor);
  exigir(/^\d{4}-\d{2}-\d{2}$/.test(texto), `${mensagem} (${texto})`);
  const [ano, mes, dia] = texto.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  exigir(
    data.getUTCFullYear() === ano &&
      data.getUTCMonth() === mes - 1 &&
      data.getUTCDate() === dia,
    `${mensagem} (${texto})`,
  );
  return texto;
}

function limite200(valor: string, mensagem: string): void {
  exigir(valor.length <= 200, `${mensagem} (${valor.length} caracteres)`);
}

function validarDados(dados: DadosJson): void {
  exigir(dados.versao === "2026-12-14", `versão inesperada: ${dados.versao}`);
  exigir(
    dados.moeda.toLowerCase().includes("centavos de real"),
    "moeda deve declarar centavos de real",
  );
  exigir(dados.regionais.length === 5, `esperadas 5 regionais, encontradas ${dados.regionais.length}`);
  exigir(dados.bases.length === 8, `esperadas 8 bases, encontradas ${dados.bases.length}`);
  exigir(dados.categorias.length === 6, `esperadas 6 categorias, encontradas ${dados.categorias.length}`);
  exigir(dados.servicos.length === 26, `esperados 26 serviços, encontrados ${dados.servicos.length}`);
  exigir(dados.adicionais.length === 5, `esperados 5 adicionais, encontrados ${dados.adicionais.length}`);
  exigir(dados.planos.length === 3, `esperados 3 planos, encontrados ${dados.planos.length}`);
  exigir(dados.tabelas.length === 6, `esperadas 6 tabelas, encontradas ${dados.tabelas.length}`);
  exigir(
    Object.keys(dados.listas_de_veiculos).length === 6,
    `esperadas 6 listas, encontradas ${Object.keys(dados.listas_de_veiculos).length}`,
  );
  const totalFaixas = dados.tabelas.reduce((total, tabela) => total + tabela.faixas.length, 0);
  exigir(totalFaixas === 298, `esperadas 298 faixas, encontradas ${totalFaixas}`);

  const ufs = new Map<string, string>();
  for (const regional of dados.regionais) {
    exigir(regional.id.trim().length > 0, "regional sem id");
    limite200(regional.nome, `nome da regional ${regional.id}`);
    exigir(regional.ufs.length > 0, `regional ${regional.id} sem UFs`);
    for (const uf of regional.ufs) {
      exigir(/^[A-Z]{2}$/.test(uf), `UF inválida em ${regional.id}: ${uf}`);
      exigir(!ufs.has(uf), `UF ${uf} pertence a mais de uma regional`);
      ufs.set(uf, regional.id);
    }
  }

  const regionalIds = new Set(dados.regionais.map((regional) => regional.id));
  for (const base of dados.bases) {
    exigir(base.id.trim().length > 0, "base sem id");
    limite200(base.nome, `nome da base ${base.id}`);
    exigir(
      base.publico === "interno" || base.publico === "externo",
      `base ${base.id} com público inválido`,
    );
    exigir(base.regionais.length > 0, `base ${base.id} sem regionais`);
    for (const regionalId of base.regionais) {
      exigir(
        regionalIds.has(regionalId),
        `base ${base.id} referencia regional inexistente ${regionalId}`,
      );
    }
  }

  const categoriaIds = new Set<string>();
  for (const categoria of dados.categorias) {
    exigir(!categoriaIds.has(categoria.id), `categoria duplicada ${categoria.id}`);
    categoriaIds.add(categoria.id);
    limite200(categoria.nome, `nome da categoria ${categoria.id}`);
    exigir(
      categoria.tipo_veiculo === "carro" ||
        categoria.tipo_veiculo === "moto" ||
        categoria.tipo_veiculo === "caminhao",
      `categoria ${categoria.id} com tipo inválido`,
    );
    exigir(Number.isInteger(categoria.desempate), `categoria ${categoria.id} com desempate inválido`);
  }

  const servicoIds = new Set<string>();
  for (const servico of dados.servicos) {
    exigir(!servicoIds.has(servico.id), `serviço duplicado ${servico.id}`);
    servicoIds.add(servico.id);
    limite200(servico.nome, `nome do serviço ${servico.id}`);
    exigir(servico.tipo.trim().length > 0, `serviço ${servico.id} sem tipo`);
  }

  const adicionalIds = new Set(dados.adicionais.map((adicional) => adicional.id));
  exigir(dados.adicionais.length === adicionalIds.size, "adicionais duplicados");
  for (const adicional of dados.adicionais) {
    limite200(adicional.nome, `nome do adicional ${adicional.id}`);
    inteiroNonNegativo(adicional.preco_centavos, `adicional ${adicional.id} preço`);
  }
  for (const adicional of dados.adicionais) {
    for (const conflito of adicional.conflita_com) {
      exigir(conflito !== adicional.id, `adicional ${adicional.id} conflita consigo mesmo`);
      exigir(
        adicionalIds.has(conflito),
        `adicional ${adicional.id} referencia conflito inexistente ${conflito}`,
      );
    }
  }

  const planoIds = new Set(dados.planos.map((plano) => plano.id));
  exigir(dados.planos.length === planoIds.size, "planos duplicados");
  for (const plano of dados.planos) {
    limite200(plano.nome, `nome do plano ${plano.id}`);
    limite200(plano.descricao, `descrição do plano ${plano.id}`);
    exigir(
      plano.tipo_veiculo === "carro" ||
        plano.tipo_veiculo === "moto" ||
        plano.tipo_veiculo === "caminhao",
      `plano ${plano.id} com tipo inválido`,
    );
    exigir(Number.isInteger(plano.ordem), `plano ${plano.id} com ordem inválida`);
    exigir(plano.regionais.length > 0, `plano ${plano.id} sem regionais`);
    for (const regionalId of plano.regionais) {
      exigir(
        regionalIds.has(regionalId),
        `plano ${plano.id} referencia regional inexistente ${regionalId}`,
      );
    }
    for (const [regionalId, composicao] of Object.entries(plano.composicao)) {
      exigir(
        regionalIds.has(regionalId),
        `plano ${plano.id} composição em regional inexistente ${regionalId}`,
      );
      for (const servico of composicao.servicos) {
        exigir(
          servicoIds.has(servico.servico),
          `plano ${plano.id} referencia serviço inexistente ${servico.servico}`,
        );
        if (servico.detalhe !== undefined) limite200(servico.detalhe, `detalhe do serviço em ${plano.id}/${regionalId}`);
      }
      for (const adicional of composicao.adicionais) {
        exigir(
          adicionalIds.has(adicional.adicional),
          `plano ${plano.id} referencia adicional inexistente ${adicional.adicional}`,
        );
        inteiroNonNegativo(
          adicional.preco_centavos,
          `plano ${plano.id} preço do adicional ${adicional.adicional}`,
        );
      }
    }
  }

  const listaIds = new Set(Object.keys(dados.listas_de_veiculos));
  for (const tabela of dados.tabelas) {
    exigir(
      regionalIds.has(tabela.regional),
      `tabela ${tabela.id} referencia regional inexistente ${tabela.regional}`,
    );
    exigir(
      listaIds.has(tabela.lista_de_veiculos),
      `tabela ${tabela.id} referencia lista inexistente ${tabela.lista_de_veiculos}`,
    );
    dataValida(tabela.vigente_de, `tabela ${tabela.id} vigente_de`);
    if (tabela.vigente_ate !== null && tabela.vigente_ate !== undefined) {
      dataValida(tabela.vigente_ate, `tabela ${tabela.id} vigente_ate`);
      exigir(
        tabela.vigente_ate >= tabela.vigente_de,
        `tabela ${tabela.id} vigência invertida`,
      );
    }
    inteiroNonNegativo(
      tabela.adesao_padrao_centavos,
      `tabela ${tabela.id} adesão padrão`,
    );

    const porCategoria = new Map<string, Faixa[]>();
    for (const faixa of tabela.faixas) {
      exigir(
        categoriaIds.has(faixa.categoria),
        `tabela ${tabela.id} faixa com categoria inexistente ${faixa.categoria}`,
      );
      inteiroNonNegativo(
        faixa.fipe_de_centavos,
        `tabela ${tabela.id} categoria ${faixa.categoria} fipe_de`,
      );
      inteiroNonNegativo(
        faixa.fipe_ate_centavos,
        `tabela ${tabela.id} categoria ${faixa.categoria} fipe_ate`,
      );
      exigir(
        faixa.fipe_ate_centavos >= faixa.fipe_de_centavos,
        `tabela ${tabela.id} categoria ${faixa.categoria} faixa invertida`,
      );
      if (faixa.adesao_centavos !== null && faixa.adesao_centavos !== undefined) {
        inteiroNonNegativo(
          faixa.adesao_centavos,
          `tabela ${tabela.id} categoria ${faixa.categoria} adesão`,
        );
      }
      exigir(
        typeof faixa.cobra_rastreador === "boolean",
        `tabela ${tabela.id} categoria ${faixa.categoria} cobra_rastreador inválido`,
      );
      if (faixa.participacao.tipo === "fixa") {
        inteiroNonNegativo(
          faixa.participacao.centavos,
          `tabela ${tabela.id} categoria ${faixa.categoria} participação fixa`,
        );
      } else {
        exigir(
          Number.isInteger(faixa.participacao.bps) &&
            (faixa.participacao.bps as number) > 0,
          `tabela ${tabela.id} categoria ${faixa.categoria} participação percentual inválida`,
        );
      }
      for (const [planoId, mensalidade] of Object.entries(faixa.mensalidades)) {
        exigir(
          planoIds.has(planoId),
          `tabela ${tabela.id} faixa referencia plano inexistente ${planoId}`,
        );
        inteiroNonNegativo(
          mensalidade,
          `tabela ${tabela.id} categoria ${faixa.categoria} plano ${planoId} mensalidade`,
        );
      }
      if (!porCategoria.has(faixa.categoria)) porCategoria.set(faixa.categoria, []);
      porCategoria.get(faixa.categoria)!.push(faixa);
    }

    for (const [categoriaId, faixas] of porCategoria) {
      faixas.sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos);
      exigir(
        faixas[0].fipe_de_centavos === 0,
        `tabela ${tabela.id} categoria ${categoriaId} não começa em 0`,
      );
      for (let i = 1; i < faixas.length; i += 1) {
        exigir(
          faixas[i].fipe_de_centavos === faixas[i - 1].fipe_ate_centavos + 1,
          `tabela ${tabela.id} categoria ${categoriaId} quebra ou sobreposição em ${faixas[i].fipe_de_centavos}`,
        );
      }
      const teto = faixas[faixas.length - 1].fipe_ate_centavos;
      exigir(
        Object.prototype.hasOwnProperty.call(tabela.teto_centavos, categoriaId) &&
          tabela.teto_centavos[categoriaId] === teto,
        `tabela ${tabela.id} categoria ${categoriaId} teto ${String(tabela.teto_centavos[categoriaId])} != ${teto}`,
      );
    }
    for (const categoriaId of Object.keys(tabela.teto_centavos)) {
      exigir(
        porCategoria.has(categoriaId),
        `tabela ${tabela.id} teto para categoria sem faixas ${categoriaId}`,
      );
    }
  }

  for (const [listaId, categorias] of Object.entries(dados.listas_de_veiculos)) {
    exigir(listaIds.has(listaId), `lista inexistente ${listaId}`);
    exigir(Object.keys(categorias).length > 0, `lista ${listaId} sem categorias`);
    for (const [categoriaId, marcas] of Object.entries(categorias)) {
      exigir(
        categoriaIds.has(categoriaId),
        `lista ${listaId} referencia categoria inexistente ${categoriaId}`,
      );
      exigir(marcas.length > 0, `lista ${listaId} categoria ${categoriaId} sem marcas`);
      for (const marca of marcas) {
        limite200(marca.marca, `marca em ${listaId}/${categoriaId}`);
        exigir(
          marca.ano_minimo === null ||
            (Number.isInteger(marca.ano_minimo) && (marca.ano_minimo as number) > 0),
          `ano_minimo inválido em ${listaId}/${categoriaId}/${marca.marca}`,
        );
        exigir(
          marca.marca.trim().length > 0,
          `marca vazia em ${listaId}/${categoriaId}`,
        );
        for (const familia of marca.familias) {
          limite200(familia, `família em ${listaId}/${categoriaId}/${marca.marca}`);
          exigir(
            normalizarTexto(familia).length > 0,
            `família vazia após normalização em ${listaId}/${categoriaId}/${marca.marca}`,
          );
        }
        for (const versao of marca.versoes) {
          limite200(versao, `modelo em ${listaId}/${categoriaId}/${marca.marca}`);
          exigir(
            normalizarTexto(versao).length > 0,
            `modelo vazio após normalização em ${listaId}/${categoriaId}/${marca.marca}`,
          );
        }
      }
    }
  }
}

function contagensEsperadas(dados: DadosJson): Record<string, number> {
  let ufs = 0;
  let basesRegionais = 0;
  let planosRegionais = 0;
  let composicaoServicos = 0;
  let composicaoAdicionais = 0;
  let faixaMensalidades = 0;
  let conflitos = 0;
  let listaCategorias = 0;
  let totalMarcas = 0;
  let totalFamilias = 0;
  let totalModelos = 0;
  let totalFaixas = 0;

  for (const regional of dados.regionais) ufs += regional.ufs.length;
  for (const base of dados.bases) basesRegionais += base.regionais.length;
  for (const plano of dados.planos) {
    planosRegionais += plano.regionais.length;
    for (const composicao of Object.values(plano.composicao)) {
      composicaoServicos += composicao.servicos.length;
      composicaoAdicionais += composicao.adicionais.length;
    }
  }
  for (const tabela of dados.tabelas) {
    totalFaixas += tabela.faixas.length;
    for (const faixa of tabela.faixas) {
      faixaMensalidades += Object.keys(faixa.mensalidades).length;
    }
  }
  for (const adicional of dados.adicionais) conflitos += adicional.conflita_com.length;
  for (const categorias of Object.values(dados.listas_de_veiculos)) {
    listaCategorias += Object.keys(categorias).length;
    for (const marcas of Object.values(categorias)) {
      for (const marca of marcas) {
        totalMarcas += 1;
        totalFamilias += marca.familias.length;
        totalModelos += marca.versoes.length;
      }
    }
  }

  return {
    regionais: dados.regionais.length,
    regioes_ufs: ufs,
    bases: dados.bases.length,
    bases_regionais: basesRegionais,
    categorias: dados.categorias.length,
    servicos: dados.servicos.length,
    adicionais: dados.adicionais.length,
    adicionais_conflitos: conflitos,
    planos: dados.planos.length,
    planos_regionais: planosRegionais,
    plano_composicao_servicos: composicaoServicos,
    plano_composicao_adicionais: composicaoAdicionais,
    listas_de_veiculos: Object.keys(dados.listas_de_veiculos).length,
    lista_veiculos_categorias: listaCategorias,
    lista_veiculos_marcas: totalMarcas,
    lista_veiculos_familias: totalFamilias,
    lista_veiculos_modelos: totalModelos,
    tabelas: dados.tabelas.length,
    faixas: totalFaixas,
    faixa_participacoes: totalFaixas,
    faixa_mensalidades: faixaMensalidades,
    perfis: 2,
  };
}

async function gravar(
  tabela: string,
  linhas: Record<string, unknown>[],
  conflito: string,
): Promise<void> {
  const colunas = conflito.split(",").map((columna) => columna.trim());
  const unicas = new Map<string, Record<string, unknown>>();
  for (const linha of linhas) {
    const chave = colunas
      .map((columna) => String(linha[columna]))
      .join("");
    unicas.set(chave, linha);
  }
  const dadosUnicos = [...unicas.values()];
  for (let i = 0; i < dadosUnicos.length; i += LOTE) {
    const lote = dadosUnicos.slice(i, i + LOTE);
    const { error } = await ADMIN.from(tabela).upsert(lote, { onConflict: conflito });
    if (error) throw new Error(`Falha ao gravar ${tabela}: ${error.message}`);
  }
}

async function inserir(
  tabela: string,
  linhas: Record<string, unknown>[],
): Promise<void> {
  for (let i = 0; i < linhas.length; i += LOTE) {
    const lote = linhas.slice(i, i + LOTE);
    const { error } = await ADMIN.from(tabela).insert(lote);
    if (error) throw new Error(`Falha ao gravar ${tabela}: ${error.message}`);
  }
}

async function substituir(
  tabela: string,
  linhas: Record<string, unknown>[],
): Promise<void> {
  const colunas: Record<string, string> = {
    regioes_ufs: "regional_id",
    bases_regionais: "base_id",
    adicionais_conflitos: "adicional_id",
    planos_regionais: "plano_id",
    plano_composicao_servicos: "plano_id",
    plano_composicao_adicionais: "plano_id",
    lista_veiculos_categorias: "lista_id",
    faixas: "id",
    faixa_participacoes: "faixa_id",
    faixa_mensalidades: "faixa_id",
  };
  const coluna = colunas[tabela];
  exigir(Boolean(coluna), `tabela ${tabela} sem coluna de exclusão`);
  const { error: deleteError } = await ADMIN.from(tabela)
    .delete()
    .not(coluna as string, "is", null);
  if (deleteError) throw new Error(`Falha ao limpar ${tabela}: ${deleteError.message}`);
  await inserir(tabela, linhas);
}

async function carregarCatalogo(dados: DadosJson): Promise<void> {
  await gravar(
    "regionais",
    dados.regionais.map((regional) => ({ id: regional.id, nome: regional.nome })),
    "id",
  );

  await substituir(
    "regioes_ufs",
    dados.regionais.flatMap((regional) =>
      regional.ufs.map((uf) => ({ regional_id: regional.id, uf })),
    ),
  );

  await gravar(
    "bases",
    dados.bases.map((base) => ({
      id: base.id,
      nome: base.nome,
      publico: base.publico,
    })),
    "id",
  );

  await substituir(
    "bases_regionais",
    dados.bases.flatMap((base) =>
      base.regionais.map((regionalId) => ({
        base_id: base.id,
        regional_id: regionalId,
      })),
    ),
  );

  await gravar(
    "categorias",
    dados.categorias.map((categoria) => ({
      id: categoria.id,
      nome: categoria.nome,
      tipo_veiculo: categoria.tipo_veiculo,
      desempate: categoria.desempate,
    })),
    "id",
  );

  await gravar(
    "servicos",
    dados.servicos.map((servico) => ({
      id: servico.id,
      nome: servico.nome,
      tipo: servico.tipo,
    })),
    "id",
  );

  await gravar(
    "adicionais",
    dados.adicionais.map((adicional) => ({
      id: adicional.id,
      nome: adicional.nome,
      preco_centavos: adicional.preco_centavos,
    })),
    "id",
  );

  await substituir(
    "adicionais_conflitos",
    dados.adicionais.flatMap((adicional) =>
      adicional.conflita_com.map((conflito) => ({
        adicional_id: adicional.id,
        conflito_id: conflito,
      })),
    ),
  );

  await gravar(
    "planos",
    dados.planos.map((plano) => ({
      id: plano.id,
      nome: plano.nome,
      descricao: plano.descricao,
      tipo_veiculo: plano.tipo_veiculo,
      ordem: plano.ordem,
    })),
    "id",
  );

  await substituir(
    "planos_regionais",
    dados.planos.flatMap((plano) =>
      plano.regionais.map((regionalId) => ({
        plano_id: plano.id,
        regional_id: regionalId,
      })),
    ),
  );

  await substituir(
    "plano_composicao_servicos",
    dados.planos.flatMap((plano) =>
      Object.entries(plano.composicao).flatMap(([regionalId, composicao]) =>
        composicao.servicos.map((servico, posicao) => ({
          plano_id: plano.id,
          regional_id: regionalId,
          servico_id: servico.servico,
          detalhe: servico.detalhe ?? null,
          posicao,
        })),
      ),
    ),
  );

  await substituir(
    "plano_composicao_adicionais",
    dados.planos.flatMap((plano) =>
      Object.entries(plano.composicao).flatMap(([regionalId, composicao]) =>
        composicao.adicionais.map((adicional, posicao) => ({
          plano_id: plano.id,
          regional_id: regionalId,
          adicional_id: adicional.adicional,
          preco_centavos: adicional.preco_centavos,
          posicao,
        })),
      ),
    ),
  );

  await gravar(
    "listas_de_veiculos",
    Object.keys(dados.listas_de_veiculos).map((id) => ({ id })),
    "id",
  );

  await substituir(
    "lista_veiculos_categorias",
    Object.entries(dados.listas_de_veiculos).flatMap(([listaId, categorias]) =>
      Object.keys(categorias).map((categoriaId) => ({
        lista_id: listaId,
        categoria_id: categoriaId,
      })),
    ),
  );

  await gravar(
    "tabelas",
    dados.tabelas.map((tabela) => ({
      id: tabela.id,
      regional_id: tabela.regional,
      nome: tabela.nome,
      vigente_de: tabela.vigente_de,
      vigente_ate: tabela.vigente_ate,
      adesao_padrao_centavos: tabela.adesao_padrao_centavos,
      lista_de_veiculos_id: tabela.lista_de_veiculos,
    })),
    "id",
  );

  await substituir(
    "faixas",
    dados.tabelas.flatMap((tabela) =>
      tabela.faixas.map((faixa) => ({
        tabela_id: tabela.id,
        categoria_id: faixa.categoria,
        fipe_de_centavos: faixa.fipe_de_centavos,
        fipe_ate_centavos: faixa.fipe_ate_centavos,
        adesao_centavos: faixa.adesao_centavos,
        cobra_rastreador: faixa.cobra_rastreador,
      })),
    ),
  );

  const { data: faixasGravadas, error: faixasError } = await ADMIN.from("faixas")
    .select("id, tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos");
  if (faixasError) throw new Error(`Falha ao consultar faixas: ${faixasError.message}`);

  const faixaPorChave = new Map<string, number>();
  for (const faixa of faixasGravadas ?? []) {
    faixaPorChave.set(
      `${faixa.tabela_id}\u0000${faixa.categoria_id}\u0000${faixa.fipe_de_centavos}\u0000${faixa.fipe_ate_centavos}`,
      faixa.id,
    );
  }

  const participacoes: Record<string, unknown>[] = [];
  const mensalidades: Record<string, unknown>[] = [];
  for (const tabela of dados.tabelas) {
    for (const faixa of tabela.faixas) {
      const faixaId = faixaPorChave.get(
        `${tabela.id}\u0000${faixa.categoria}\u0000${faixa.fipe_de_centavos}\u0000${faixa.fipe_ate_centavos}`,
      );
      exigir(faixaId !== undefined, `faixa não persistida em ${tabela.id}/${faixa.categoria}`);
      participacoes.push({
        faixa_id: faixaId,
        tipo: faixa.participacao.tipo,
        centavos:
          faixa.participacao.tipo === "fixa" ? faixa.participacao.centavos : null,
        bps: faixa.participacao.tipo === "percentual" ? faixa.participacao.bps : null,
      });
      for (const [planoId, mensalidade] of Object.entries(faixa.mensalidades)) {
        mensalidades.push({
          faixa_id: faixaId,
          plano_id: planoId,
          mensalidade_centavos: mensalidade,
        });
      }
    }
  }

  await substituir("faixa_participacoes", participacoes);
  await substituir("faixa_mensalidades", mensalidades);
}

async function carregarListas(dados: DadosJson): Promise<void> {
  for (const [listaId, categorias] of Object.entries(dados.listas_de_veiculos)) {
    for (const [categoriaId, marcas] of Object.entries(categorias)) {
      await gravar(
        "lista_veiculos_marcas",
        marcas.map((marca) => ({
          lista_id: listaId,
          categoria_id: categoriaId,
          marca: marca.marca,
          marca_normalizada: normalizarTexto(marca.marca),
          ano_minimo: marca.ano_minimo,
        })),
        "lista_id,categoria_id,marca_normalizada",
      );
    }
  }

  const { data: marcasGravadas, error: marcasError } = await ADMIN.from(
    "lista_veiculos_marcas",
  ).select("id, lista_id, categoria_id, marca_normalizada");
  if (marcasError) throw new Error(`Falha ao consultar marcas: ${marcasError.message}`);

  const marcaPorChave = new Map<string, number>();
  for (const marca of marcasGravadas ?? []) {
    marcaPorChave.set(
      `${marca.lista_id}\u0000${marca.categoria_id}\u0000${marca.marca_normalizada}`,
      marca.id,
    );
  }

  const linhasFamilias: Record<string, unknown>[] = [];
  const linhasModelos: Record<string, unknown>[] = [];
  for (const [listaId, categorias] of Object.entries(dados.listas_de_veiculos)) {
    for (const [categoriaId, marcas] of Object.entries(categorias)) {
      for (const marca of marcas) {
        const marcaId = marcaPorChave.get(
          `${listaId}\u0000${categoriaId}\u0000${normalizarTexto(marca.marca)}`,
        );
        exigir(
          marcaId !== undefined,
          `marca não persistida em ${listaId}/${categoriaId}/${marca.marca}`,
        );
        marca.familias.forEach((familia, posicao) => {
          linhasFamilias.push({
            marca_id: marcaId,
            familia,
            familia_normalizada: normalizarTexto(familia),
            posicao,
          });
        });
        marca.versoes.forEach((versao) => {
          linhasModelos.push({
            marca_id: marcaId,
            modelo: versao,
            modelo_normalizado: normalizarTexto(versao),
          });
        });
      }
    }
  }

  await gravar(
    "lista_veiculos_familias",
    linhasFamilias,
    "marca_id,familia_normalizada",
  );
  await gravar("lista_veiculos_modelos", linhasModelos, "marca_id,modelo");
}

interface DadosUsuario {
  email: string;
  senha: string;
  nome: string;
  whatsapp: string;
  baseId: string;
  perfil: "admin" | "vendedor";
}

async function garantirUsuario(dados: DadosUsuario): Promise<void> {
  const { data, error } = await ADMIN.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error(`Falha ao listar usuários: ${error.message}`);

  const existente = data.users.find(
    (usuario: { id: string; email?: string | null }) =>
      usuario.email?.toLowerCase() === dados.email.toLowerCase(),
  );
  const atributos = {
    password: dados.senha,
    email_confirm: true,
    user_metadata: {
      nome: dados.nome,
      whatsapp: dados.whatsapp,
      base_id: dados.baseId,
      perfil: dados.perfil,
    },
  };

  let userId: string;
  if (existente) {
    const { error: updateError } = await ADMIN.auth.admin.updateUserById(
      existente.id,
      atributos,
    );
    if (updateError) {
      throw new Error(`Falha ao atualizar ${dados.email}: ${updateError.message}`);
    }
    userId = existente.id;
  } else {
    const { data: criado, error: createError } = await ADMIN.auth.admin.createUser({
      email: dados.email,
      ...atributos,
    });
    if (createError) {
      throw new Error(`Falha ao criar ${dados.email}: ${createError.message}`);
    }
    userId = criado.user?.id ?? "";
    exigir(userId.length > 0, `usuário ${dados.email} não retornou id`);
  }

  const { error: perfilError } = await ADMIN.from("perfis").upsert(
    {
      id: userId,
      nome: dados.nome,
      whatsapp: dados.whatsapp,
      base_id: dados.baseId,
      perfil: dados.perfil,
    },
    { onConflict: "id" },
  );
  if (perfilError) {
    throw new Error(`Falha ao gravar perfil de ${dados.email}: ${perfilError.message}`);
  }
}

async function contar(tabela: string): Promise<number> {
  const { count, error } = await ADMIN.from(tabela).select("*", {
    count: "exact",
    head: true,
  });
  if (error) throw new Error(`Falha ao contar ${tabela}: ${error.message}`);
  return count ?? 0;
}

async function verificarContagens(
  esperado: Record<string, number>,
): Promise<void> {
  const erros: string[] = [];
  for (const [tabela, quantidade] of Object.entries(esperado)) {
    const atual = await contar(tabela);
    if (atual !== quantidade) {
      erros.push(`${tabela}: esperado ${quantidade}, encontrado ${atual}`);
    }
  }
  if (erros.length > 0) {
    throw new Error(`Seed incompleto:\n${erros.join("\n")}`);
  }
}

async function main(): Promise<void> {
  const senhaAdmin = process.env.SEED_ADMIN_PASSWORD;
  const senhaVendedor = process.env.SEED_SELLER_PASSWORD;
  if (!senhaAdmin || !senhaVendedor) {
    throw new Error(
      "SEED_ADMIN_PASSWORD e SEED_SELLER_PASSWORD devem estar configuradas.",
    );
  }

  const conteudo = await readFile(new URL("../dados.json", import.meta.url), "utf8");
  const dados = JSON.parse(conteudo) as DadosJson;
  validarDados(dados);

  await carregarCatalogo(dados);
  await carregarListas(dados);

  await garantirUsuario({
    email: "admin@liga.test",
    senha: senhaAdmin,
    nome: "Administrador",
    whatsapp: "11999999999",
    baseId: "ligados-007",
    perfil: "admin",
  });
  await garantirUsuario({
    email: "vendedor@liga.test",
    senha: senhaVendedor,
    nome: "Vendedor Demo",
    whatsapp: "11988887777",
    baseId: "parceiros-a",
    perfil: "vendedor",
  });

  await verificarContagens(contagensEsperadas(dados));
  console.log("Seed concluído: 100% do dados.json carregado e contagens verificadas.");
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
