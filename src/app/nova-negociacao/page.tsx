"use client";

import { useState } from "react";
import { redirect } from "next/navigation";

import { obterSessao } from "@/features/usuarios/server";
import { criarNegociacaoAction } from "@/features/negociacao/ui/actions";
import { criarFipeClient } from "@/features/negociacao/infra/fipe.http";

function converterFipeParaCentavos(valorTexto: string): number {
  const limpo = valorTexto.replace(/\D/g, "");
  if (limpo.length === 0) return 0;
  if (limpo.length <= 2) return Math.floor(Number(limpo) * 100);
  const integerPart = limpo.slice(0, -2);
  const decimalPart = limpo.slice(-2);
  return Math.floor(Number(`${integerPart}.${decimalPart}`) * 100);
}

export default async function PaginaNovaNegociacao() {
  const sessao = await obterSessao();
  if (!sessao) {
    redirect("/login");
  }

  const fipe = criarFipeClient();

  let marcas: Array<{ codigo: string; nome: string }> = [];
  let marcaIsEmpty = true;
  try {
    marcas = await fipe.listarMarcas("carros");
    marcaIsEmpty = marcas.length === 0;
  } catch {
    marcas = [];
  }

  const [fipeValue, setFipeValue] = useState<string>("15000,00");

  const fipeCentavos = converterFipeParaCentavos(fipeValue);

  return (
    <main className="pagina-nova-negociacao">
      <section className="cartao">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Nova Negociação</h1>
        <form action={criarNegociacaoAction} className="formulario">
          <input type="hidden" name="usuario_id" value={sessao.perfil.id} />
          <input type="hidden" name="base_id" value={sessao.perfil.base_id} />

          <div className="grade">
            <label className="campo">
              <span>Valor FIPE (R$)</span>
              <input
                value={fipeValue}
                onChange={(e) => setFipeValue(e.target.value)}
                required
              />
            </label>
            <label className="campo">
              <span>Celular</span>
              <input name="cliente_celular" required />
            </label>
            <label className="campo">
              <span>E-mail</span>
              <input name="cliente_email" type="email" required />
            </label>
          </div>

          <div className="grade">
            <label className="campo">
              <span>Placa</span>
              <input name="veiculo_placa" required />
            </label>
            <label className="campo">
              <span>Tipo</span>
              <select name="veiculo_tipo" required>
                <option value="carro">Carro</option>
                <option value="moto">Moto</option>
                <option value="caminhao">Caminhão</option>
              </select>
            </label>
            <label className="campo">
              <span>Marca</span>
              {marcaIsEmpty ? (
                <input name="veiculo_marca" type="text" required />
              ) : (
                <select name="veiculo_marca" required>
                  {marcas.map((m) => (
                    <option key={m.codigo} value={m.nome}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              )}
            </label>
          </div>

          <div className="grade">
            <label className="campo">
              <span>Modelo</span>
              <input name="veiculo_modelo" required />
            </label>
            <label className="campo">
              <span>Ano (opcional)</span>
              <input name="veiculo_ano" type="number" />
            </label>
            <label className="campo">
              <span>Valor FIPE (centavos)</span>
              <input
                name="veiculo_fipe_centavos"
                type="number"
                required
                value={fipeCentavos}
              />
            </label>
            <label className="campo">
              <span>UF</span>
              <input name="veiculo_uf" maxLength={2} required />
            </label>
          </div>

          <button type="submit">Criar negociação</button>
        </form>
      </section>
    </main>
  );
}