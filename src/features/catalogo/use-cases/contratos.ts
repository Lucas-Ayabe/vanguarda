import type {
  Adicional,
  Base,
  Categoria,
  ComposicaoRegional,
  DadosReferencia,
  Faixa,
  Plano,
  Regional,
  Servico,
  Tabela,
} from "../domain/entidades";
import type { PerfilComBase, PerfilInput } from "@/features/usuarios";

export interface TabelaEntrada extends Omit<Tabela, "faixas"> {
  faixas: Faixa[];
}

export interface PlanoEntrada extends Omit<Plano, "composicao"> {
  composicao: Record<string, ComposicaoRegional>;
}

export interface CatalogoGateway {
  carregarDadosReferencia(): Promise<DadosReferencia>;

  listarRegionais(): Promise<Regional[]>;
  salvarRegional(entrada: {
    id: string;
    nome: string;
    ufs: string[];
  }): Promise<Regional>;
  excluirRegional(id: string): Promise<void>;

  listarBases(): Promise<Base[]>;
  salvarBase(entrada: {
    id: string;
    nome: string;
    publico: Base["publico"];
    regionais: string[];
  }): Promise<Base>;
  excluirBase(id: string): Promise<void>;

  listarCategorias(): Promise<Categoria[]>;
  listarServicos(): Promise<Servico[]>;
  salvarServico(entrada: { id: string; nome: string; tipo: string }): Promise<Servico>;
  excluirServico(id: string): Promise<void>;

  listarAdicionais(): Promise<Adicional[]>;
  salvarAdicional(entrada: {
    id: string;
    nome: string;
    preco_centavos: number;
    conflita_com: string[];
  }): Promise<Adicional>;
  excluirAdicional(id: string): Promise<void>;

  listarPlanos(): Promise<Plano[]>;
  salvarPlano(entrada: PlanoEntrada): Promise<Plano>;
  excluirPlano(id: string): Promise<void>;

  listarTabelas(): Promise<Tabela[]>;
  salvarTabela(entrada: TabelaEntrada): Promise<Tabela>;
  excluirTabela(id: string): Promise<void>;

  listarUsuarios(): Promise<PerfilComBase[]>;
  salvarUsuario(entrada: PerfilInput & { senha?: string }): Promise<PerfilComBase>;
  excluirUsuario(id: string): Promise<void>;
}

export class ErroCatalogo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroCatalogo";
  }
}

export class ErroReferenciaInvalida extends ErroCatalogo {}
export class ErroDuplicado extends ErroCatalogo {}
export class ErroNaoEncontrado extends ErroCatalogo {}
