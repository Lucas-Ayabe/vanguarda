import "server-only";

import type {
  Adicional, Base, Categoria, DadosReferencia, Faixa, ListasDeVeiculos,
  Plano, Regional, Servico, Tabela,
} from "../domain/entidades";
import { criarClienteSupabaseAdmin } from "@/shared/infra/supabase/admin";
import type { CatalogoGateway } from "../use-cases/contratos";
import type { PerfilComBase } from "@/features/usuarios";

type Linha = Record<string, unknown>;
function linhas<T = Linha>(data: T[] | null): T[] { return data ?? []; }

export function criarCatalogoSupabase(): CatalogoGateway {
  const admin = criarClienteSupabaseAdmin();
  async function carregarRegionais(): Promise<Regional[]> {
    const { data } = await admin.from("regionais").select("id, nome").order("nome");
    const regioes = await admin.from("regioes_ufs").select("regional_id, uf").order("uf");
    const ufsPorRegional = new Map<string, string[]>();
    for (const linha of linhas(regioes.data)) {
      const ids = ufsPorRegional.get(String(linha.regional_id)) ?? [];
      ids.push(String(linha.uf));
      ufsPorRegional.set(String(linha.regional_id), ids);
    }
    return linhas(data).map((linha) => ({
      id: String(linha.id), nome: String(linha.nome),
      ufs: (ufsPorRegional.get(String(linha.id)) ?? []).sort(),
    }));
  }
  async function carregarBases(): Promise<Base[]> {
    const { data } = await admin.from("bases").select("id, nome, publico").order("nome");
    const baseRegionais = await admin.from("bases_regionais").select("base_id, regional_id");
    const regionaisPorBase = new Map<string, string[]>();
    for (const linha of linhas(baseRegionais.data)) {
      const ids = regionaisPorBase.get(String(linha.base_id)) ?? [];
      ids.push(String(linha.regional_id));
      regionaisPorBase.set(String(linha.base_id), ids);
    }
    return linhas(data).map((linha) => ({
      id: String(linha.id), nome: String(linha.nome),
      publico: String(linha.publico) as Base["publico"],
      regionais: regionaisPorBase.get(String(linha.id)) ?? [],
    }));
  }
  async function carregarCategorias(): Promise<Categoria[]> {
    const { data } = await admin.from("categorias").select("id, nome, tipo_veiculo, desempate").order("nome");
    return linhas(data).map((linha) => ({
      id: String(linha.id), nome: String(linha.nome),
      tipo_veiculo: String(linha.tipo_veiculo) as Categoria["tipo_veiculo"],
      desempate: Number(linha.desempate),
    }));
  }
  async function carregarServicos(): Promise<Servico[]> {
    const { data } = await admin.from("servicos").select("id, nome, tipo").order("nome");
    return linhas(data).map((linha) => ({
      id: String(linha.id), nome: String(linha.nome), tipo: String(linha.tipo),
    }));
  }
  async function carregarAdicionais(): Promise<Adicional[]> {
    const { data } = await admin.from("adicionais").select("id, nome, preco_centavos").order("nome");
    const conflitos = await admin.from("adicionais_conflitos").select("adicional_id, conflito_id");
    const conflitosPorAdicional = new Map<string, string[]>();
    for (const linha of linhas(conflitos.data)) {
      const ids = conflitosPorAdicional.get(String(linha.adicional_id)) ?? [];
      ids.push(String(linha.conflito_id));
      conflitosPorAdicional.set(String(linha.adicional_id), ids);
    }
    return linhas(data).map((linha) => ({
      id: String(linha.id), nome: String(linha.nome),
      preco_centavos: Number(linha.preco_centavos),
      conflita_com: conflitosPorAdicional.get(String(linha.id)) ?? [],
    }));
  }
  async function carregarPlanos(): Promise<Plano[]> {
    const { data } = await admin.from("planos").select("id, nome, descricao, tipo_veiculo, ordem").order("ordem");
    const planosRegionais = await admin.from("planos_regionais").select("plano_id, regional_id");
    const regionaisPorPlano = new Map<string, string[]>();
    for (const linha of linhas(planosRegionais.data)) {
      const ids = regionaisPorPlano.get(String(linha.plano_id)) ?? [];
      ids.push(String(linha.regional_id));
      regionaisPorPlano.set(String(linha.plano_id), ids);
    }
    const composicoesServicos = await admin.from("plano_composicao_servicos").select("plano_id, regional_id, servico_id, detalhe, posicao").order("posicao");
    const servicosPorPlanoRegional = new Map<string, Array<{ servico: string; detalhe?: string }>>();
    for (const linha of linhas(composicoesServicos.data)) {
      const chave = `${String(linha.plano_id)}|${String(linha.regional_id)}`;
      const itens = servicosPorPlanoRegional.get(chave) ?? [];
      itens.push({ servico: String(linha.servico_id), detalhe: linha.detalhe ? String(linha.detalhe) : undefined });
      servicosPorPlanoRegional.set(chave, itens);
    }
    const composicoesAdicionais = await admin.from("plano_composicao_adicionais").select("plano_id, regional_id, adicional_id, preco_centavos, posicao").order("posicao");
    const adicionaisPorPlanoRegional = new Map<string, Array<{ adicional: string; preco_centavos: number }>>();
    for (const linha of linhas(composicoesAdicionais.data)) {
      const chave = `${String(linha.plano_id)}|${String(linha.regional_id)}`;
      const itens = adicionaisPorPlanoRegional.get(chave) ?? [];
      itens.push({ adicional: String(linha.adicional_id), preco_centavos: Number(linha.preco_centavos) });
      adicionaisPorPlanoRegional.set(chave, itens);
    }
    return linhas(data).map((linha) => {
      const planoId = String(linha.id);
      const regionais = regionaisPorPlano.get(planoId) ?? [];
      const composicao: Plano["composicao"] = {};
      for (const regional of regionais) {
        const chave = `${planoId}|${regional}`;
        composicao[regional] = {
          servicos: servicosPorPlanoRegional.get(chave) ?? [],
          adicionais: adicionaisPorPlanoRegional.get(chave) ?? [],
        };
      }
      return {
        id: planoId, nome: String(linha.nome), descricao: String(linha.descricao),
        tipo_veiculo: String(linha.tipo_veiculo) as Plano["tipo_veiculo"],
        ordem: Number(linha.ordem), regionais, composicao,
      };
    });
  }
  async function carregarTabelas(): Promise<Tabela[]> {
    const { data } = await admin.from("tabelas").select("id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_de_veiculos_id").order("regional_id, nome");
    const faixas = await admin.from("faixas").select("id, tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, cobra_rastreador").order("tabela_id, categoria_id, fipe_de_centavos");
    const participacoes = await admin.from("faixa_participacoes").select("faixa_id, tipo, centavos, bps");
    const mensalidades = await admin.from("faixa_mensalidades").select("faixa_id, plano_id, mensalidade_centavos");
    const participacaoPorFaixa = new Map<string, Faixa["participacao"]>();
    for (const linha of linhas(participacoes.data)) {
      const tipo = String(linha.tipo);
      if (tipo === "fixa") {
        participacaoPorFaixa.set(String(linha.faixa_id), { tipo: "fixa", centavos: Number(linha.centavos) });
      } else {
        participacaoPorFaixa.set(String(linha.faixa_id), { tipo: "percentual", bps: Number(linha.bps) });
      }
    }
    const mensalidadesPorFaixa = new Map<string, Record<string, number>>();
    for (const linha of linhas(mensalidades.data)) {
      const porFaixa = mensalidadesPorFaixa.get(String(linha.faixa_id)) ?? {};
      porFaixa[String(linha.plano_id)] = Number(linha.mensalidade_centavos);
      mensalidadesPorFaixa.set(String(linha.faixa_id), porFaixa);
    }
    const faixasPorTabela = new Map<string, Faixa[]>();
    for (const linha of linhas(faixas.data)) {
      const tabelaId = String(linha.tabela_id);
      const faixa: Faixa = {
        categoria: String(linha.categoria_id),
        fipe_de_centavos: Number(linha.fipe_de_centavos),
        fipe_ate_centavos: Number(linha.fipe_ate_centavos),
        adesao_centavos: linha.adesao_centavos === null ? null : Number(linha.adesao_centavos),
        participacao: participacaoPorFaixa.get(String(linha.id)) ?? { tipo: "fixa", centavos: 0 },
        cobra_rastreador: Boolean(linha.cobra_rastreador),
        mensalidades: mensalidadesPorFaixa.get(String(linha.id)) ?? {},
      };
      const lista = faixasPorTabela.get(tabelaId) ?? [];
      lista.push(faixa);
      faixasPorTabela.set(tabelaId, lista);
    }
    return linhas(data).map((linha) => ({
      id: String(linha.id), regional: String(linha.regional_id), nome: String(linha.nome),
      vigente_de: String(linha.vigente_de),
      vigente_ate: linha.vigente_ate === null ? null : String(linha.vigente_ate),
      adesao_padrao_centavos: Number(linha.adesao_padrao_centavos),
      lista_de_veiculos: String(linha.lista_de_veiculos_id),
      faixas: faixasPorTabela.get(String(linha.id)) ?? [],
    }));
  }
  async function carregarListas(): Promise<ListasDeVeiculos> {
    const { data: marcas } = await admin.from("lista_veiculos_marcas").select("id, lista_id, categoria_id, marca, ano_minimo").order("lista_id, categoria_id, marca");
    const familias = await admin.from("lista_veiculos_familias").select("marca_id, familia, posicao").order("marca_id, posicao");
    const modelos = await admin.from("lista_veiculos_modelos").select("marca_id, modelo").order("marca_id, modelo");
    const familiasPorMarca = new Map<string, string[]>();
    for (const linha of linhas(familias.data)) {
      const lista = familiasPorMarca.get(String(linha.marca_id)) ?? [];
      lista.push(String(linha.familia));
      familiasPorMarca.set(String(linha.marca_id), lista);
    }
    const modelosPorMarca = new Map<string, string[]>();
    for (const linha of linhas(modelos.data)) {
      const lista = modelosPorMarca.get(String(linha.marca_id)) ?? [];
      lista.push(String(linha.modelo));
      modelosPorMarca.set(String(linha.marca_id), lista);
    }
    const marcasPorListaCategoria = new Map<string, Array<{ marca: string; ano_minimo: number | null; familias: string[]; versoes: string[] }>>();
    for (const linha of linhas(marcas)) {
      const chave = `${String(linha.lista_id)}|${String(linha.categoria_id)}`;
      const lista = marcasPorListaCategoria.get(chave) ?? [];
      lista.push({
        marca: String(linha.marca),
        ano_minimo: linha.ano_minimo === null ? null : Number(linha.ano_minimo),
        familias: familiasPorMarca.get(String(linha.id)) ?? [],
        versoes: modelosPorMarca.get(String(linha.id)) ?? [],
      });
      marcasPorListaCategoria.set(chave, lista);
    }
    const listas: ListasDeVeiculos = {};
    for (const [chave, marcas] of marcasPorListaCategoria) {
      const [listaId, categoriaId] = chave.split("|");
      listas[listaId] = listas[listaId] ?? {};
      listas[listaId][categoriaId] = marcas;
    }
    return listas;
  }
  async function carregarDadosReferencia(): Promise<DadosReferencia> {
    const [regionais, bases, categorias, servicos, adicionais, planos, tabelas, listas] = await Promise.all([
      carregarRegionais(), carregarBases(), carregarCategorias(), carregarServicos(),
      carregarAdicionais(), carregarPlanos(), carregarTabelas(), carregarListas(),
    ]);
    return { regionais, bases, categorias, servicos, adicionais, planos, tabelas, listas_de_veiculos: listas };
  }
  return {
    carregarDadosReferencia,
    listarRegionais: carregarRegionais,
    listarBases: carregarBases,
    listarCategorias: carregarCategorias,
    listarServicos: carregarServicos,
    listarAdicionais: carregarAdicionais,
    listarPlanos: carregarPlanos,
    listarTabelas: carregarTabelas,
    async salvarRegional(entrada) {
      const existente = await admin.from("regionais").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("regionais").update({ nome: entrada.nome }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("regionais").insert({ id: entrada.id, nome: entrada.nome });
        if (error) throw new Error(error.message);
      }
      await admin.from("regioes_ufs").delete().eq("regional_id", entrada.id);
      await admin.from("regioes_ufs").insert(entrada.ufs.map((uf) => ({ regional_id: entrada.id, uf })));
      return { id: entrada.id, nome: entrada.nome, ufs: [...entrada.ufs] };
    },
    async excluirRegional(id) {
      const { error } = await admin.from("regionais").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async salvarBase(entrada) {
      const existente = await admin.from("bases").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("bases").update({ nome: entrada.nome, publico: entrada.publico }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("bases").insert({ id: entrada.id, nome: entrada.nome, publico: entrada.publico });
        if (error) throw new Error(error.message);
      }
      await admin.from("bases_regionais").delete().eq("base_id", entrada.id);
      await admin.from("bases_regionais").insert(entrada.regionais.map((regionalId) => ({ base_id: entrada.id, regional_id: regionalId })));
      return { id: entrada.id, nome: entrada.nome, publico: entrada.publico, regionais: [...entrada.regionais] };
    },
    async excluirBase(id) {
      const { error } = await admin.from("bases").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async salvarServico(entrada) {
      const existente = await admin.from("servicos").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("servicos").update({ nome: entrada.nome, tipo: entrada.tipo }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("servicos").insert({ id: entrada.id, nome: entrada.nome, tipo: entrada.tipo });
        if (error) throw new Error(error.message);
      }
      return { id: entrada.id, nome: entrada.nome, tipo: entrada.tipo };
    },
    async excluirServico(id) {
      const { error } = await admin.from("servicos").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async salvarAdicional(entrada) {
      const existente = await admin.from("adicionais").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("adicionais").update({ nome: entrada.nome, preco_centavos: entrada.preco_centavos }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("adicionais").insert({ id: entrada.id, nome: entrada.nome, preco_centavos: entrada.preco_centavos });
        if (error) throw new Error(error.message);
      }
      await admin.from("adicionais_conflitos").delete().eq("adicional_id", entrada.id);
      await admin.from("adicionais_conflitos").insert(entrada.conflita_com.map((conflito) => ({ adicional_id: entrada.id, conflito_id: conflito })));
      return { id: entrada.id, nome: entrada.nome, preco_centavos: entrada.preco_centavos, conflita_com: [...entrada.conflita_com] };
    },
    async excluirAdicional(id) {
      const { error } = await admin.from("adicionais").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async salvarPlano(entrada) {
      const existente = await admin.from("planos").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("planos").update({ nome: entrada.nome, descricao: entrada.descricao, tipo_veiculo: entrada.tipo_veiculo, ordem: entrada.ordem }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("planos").insert({ id: entrada.id, nome: entrada.nome, descricao: entrada.descricao, tipo_veiculo: entrada.tipo_veiculo, ordem: entrada.ordem });
        if (error) throw new Error(error.message);
      }
      await admin.from("planos_regionais").delete().eq("plano_id", entrada.id);
      await admin.from("planos_regionais").insert(entrada.regionais.map((regionalId) => ({ plano_id: entrada.id, regional_id: regionalId })));
      await admin.from("plano_composicao_servicos").delete().eq("plano_id", entrada.id);
      const linhasServicos: Linha[] = [];
      let posicao = 0;
      for (const [regionalId, composicao] of Object.entries(entrada.composicao)) {
        for (const servico of composicao.servicos) {
          linhasServicos.push({ plano_id: entrada.id, regional_id: regionalId, servico_id: servico.servico, detalhe: servico.detalhe ?? null, posicao: (posicao += 1) });
        }
      }
      if (linhasServicos.length > 0) {
        const { error } = await admin.from("plano_composicao_servicos").insert(linhasServicos);
        if (error) throw new Error(error.message);
      }
      await admin.from("plano_composicao_adicionais").delete().eq("plano_id", entrada.id);
      const linhasAdicionais: Linha[] = [];
      posicao = 0;
      for (const [regionalId, composicao] of Object.entries(entrada.composicao)) {
        for (const adicional of composicao.adicionais) {
          linhasAdicionais.push({ plano_id: entrada.id, regional_id: regionalId, adicional_id: adicional.adicional, preco_centavos: adicional.preco_centavos, posicao: (posicao += 1) });
        }
      }
      if (linhasAdicionais.length > 0) {
        const { error } = await admin.from("plano_composicao_adicionais").insert(linhasAdicionais);
        if (error) throw new Error(error.message);
      }
      return { ...entrada, regionais: [...entrada.regionais], composicao: { ...entrada.composicao } };
    },
    async excluirPlano(id) {
      const { error } = await admin.from("planos").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async salvarTabela(entrada) {
      const existente = await admin.from("tabelas").select("id").eq("id", entrada.id).maybeSingle();
      if (existente.data) {
        const { error } = await admin.from("tabelas").update({ regional_id: entrada.regional, nome: entrada.nome, vigente_de: entrada.vigente_de, vigente_ate: entrada.vigente_ate, adesao_padrao_centavos: entrada.adesao_padrao_centavos, lista_de_veiculos_id: entrada.lista_de_veiculos }).eq("id", entrada.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await admin.from("tabelas").insert({ id: entrada.id, regional_id: entrada.regional, nome: entrada.nome, vigente_de: entrada.vigente_de, vigente_ate: entrada.vigente_ate, adesao_padrao_centavos: entrada.adesao_padrao_centavos, lista_de_veiculos_id: entrada.lista_de_veiculos });
        if (error) throw new Error(error.message);
      }
      await admin.from("faixas").delete().eq("tabela_id", entrada.id);
      const faixasInseridas: Linha[] = [];
      for (const faixa of entrada.faixas) {
        faixasInseridas.push({ tabela_id: entrada.id, categoria_id: faixa.categoria, fipe_de_centavos: faixa.fipe_de_centavos, fipe_ate_centavos: faixa.fipe_ate_centavos, adesao_centavos: faixa.adesao_centavos, cobra_rastreador: faixa.cobra_rastreador });
      }
      if (faixasInseridas.length > 0) {
        const { error } = await admin.from("faixas").insert(faixasInseridas);
        if (error) throw new Error(error.message);
      }
      return { ...entrada, faixas: [...entrada.faixas] };
    },
    async excluirTabela(id) {
      const { error } = await admin.from("tabelas").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async listarUsuarios() {
      const { data } = await admin.from("perfis").select("id, nome, whatsapp, base_id, perfil, bases(id, nome)").order("nome");
      return linhas(data).map((linha) => ({
        id: String(linha.id), nome: String(linha.nome),
        whatsapp: String(linha.whatsapp), base_id: String(linha.base_id),
        perfil: String(linha.perfil) as PerfilComBase["perfil"],
        base: { id: String(((linha.bases as { id?: string } | null)?.id) ?? ""), nome: String(((linha.bases as { nome?: string } | null)?.nome) ?? "") },
      }));
    },
    async salvarUsuario(entrada) {
      const { data: usuarios } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const usuarioEncontrado = usuarios?.users.find((u) => u.email === entrada.email);
      let userId: string;
      if (usuarioEncontrado) {
        userId = usuarioEncontrado.id;
        if (entrada.senha) {
          await admin.auth.admin.updateUserById(userId, { password: entrada.senha, email_confirm: true, user_metadata: { nome: entrada.nome, whatsapp: entrada.whatsapp, base_id: entrada.base_id, perfil: entrada.perfil } });
        }
      } else {
        const { data: criado, error: createError } = await admin.auth.admin.createUser({ email: entrada.email, password: entrada.senha || "senha-temporaria-123", email_confirm: true, user_metadata: { nome: entrada.nome, whatsapp: entrada.whatsapp, base_id: entrada.base_id, perfil: entrada.perfil } });
        if (createError) throw new Error(createError.message);
        userId = criado.user?.id ?? "";
        if (!userId) throw new Error("Usuario nao foi criado");
      }
      const { error: perfilError } = await admin.from("perfis").upsert({ id: userId, nome: entrada.nome, whatsapp: entrada.whatsapp, base_id: entrada.base_id, perfil: entrada.perfil }, { onConflict: "id" });
      if (perfilError) throw new Error(perfilError.message);
      const { data: perfilGravado } = await admin.from("perfis").select("id, nome, whatsapp, base_id, perfil, bases(id, nome)").eq("id", userId).single();
      return {
        id: String(perfilGravado?.id ?? userId), nome: String(perfilGravado?.nome ?? entrada.nome),
        whatsapp: String(perfilGravado?.whatsapp ?? entrada.whatsapp), base_id: String(perfilGravado?.base_id ?? entrada.base_id),
        perfil: String(perfilGravado?.perfil ?? entrada.perfil) as PerfilComBase["perfil"],
        base: { id: String(((perfilGravado?.bases as { id?: string } | null)?.id) ?? ""), nome: String(((perfilGravado?.bases as { nome?: string } | null)?.nome) ?? "") },
      };
    },
    async excluirUsuario(id) {
      const { error } = await admin.from("perfis").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
  };
}
