-- ============================================================
-- Garimpo da Manda — Link da Bio
-- Rode este arquivo inteiro no Supabase:
--   Painel do Supabase > SQL Editor > New query > cole tudo > Run
-- ============================================================

-- ---------- Tabela do perfil (uma linha só) ----------
create table if not exists public.profile (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Garimpo da Manda',
  bio text not null default '🛒 Achadinhos úteis pra casa e cozinha',
  avatar_url text default '',
  instagram text default 'garimpodamanda',
  tiktok text default 'garimpodamanda',
  updated_at timestamptz not null default now()
);

-- ---------- Tabela de links/produtos ----------
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null default '#', -- coluna antiga, mantida por compatibilidade
  url_tiktok text not null default '',
  url_shopee text not null default '',
  url_mercado_livre text not null default '',
  url_amazon text not null default '',
  image_url text default '',
  store text not null default 'outro'
    check (store in ('tiktok_shop', 'mercado_livre', 'shopee', 'amazon', 'outro')),
  active boolean not null default true,
  sort_order integer not null default 0,
  clicks integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists links_sort_idx on public.links (sort_order, created_at);

-- Para quem já tinha criado a tabela antes dos links por loja:
alter table public.links add column if not exists url_tiktok text not null default '';
alter table public.links add column if not exists url_shopee text not null default '';
alter table public.links add column if not exists url_mercado_livre text not null default '';
alter table public.links add column if not exists url_amazon text not null default '';

-- ---------- Segurança (RLS) ----------
alter table public.profile enable row level security;
alter table public.links enable row level security;

-- Leitura pública (qualquer visitante vê a página)
drop policy if exists "profile leitura publica" on public.profile;
create policy "profile leitura publica"
  on public.profile for select
  using (true);

drop policy if exists "links leitura publica" on public.links;
create policy "links leitura publica"
  on public.links for select
  using (true);

-- Escrita só para usuário logado (painel ADM)
drop policy if exists "profile escrita adm" on public.profile;
create policy "profile escrita adm"
  on public.profile for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "links escrita adm" on public.links;
create policy "links escrita adm"
  on public.links for all
  to authenticated
  using (true)
  with check (true);

-- ---------- Contagem de cliques ----------
-- Visitante não pode editar a tabela, então o clique passa por
-- esta função, que só soma +1 no contador do link clicado.
create or replace function public.increment_click(link_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.links
     set clicks = clicks + 1
   where id = link_id and active = true;
$$;

revoke all on function public.increment_click(uuid) from public;
grant execute on function public.increment_click(uuid) to anon, authenticated;

-- ---------- Dados iniciais ----------
insert into public.profile (id, name, bio, avatar_url, instagram, tiktok)
values (
  1,
  'Garimpo da Manda',
  '🛒 Achadinhos úteis pra casa e cozinha',
  '',
  'garimpodamanda',
  'garimpodamanda'
)
on conflict (id) do nothing;

-- Produtos atuais. Cole os links de cada loja (TikTok Shop, Shopee,
-- Mercado Livre e Amazon) no painel ADM; pode preencher só as que tiver.
insert into public.links (title, url, image_url, store, active, sort_order)
select * from (values
  ('Copo térmico 1200ml com canudo', '#', '', 'tiktok_shop', true, 1),
  ('Triturador de alimentos manual 500ml', '#', '', 'tiktok_shop', true, 2),
  ('Descascador elétrico de uvas e frutas', '#', '', 'tiktok_shop', true, 3)
) as seed(title, url, image_url, store, active, sort_order)
where not exists (select 1 from public.links);

-- Permissões de acesso via API (RLS continua valendo por cima)
grant select on public.profile to anon, authenticated;
grant select, insert, update, delete on public.profile to authenticated;
grant select on public.links to anon, authenticated;
grant select, insert, update, delete on public.links to authenticated;

-- ---------- Upload de imagens (Supabase Storage) ----------
-- Bucket público product-images: visitante vê as imagens,
-- só o usuário logado no painel ADM envia/altera/apaga.
-- (Banco já criado? Rode migration-storage-imagens.sql, que é este trecho.)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product-images leitura publica" on storage.objects;
create policy "product-images leitura publica"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product-images envio adm" on storage.objects;
create policy "product-images envio adm"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "product-images alteracao adm" on storage.objects;
create policy "product-images alteracao adm"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "product-images exclusao adm" on storage.objects;
create policy "product-images exclusao adm"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');
