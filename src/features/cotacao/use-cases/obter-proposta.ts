type PropostaPublica = {
  numero: number;
  emitido_em: string;
  valida_ate: string;
  status: string;
  motivo: string | null;
  teto_centavos: number | null;
  cobre_desde: number | null;
  retrato: Record<string, unknown>;
};

type PropostaGateway = {
  obterPropostaPorToken: (token: string) => Promise<PropostaPublica | null>;
};

export function criarObterProposta(gateway: PropostaGateway) {
  return {
    async obterProposta(token: string) {
      return gateway.obterPropostaPorToken(token);
    },
  };
}

export type { PropostaPublica };
