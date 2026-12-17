# AGENTS.md

## Fontes, em ordem de prioridade e como usá-las
1. `playbook.md`: regras normativas `R1`–`R26`.
2. `dados.json`: dados de referência e casos `P01`–`P10`. Nunca altere este arquivo.
3. `PRD.md`: arquitetura (§2), seed (§3), contratos TS (§4), precedência (§5), requisitos `RF01`–`RF10` (§6), plano de tasks (§7) e critérios `CA`/`CF` (§8).
4. `TESTS.md`: especificação dos cenários por ID (`DATA`, `REF`, `RULE`, `OUT`, `ERR`, `UC`, `SEC`, `INT`, `E2E`, `UI`), regras de fixtures (§2.4–§2.5, §3.1) e matriz de rastreabilidade (§13).

### Como interpretar e aplicar
- **Complemento não é conflito:** quando o `playbook.md` não definir um detalhe (ex.: precedência de erros, ordenação de `adicionais_marcados`, proposta expirada), siga a decisão registrada no `PRD.md` e na §14 do `TESTS.md`. Só há conflito quando um documento contradiz explicitamente outro de prioridade maior — nesse caso, siga a ordem acima e avise no resumo (exceto divergência entre `playbook.md` e `dados.json`, em que você deve parar e avisar sem criar exceção por ID de caso).
- **Como usar o `PRD.md`:** comece sempre pela task pedida na §7. Siga **Passos**, cubra os **Testes** listados, confira o **Pronto quando** e respeite rigorosamente o **Não fazer**. Consulte apenas as seções do `PRD.md` e do `playbook.md` citadas pela task (além dos contratos da §4 e §5 quando mexer no motor). Ao concluir, valide os `CA`/`CF` da §8 aplicáveis à etapa.
- **Como usar o `TESTS.md`:** localize na tabela correspondente cada ID citado na task e implemente o teste com o ID no nome (ex.: `it('[RULE-028] ...')`). Siga as §2.4 e §2.5: compare `REF-001`–`REF-010` como projeção sobre `esperado` (sem amputar campos completos do contrato) e crie fixtures derivadas por cópia/mutação para cenários inativos no seed (§3.1). Não altere o `TESTS.md` para marcar status: apenas liste no resumo final os IDs que passaram, falharam ou ficaram pendentes.

## Regras permanentes
- Stack: Next.js, TypeScript strict, Supabase e Vitest.
- Dinheiro sempre em inteiros (centavos); datas `AAAA-MM-DD`.
- Preços, planos e tabelas vêm do banco, nunca fixos no código.
- Sem telas de mentira: todo botão e link tem ação real.
- Autorização validada no servidor e por RLS.
- Segredos só em `.env` (fora do Git). A chave de serviço do Supabase nunca vai para o navegador.
- Não altere um teste ou valor esperado para fazê-lo passar. Sem condições por ID de caso.
- Acesso a dados de persistência só pelo módulo `.supabase.ts` da feature/infra; nunca crie clientes Supabase diretamente em casos de uso ou testes. Use fakes em memória para testes de domínio e UC, salvo testes marcados como integração.
- npm run test roda sem rede e sem .env; teste que bate no Supabase real é INT, SEC ou UC-018, usa o sufixo .integration.test.ts e roda em npm run test:integration, no fim de cada task e antes da entrega, não a cada passo. Teste de domínio, factory e motor não faz query; teste UC usa fake em memória quando precisar de persistência, salvo os marcados como integração no TESTS.md. Nenhum teste cria cliente Supabase por conta própria: o acesso passa pelos clientes de shared/infra, e a chave de serviço nunca aparece em teste que rode no navegador.

## Nomenclatura e organização
- Use a linguagem ubíqua do negócio, em português, com os termos do `playbook.md`, do `dados.json` e do `PRD.md`: `Cotacao`, `Negociacao`, `Adesao`, `Mensalidade`, `Participacao`, `Adicional`, `TabelaDePrecos`.
- Um conceito tem um só nome no código, no banco e na interface. Não crie sinônimos nem traduza.
- Ficam em inglês só os termos técnicos consagrados e as convenções das ferramentas: `Input`, `Output`, `Repository`, `Gateway`, `Factory`, `domain`, `use-cases`, `infra`, `features`. Ex.: `CotacaoInput`, `NegociacaoRepository`.
- Identificadores sem acento nem cedilha (`negociacao`); textos da interface com a grafia correta.
- Nomeie casos de uso pela ação do negócio (`gerarCotacao`, `moverNegociacao`), evitando nomes vagos como `processarDados`.
- Não renomeie campos nem códigos definidos no contrato. Se faltar um termo, escolha o que o vendedor usaria e avise.
- Todo teste automatizado deve iniciar o nome do caso (`it` ou `test`) com o ID correspondente do `TESTS.md` entre colchetes (ex.: `it('[REF-001] calcula cotação padrão no Sudeste', ...)`).

## Ambiente: Kilo CLI gratuita
- Use só modelos gratuitos (`kilo-auto/free` ou "(free)"), inclusive em tarefas de fundo. Se o limite acabar, pare e avise; não troque para um modelo pago.
- Não leia nem envie `.env`, chaves, senhas ou dados de pessoas reais ao modelo. Use clientes fictícios.
- Implemente a funcionalidade e os testes especificados da task atual em passos pequenos, rodando os testes após cada mudança. Não invente resultado de comando.

## Git e Commits
- Trabalhe na branch atual; não crie branches nem PRs sem pedido.
- Faça um commit pequeno ao concluir cada passo lógico com os testes/verificações daquele passo passando (e sempre ao finalizar a task). Não commite código quebrado nem acumule a task inteira em um único commit.
- Use Conventional Commits em português: `<tipo>: <resumo curto>` (`feat`, `fix`, `test`, `refactor`, `chore`, `docs`). Quando fizer sentido, cite a task ou os IDs do `TESTS.md` no corpo.
- Antes de commitar, rode `git status` e adicione apenas os arquivos da mudança (não use `git add .` ou `git add -A` às cegas). Nunca inclua `.env`, `.env.local`, chaves ou artefatos de build.
- Não execute `git push`, `git push --force`, `git reset --hard`, `git rebase`, `git commit --amend` em commits já enviados nem `--no-verify`. Quem faz o push é o usuário.
- Todo commit feito com o agente termina com uma linha em branco seguida do trailer:
  `Co-authored-by: Kilo (<modelo usado>) <noreply@kilo.ai>`
  Se o modelo exato não for visível, informe o ID selecionado. Nunca registre Claude, Codex ou outra IA que não trabalhou no commit.


## Antes de concluir uma tarefa
Rode testes, checagem de tipos, lint e build. Informe o que passou, o que falhou e o que não foi feito. Mantenha no `README.md` os comandos para rodar o projeto.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
