-- ============================================================
-- Garimpo da Manda — links por loja em cada produto
-- Rode no Supabase: SQL Editor > New query > cole tudo > Run
-- Adiciona as colunas de link de cada loja na tabela links.
-- Pode rodar mais de uma vez sem problema.
-- ============================================================

alter table public.links add column if not exists url_tiktok text not null default '';
alter table public.links add column if not exists url_shopee text not null default '';
alter table public.links add column if not exists url_mercado_livre text not null default '';
alter table public.links add column if not exists url_amazon text not null default '';
