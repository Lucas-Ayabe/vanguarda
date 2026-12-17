"use server";

import { redirect } from "next/navigation";

import {
  salvarRegionalAction,
  excluirRegionalAction,
  salvarBaseAction,
  excluirBaseAction,
  salvarServicoAction,
  excluirServicoAction,
  salvarAdicionalAction,
  excluirAdicionalAction,
  salvarPlanoAction,
  excluirPlanoAction,
  salvarTabelaAction,
  excluirTabelaAction,
  listarUsuarios,
  salvarUsuarioAction,
  excluirUsuarioAction,
  carregarDadosReferencia,
} from "../server";

export async function salvarRegional(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const ufs = JSON.parse(String(formData.get("ufs") ?? "[]"));
  await salvarRegionalAction({ id, nome, ufs });
  redirect("/configuracao");
}

export async function excluirRegional(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirRegionalAction(id);
  redirect("/configuracao");
}

export async function salvarBase(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const publico = String(formData.get("publico") ?? "interno");
  const regionais = JSON.parse(String(formData.get("regionais") ?? "[]"));
  await salvarBaseAction({ id, nome, publico: publico as "interno" | "externo", regionais });
  redirect("/configuracao");
}

export async function excluirBase(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirBaseAction(id);
  redirect("/configuracao");
}

export async function salvarServico(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const tipo = String(formData.get("tipo") ?? "");
  await salvarServicoAction({ id, nome, tipo });
  redirect("/configuracao");
}

export async function excluirServico(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirServicoAction(id);
  redirect("/configuracao");
}

export async function salvarAdicional(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const preco_centavos = Number(formData.get("preco_centavos") ?? 0);
  const conflita_com = JSON.parse(String(formData.get("conflita_com") ?? "[]"));
  await salvarAdicionalAction({ id, nome, preco_centavos, conflita_com });
  redirect("/configuracao");
}

export async function excluirAdicional(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirAdicionalAction(id);
  redirect("/configuracao");
}

export async function salvarPlano(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const descricao = String(formData.get("descricao") ?? "");
  const tipo_veiculo = String(formData.get("tipo_veiculo") ?? "") as "carro" | "moto" | "caminhao";
  const ordem = Number(formData.get("ordem") ?? 0);
  const regionais = JSON.parse(String(formData.get("regionais") ?? "[]"));
  const composicao = JSON.parse(String(formData.get("composicao") ?? "{}"));
  await salvarPlanoAction({ id, nome, descricao, tipo_veiculo, ordem, regionais, composicao });
  redirect("/configuracao");
}

export async function excluirPlano(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirPlanoAction(id);
  redirect("/configuracao");
}

export async function salvarTabela(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const regional = String(formData.get("regional") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const vigente_de = String(formData.get("vigente_de") ?? "");
  const vigente_ate = String(formData.get("vigente_ate") ?? "") || null;
  const adesao_padrao_centavos = Number(formData.get("adesao_padrao_centavos") ?? 0);
  const lista_de_veiculos = String(formData.get("lista_de_veiculos") ?? "");
  const faixas = JSON.parse(String(formData.get("faixas") ?? "[]"));
  await salvarTabelaAction({ id, regional, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_de_veiculos, faixas });
  redirect("/configuracao");
}

export async function excluirTabela(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirTabelaAction(id);
  redirect("/configuracao");
}

export async function salvarUsuario(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const nome = String(formData.get("nome") ?? "");
  const whatsapp = String(formData.get("whatsapp") ?? "");
  const base_id = String(formData.get("base_id") ?? "");
  const perfil = String(formData.get("perfil") ?? "vendedor") as "admin" | "vendedor";
  const senha = String(formData.get("senha") ?? "") || undefined;
  await salvarUsuarioAction({ email, nome, whatsapp, base_id, perfil, senha });
  redirect("/configuracao");
}

export async function excluirUsuario(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await excluirUsuarioAction(id);
  redirect("/configuracao");
}

export { carregarDadosReferencia, listarUsuarios };
