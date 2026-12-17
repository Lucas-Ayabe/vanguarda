begin;

alter table public.lista_veiculos_modelos
  drop constraint if exists lista_veiculos_modelos_marca_id_modelo_normalizado_key;

alter table public.lista_veiculos_modelos
  add constraint lista_veiculos_modelos_marca_id_modelo_key unique (marca_id, modelo);

commit;
