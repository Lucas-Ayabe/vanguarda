# Vanguardia Proteção Veicular

Sistema de negociação e cotação de proteção veicular. Projeto do teste prático da Liga.

Stack: Next.js (App Router), TypeScript strict, Supabase e Vitest.

## Comandos

Pré-requisitos: Node.js 20 ou superior (recomendado Node 24) e npm 10 ou superior.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

Outros comandos:

```bash
npm run test              # roda a suíte sem rede e sem .env
npm run test:integration  # roda os testes de integracao com o Supabase real
npm run typecheck         # checagem completa do TypeScript
npm run lint              # ESLint
npm run build             # build de produção
npm run start             # serve o build de produção localmente
```

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` identificam o projeto Supabase e são expostos ao navegador por design.
- `SUPABASE_SERVICE_ROLE_KEY` é somente servidor. Nunca use no navegador, em componentes cliente ou em código versionado.

O `.env` fica fora do Git. O `.env.example` commitado contém apenas os nomes das variáveis, sem valores.

## Estrutura

```text
src/
├── app/                    # rotas, layouts e composição
├── shared/
│   ├── domain/             # dinheiro e datas
│   ├── infra/              # clientes Supabase e variáveis de ambiente
│   └── ui/                 # componentes genéricos
├── features/
│   ├── catalogo/
│   ├── cotacao/
│   ├── negociacao/
│   └── usuarios/
supabase/migrations/
tests/
```

A lógica de negócio fica nas features; `app/` apenas compõe rotas e telas. O motor de cotação recebe o contexto de referência por parâmetro e não consulta banco nem arquivos.

## Publicação

O projeto é uma aplicação Next.js e pode ser publicado em Vercel ou em outro serviço compatível. Configure as variáveis de ambiente no serviço de hospedagem antes de habilitar recursos que usam o Supabase. A página inicial da base não depende do banco.

## Referências

`playbook.md`, `PRD.md`, `TESTS.md` e `dados.json` são documentação e dados de referência. Não altere `dados.json` nem os valores esperados dos testes.