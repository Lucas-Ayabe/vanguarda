import "server-only";

import { criarCatalogoSupabase } from "./infra/catalogo.supabase";
import { criarSalvarRegional } from "./use-cases/salvar-regional";
import { criarSalvarBase } from "./use-cases/salvar-base";
import { criarSalvarServico } from "./use-cases/salvar-servico";
import { criarSalvarAdicional } from "./use-cases/salvar-adicional";
import { criarSalvarPlano } from "./use-cases/salvar-plano";
import { criarSalvarTabela } from "./use-cases/salvar-tabela";
import { criarCarregarReferencias } from "./use-cases/carregar-referencias";
import { criarSalvarUsuario } from "./use-cases/salvar-usuario";
import { obterSessao } from "@/features/usuarios/server";
import { redirect } from "next/navigation";

const gateway = criarCatalogoSupabase();

const salvarRegional = criarSalvarRegional(gateway);
const salvarBase = criarSalvarBase(gateway);
const salvarServico = criarSalvarServico(gateway);
const salvarAdicional = criarSalvarAdicional(gateway);
const salvarPlano = criarSalvarPlano(gateway);
const salvarTabela = criarSalvarTabela(gateway);
const carregarReferencias = criarCarregarReferencias(gateway);
const salvarUsuario = criarSalvarUsuario(gateway);

export async function exigirAdmin() {
  const sessao = await obterSessao();
  if (!sessao || sessao.perfil.perfil !== "admin") {
    redirect("/login");
  }
}

export async function carregarDadosReferencia() {
  await exigirAdmin();
  return carregarReferencias.carregarReferencias();
}

export async function listarRegionais() {
  return gateway.listarRegionais();
}

export async function salvarRegionalAction(entrada: {
  id: string;
  nome: string;
  ufs: string[];
}) {
  await exigirAdmin();
  return salvarRegional.salvarRegional(entrada);
}

export async function excluirRegionalAction(id: string) {
  await exigirAdmin();
  return gateway.excluirRegional(id);
}

export async function salvarBaseAction(entrada: {
  id: string;
  nome: string;
  publico: "interno" | "externo";
  regionais: string[];
}) {
  await exigirAdmin();
  return salvarBase.salvarBase(entrada);
}

export async function excluirBaseAction(id: string) {
  await exigirAdmin();
  return gateway.excluirBase(id);
}

export async function salvarServicoAction(entrada: {
  id: string;
  nome: string;
  tipo: string;
}) {
  await exigirAdmin();
  return salvarServico.salvarServico(entrada);
}

export async function excluirServicoAction(id: string) {
  await exigirAdmin();
  return gateway.excluirServico(id);
}

export async function salvarAdicionalAction(entrada: {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
}) {
  await exigirAdmin();
  return salvarAdicional.salvarAdicional(entrada);
}

export async function excluirAdicionalAction(id: string) {
  await exigirAdmin();
  return gateway.excluirAdicional(id);
}

export async function salvarPlanoAction(entrada: Parameters<
  ReturnType<typeof criarSalvarPlano>["salvarPlano"]
>[0]) {
  await exigirAdmin();
  return salvarPlano.salvarPlano(entrada);
}

export async function excluirPlanoAction(id: string) {
  await exigirAdmin();
  return gateway.excluirPlano(id);
}

export async function salvarTabelaAction(entrada: Parameters<
  ReturnType<typeof criarSalvarTabela>["salvarTabela"]
>[0]) {
  await exigirAdmin();
  return salvarTabela.salvarTabela(entrada);
}

export async function excluirTabelaAction(id: string) {
  await exigirAdmin();
  return gateway.excluirTabela(id);
}

export async function listarUsuarios() {
  await exigirAdmin();
  return gateway.listarUsuarios();
}

export async function salvarUsuarioAction(entrada: {
  email: string;
  nome: string;
  whatsapp: string;
  base_id: string;
  perfil: "admin" | "vendedor";
  senha?: string;
}) {
  await exigirAdmin();
  return salvarUsuario.salvarUsuario(entrada);
}

export async function excluirUsuarioAction(id: string) {
  await exigirAdmin();
  return gateway.excluirUsuario(id);
}
