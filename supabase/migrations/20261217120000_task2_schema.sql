begin;
create schema if not exists private;

grant usage on schema public to anon, authenticated;
grant usage on schema private to authenticated;

create table public.regionais (
  id text primary key,
  nome text not null,
  criado_em timestamptz not null default now()
);

create table public.regioes_ufs (
  regional_id text not null references public.regionais(id) on delete cascade,
  uf char(2) not null check (uf ~ '^[A-Z]{2}$'),
  primary key (regional_id, uf),
  unique (uf)
);

create table public.bases (
  id text primary key,
  nome text not null,
  publico text not null check (publico in ('interno', 'externo')),
  criado_em timestamptz not null default now()
);

create table public.bases_regionais (
  base_id text not null references public.bases(id) on delete cascade,
  regional_id text not null references public.regionais(id) on delete cascade,
  primary key (base_id, regional_id)
);

create table public.categorias (
  id text primary key,
  nome text not null,
  tipo_veiculo text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  desempate integer not null
);

create table public.servicos (
  id text primary key,
  nome text not null,
  tipo text not null
);

create table public.adicionais (
  id text primary key,
  nome text not null,
  preco_centavos integer not null check (preco_centavos >= 0)
);

create table public.adicionais_conflitos (
  adicional_id text not null references public.adicionais(id) on delete cascade,
  conflito_id text not null references public.adicionais(id) on delete cascade,
  primary key (adicional_id, conflito_id),
  check (adicional_id <> conflito_id)
);

create table public.planos (
  id text primary key,
  nome text not null,
  descricao text not null,
  tipo_veiculo text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  ordem integer not null
);

create table public.planos_regionais (
  plano_id text not null references public.planos(id) on delete cascade,
  regional_id text not null references public.regionais(id) on delete cascade,
  primary key (plano_id, regional_id)
);

create table public.plano_composicao_servicos (
  plano_id text not null references public.planos(id) on delete cascade,
  regional_id text not null references public.regionais(id) on delete cascade,
  servico_id text not null references public.servicos(id) on delete restrict,
  detalhe text,
  posicao integer not null check (posicao >= 0),
  primary key (plano_id, regional_id, servico_id)
);

create table public.plano_composicao_adicionais (
  plano_id text not null references public.planos(id) on delete cascade,
  regional_id text not null references public.regionais(id) on delete cascade,
  adicional_id text not null references public.adicionais(id) on delete restrict,
  preco_centavos integer not null check (preco_centavos >= 0),
  posicao integer not null check (posicao >= 0),
  primary key (plano_id, regional_id, adicional_id)
);

create table public.listas_de_veiculos (
  id text primary key
);

create table public.lista_veiculos_categorias (
  lista_id text not null references public.listas_de_veiculos(id) on delete cascade,
  categoria_id text not null references public.categorias(id) on delete cascade,
  primary key (lista_id, categoria_id)
);

create table public.lista_veiculos_marcas (
  id bigint generated always as identity primary key,
  lista_id text not null references public.listas_de_veiculos(id) on delete cascade,
  categoria_id text not null references public.categorias(id) on delete cascade,
  marca text not null,
  marca_normalizada text not null,
  ano_minimo integer check (ano_minimo is null or ano_minimo > 0),
  unique (lista_id, categoria_id, marca_normalizada)
);

create table public.lista_veiculos_familias (
  marca_id bigint not null references public.lista_veiculos_marcas(id) on delete cascade,
  familia text not null,
  familia_normalizada text not null,
  posicao integer not null check (posicao >= 0),
  primary key (marca_id, familia_normalizada)
);

create table public.lista_veiculos_modelos (
  id bigint generated always as identity primary key,
  marca_id bigint not null references public.lista_veiculos_marcas(id) on delete cascade,
  modelo text not null,
  modelo_normalizado text not null,
  unique (marca_id, modelo_normalizado)
);

create index lista_veiculos_marcas_idx
  on public.lista_veiculos_marcas (lista_id, categoria_id, marca_normalizada);
create index lista_veiculos_familias_idx
  on public.lista_veiculos_familias (familia_normalizada);
create index lista_veiculos_modelos_idx
  on public.lista_veiculos_modelos (modelo_normalizado);

create table public.tabelas (
  id text primary key,
  regional_id text not null references public.regionais(id),
  nome text not null,
  vigente_de date not null,
  vigente_ate date,
  adesao_padrao_centavos integer not null check (adesao_padrao_centavos >= 0),
  lista_de_veiculos_id text not null references public.listas_de_veiculos(id),
  check (vigente_ate is null or vigente_ate >= vigente_de),
  unique (regional_id, vigente_de)
);

create table public.faixas (
  id bigint generated always as identity primary key,
  tabela_id text not null references public.tabelas(id) on delete cascade,
  categoria_id text not null references public.categorias(id),
  fipe_de_centavos integer not null check (fipe_de_centavos >= 0),
  fipe_ate_centavos integer not null check (fipe_ate_centavos >= fipe_de_centavos),
  adesao_centavos integer check (adesao_centavos is null or adesao_centavos >= 0),
  cobra_rastreador boolean not null default false,
  unique (tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos)
);

create table public.faixa_participacoes (
  faixa_id bigint primary key references public.faixas(id) on delete cascade,
  tipo text not null check (tipo in ('fixa', 'percentual')),
  centavos integer check (centavos is null or centavos >= 0),
  bps integer check (bps is null or bps > 0),
  check (
    (tipo = 'fixa' and centavos is not null and bps is null)
    or (tipo = 'percentual' and centavos is null and bps is not null)
  )
);

create table public.faixa_mensalidades (
  faixa_id bigint not null references public.faixas(id) on delete cascade,
  plano_id text not null references public.planos(id) on delete cascade,
  mensalidade_centavos integer not null check (mensalidade_centavos >= 0),
  primary key (faixa_id, plano_id)
);

create index faixas_tabela_categoria_idx
  on public.faixas (tabela_id, categoria_id);
create index faixa_mensalidades_plano_idx
  on public.faixa_mensalidades (plano_id);

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  whatsapp text not null,
  base_id text not null references public.bases(id),
  perfil text not null check (perfil in ('admin', 'vendedor')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  celular text not null,
  email text not null,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table public.veiculos (
  id uuid primary key default gen_random_uuid(),
  placa text not null,
  tipo text not null check (tipo in ('carro', 'moto', 'caminhao')),
  marca text not null,
  modelo text not null,
  ano_modelo integer check (ano_modelo is null or ano_modelo > 0),
  valor_fipe_centavos integer not null check (valor_fipe_centavos >= 0),
  uf char(2) not null check (uf ~ '^[A-Z]{2}$'),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  veiculo_id uuid not null references public.veiculos(id) on delete restrict,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  base_id text not null references public.bases(id),
  estagio text not null check (estagio in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

create index negociacoes_usuario_idx
  on public.negociacoes (usuario_id, estagio);
create index negociacoes_cliente_idx
  on public.negociacoes (cliente_id);
create index negociacoes_veiculo_idx
  on public.negociacoes (veiculo_id);

create sequence if not exists public.cotacoes_numero_seq as bigint;

create table public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint not null unique default nextval('public.cotacoes_numero_seq'),
  negociacao_id uuid not null references public.negociacoes(id) on delete restrict,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  base_id text not null references public.bases(id),
  regional_id text not null references public.regionais(id),
  tabela_id text not null references public.tabelas(id),
  status text not null check (status in ('ok', 'fora_da_tabela')),
  motivo text check (motivo in ('nao_coberto', 'ano_nao_coberto', 'sem_faixa', 'acima_do_teto')),
  teto_centavos integer,
  cobre_desde integer,
  retrato jsonb not null,
  token uuid not null default gen_random_uuid() unique,
  emitido_em timestamptz not null default now(),
  valida_ate date not null
);

create index cotacoes_usuario_idx
  on public.cotacoes (usuario_id, emitido_em desc);
create index cotacoes_negociacao_idx
  on public.cotacoes (negociacao_id);

create or replace function private.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis p
    where p.id = auth.uid()
      and p.perfil = 'admin'
  );
$$;

create or replace function private.base_do_usuario(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.base_id
  from public.perfis p
  where p.id = uid;
$$;

revoke all on function private.eh_admin() from public, anon;
grant execute on function private.eh_admin() to authenticated;

revoke all on function private.base_do_usuario(uuid) from public, anon;
grant execute on function private.base_do_usuario(uuid) to authenticated;

do $$
declare
  tabela text;
begin
  foreach tabela in array array[
    'regionais', 'regioes_ufs', 'bases', 'bases_regionais', 'categorias',
    'servicos', 'adicionais', 'adicionais_conflitos', 'planos',
    'planos_regionais', 'plano_composicao_servicos',
    'plano_composicao_adicionais', 'listas_de_veiculos',
    'lista_veiculos_categorias', 'lista_veiculos_marcas',
    'lista_veiculos_familias', 'lista_veiculos_modelos', 'tabelas', 'faixas',
    'faixa_participacoes', 'faixa_mensalidades'
  ] loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format(
      'drop policy if exists catalogo_select_authenticated on public.%I', tabela
    );
    execute format(
      'create policy catalogo_select_authenticated on public.%I for select to authenticated using (true)',
      tabela
    );
    execute format(
      'drop policy if exists catalogo_insert_admin on public.%I', tabela
    );
    execute format(
      'create policy catalogo_insert_admin on public.%I for insert to authenticated with check (private.eh_admin())',
      tabela
    );
    execute format(
      'drop policy if exists catalogo_update_admin on public.%I', tabela
    );
    execute format(
      'create policy catalogo_update_admin on public.%I for update to authenticated using (private.eh_admin()) with check (private.eh_admin())',
      tabela
    );
    execute format(
      'drop policy if exists catalogo_delete_admin on public.%I', tabela
    );
    execute format(
      'create policy catalogo_delete_admin on public.%I for delete to authenticated using (private.eh_admin())',
      tabela
    );
  end loop;
end $$;

alter table public.perfis enable row level security;

create policy perfis_select_authenticated on public.perfis
for select to authenticated
using (private.eh_admin() or id = auth.uid());

create policy perfis_insert_admin on public.perfis
for insert to authenticated
with check (private.eh_admin());

create policy perfis_update_admin on public.perfis
for update to authenticated
using (private.eh_admin())
with check (private.eh_admin());

create policy perfis_delete_admin on public.perfis
for delete to authenticated
using (private.eh_admin());

do $$
declare
  tabela text;
begin
  foreach tabela in array array['clientes', 'veiculos', 'negociacoes'] loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format(
      'drop policy if exists %I on public.%I',
      tabela || '_select_own_or_admin',
      tabela
    );
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.eh_admin() or usuario_id = auth.uid())',
      tabela || '_select_own_or_admin',
      tabela
    );
    execute format(
      'drop policy if exists %I on public.%I',
      tabela || '_insert_own_or_admin',
      tabela
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.eh_admin() or usuario_id = auth.uid())',
      tabela || '_insert_own_or_admin',
      tabela
    );
    execute format(
      'drop policy if exists %I on public.%I',
      tabela || '_update_own_or_admin',
      tabela
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.eh_admin() or usuario_id = auth.uid()) with check (private.eh_admin() or usuario_id = auth.uid())',
      tabela || '_update_own_or_admin',
      tabela
    );
    execute format(
      'drop policy if exists %I on public.%I',
      tabela || '_delete_own_or_admin',
      tabela
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.eh_admin() or usuario_id = auth.uid())',
      tabela || '_delete_own_or_admin',
      tabela
    );
  end loop;
end $$;

alter table public.cotacoes enable row level security;

create policy cotacoes_select_own_or_admin on public.cotacoes
for select to authenticated
using (private.eh_admin() or usuario_id = auth.uid());

create policy cotacoes_insert_own_or_admin on public.cotacoes
for insert to authenticated
with check (
  private.eh_admin()
  or (
    usuario_id = auth.uid()
    and base_id = private.base_do_usuario(auth.uid())
    and exists (
      select 1
      from public.negociacoes n
      where n.id = negociacao_id
        and n.usuario_id = auth.uid()
    )
  )
);

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on sequence public.cotacoes_numero_seq to authenticated;

create or replace function public.obter_proposta(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'numero', c.numero,
    'emitido_em', c.emitido_em,
    'valida_ate', c.valida_ate,
    'status', c.status,
    'motivo', c.motivo,
    'teto_centavos', c.teto_centavos,
    'cobre_desde', c.cobre_desde,
    'retrato', c.retrato - 'usuario_id'
  )
  from public.cotacoes c
  where c.token = p_token;
$$;

revoke all on function public.obter_proposta(uuid) from public;
grant execute on function public.obter_proposta(uuid) to anon, authenticated;

commit;
