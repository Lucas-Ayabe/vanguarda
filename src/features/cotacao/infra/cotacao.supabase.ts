import "server-only";

import type { RetratoCotacao } from "../domain/retrato";
import type { CotacaoRepository } from "../use-cases/gerar-cotacao";
import { criarClienteSupabaseAdmin } from "@/shared/infra/supabase/admin";

export function criarCotacaoSupabase(): CotacaoRepository & {
  obterPropostaPorToken(token: string): Promise<{
    numero: number;
    emitido_em: string;
    valida_ate: string;
    status: string;
    motivo: string | null;
    teto_centavos: number | null;
    cobre_desde: number | null;
    retrato: Record<string, unknown>;
  } | null>;
} {
  const admin = criarClienteSupabaseAdmin();

  return {
    async salvar(retrato) {
      const { data, error } = await admin
        .from("cotacoes")
        .insert({
          negociacao_id: retrato.usuario_id, // temp: we need negociacao_id
          usuario_id: retrato.usuario_id,
          base_id: "", // will be filled from context
          regional_id: retrato.regional,
          tabela_id: retrato.tabela,
          status: retrato.status,
          motivo: retrato.motivo ?? null,
          teto_centavos: retrato.teto_centavos ?? null,
          cobre_desde: retrato.cobre_desde ?? null,
          retrato: retrato as Record<string, unknown>,
          valida_ate: retrato.valida_ate,
        })
        .select("numero")
        .single();

      if (error) throw new Error(error.message);
      return { ...retrato, numero: data.numero };
    },

    async obterPorNumero(numero) {
      const { data, error } = await admin
        .from("cotacoes")
        .select("retrato, numero")
        .eq("numero", numero)
        .single();
      if (error) return null;
      return { ...(data.retrato as RetratoCotacao), numero: data.numero };
    },

    async obterPropostaPorToken(token) {
      const { data, error } = await admin.rpc("obter_proposta", { p_token: token });
      if (error) return null;
      return data as {
        numero: number;
        emitido_em: string;
        valida_ate: string;
        status: string;
        motivo: string | null;
        teto_centavos: number | null;
        cobre_desde: number | null;
        retrato: Record<string, unknown>;
      } | null;
    },
  };
}
