import type {
  Adicional, Base, Categoria, DadosReferencia, ListasDeVeiculos,
  Plano, Regional, Servico, Tabela,
} from "../domain/entidades";
import type { CatalogoGateway } from "../use-cases/contratos";
import type { PerfilComBase } from "@/features/usuarios";

export function criarCatalogoMemory(dadosIniciais?: Partial<DadosReferencia>): CatalogoGateway {
  const regionais: Regional[] = dadosIniciais?.regionais ?? [];
  const bases: Base[] = dadosIniciais?.bases ?? [];
  const categorias: Categoria[] = dadosIniciais?.categorias ?? [];
  const servicos: Servico[] = dadosIniciais?.servicos ?? [];
  const adicionais: Adicional[] = dadosIniciais?.adicionais ?? [];
  const planos: Plano[] = dadosIniciais?.planos ?? [];
  const tabelas: Tabela[] = dadosIniciais?.tabelas ?? [];
  const listasDeVeiculos: ListasDeVeiculos = dadosIniciais?.listas_de_veiculos ?? {};
  const usuarios: PerfilComBase[] = [];

  return {
    carregarDadosReferencia: () =>
      Promise.resolve({
        regionais: [...regionais],
        bases: [...bases],
        categorias: [...categorias],
        servicos: [...servicos],
        adicionais: [...adicionais],
        planos: [...planos],
        tabelas: [...tabelas],
        listas_de_veiculos: listasDeVeiculos,
      }),
    listarRegionais: () => Promise.resolve([...regionais]),
    salvarRegional: (entrada) => {
      const existente = regionais.find((r) => r.id === entrada.id);
      const ufsOrdenados = [...entrada.ufs].sort();
      if (existente) {
        Object.assign(existente, { nome: entrada.nome, ufs: ufsOrdenados });
      } else {
        regionais.push({ id: entrada.id, nome: entrada.nome, ufs: ufsOrdenados });
      }
      return Promise.resolve({ id: entrada.id, nome: entrada.nome, ufs: ufsOrdenados });
    },
    excluirRegional: (id) => {
      const idx = regionais.findIndex((r) => r.id === id);
      if (idx >= 0) regionais.splice(idx, 1);
      return Promise.resolve();
    },
    listarBases: () => Promise.resolve([...bases]),
    salvarBase: (entrada) => {
      const existente = bases.find((b) => b.id === entrada.id);
      if (existente) {
        Object.assign(existente, { nome: entrada.nome, publico: entrada.publico, regionais: [...entrada.regionais] });
      } else {
        bases.push({ id: entrada.id, nome: entrada.nome, publico: entrada.publico, regionais: [...entrada.regionais] });
      }
      return Promise.resolve({ id: entrada.id, nome: entrada.nome, publico: entrada.publico, regionais: [...entrada.regionais] });
    },
    excluirBase: (id) => {
      const idx = bases.findIndex((b) => b.id === id);
      if (idx >= 0) bases.splice(idx, 1);
      return Promise.resolve();
    },
    listarCategorias: () => Promise.resolve([...categorias]),
    listarServicos: () => Promise.resolve([...servicos]),
    salvarServico: (entrada) => {
      const existente = servicos.find((s) => s.id === entrada.id);
      if (existente) {
        Object.assign(existente, { nome: entrada.nome, tipo: entrada.tipo });
      } else {
        servicos.push({ id: entrada.id, nome: entrada.nome, tipo: entrada.tipo });
      }
      return Promise.resolve({ id: entrada.id, nome: entrada.nome, tipo: entrada.tipo });
    },
    excluirServico: (id) => {
      const idx = servicos.findIndex((s) => s.id === id);
      if (idx >= 0) servicos.splice(idx, 1);
      return Promise.resolve();
    },
    listarAdicionais: () => Promise.resolve([...adicionais]),
    salvarAdicional: (entrada) => {
      const existente = adicionais.find((a) => a.id === entrada.id);
      if (existente) {
        Object.assign(existente, { nome: entrada.nome, preco_centavos: entrada.preco_centavos, conflita_com: [...entrada.conflita_com] });
      } else {
        adicionais.push({ id: entrada.id, nome: entrada.nome, preco_centavos: entrada.preco_centavos, conflita_com: [...entrada.conflita_com] });
      }
      return Promise.resolve({ id: entrada.id, nome: entrada.nome, preco_centavos: entrada.preco_centavos, conflita_com: [...entrada.conflita_com] });
    },
    excluirAdicional: (id) => {
      const idx = adicionais.findIndex((a) => a.id === id);
      if (idx >= 0) adicionais.splice(idx, 1);
      return Promise.resolve();
    },
    listarPlanos: () => Promise.resolve([...planos]),
    salvarPlano: (entrada) => {
      const existente = planos.find((p) => p.id === entrada.id);
      if (existente) {
        Object.assign(existente, { ...entrada, regionais: [...entrada.regionais], composicao: { ...entrada.composicao } });
      } else {
        planos.push({ ...entrada, regionais: [...entrada.regionais], composicao: { ...entrada.composicao } });
      }
      return Promise.resolve({ ...entrada, regionais: [...entrada.regionais], composicao: { ...entrada.composicao } });
    },
    excluirPlano: (id) => {
      const idx = planos.findIndex((p) => p.id === id);
      if (idx >= 0) planos.splice(idx, 1);
      return Promise.resolve();
    },
    listarTabelas: () => Promise.resolve([...tabelas]),
    salvarTabela: (entrada) => {
      const existente = tabelas.find((t) => t.id === entrada.id);
      if (existente) {
        Object.assign(existente, { ...entrada, faixas: [...entrada.faixas] });
      } else {
        tabelas.push({ ...entrada, faixas: [...entrada.faixas] });
      }
      return Promise.resolve({ ...entrada, faixas: [...entrada.faixas] });
    },
    excluirTabela: (id) => {
      const idx = tabelas.findIndex((t) => t.id === id);
      if (idx >= 0) tabelas.splice(idx, 1);
      return Promise.resolve();
    },
    listarUsuarios: () => Promise.resolve([...usuarios]),
    salvarUsuario: (entrada) => {
      const existente = usuarios.find((u) => u.id === entrada.email);
      if (existente) {
        Object.assign(existente, { nome: entrada.nome, whatsapp: entrada.whatsapp, base_id: entrada.base_id, perfil: entrada.perfil });
      } else {
        usuarios.push({ id: entrada.email, nome: entrada.nome, whatsapp: entrada.whatsapp, base_id: entrada.base_id, perfil: entrada.perfil, base: { id: entrada.base_id, nome: "" } });
      }
      return Promise.resolve(usuarios.find((u) => u.id === entrada.email) as PerfilComBase);
    },
    excluirUsuario: (id) => {
      const idx = usuarios.findIndex((u) => u.id === id);
      if (idx >= 0) usuarios.splice(idx, 1);
      return Promise.resolve();
    },
  };
}
