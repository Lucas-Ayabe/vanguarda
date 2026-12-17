# TESTS — Plano de verificação e rastreabilidade

Versão do conjunto de dados de referência: `dados.json` **2026-12-14**  
Documento complementar: [`PRD.md`](./PRD.md)  
Hierarquia: `playbook.md` e `dados.json` prevalecem sobre o PRD e este documento.

## 1. Propósito

Este documento define **o que precisa ser verificado** no sistema de negociação e cotação de proteção veicular. Ele transforma os requisitos do `PRD.md` e as estruturas/resultados de referência do `dados.json` em cenários identificados por IDs estáveis.

O `TESTS.md` não cria regras. A norma é o `playbook.md`, os dados são os do `dados.json`, e o `PRD.md` registra requisitos e decisões do projeto.

Os agentes devem implementar os testes correspondentes junto com a funcionalidade da task corrente, manter os IDs no início do nome de cada teste automatizado (`it('[ID] ...')`). A matriz de rastreabilidade só muda quando um requisito muda, nunca para marcar status de execução.

## 2. Convenções e regras de execução

### 2.1 Formato dos IDs

| Prefixo | Categoria |
|---|---|
| `DATA` | Integridade e consistência de todo o `dados.json` |
| `REF` | Dez casos oficiais de conferência (`P01` a `P10`) |
| `RULE` | Regras de negócio `R1` a `R26` |
| `OUT` | Resultados válidos de veículo fora da tabela |
| `ERR` | Códigos de erro documentados pelo motor |
| `UC` | Caminhos felizes dos requisitos funcionais e casos de uso |
| `SEC` | Autenticação, autorização e proteção de dados |
| `INT` | Integrações e persistência entre componentes |
| `E2E` | Jornadas completas na aplicação publicada ou em ambiente equivalente |
| `UI` | Comportamento dos controles, responsividade e critérios visuais verificáveis |

Os IDs são permanentes. Não reutilizar um ID para outro comportamento. Quando um cenário for removido, manter seu ID como retirado no histórico ou registrar a substituição. Todo bloco `it(...)` ou `test(...)` deve começar com `[ID]` (ex.: `[REF-001]`).

### 2.2 Prioridade

- **P0 — bloqueador:** cálculo, integridade do retrato, autorização, exposição de dados, casos oficiais e fluxo principal.
- **P1 — importante:** demais regras, erros documentados, administração, histórico, integrações e jornada móvel.
- **P2 — desejável:** indicadores e refinamentos de experiência que não são bloqueadores do motor.

### 2.3 Tipos de cenário

- **Positivo:** entrada válida e comportamento esperado.
- **Negativo:** entrada ou operação recusada de forma explícita e segura.
- **Limite:** fronteira de faixa, vigência, teto, arredondamento, tamanho ou estado.
- **Integridade:** estrutura, referências e consistência dos dados.
- **Regressão:** resultado conhecido que não pode mudar sem alteração deliberada da fonte.

### 2.4 Fontes e fixtures

1. Os casos `REF-001` a `REF-010` devem usar as entradas e os resultados de `dados.json`, sem copiar ou recalcular manualmente os valores esperados.
2. Os cenários de regras devem derivar do texto correspondente no `playbook.md`.
3. Quando a configuração inicial não permitir alcançar um ramo, criar **fixtures derivados por cópia e mutação controlada** dos dados originais. Não alterar o `dados.json` de referência para fazer um teste passar.
4. Os testes de integridade devem percorrer **todos os registros** das coleções, não apenas um exemplo de cada tipo.
5. Os testes do motor devem executar o motor real e determinístico. Não substituir o cálculo por mocks que devolvam os valores esperados.
6. Mocks/fakes são permitidos nas fronteiras ainda indisponíveis na etapa corrente, como persistência, autenticação ou API externa. Esses testes não substituem os testes de integração com os adaptadores reais.
7. Testes de erro isolam uma condição inválida por cenário; a precedência segue a seção 5 do PRD.

### 2.5 Comparação dos casos oficiais

O campo `casos_de_conferencia.casos[].esperado` contém uma **projeção de conferência**, não necessariamente todos os campos da resposta completa do motor. O próprio JSON informa que o esperado não contém os textos dos serviços e que `qtd_servicos` representa a quantidade de itens listados.

Portanto:

- comparar todos os campos e valores presentes em `esperado`;
- não exigir que campos omitidos do fixture estejam ausentes na resposta real;
- validar separadamente, por `RULE` e `UC`, os dados completos que o contrato do produto exige, como nomes e detalhes dos serviços;
- não reduzir o contrato completo do motor aos campos numéricos dos dez fixtures.

### 2.6 Situação dos testes

Os cenários abaixo são especificações a implementar ao longo das tasks do `PRD.md`. O estado de cada ID (passou, falhou, pendente) vive no relatório de execução e no resumo final de cada task, nunca neste arquivo: não altere o `TESTS.md` para marcar status.

---

## 3. Integridade dos dados — `DATA`

Os testes desta seção validam a versão de referência `2026-12-14` e todas as referências entre as coleções. As contagens exatas são verificações do seed fornecido, não regras que impeçam futuras versões de dados de terem novos registros.

| ID | Prioridade | Cenário e resultado esperado |
|---|---:|---|
| DATA-001 | P0 | Validar que o JSON é parseável, possui `versao: "2026-12-14"`, contém as coleções esperadas e declara dinheiro inteiro em centavos de real. |
| DATA-002 | P0 | Percorrer todas as 5 regionais; validar IDs únicos, nomes e UFs. Cada UF deve pertencer a uma única regional, conforme R1. |
| DATA-003 | P0 | Percorrer todas as 8 bases; validar IDs únicos, `publico` permitido (`interno` ou `externo`) e referências a regionais existentes. |
| DATA-004 | P0 | Percorrer as 6 categorias; validar IDs únicos, `tipo_veiculo` e `desempate` numérico. |
| DATA-005 | P0 | Percorrer os 26 serviços; validar IDs únicos, nomes, `tipo` não vazio e consistente com o domínio, e referências utilizadas nas composições dos planos. |
| DATA-006 | P0 | Percorrer os 5 adicionais; validar IDs únicos, `preco_centavos` inteiro não negativo e referências de `conflita_com` existentes. Não presumir que conflitos precisam ser simétricos: essa exigência não está definida nas fontes. |
| DATA-007 | P0 | Percorrer os 3 planos; validar IDs, descrições, tipo de veículo, ordem, regionais e composições por regional. Todas as referências de serviços e adicionais devem existir. |
| DATA-008 | P0 | Percorrer as 6 tabelas; validar regional, datas de vigência, adesão padrão, teto e referência a uma lista de veículos existente. |
| DATA-009 | P0 | Percorrer as 298 faixas; validar categoria, limites FIPE inteiros, participação, `cobra_rastreador` booleano e mensalidades por plano. Validar que os limites inferior e superior não estão invertidos; para o seed, verificar também continuidade e ausência de sobreposição entre faixas ordenadas da mesma categoria/tabela. |
| DATA-010 | P1 | Conferir `teto_centavos` por categoria contra o maior `fipe_ate_centavos` da categoria na tabela. Categoria sem faixa não deve receber teto inventado. |
| DATA-011 | P0 | Percorrer as 6 listas de veículos ligadas às tabelas; validar as categorias esperadas, marcas, famílias, versões e `ano_minimo` quando presente. |
| DATA-012 | P0 | Validar referências cruzadas integralmente: IDs de região, planos, categorias, serviços, adicionais, tabelas e listas devem resolver. Nenhuma referência quebrada pode ser ignorada silenciosamente. |
| DATA-013 | P1 | Validar integridade de valores: valores monetários são inteiros em centavos; datas usam `AAAA-MM-DD`; percentuais da participação usam `bps` conforme o contrato do Playbook consolidado no PRD. |
| DATA-014 | P0 | Validar que `casos_de_conferencia.casos` contém os 10 casos `P01` a `P10`, IDs únicos e objetos de entrada/esperado estruturalmente válidos. |
| DATA-015 | P1 | Validar as observações específicas do seed 2026-12-14: 5 regionais, 8 bases, 6 categorias, 26 serviços, 5 adicionais, 3 planos, 6 tabelas, 298 faixas e 6 listas; cada tabela aponta para sua lista. |

### 3.1 Observações do seed que precisam orientar os testes

Estas são características observadas nos dados fornecidos, não regras universais para futuras configurações:

- As 8 bases atuais estão habilitadas para as 5 regionais. Assim, `regional_fora_da_base` exige fixture alterada; com o seed intacto, esse resultado não é alcançado.
- Todas as 5 entradas de `adicionais[].conflita_com` estão vazias. O conflito de R21 exige fixture com conflito configurado.
- Todas as 298 faixas têm `cobra_rastreador: false`. O caminho verdadeiro de R16 exige fixture alterada.
- Todas as 298 faixas têm `adesao_centavos: null`. A prioridade da adesão específica da faixa em R14 exige fixture alterada.
- Os dados contêm `ano_minimo` para Ford (1993) e Nissan (1995) na categoria `carro`. O teste de R9 deve usar ano inferior, ano igual ao mínimo e ano não informado.
- A adesão padrão das seis tabelas é `24999` centavos (R$ 249,99). Isso é dado do seed, não constante de código.
- A composição do plano Essencial no Sudeste contém 19 serviços; nas outras quatro regionais, 21. O plano Motocicleta contém 18 serviços em cada regional.
- O preço de um adicional na composição regional do plano é o preço aplicável à cotação, conforme R19; não substituir pelo preço do catálogo geral.
- `publico` da base é informação cadastral; não participa do cálculo descrito no Playbook.
- Caminhão não tem lista nem faixa no seed e sai sem preço. Van também não possui faixa nas tabelas fornecidas; o resultado deve seguir R10 (`sem_faixa`) para essa categoria quando aplicável.

---

## 4. Casos oficiais de conferência — `REF`

Executar os dez casos diretamente do JSON. Para cada ID, alimentar o motor com `entrada` e comparar a projeção retornada com `esperado`.

| ID | Caso JSON | Prioridade | Verificação principal |
|---|---|---:|---|
| REF-001 | P01 | P0 | Hyundai Creta em SP, carro nacional; Essencial `27505`, Principal `32905`, participação percentual de 7% = `544803`, adesão `24999` e validade `2026-12-21`. |
| REF-002 | P02 | P0 | Renault Clio no PR com FIPE exatamente em `1500000` centavos; borda superior da primeira faixa inclusiva, participação fixa `150000`, mensalidades `8200` e `12192`. |
| REF-003 | P03 | P0 | Jeep Compass na BA classificado como `importado`; somente Principal, mensalidade `49540`, participação `695716`. |
| REF-004 | P04 | P0 | Ford Ranger no RS classificado como `caminhonete_especial` pela família do modelo; Principal `19783`, participação `349895`. |
| REF-005 | P05 | P0 | Honda CB 500F em PE; categoria `moto`, plano Motocicleta `16500`, participação fixa `270000`. |
| REF-006 | P06 | P0 | BMW X2 acima do teto de importado no Sudeste; `fora_da_tabela`, motivo `acima_do_teto`, teto `15000000`, sem planos. |
| REF-007 | P07 | P0 | Toyota Etios em GO com dois adicionais no Essencial; soma de adicionais `11000`, mensalidade original `15094`, final `26094`; Principal `21939`; participação `300895`. Comparar também a sequência de `adicionais_marcados` exatamente como o fixture apresenta. |
| REF-008 | P08 | P0 | Mercedes CLA em SP em `2026-09-25`; deve selecionar a tabela antiga `sudeste-2026-09-18`, mensalidade Principal `48240`, participação `646527` e validade `2026-10-02`. |
| REF-009 | P09 | P0 | BYD Dolphin Mini não encontrado na lista; `fora_da_tabela`, motivo `nao_coberto`, categoria `null` e sem planos. |
| REF-010 | P10 | P0 | VW/Volkswagen no PA; normalização da marca/modelo, cupom de 10% aplicado às mensalidades: Essencial `26467` → `23820`, Principal `33090` → `29781`; participação `636678`. |

**Critério de aprovação:** todos os dez casos devem coincidir ao centavo com os campos presentes em `esperado`. Um caso não pode ser corrigido alterando o fixture oficial para acompanhar uma implementação divergente.

---

## 5. Regras de negócio — `RULE`

Cada cenário aponta para uma ou mais regras numeradas no PRD. Cenários negativos que resultam em um código documentado também são referenciados na seção `ERR`; não é necessário duplicar a mesma execução automatizada se o teste cobrir integralmente as duas referências.

| ID | Regra | Prioridade | Cenário e resultado esperado |
|---|---|---:|---|
| RULE-001 | R1 | P0 | Informar UF válida em maiúsculas e minúsculas; ambas devem resolver a mesma regional. |
| RULE-002 | R1 | P0 | Informar UF que não pertence a nenhuma regional; deve retornar `uf_sem_regional` (também ERR-001). |
| RULE-003 | R2 | P0 | Omitir UF quando a base atende exatamente uma regional; o motor deve assumir essa regional. Usar fixture de base com uma regional. |
| RULE-004 | R2 | P0 | Omitir UF quando a base atende mais de uma regional; deve retornar `uf_obrigatoria` (também ERR-002). |
| RULE-005 | R3 | P0 | Informar base existente e habilitada para a regional; a validação deve prosseguir. |
| RULE-006 | R3 | P0 | Informar base existente sem a regional; deve retornar `regional_fora_da_base` (ERR-003). Informar base inexistente deve retornar `base_inexistente` (ERR-004). |
| RULE-007 | R4 | P0 | Selecionar tabela cuja vigência inclui exatamente `vigente_de` e exatamente `vigente_ate`; ambas as pontas são inclusivas. |
| RULE-008 | R4 | P0 | Com mais de uma tabela vigente, selecionar a de `vigente_de` mais recente; com `vigente_ate` vazio, tratar como sem fim. |
| RULE-009 | R4 | P0 | Quando nenhuma tabela cobre a data, retornar `sem_tabela_vigente` (ERR-005). |
| RULE-010 | R5 | P0 | Verificar mapeamento de tipos: carro avalia as quatro categorias permitidas; moto avalia somente moto; caminhão vai diretamente à categoria caminhão sem consultar lista. |
| RULE-011 | R6 | P0 | A busca deve usar exclusivamente a lista apontada pela tabela selecionada. Para SP em 2026-09-25, usar lista da tabela antiga do Sudeste; para data atual, usar a lista atual. |
| RULE-012 | R7 | P0 | Normalizar marca e modelo dos dois lados: remover acentos, converter para maiúsculas e descartar tudo que não for letra ou número. Validar exemplos `VW - VolksWagen` → `VWVOLKSWAGEN` e `Toro Freedom 2.0 16V` → `TOROFREEDOM2016V`. |
| RULE-013 | R8 | P0 | Quando uma versão exata e uma ou mais famílias corresponderem, selecionar a categoria da versão exata. |
| RULE-014 | R8 | P0 | Sem versão exata, selecionar a família que seja prefixo e tenha o maior comprimento quando várias famílias corresponderem. |
| RULE-015 | R8 | P0 | Persistindo empate entre categorias, selecionar a categoria com menor `desempate`. A busca deve limitar-se à marca recebida; marca/modelo sem correspondência resulta em `nao_coberto` (OUT-001). |
| RULE-016 | R9 | P0 | Para marca/categoria com `ano_minimo`, ano inferior resulta em `ano_nao_coberto` com o ano mínimo; ano igual ao mínimo é aceito. |
| RULE-017 | R9 | P1 | Quando `ano_modelo` não for informado, não executar a verificação do ano mínimo. |
| RULE-018 | R10 | P0 | Encontrar a faixa da categoria em que `fipe_de_centavos <= valor <= fipe_ate_centavos`; testar os dois limites inclusivos. |
| RULE-019 | R10 | P0 | Se a categoria não tiver faixa na tabela, retornar `sem_faixa` (OUT-003), sem inventar faixa ou preço. |
| RULE-020 | R11 | P0 | Valor exatamente igual ao teto pode ser cotado se estiver em faixa; um centavo acima retorna `acima_do_teto` com o teto (OUT-004). Nunca cotar pelo teto como substituição do valor recebido. |
| RULE-021 | R12 | P0 | Ofertar apenas planos que tenham mensalidade definida na faixa e atendam à regional; ordenar por `planos[].ordem`. |
| RULE-022 | R13 | P0 | Faixa sem plano ofertável retorna `sem_plano_na_faixa` (ERR-006); plano escolhido fora dos ofertados retorna `plano_indisponivel` (ERR-007). |
| RULE-023 | R14 | P0 | Quando `adesao_centavos` da faixa estiver preenchida, usá-la como adesão de tabela para todos os planos. Usar fixture porque o seed tem esse campo nulo em todas as faixas. |
| RULE-024 | R14 | P0 | Quando `adesao_centavos` estiver vazio/nulo, usar `adesao_padrao_centavos` da tabela; mesma adesão de tabela para todos os planos. |
| RULE-025 | R15 | P0 | Participação `fixa`: usar o valor em centavos sem cálculo percentual. |
| RULE-026 | R15 | P0 | Participação `percentual`: calcular `valor_fipe_centavos × bps ÷ 10.000`, arredondar pela R17 e apresentar o mesmo valor em todos os planos. |
| RULE-027 | R16 | P1 | Expor `cobra_rastreador` como indicador verdadeiro/falso da faixa, sem acrescentar preço ou alterar mensalidade/adesão. Testar ambos os valores por fixtures. |
| RULE-028 | R17 | P0 | Participação percentual com resultado exato em meio centavo deve arredondar para cima; usar o exemplo do Playbook: 7% de R$ 25.801,50 resulta em R$ 1.806,11. |
| RULE-029 | R17 | P0 | Cupom cujo cálculo resulte em meio centavo deve arredondar para cima. Construir fixture em que `(base_centavos × (100 − cupom_pct)) % 100 = 50` (por exemplo, base de 5 centavos com cupom de 10% resulta em 4,5 centavos e arredonda para 5). Toda a aritmética monetária deve permanecer em inteiros; não arredondar outras parcelas. |
| RULE-030 | R18 | P0 | Usar serviços da composição do plano na regional selecionada, respeitar a ordem da lista e incluir `detalhe` quando existente. |
| RULE-031 | R18 | P1 | Verificar que uma composição pode variar por regional; no seed, Essencial no Sudeste lista 19 serviços e nas demais regionais lista 21. |
| RULE-032 | R19 | P0 | Oferecer somente adicionais da composição regional do plano e usar o preço definido nessa composição, ainda que difira do preço do catálogo geral. |
| RULE-033 | R19 | P0 | Adicional solicitado que não pertence à composição do plano deve ser ignorado; não aparece entre os oferecidos e não altera preço. |
| RULE-034 | R20 | P0 | Somar adicionais marcados à mensalidade final do respectivo plano, sem modificar mensalidade original ou adesão. Marcações de um plano não afetam outro. |
| RULE-035 | R21 | P0 | Dois adicionais que se excluem não podem ser marcados juntos no mesmo plano; retornar `adicionais_conflitantes` (ERR-008). |
| RULE-036 | R21 | P1 | O conflito é verificado dentro de cada plano; marcações em planos diferentes não conflitam entre si só por estarem em planos diferentes. |
| RULE-037 | R22 | P0 | Cupom 5%, 10% ou 15% incide na mensalidade de todos os planos depois da soma dos adicionais. Não altera adesão nem participação. |
| RULE-038 | R22 | P0 | Cupom diferente de 5, 10 ou 15 retorna `entrada_invalida` (ERR-009). |
| RULE-039 | R23 | P0 | Adesão combinada pode ser zero ou qualquer valor inteiro não negativo, por plano; preservar adesão original e final. |
| RULE-040 | R23 | P0 | Com plano escolhido, adesão da cotação é a adesão final daquele plano; sem plano escolhido, é a adesão de tabela. |
| RULE-041 | R24 | P0 | Mensalidade é derivada exclusivamente da mensalidade de tabela, adicionais marcados e cupom. Não permitir sobrescrita manual da mensalidade. |
| RULE-042 | R25 | P0 | Calcular `valida_ate` como data da cotação mais sete dias corridos, usando datas de calendário no formato definido. |
| RULE-043 | R26 | P0 | Ao gerar cotação, persistir número sequencial, data/hora, autor, regional, tabela, faixa, categoria, veículo, FIPE, adesão original/final e participação. Como complemento para preservar o resultado de R16, congelar também o indicador `cobra_rastreador`. |
| RULE-044 | R26 | P0 | O retrato por plano preserva nome, serviços como texto, adicionais oferecidos com nome/preço/marcação, mensalidade original, cupom, mensalidade final, adesão original/final e plano escolhido. |
| RULE-045 | R26 | P0 | Após alteração de tabela, composição, adicionais ou cadastro, a cotação anterior continua igual e não é recalculada; uma nova cotação usa os novos dados. |
| RULE-046 | R26 | P0 | Veículo fora da tabela também é persistido sem planos e com motivo, preservando os dados de contexto aplicáveis. |
| RULE-047 | R11 | P1 | Após editar as faixas, o teto acompanha o maior `fipe_ate_centavos`. |
| RULE-048 | R26 | P0 | O retrato guarda cliente e nome/WhatsApp do vendedor (recebidos via `GerarCotacaoInput`); alterar o cadastro não muda a proposta antiga. |
| RULE-049 | R10 | P1 | Valor abaixo ou igual ao teto, mas fora de qualquer faixa por buraco entre faixas (fixture mutada): retornar `fora_da_tabela` com motivo `sem_faixa`, sem exceção e sem cotar pela faixa mais próxima. |

**Ordenação:** por convenção do projeto (não é regra do playbook), `adicionais_marcados` sai em ordem alfabética, compatível com P07.

---

## 6. Resultados fora da tabela — `OUT`

`fora_da_tabela` é um resultado de negócio, não um erro de entrada. Deve ser distinguido de `erro` e ser registrável com o motivo.

| ID | Prioridade | Cenário e resultado esperado |
|---|---:|---|
| OUT-001 | P0 | Marca não cadastrada ou modelo sem versão/família correspondente: `motivo: nao_coberto`, sem planos; categoria `null` quando não houver categoria resolvida, conforme o caso P09. |
| OUT-002 | P0 | Ano do veículo anterior a `ano_minimo`: `motivo: ano_nao_coberto` e `cobre_desde` com o ano mínimo. |
| OUT-003 | P0 | Categoria sem faixas na tabela selecionada: `motivo: sem_faixa`, sem preço e sem planos. |
| OUT-004 | P0 | FIPE acima do teto: `motivo: acima_do_teto`, `teto_centavos` preenchido e sem planos. |

---

## 7. Erros documentados do motor — `ERR`

Cada código precisa de pelo menos um teste automatizado isolado, validando o código estável e uma mensagem apropriada para o vendedor. A mensagem exata, salvo a orientação explicitada em R2, é uma decisão de apresentação; o código é a identificação estável.

| ID | Código | Prioridade | Condição |
|---|---|---:|---|
| ERR-001 | `uf_sem_regional` | P0 | UF ausente de todas as regionais. |
| ERR-002 | `uf_obrigatoria` | P0 | UF ausente e base atende mais de uma regional. |
| ERR-003 | `regional_fora_da_base` | P0 | Regional resolvida, mas não habilitada para a base. |
| ERR-004 | `base_inexistente` | P0 | ID de base não existe. |
| ERR-005 | `sem_tabela_vigente` | P0 | Nenhuma tabela da regional cobre a data da cotação. |
| ERR-006 | `sem_plano_na_faixa` | P0 | Faixa encontrada, mas nenhum plano ofertável. |
| ERR-007 | `plano_indisponivel` | P0 | Plano escolhido não está entre os planos ofertados. |
| ERR-008 | `adicionais_conflitantes` | P0 | Adicionais mutuamente exclusivos marcados juntos no mesmo plano. |
| ERR-009 | `entrada_invalida` | P0 | Cupom percentual fora de 5, 10 ou 15. |
| ERR-010 | (precedência) | P1 | Cupom inválido junto de base inexistente retorna `entrada_invalida`, conforme o PRD. |
| ERR-011 | `entrada_invalida` | P1 | Adesão combinada negativa ou não inteira. |

O playbook não define precedência entre falhas simultâneas. Vale a decisão da seção 5 do PRD (ERR-010). Adesão negativa ou não inteira retorna `entrada_invalida` (ERR-011).

---

## 8. Caminhos felizes dos requisitos e casos de uso — `UC`

Os testes abaixo verificam comportamento de aplicação. Quando a funcionalidade depende de persistência ou serviços externos, combiná-los com `INT` e `E2E`.

| ID | Requisito relacionado | Prioridade | Cenário e resultado esperado |
|---|---|---:|---|
| UC-001 | RF10 | P0 | Vendedor autenticado cria negociação com cliente (nome, celular, e-mail) e veículo (placa, tipo, marca, modelo, ano quando conhecido, FIPE e UF); dados ficam associados. |
| UC-002 | RF03 | P1 | Vendedor consulta marca, modelo, ano e valor pela API FIPE; os dados selecionados preenchem o veículo sem alterar o significado dos campos. |
| UC-003 | RF03 | P0 | Quando a FIPE recusa, excede limite ou fica indisponível, vendedor consegue preencher os dados manualmente e prosseguir. |
| UC-004 | RF04 | P0 | Para veículo cotável, apresentar lado a lado todos os planos disponíveis, com mensalidade, adesão, participação e serviços da regional. |
| UC-005 | RF05 | P0 | Exibir de forma distinta erro de entrada e veículo fora da tabela; orientar o vendedor com código/motivo e teto ou ano mínimo quando aplicável. |
| UC-006 | RF04 | P0 | Selecionar um plano e marcar/desmarcar adicionais individualmente em cada plano; preço deve ser recalculado pelo motor. |
| UC-007 | RF04 | P0 | Aplicar e remover cupom permitido; todas as mensalidades devem refletir a alteração sem alterar adesão/participação. |
| UC-008 | RF04 | P0 | Combinar adesão por plano, inclusive valor zero; apresentar original e final sem permitir editar mensalidade. |
| UC-009 | RF06 | P0 | Gerar cotação numerada e persistir seu retrato imutável; retornar referência para a proposta pública. |
| UC-010 | RF06 | P0 | Gerar e persistir cotação fora da tabela sem planos, com motivo e contexto do veículo. |
| UC-011 | RF06 | P0 | Abrir proposta gerada por URL pública sem autenticação e exibir conteúdo da cotação salva, sem recalcular. |
| UC-012 | RF07 | P1 | Listar negociações por etapa e permitir movimentá-las entre as etapas comerciais configuradas. As etapas sugeridas são Novo lead, Cotação, Em negociação, Venda e Perdida; a fonte permite adaptá-las. |
| UC-013 | RF08 | P1 | Consultar histórico de cotações de uma negociação e abrir a proposta correspondente a cada cotação, preservando versões anteriores. |
| UC-014 | RF09 | P1 | Administrador edita regionais/UFs e bases/regionais; alterações salvas afetam cotações futuras. |
| UC-015 | RF09 | P1 | Administrador cria/edita serviços e adicionais; adicional permite editar preço e conflitos; valida referências antes de salvar. |
| UC-016 | RF09 | P1 | Administrador edita planos, regionais atendidas, serviços/detalhes e adicionais oferecidos em cada composição regional. |
| UC-017 | RF09 | P1 | Administrador edita vigência, valores e faixas das tabelas; cotações futuras usam a configuração nova e retratos antigos permanecem iguais. |
| UC-018 | Seed (PRD §3) | P0 | Na implantação inicial, carregar todos os dados do seed no banco e permitir cotar imediatamente, sem importação manual pelo usuário. |
| UC-019 | RF02 | P1 | O Início exibe o resumo do dia (negociações abertas, propostas enviadas e vendas) e atalho para Nova Negociação. |
| UC-020 | RF06 | P1 | A proposta exibe cliente, veículo, valor FIPE, UF/local de circulação, planos, mensalidades, serviços, adesão, participação, validade e contato do vendedor (nome e WhatsApp). |
| UC-021 | RF06 | P1 | Exibir claramente qual plano foi escolhido, sem esconder as alternativas cotadas. |
| UC-022 | RF09 / RF01 | P0 | Administrador cria e edita usuário com nome, e-mail, WhatsApp, perfil e base; a cotação usa a base e o contato desse usuário. |
| UC-023 | RF06 | P0 | Ação de enviar por WhatsApp abre a conversa com o link da proposta. |

---

## 9. Segurança — `SEC`

| ID | Prioridade | Cenário e resultado esperado |
|---|---:|---|
| SEC-001 | P0 | Acesso não autenticado às áreas internas, negociações e configuração é recusado; a única exceção pública é a rota de proposta por link. |
| SEC-002 | P0 | Usuário autenticado como vendedor não pode ler ou alterar funções/dados exclusivos de administrador. Verificar também chamadas diretas ao servidor, não apenas menus ocultos. |
| SEC-003 | P0 | Usuário administrador consegue acessar operações administrativas permitidas. |
| SEC-004 | P0 | Chaves de serviço e segredos não aparecem no bundle do navegador, respostas públicas, logs acessíveis ao cliente ou repositório. |
| SEC-005 | P0 | A proposta pública revela somente os dados necessários da cotação à qual o link corresponde; não permite enumerar ou acessar outras negociações/cotações. |
| SEC-006 | P0 | A proposta pública é somente leitura; tentativas de alteração por visitante são recusadas. |
| SEC-007 | P1 | Credenciais de teste entregues permitem autenticar cada perfil disponibilizado; credenciais inválidas são recusadas sem revelar qual parte falhou. |
| SEC-008 | P0 | A tela de login e o repositório não expõem nem preenchem credenciais. |
| SEC-009 | P0 | Ao acionar logout, a sessão do usuário é encerrada no servidor/cliente, redirecionando ao login e bloqueando acesso posterior às rotas internas. |

---

## 10. Integração e persistência — `INT`

| ID | Prioridade | Cenário e resultado esperado |
|---|---:|---|
| INT-001 | P0 | Importar o seed integral para o banco, preservando IDs, referências, valores em centavos, datas e vínculo tabela/lista. |
| INT-002 | P0 | Criar uma negociação e persistir cliente, veículo, autor/base responsável e estágio comercial. |
| INT-003 | P0 | Gerar cotação com numeração sequencial sem colisão sob solicitações concorrentes; persistir o retrato em uma operação consistente. |
| INT-004 | P0 | Consultar uma cotação salva e montar a proposta a partir do retrato; não consultar tabelas atuais para recalcular seus valores. |
| INT-005 | P0 | Atualizar uma tabela/composição e confirmar que uma cotação nova usa os dados novos enquanto a antiga permanece inalterada. |
| INT-006 | P1 | Chamar a API FIPE no servidor, tratar respostas válidas e mapear marca, modelo, ano e valor para os campos do veículo. |
| INT-007 | P1 | Tratar indisponibilidade, limite, timeout ou resposta inválida da FIPE; preservar formulário e permitir entrada manual. |
| INT-008 | P1 | Falha de persistência ao salvar negociação/cotação deve produzir erro compreensível, não gerar link falso nem indicar sucesso inexistente; permitir nova tentativa segura. |

---

## 11. Jornadas ponta a ponta — `E2E`

| ID | Prioridade | Jornada e resultado esperado |
|---|---:|---|
| E2E-001 | P0 | Vendedor autentica, cria cliente e veículo, cota, compara planos, escolhe plano, ajusta adicional/cupom/adesão, gera cotação e abre proposta pública. |
| E2E-002 | P0 | Vendedor cadastra veículo não coberto ou acima do teto, registra a cotação fora da tabela com motivo e a encontra no histórico. |
| E2E-003 | P0 | Vendedor gera mais de uma cotação para a mesma negociação; o histórico mantém ambas e cada link abre seu próprio retrato. |
| E2E-004 | P1 | Administrador altera uma composição ou tabela; nova cotação reflete a mudança e proposta antiga não muda. |
| E2E-005 | P0 | Visitante abre a proposta em janela anônima/sem sessão e não consegue acessar áreas internas. |
| E2E-006 | P1 | Vendedor move negociação entre etapas e a alteração aparece ao reabrir/atualizar o funil. |

---

## 12. Interface e qualidade visual — `UI`

| ID | Prioridade | Cenário e resultado esperado |
|---|---:|---|
| UI-001 | P0 | Todo botão, link de ação, menu e controle executa sua ação real ou fica desabilitado com explicação. Não pode existir botão decorativo nem tela de mentira. |
| UI-002 | P0 | O fluxo do vendedor funciona em viewport móvel, sem perder campos, ações ou valores essenciais. |
| UI-003 | P0 | A proposta tem hierarquia visual de documento, leitura clara dos preços e serviços e identificação da marca da seguradora. |
| UI-004 | P1 | Telas internas usam padrões consistentes de navegação, formulários, estados de carregamento, sucesso e erro. |
| UI-005 | P1 | Estados vazios, loading, falhas de rede e erros de validação são apresentados sem apagar dados já preenchidos. |
| UI-006 | P1 | A comparação de planos permite entender mensalidade original, adicionais, cupom, mensalidade final, adesão original/final e participação sem ambiguidade. |
| UI-007 | P0 | A proposta pública funciona em 375px, sem rolagem horizontal e com todos os dados e ações acessíveis. |

A criação de nome e identidade para a marca da seguradora é diferencial, não condição de reprovação. O manual avalia visualmente a proposta com aparência de documento, uso em celular, consistência das telas e adequação do fluxo a quem vende.

---

## 13. Matriz de rastreabilidade

### 13.1 Regras de negócio

| Regra no PRD | Testes principais |
|---|---|
| R1 | RULE-001, RULE-002, ERR-001 |
| R2 | RULE-003, RULE-004, ERR-002 |
| R3 | RULE-005, RULE-006, ERR-003, ERR-004 |
| R4 | RULE-007, RULE-008, RULE-009, ERR-005 |
| R5 | RULE-010 |
| R6 | RULE-011 |
| R7 | RULE-012 |
| R8 | RULE-013, RULE-014, RULE-015, OUT-001 |
| R9 | RULE-016, RULE-017, OUT-002 |
| R10 | RULE-018, RULE-019, RULE-049, OUT-003 |
| R11 | RULE-020, RULE-047, OUT-004 |
| R12 | RULE-021 |
| R13 | RULE-022, ERR-006, ERR-007 |
| R14 | RULE-023, RULE-024 |
| R15 | RULE-025, RULE-026 |
| R16 | RULE-027 |
| R17 | RULE-028, RULE-029 |
| R18 | RULE-030, RULE-031 |
| R19 | RULE-032, RULE-033 |
| R20 | RULE-034 |
| R21 | RULE-035, RULE-036, ERR-008 |
| R22 | RULE-037, RULE-038, ERR-009 |
| R23 | RULE-039, RULE-040 |
| R24 | RULE-041 |
| R25 | RULE-042 |
| R26 | RULE-043, RULE-044, RULE-045, RULE-046, RULE-048, INT-003, INT-004, INT-005 |

### 13.2 Requisitos funcionais do PRD

| Requisito | Testes principais |
|---|---|
| RF01 | SEC-001 a SEC-003, SEC-007, SEC-008, SEC-009, UC-022 |
| RF02 | UC-019 |
| RF03 | UC-002, UC-003, INT-006, INT-007 |
| RF04 | UC-004, UC-006 a UC-008, RULE-021, RULE-030, RULE-032 a RULE-041 |
| RF05 | UC-005, OUT-001 a OUT-004, ERR-001 a ERR-011 |
| RF06 | UC-009 a UC-011, UC-020, UC-021, UC-023, RULE-043 a RULE-046, RULE-048, SEC-005, SEC-006, UI-003, UI-007, E2E-005 |
| RF07 | UC-012, E2E-006 |
| RF08 | UC-013, E2E-003 |
| RF09 | UC-014 a UC-017, UC-022, SEC-002, SEC-003, INT-005 |
| RF10 | UC-001, INT-002, E2E-001 |
| Seed (PRD §3) | UC-018, DATA-001 a DATA-015, INT-001 |

### 13.3 Critério de cobertura

Antes de considerar a etapa de testes concluída:

- ao fim de todas as tarefas (ver PRD §7), todos os IDs P0 e P1 aplicáveis devem estar implementados e executáveis;
- todos os 10 casos REF devem passar;
- todas as 26 regras devem ter pelo menos um cenário diretamente associado;
- todos os nove códigos de erro documentados devem ser verificados;
- todos os quatro resultados `fora_da_tabela` devem ser verificados;
- toda coleção e todas as referências do JSON devem ser percorridas pelos testes de integridade;
- cada requisito funcional obrigatório deve estar relacionado a um ou mais testes;
- testes que usam fixtures alteradas devem documentar qual campo foi alterado e por quê;
- não marcar como coberto um comportamento apenas porque existe um mock ou uma tela sem integração funcional.

Os itens P2 e funcionalidades explicitamente desejáveis podem ser priorizados separadamente, desde que a decisão seja registrada.

## 14. Decisões do projeto

Escolhas onde as fontes não definem a resposta. Podem ser revistas, atualizando PRD e testes juntos.

1. Precedência de erros: a da seção 5 do PRD.
2. Resultado de erro: `status`, `erro` e `mensagem`.
3. Adesão negativa ou não inteira: `entrada_invalida`.
4. `adicionais_marcados`: ordem alfabética.
5. Tabelas da mesma regional com o mesmo `vigente_de`: a Configuração não permite.
6. Proposta expirada: continua visível, com aviso, sem recálculo.
7. Base: vinculada ao perfil do usuário.
8. Usuários: o administrador cria e edita; sem convite nem recuperação de senha nesta versão.
9. Cliente e contato do vendedor: gravados no retrato via `GerarCotacaoInput`.