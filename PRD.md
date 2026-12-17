# SPEC / PRD — Sistema de Negociação e Cotação de Proteção Veicular

> **Fontes:** `playbook.md` (regras) e `dados.json` (dados e casos) prevalecem sobre este documento. Cenários de teste em `TESTS.md`.

## 1. Visão Geral e Objetivo

Construir uma aplicação web completa para operação comercial de uma associação/seguradora de proteção veicular (marca fictícia definida na interface, ex.: **Vanguardia Proteção Veicular**), permitindo:

1. Cadastrar clientes e veículos (via consulta à API pública FIPE ou digitação manual equivalente).
2. Cotar planos disponíveis lado a lado com cálculo determinístico exato ao centavo segundo as regras `R1` a `R26`.
3. Ajustar a oferta (plano escolhido, adicionais por plano, cupom de desconto, adesão combinada por plano) com recálculo imediato pelo motor.
4. Gerar cotação numerada sequencialmente e gravada como **retrato imutável** (inclusive para veículos fora da tabela, registrando o motivo).
5. Disponibilizar **proposta pública por link sem login**, responsiva (mobile-first), com identidade visual de documento comercial da seguradora.
6. Gerenciar negociações em um **funil comercial** por etapas e consultar o histórico de cotações.
7. Administrar cadastros e tabelas de preço em área de **Configuração protegida por autenticação e perfil administrador**.

---

## 2. Arquitetura e Organização de Pastas

**Stack (a da vaga, fixa):** Next.js, TypeScript e Supabase. Testes com Vitest; publicação na Vercel ou similar.

Organização por funcionalidade (package-by-feature). Casos de uso ficam em `use-cases/`; infraestrutura, em `infra/` da própria feature.

```text
src/
├── app/                         # só rotas, layouts e composição; sem regra de negócio
├── features/
│   ├── catalogo/                # regionais, bases, serviços, adicionais, planos, tabelas, listas
│   │   ├── domain/              # tipos, factories, validações
│   │   ├── use-cases/           # ex.: salvar-tabela.ts, carregar-referencias.ts
│   │   ├── infra/               # catalogo.supabase.ts
│   │   ├── ui/                  # componentes e actions.ts (Server Actions)
│   │   ├── index.ts
│   │   └── server.ts
│   ├── cotacao/
│   │   ├── domain/              # cotar.ts, normalizar.ts, erros, retrato (sem I/O)
│   │   ├── use-cases/           # simular.ts, gerar-cotacao.ts, obter-proposta.ts
│   │   ├── infra/               # cotacao.supabase.ts, cotacao.memory.ts (fake)
│   │   ├── ui/
│   │   ├── index.ts
│   │   └── server.ts
│   ├── negociacao/              # cliente, veículo, funil; mesmo formato
│   │   └── infra/               # negociacao.supabase.ts, fipe.http.ts
│   └── usuarios/                # perfis, login, papéis; mesmo formato
└── shared/
    ├── domain/                  # dinheiro, datas
    ├── infra/                   # clientes Supabase, variáveis de ambiente
    └── ui/                      # componentes genéricos
supabase/migrations/             # schema e RLS
scripts/seed.ts                  # carga do dados.json
tests/                           # integração, segurança e conferência entre features
```

Crie só as pastas que a feature usar. Testes unitários ficam ao lado do arquivo (`cotar.test.ts`).

**Regras de dependência**

- `domain/` não importa Next.js, Supabase, `infra/` nem `ui/`.
- `use-cases/` usa o domínio e recebe a infraestrutura por parâmetro. A interface fica junto do caso de uso, e só existe quando há um fake ou uma integração externa.
- `infra/` implementa essas interfaces. A montagem (caso de uso + implementação) é feita em `server.ts`.
- Entre features, importar apenas de `index.ts` (tipos e funções puras) ou `server.ts` (somente servidor).
- `cotacao` depende de `catalogo`; `negociacao` depende de `cotacao`. Nunca o contrário: telas e ações que juntam dados de `usuarios`, `negociacao` e `cotacao` (como montar o retrato com cliente e vendedor) são compostas em `app/` ou `negociacao` e passadas por parâmetro tipado para `gerarCotacao`.
- `shared/` não importa de `features/`.

---

## 3. Dados Iniciais (`dados.json`) e Modelo de Persistência

O sistema deve nascer com o retrato completo de `dados.json` carregado no PostgreSQL (Supabase) via script idempotente (`npm run db:seed`), permitindo cotar imediatamente após o deploy.

### 3.1 Inventário Obrigatório do Seed

| Coleção / Recurso | Quantidade Exata | Regras de Migração e Persistência |
|---|---|---|
| `regionais` | 5 | Persistir `id`, `nome` e array/tabela de `ufs` em maiúsculas. |
| `bases` | 8 | Persistir `id`, `nome`, `publico` (`interno` ou `externo` — metadado apenas de exibição) e `regionais` habilitadas. |
| `categorias` | 6 | Persistir `id`, `nome`, `tipo_veiculo` (`carro`, `moto`, `caminhao`) e `desempate` (inteiro). |
| `servicos` | 26 | Catálogo global de serviços (`id`, `nome`, `tipo`). |
| `adicionais` | 5 | Catálogo de adicionais (`id`, `nome`, `preco_centavos`, `conflita_com`). |
| `planos` | 3 | `Essencial`, `Principal`, `Motocicleta` com `ordem`, `regionais` atendidas e `composicao` por regional (lista ordenada de serviços com `detalhe` opcional + lista de adicionais oferecidos com `preco_centavos` próprio da composição). |
| `tabelas` | 6 | 5 vigentes desde `2026-09-30` (`vigente_ate: null`) + 1 histórica do Sudeste (`2026-09-18` a `2026-09-29`). Cada tabela possui `adesao_padrao_centavos` e `lista_de_veiculos` vinculada. O `teto_centavos` do `dados.json` é apenas conferência do seed: o teto é sempre derivado das faixas (seção 3.2) e nunca lido de campo gravado. |
| `faixas` | 298 | Distribuídas nas tabelas/categorias (`fipe_de_centavos`, `fipe_ate_centavos`, `adesao_centavos` nullable, `participacao`, `cobra_rastreador`, `mensalidades` por plano). |
| `listas_de_veiculos` | 6 listas (~16.000 modelos) | **Manter as 6 listas separadas** (a lista antiga do Sudeste difere da vigente; não deduplicar por regional). Pré-computar e indexar `marca_normalizada` e `modelo_normalizado` (regra `R7`) na ingestão. |
| Usuários de teste | 2 perfis | Criar no Supabase Auth + tabela de perfis: `admin@liga.test` (`admin`) e `vendedor@liga.test` (`vendedor`), cada um com nome, WhatsApp e base. Senhas vêm de variável de ambiente no seed e são enviadas na entrega; nunca no código, no README ou na tela de login. |

### 3.2 Invariantes dos Dados

Valem para quaisquer dados, inclusive após edições na Configuração. Os códigos `R1` a `R26` são os números das regras na seção 7 do `playbook.md`, detalhadas na seção 5 deste documento.

- **Preço do adicional** (regra `R19`, adicionais oferecidos): vem da composição do plano na regional, mesmo que o catálogo geral tenha outro valor.
- **Composição do plano** (regra `R18`, serviços por regional): serviços e adicionais são definidos por plano **e por regional**; não presumir que são iguais entre regionais ou planos.
- **Teto de valor FIPE** (regra `R11`, limite da categoria): é sempre derivado, o maior `fipe_ate_centavos` das faixas da categoria na tabela, calculado na hora da cotação. Nunca persistir nem ler um teto gravado: editar faixas muda o teto automaticamente. O `teto_centavos` presente no `dados.json` serve só para conferir o seed (no seed ele é igual ao maior `fipe_ate_centavos` de cada categoria).
- **Categoria sem faixas** (regra `R10`, faixa de preço): não tem teto e resulta em `fora_da_tabela` com motivo `sem_faixa`.

> **Exemplos no `dados.json` versão 2026-12-14** (ilustram as invariantes; não são regras e não vão para o código): o Essencial lista 19 serviços no Sudeste e 21 nas demais regionais; `van` e `caminhao` não têm faixas.

---

## 4. Contrato Exato do Motor de Cotação

O motor deve exportar a função pura `cotar(entrada: CotacaoInput, contexto: DadosReferencia): CotacaoOutput` obedecendo exatamente aos schemas abaixo (validados ao centavo contra `casos_de_conferencia[].esperado`).

### 4.0 Contexto de referência (`DadosReferencia`)

O contexto espelha exatamente a forma do `dados.json` (mesmos nomes de campo, inclusive nos objetos aninhados), venha ele do arquivo, do banco ou de uma fixture mutada nos testes. Quem carrega do banco monta este objeto; o motor nunca consulta banco nem arquivo.

```typescript
export interface DadosReferencia {
  regionais: Array<{ id: string; nome: string; ufs: string[] }>;
  bases: Array<{ id: string; nome: string; publico: 'interno' | 'externo'; regionais: string[] }>;
  categorias: Array<{ id: string; nome: string; tipo_veiculo: TipoVeiculo; desempate: number }>;
  servicos: Array<{ id: string; nome: string; tipo: string }>;
  adicionais: Array<{ id: string; nome: string; preco_centavos: number; conflita_com: string[] }>;
  planos: Array<{
    id: string;
    nome: string;
    descricao: string;
    tipo_veiculo: TipoVeiculo;
    ordem: number;
    regionais: string[];
    composicao: Record<string, {
      servicos: Array<{ servico: string; detalhe?: string }>;
      adicionais: Array<{ adicional: string; preco_centavos: number }>;
    }>;
  }>;
  tabelas: Array<{
    id: string;
    regional: string;
    nome: string;
    vigente_de: string; // AAAA-MM-DD
    vigente_ate: string | null;
    adesao_padrao_centavos: number;
    lista_de_veiculos: string; // id da lista em listas_de_veiculos
    faixas: Array<{
      categoria: string;
      fipe_de_centavos: number;
      fipe_ate_centavos: number;
      adesao_centavos: number | null;
      participacao:
        | { tipo: 'fixa'; centavos: number }
        | { tipo: 'percentual'; bps: number };
      cobra_rastreador: boolean;
      mensalidades: Record<string, number>; // plano_id -> mensalidade; plano ausente = não ofertado
    }>;
  }>;
  listas_de_veiculos: Record<string, Record<string, Array<{
    marca: string;
    ano_minimo: number | null;
    familias: string[];
    versoes: string[];
  }>>>; // lista_id -> categoria_id -> marcas
}
```

Notas: a participação fixa de entrada usa o campo `centavos` (o `valor_centavos` é só da saída, seção 4.2). Na composição, os itens usam os campos `servico` e `adicional`, não `id`. Plano sem mensalidade na faixa simplesmente não aparece em `mensalidades`. O `teto_centavos` do `dados.json` não faz parte do contexto: o teto é derivado das faixas (seção 3.2).

### 4.1 Tipos de Entrada

```typescript
export type TipoVeiculo = 'carro' | 'moto' | 'caminhao';
export type CupomPercentual = 5 | 10 | 15;

export interface CotacaoInput {
  data: string; // formato AAAA-MM-DD
  base: string; // id da base
  uf?: string | null; // sigla do estado (case-insensitive)
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number; // inteiro >= 0
  plano?: string | null; // id do plano selecionado (opcional)
  adicionais?: Record<string, string[]>; // mapa plano_id -> lista de adicional_ids marcados
  adesoes?: Record<string, number>; // mapa plano_id -> adesao_centavos combinada (>= 0)
  cupom_pct?: number | null; // permitido apenas 5, 10, 15, null ou undefined
}
```

### 4.2 Tipos de Saída

```typescript
export type CodigoErro =
  | 'uf_sem_regional'
  | 'uf_obrigatoria'
  | 'regional_fora_da_base'
  | 'base_inexistente'
  | 'sem_tabela_vigente'
  | 'sem_plano_na_faixa'
  | 'plano_indisponivel'
  | 'adicionais_conflitantes'
  | 'entrada_invalida';

export type MotivoForaDaTabela =
  | 'nao_coberto'
  | 'ano_nao_coberto'
  | 'sem_faixa'
  | 'acima_do_teto';

export interface ParticipacaoOutput {
  tipo: 'fixa' | 'percentual';
  bps: number | null; // null quando tipo === 'fixa'
  valor_centavos: number;
}

export interface PlanoCotadoOutput {
  plano: string; // id do plano
  selecionado: boolean;
  qtd_servicos: number; // quantidade de serviços na composição regional
  adicionais_marcados: string[]; // convenção do projeto: ordem alfabética
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
}

export interface CotacaoOkOutput {
  status: 'ok';
  regional: string;
  tabela: string;
  categoria: string;
  faixa: [number, number]; // [fipe_de_centavos, fipe_ate_centavos]
  participacao: ParticipacaoOutput;
  cobra_rastreador: boolean;
  adesao_final_centavos: number; // do plano selecionado; se nenhum selecionado, adesão de tabela (R23)
  planos: PlanoCotadoOutput[];
  valida_ate: string; // data + 7 dias (AAAA-MM-DD)
}

export interface CotacaoForaDaTabelaOutput {
  status: 'fora_da_tabela';
  regional: string;
  tabela: string;
  categoria: string | null; // null quando motivo === 'nao_coberto'
  motivo: MotivoForaDaTabela;
  teto_centavos: number | null; // preenchido apenas quando motivo === 'acima_do_teto'
  cobre_desde: number | null; // preenchido com ano_minimo apenas quando motivo === 'ano_nao_coberto'
}

export interface CotacaoErroOutput {
  status: 'erro';
  erro: CodigoErro;
  mensagem: string;
}

export type CotacaoOutput =
  | CotacaoOkOutput
  | CotacaoForaDaTabelaOutput
  | CotacaoErroOutput;
```

### 4.3 Contrato de Entrada para Geração de Retrato (`gerarCotacao`)

Para manter a dependência unidirecional (`negociacao` $\rightarrow$ `cotacao` $\rightarrow$ `catalogo`), o caso de uso `gerarCotacao` recebe os dados cadastrais do cliente e do vendedor diretamente no seu contrato de entrada (`GerarCotacaoInput`), congelando-os no retrato sem consultar outras features:

```typescript
export interface DadosClienteRetrato {
  nome: string;
  celular: string;
  email: string;
}

export interface DadosVendedorRetrato {
  usuario_id: string;
  nome: string;
  whatsapp: string;
}

export interface GerarCotacaoInput {
  negociacao_id: string;
  entrada: CotacaoInput;
  cliente: DadosClienteRetrato;
  vendedor: DadosVendedorRetrato;
}
```

---

## 5. Regras de Negócio (`R1` a `R26`) e Precedência de Avaliação

Quando múltiplas falhas puderem ocorrer simultaneamente, o motor deve avaliar rigorosamente na ordem de passos abaixo:

### Passo 1 — Validação Preliminar de Entrada e Base (`R3`, `R22`, `R23`)
- **Cupom inválido (`R22`):** Se `cupom_pct` estiver definido (não `null`/`undefined`) e não pertencer ao conjunto `{5, 10, 15}` $\rightarrow$ retornar erro `entrada_invalida`.
- **Adesão negativa ou não inteira (`R23`):** Se qualquer valor em `adesoes` for menor que `0` ou não inteiro (`!Number.isInteger(valor)`) $\rightarrow$ retornar erro `entrada_invalida`.
- **Base (`R3`):** Buscar `entrada.base` em `bases`. Se não existir $\rightarrow$ retornar erro `base_inexistente`.

### Passo 2 — Resolução de Regional (`R1`, `R2`, `R3`)
- **Com `uf` informada (`R1`):** Normalizar `uf.trim().toUpperCase()`. Encontrar a regional cujo `ufs` contém a UF. Se nenhuma regional contiver a UF $\rightarrow$ retornar erro `uf_sem_regional`.
- **Sem `uf` informada (`R2`):** Se `uf` for vazio/`null`/`undefined`, verificar `base.regionais`. Se `base.regionais.length === 1`, assumir essa única regional. Caso contrário (`length !== 1`) $\rightarrow$ retornar erro `uf_obrigatoria`.
- **Habilitação da base (`R3`):** Verificar se a regional resolvida está em `base.regionais`. Se não estiver $\rightarrow$ retornar erro `regional_fora_da_base`.

### Passo 3 — Tabela de Preços Vigente (`R4`)
- Filtrar `tabelas` da regional resolvida onde `vigente_de <= entrada.data` e (`vigente_ate === null` ou `entrada.data <= vigente_ate`), com pontas inclusas.
- Se houver mais de uma tabela vigente, escolher a de `vigente_de` mais recente.
- Se nenhuma tabela atender $\rightarrow$ retornar erro `sem_tabela_vigente`.

### Passo 4 — Categoria e Ano Mínimo do Veículo (`R5`, `R6`, `R7`, `R8`, `R9`)
- **Caminhão (`R5`):** Se `entrada.tipo === 'caminhao'`, a categoria é `'caminhao'` diretamente, sem consultar `listas_de_veiculos`. Seguir para o Passo 5.
- **Categorias candidatas (`R5`):**
  - `carro` $\rightarrow$ categorias com `id` em `['carro', 'importado', 'caminhonete_especial', 'van']`.
  - `moto` $\rightarrow$ categoria `['moto']`.
- **Lista vinculada (`R6`):** Consultar exclusivamente a lista referenciada por `tabela.lista_de_veiculos`.
- **Normalização (`R7`):** Aplicar `normalizeVehicleText` (remover acentos, uppercase, manter apenas `[A-Z0-9]`) em `marca` e `modelo` da entrada e dos registros da lista.
- **Correspondência e desempate (`R8`):**
  - Procurar apenas na marca correspondente dentro das categorias candidatas.
  - **Prioridade 1 (Versão exata):** Se o modelo normalizado for idêntico a alguma entrada em `versoes` normalizadas, essa correspondência vence qualquer família.
  - **Prioridade 2 (Prefixo de família):** Caso não haja versão exata, buscar entradas em `familias` normalizadas pelas quais o modelo normalizado começa (`modeloNorm.startsWith(familiaNorm)`), vencendo a família de **maior comprimento** (`familiaNorm.length`).
  - **Desempate entre categorias:** Se o mesmo critério (versão exata ou família de mesmo comprimento máximo) empatar entre duas ou mais categorias candidatas, vence a categoria com **menor valor numérico inteiro** no campo `categorias[].desempate` (ex.: `1` vence `2`).
  - Se nenhuma correspondência for encontrada (inclusive marca ausente) $\rightarrow$ retornar `fora_da_tabela` com `categoria: null`, `motivo: 'nao_coberto'`, `teto_centavos: null`, `cobre_desde: null`.
- **Ano mínimo (`R9`):** Se o registro da marca na categoria vencedora definir `ano_minimo` (não nulo) e `entrada.ano_modelo` estiver informado (não nulo) com `entrada.ano_modelo < ano_minimo` $\rightarrow$ retornar `fora_da_tabela` com `categoria`, `motivo: 'ano_nao_coberto'`, `teto_centavos: null`, `cobre_desde: ano_minimo`. Se `ano_modelo` não for informado, ignorar esta checagem.

### Passo 5 — Faixa de Preço e Teto (`R10`, `R11`)
- **Categoria sem faixas** (regra `R10`, faixa de preço): Filtrar as faixas da `tabela` para a `categoria` resolvida. Se não existir nenhuma faixa para essa categoria (ex.: `van` e `caminhao`) $\rightarrow$ retornar `fora_da_tabela` com `categoria`, `motivo: 'sem_faixa'`, `teto_centavos: null`, `cobre_desde: null`. *(Esta verificação deve ocorrer obrigatoriamente antes de consultar `teto_centavos`).*
- **Acima do teto (`R11`):** `teto` = maior `fipe_ate_centavos` entre as faixas da categoria. Se `entrada.valor_fipe_centavos > teto` $\rightarrow$ retornar `fora_da_tabela` com `categoria`, `motivo: 'acima_do_teto'`, `teto_centavos: teto`, `cobre_desde: null`. Nunca cotar pelo teto.
- **Enquadramento na faixa (`R10`):** Encontrar a faixa da categoria onde `fipe_de_centavos <= entrada.valor_fipe_centavos <= fipe_ate_centavos` (pontas inclusas). Se o valor estiver abaixo ou igual ao teto, mas não cair em nenhuma faixa (buraco entre faixas, possível após edição na Configuração), retornar `fora_da_tabela` com `categoria`, `motivo: 'sem_faixa'`, `teto_centavos: null`, `cobre_desde: null`. Nunca lançar exceção nem cotar pela faixa mais próxima.

### Passo 6 — Planos Ofertados e Seleção (`R12`, `R13`)
- Filtrar os `planos` que:
  1. Possuem mensalidade definida para o seu `id` em `faixa.mensalidades` (não nula), **E**
  2. Contêm a `regional` resolvida em `plano.regionais`.
- Ordenar os planos ofertados por `plano.ordem` crescente.
- Se nenhum plano restar (`planos.length === 0`) $\rightarrow$ retornar erro `sem_plano_na_faixa`.
- Se `entrada.plano` estiver informado (não nulo/vazio) e não corresponder a nenhum dos planos ofertados $\rightarrow$ retornar erro `plano_indisponivel`.

### Passo 7 — Adesão de Tabela, Participação e Rastreador (`R14`, `R15`, `R16`, `R17`)
- **Adesão de tabela (`R14`):** `faixa.adesao_centavos ?? tabela.adesao_padrao_centavos`.
- **Participação (`R15`, `R17`):**
  - Se `faixa.participacao.tipo === 'fixa'`: `{ tipo: 'fixa', bps: null, valor_centavos: faixa.participacao.centavos }`.
  - Se `faixa.participacao.tipo === 'percentual'`: `{ tipo: 'percentual', bps: faixa.participacao.bps, valor_centavos: Math.floor((entrada.valor_fipe_centavos * faixa.participacao.bps + 5000) / 10000) }`.
- **Rastreador (`R16`):** `cobra_rastreador = Boolean(faixa.cobra_rastreador)`.

### Passo 8 — Serviços, Adicionais, Desconto e Valores Combinados (`R18` a `R25`)
Para cada plano ofertado:
- **Serviços (`R18`):** Obter `composicao = plano.composicao[regional]`. `qtd_servicos = composicao.servicos.length`.
- **Adicionais válidos (`R19`):** Os adicionais disponíveis para o plano são `composicao.adicionais` (lista de `{ adicional, preco_centavos }`, com o preço da composição). Os ids recebidos em `entrada.adicionais?.[plano.id] ?? []` que **não** existem em `composicao.adicionais` são silenciosamente ignorados (e deduplicados).
- **Conflito de adicionais (`R21`):** Para cada adicional válido marcado no plano, verificar no catálogo de `adicionais` se algum item de `adicional.conflita_com` também está entre os marcados válidos do mesmo plano. Se houver conflito $\rightarrow$ retornar erro `adicionais_conflitantes`.
- **Soma de adicionais (`R20`):** `adicionais_centavos` é a soma de `preco_centavos` (definido na composição regional) dos adicionais válidos marcados. `adicionais_marcados` é o array de IDs válidos marcados, **ordenado alfabeticamente**.
- **Mensalidade e Cupom (`R17`, `R22`, `R24`):**
  - `mensalidade_original_centavos = faixa.mensalidades[plano.id]`.
  - `subtotal = mensalidade_original_centavos + adicionais_centavos`.
  - Se `entrada.cupom_pct` informado (`5`, `10` ou `15`):
    `mensalidade_final_centavos = Math.floor((subtotal * (100 - entrada.cupom_pct) + 50) / 100)`.
  - Senão: `mensalidade_final_centavos = subtotal`.
- **Adesão combinada (`R23`):**
  - `adesao_original_centavos = adesao_tabela`.
  - `adesao_final_centavos = entrada.adesoes?.[plano.id] ?? adesao_tabela`.
- **Seleção e adesão raiz (`R23`):**
  - `selecionado = (entrada.plano === plano.id)`.
  - Na raiz de `CotacaoOkOutput`, `adesao_final_centavos` recebe `adesao_final_centavos` do plano com `selecionado === true`, ou `adesao_tabela` se nenhum plano estiver selecionado.
- **Validade (`R25`):** `valida_ate` = `entrada.data` + 7 dias corridos no formato `AAAA-MM-DD`.

### Passo 9 — Retrato Imutável na Geração (`R26`)
- Ao gerar uma cotação, persistir um registro imutável com: número sequencial único, data/hora de emissão, usuário autor, regional, tabela, faixa, categoria, dados do veículo e valor FIPE, adesão (original e final), participação, rastreador, validade (`valida_ate`), **cliente (nome, celular, e-mail), vendedor (nome e WhatsApp)** e, para cada plano ofertado, nome, lista textual ordenada de serviços (com detalhe), adicionais (nome, preço, marcado), mensalidade original, cupom, mensalidade final, adesão original e final e flag `selecionado`.
- Se o resultado for `fora_da_tabela`, gravar igualmente o retrato sem planos contendo o motivo e limites (`teto_centavos` ou `cobre_desde`).

---

A `base` da entrada é a do perfil do usuário autenticado. A `data` é o dia da cotação (fuso de São Paulo).

## 6. Requisitos Funcionais e de Interface

| ID | Requisito | Detalhamento |
|---|---|---|
| **RF01** | Autenticação, Logout e Perfis | Login e logout via Supabase Auth com perfis `vendedor` e `admin`. Sem botões de preenchimento de credenciais. Cada usuário tem nome, WhatsApp e base. Ao sair (logout), a sessão é encerrada e o usuário é redirecionado ao login. |
| **RF02** | Dashboard (Início) | Resumo operacional do dia: negociações abertas, propostas enviadas e vendas fechadas, com atalho direto para Nova Negociação. |
| **RF03** | Consulta FIPE + Manual | Integração server-side com `https://fipe.parallelum.com.br/api/v2` para carregar marcas, modelos, anos e valor FIPE, com alternância imediata e sem bloqueio para digitação manual caso a API falhe ou atinja rate limit. |
| **RF04** | Cotador Lado a Lado | Exibição comparativa dos planos ofertados com mensalidade original/final, adesão original/final, participação, rastreador, serviços com detalhes e controles para plano escolhido, adicionais por plano, cupom (`Nenhum`, `5%`, `10%`, `15%`) e adesão combinada. Todo ajuste recalcula via motor no servidor. |
| **RF05** | Tratamento Explícito de Desfechos | Exibir alertas claros e orientativos para `fora_da_tabela` (mostrando motivo, teto ou ano mínimo) e para qualquer `CodigoErro`. |
| **RF06** | Emissão de Cotação e Proposta Pública | Gerar cotação numerada com link público `/proposta/[id_nao_sequencial]`, **sem login**, renderizada só do retrato. Mostra número, cliente, veículo, valor FIPE, UF, planos com mensalidade e serviços, plano escolhido, adesão, participação, validade e contato do vendedor (nome e WhatsApp). Visual de documento, marca da seguradora, mobile-first e envio por WhatsApp. Após a validade, continua visível com aviso de expirada. |
| **RF07** | Funil de Negociações | Visualização por etapas (`Novo lead`, `Cotação`, `Em negociação`, `Venda`, `Perdida`) com movimentação entre etapas e acesso às cotações vinculadas. |
| **RF08** | Histórico de Cotações | Listagem de todas as cotações emitidas (incluindo `fora_da_tabela`) com link para a proposta pública e visualização do retrato imutável. |
| **RF09** | Configuração Administrativa | Exclusiva do `admin` (servidor e RLS): criar/editar Regionais e UFs, Bases e regionais, Serviços, Adicionais (preço e `conflita_com`), Planos (regionais e composição regional), Tabelas de Preço (vigência, adesão padrão e faixas; o teto é calculado) e **Usuários** (nome, e-mail, WhatsApp, perfil e base). Não permitir duas tabelas da mesma regional com o mesmo `vigente_de`. |
| **RF10** | Nova Negociação | Cadastrar cliente (nome, celular, e-mail) e veículo (placa, tipo, marca, modelo, ano, valor FIPE e UF de circulação). A negociação entra no funil em `Novo lead` e passa a `Cotação` ao gerar a primeira cotação. |

---

## 7. Plano de Execução

**Como executar cada task**

- Ferramenta: Kilo CLI, somente com modelos gratuitos (`kilo-auto/free` ou marcados como "(free)").
- Trabalhe em passos pequenos, um por vez, implementando a funcionalidade e os testes especificados da task e rodando o Vitest a cada passo; abra uma sessão nova por task.
- Faça uma task por vez, na ordem, e somente a que foi pedida.
- Antes de codar, leia o `AGENTS.md`, a task e as seções que ela cita.
- A task só termina quando o "Pronto quando" for atendido e testes, tipos, lint e build passarem.
- Se algo depender de uma ação manual (conta, chave, variável de ambiente), peça e não simule.
- Ao terminar, faça o commit, informe o que ficou pendente e pare.

### Task 1 — Setup
**Passos**
1. Criar o projeto Next.js com TypeScript strict e lint.
2. Configurar o Vitest e o script `npm run test`.
3. Configurar os clientes Supabase em `shared/infra` e o `.env.example`, com `.env` fora do Git.
4. Criar a estrutura da seção 2, só com as pastas em uso.
5. Iniciar o `README.md` com os comandos.
6. Fazer um único deploy do projeto base para validar a publicação; não voltar ao deploy até a Task 4c.

**Pronto quando:** o projeto roda localmente, o deploy abre em aba anônima e não há segredo no repositório.
**Não fazer:** entidades, banco ou telas de negócio.

### Task 2 — Tipos, banco, acesso e testes de base
**Passos**
1. Criar tipos e factories simples de todas as entidades, na `domain/` de cada feature, seguindo as seções 3 e 4.
2. Criar as migrations: tabelas, numeração sequencial de cotação e RLS.
3. Criar `npm run db:seed`, idempotente, com 100% do `dados.json` e a normalização da regra `R7`.
4. Criar login, logout, perfis (com nome, WhatsApp e base) e os dois usuários de teste (RF01).
5. Escrever e executar os testes automatizados correspondentes aos IDs `UC-018`, `INT-001`, `SEC-001`, `SEC-004`, `SEC-007`, `SEC-008` e `SEC-009`.

**Pronto quando:** rodar o seed duas vezes mantém as quantidades da seção 3.1, os dois perfis entram e saem e os 7 testes desta task passam.
**Não fazer:** motor de cotação e telas além do login/autenticação.

### Task 3 — Motor de cotação e testes
**Passos**
1. Implementar `cotar`, `normalizar` e o retrato completos (`R1`–`R26`), sem I/O, junto com os testes dos grupos `DATA`, `REF`, `RULE`, `ERR` e `OUT` do `TESTS.md`, com os IDs entre colchetes no nome.
2. Usar cópias alteradas dos dados para os cenários que os originais não alcançam.
3. Usar fakes em memória só onde um cenário depender de persistência.

**Pronto quando:** os 10 casos oficiais batem ao centavo e todos os cenários de `DATA`, `REF`, `RULE`, `ERR` e `OUT` passam.
**Não fazer:** telas, nem condições por ID de caso, veículo ou valor esperado.

### Task 4a — Fluxo de venda
**Passos**
1. Nova negociação (RF10), com FIPE e digitação manual (RF03).
2. Cotador e desfechos (RF04, RF05).
3. Gerar cotação, proposta pública, marca e WhatsApp (RF06).
4. Funil, histórico e Início (RF07, RF08, RF02).
5. Escrever e passar os testes `UC-001` a `UC-013`, `UC-019` a `UC-021`, `UC-023`, `INT-002` a `INT-004`, `INT-006` a `INT-008`, `SEC-005` e `SEC-006`.

**Pronto quando:** dá para ir do login à proposta em aba anônima, mover a negociação no funil e todos os testes desta task passam.
**Não fazer:** telas de Configuração.

### Task 4b — Configuração
**Passos**
1. Cadastros de regionais, bases, serviços, adicionais e planos (RF09).
2. Tabelas de preço e faixas, com teto calculado.
3. Usuários, com perfil, base e WhatsApp.
4. Escrever e passar os testes `UC-014` a `UC-017`, `UC-022`, `INT-005`, `SEC-002` e `SEC-003`.

**Pronto quando:** o admin edita tudo, o vendedor é recusado no servidor, cotações antigas não mudam e os testes desta task passam.

### Task 4c — Entrega
**Passos**
1. Rodar toda a suíte de testes.
2. Fazer o deploy final e carregar o seed no banco publicado.
3. Implementar/percorrer os cenários `E2E` e `UI` no app publicado, em aba anônima e em `375px`, corrigindo eventuais falhas.
4. Completar o `README.md` e criar o manual de como cotar, com imagens.
5. Listar observações: decisões e o que ficou de fora.

**Pronto quando:** os itens `CA01` a `CA10` da seção 8 foram conferidos um a um, e o que depende de ação manual foi informado.
**Não fazer:** funcionalidades novas.

---

## 8. Critérios de Aceitação (CA) e Critérios de Falha (CF)

### 8.1 Critérios de Aceitação (Obrigatórios para Conclusão)

- **CA01 — Exatidão Matemática:** Todos os 10 casos de `casos_de_conferencia` do `dados.json` passam ao centavo em todos os campos presentes em `esperado`, que é uma projeção de conferência (ver `TESTS.md` §2.5): campos do contrato completo ausentes do fixture não são exigidos nem proibidos.
- **CA02 — Cobertura de Regras Inativas no Seed:** Testes automatizados com fixtures mutadas validam `R2` (base com 1 regional sem UF), `R3` (`regional_fora_da_base`), `R9` (`ano_nao_coberto` com `cobre_desde`), `R14` (`adesao_centavos` específica na faixa), `R16` (`cobra_rastreador: true`), `R21` (`adicionais_conflitantes`), `R23` (adesão combinada por plano e raiz) e todos os 9 valores de `CodigoErro`.
- **CA03 — Integridade do Seed:** O banco inicializa com exatamente 5 regionais, 8 bases, 6 categorias, 26 serviços, 5 adicionais, 3 planos, 6 tabelas (incluindo a histórica do Sudeste), 298 faixas, 6 listas distintas de veículos e os 2 usuários de teste.
- **CA04 — Fluxo Ponta a Ponta:** É possível fazer login como vendedor, cadastrar cliente e veículo (via FIPE ou manual), cotar, ajustar adicionais/cupom/adesão, gerar cotação numerada, abrir a proposta pública e mover a negociação no funil sem travamentos.
- **CA05 — Proposta Pública e Mobile:** A rota da proposta pública abre em aba anônima sem autenticação, exibe a marca da seguradora fictícia, funciona em viewport mobile (`375px`) e oferece link/ação de envio para WhatsApp.
- **CA06 — Imutabilidade do Retrato:** Editar preços ou composições na Configuração altera novas cotações, mas mantém intactos os valores e serviços exibidos em cotações e propostas já geradas.
- **CA07 — Segurança de Configuração:** Usuário não autenticado ou com perfil `vendedor` não consegue acessar nem mutar dados da Configuração (validado no servidor e via RLS). Nenhuma chave secreta existe no código versionado ou no bundle client-side.
- **CA08 — Integridade de Interface:** Todo botão e link visível executa uma ação real; não existem telas de mentira ou valores de tabela hardcoded no código.
- **CA09 — Documentação e Rastreabilidade:** `README.md` explica como rodar; cada commit feito com o agente registra Kilo e o modelo usado como coautor. O uso de outra IA foi liberado pela avaliação.
- **CA10 — Material de entrega:** o app publicado abre em aba anônima e o repositório tem o manual curto de como cotar, com imagens das telas, e as observações sobre decisões e o que ficou de fora.

### 8.2 Critérios de Falha (Qualquer ocorrência invalida a entrega)

- **CF01:** Divergência de 1 centavo ou diferença de nome/tipo de campo em qualquer um dos 10 `casos_de_conferencia` ou em regras de borda (`R1`–`R26`).
- **CF02:** Uso de float para valores monetários ou arredondamento diferente de *half-up* inteiro.
- **CF03:** Valor de preço ou tabela fixo no código, ou tela de mentira.
- **CF04:** Deduplicação das listas de veículos por regional (perdendo a diferença entre a tabela histórica e a vigente do Sudeste).
- **CF05:** Falha na consulta à API externa FIPE bloqueando o cadastro ou a cotação do veículo.
- **CF06:** Proposta pública exigindo login ou quebrando em aba anônima.
- **CF07:** Acesso à tela ou endpoints de Configuração permitido sem login de administrador.
- **CF08:** Existência de botão sem ação, formulário que não persiste no banco ou segredo exposto no repositório/cliente.
- **CF09:** Commits sem a coautoria da IA que de fato trabalhou, ou atribuídos a uma IA que não trabalhou neles.