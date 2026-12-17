export interface FipeMarca {
  codigo: string;
  nome: string;
}

export interface FipeModelo {
  codigo: string;
  nome: string;
}

export interface FipeAno {
  codigo: string;
  nome: string;
}

export interface FipeValor {
  Valor: string;
  Marca: string;
  Modelo: string;
  AnoModelo: string;
  Combustivel: string;
  CodigoFipe: string;
  MesReferencia: string;
  TipoVeiculo: number;
  SiglaCombustivel: string;
}

export interface FipeClient {
  listarMarcas(tipo: string): Promise<FipeMarca[]>;
  listarModelos(tipo: string, codigoMarca: string): Promise<FipeModelo[]>;
  listarAnos(tipo: string, codigoMarca: string, codigoModelo: string): Promise<FipeAno[]>;
  obterValor(tipo: string, codigoMarca: string, codigoModelo: string, codigoAno: string): Promise<FipeValor | null>;
}

function caminhoTipo(tipo: string): string {
  if (tipo === "moto") return "motos";
  if (tipo === "caminhao") return "caminhoes";
  return "carros";
}

export function criarFipeClient(fetchFn: typeof fetch = fetch): FipeClient {
  const base = "https://fipe.parallelum.com.br/api/v2";

  return {
    async listarMarcas(tipo) {
      const res = await fetchFn(`${base}/${caminhoTipo(tipo)}/marcas`);
      if (!res.ok) return [];
      return res.json();
    },

    async listarModelos(tipo, codigoMarca) {
      const res = await fetchFn(`${base}/${caminhoTipo(tipo)}/marcas/${codigoMarca}/modelos`);
      if (!res.ok) return [];
      const json = await res.json();
      return json.modelos ?? [];
    },

    async listarAnos(tipo, codigoMarca, codigoModelo) {
      const res = await fetchFn(`${base}/${caminhoTipo(tipo)}/marcas/${codigoMarca}/modelos/${codigoModelo}/anos`);
      if (!res.ok) return [];
      return res.json();
    },

    async obterValor(tipo, codigoMarca, codigoModelo, codigoAno) {
      const res = await fetchFn(`${base}/${caminhoTipo(tipo)}/marcas/${codigoMarca}/modelos/${codigoModelo}/anos/${codigoAno}`);
      if (!res.ok) return null;
      return res.json();
    },
  };
}
