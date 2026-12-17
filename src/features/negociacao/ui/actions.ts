"use server";

import { redirect } from "next/navigation";

import { criarNegociacao as criarNegociacaoUC, moverNegociacao as moverNegociacaoUC } from "../server";

export async function criarNegociacaoAction(formData: FormData) {
  const clienteNome = String(formData.get("cliente_nome") ?? "");
  const clienteCelular = String(formData.get("cliente_celular") ?? "");
  const clienteEmail = String(formData.get("cliente_email") ?? "");
  const veiculoPlaca = String(formData.get("veiculo_placa") ?? "");
  const veiculoTipo = String(formData.get("veiculo_tipo") ?? "");
  const veiculoMarca = String(formData.get("veiculo_marca") ?? "");
  const veiculoModelo = String(formData.get("veiculo_modelo") ?? "");
  const veiculoAno = String(formData.get("veiculo_ano") ?? "");
  const veiculoFipe = String(formData.get("veiculo_fipe_centavos") ?? "0");
  const veiculoUf = String(formData.get("veiculo_uf") ?? "");
  const usuarioId = String(formData.get("usuario_id") ?? "");
  const baseId = String(formData.get("base_id") ?? "");

  await criarNegociacaoUC({
    cliente: { nome: clienteNome, celular: clienteCelular, email: clienteEmail },
    veiculo: {
      placa: veiculoPlaca,
      tipo: veiculoTipo as "carro" | "moto" | "caminhao",
      marca: veiculoMarca,
      modelo: veiculoModelo,
      ano_modelo: veiculoAno ? Number(veiculoAno) : null,
      valor_fipe_centavos: Number(veiculoFipe),
      uf: veiculoUf,
    },
    usuario_id: usuarioId,
    base_id: baseId,
  });

  redirect("/painel/negociacoes");
}

export async function moverNegociacaoAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const estagio = String(formData.get("estagio") ?? "");
  const usuarioId = String(formData.get("usuario_id") ?? "");

  await moverNegociacaoUC({ id, estagio, usuario_id: usuarioId });
  redirect("/painel/negociacoes");
}
