-- ============================================================
-- Garimpo da Manda — upload de imagens pelo painel ADM
-- Rode no Supabase: SQL Editor > New query > cole tudo > Run
-- Cria o bucket público product-images e suas permissões.
-- Pode rodar mais de uma vez sem problema.
-- ============================================================

-- Bucket público: qualquer visitante pode ver as imagens,
-- mas só o usuário logado no painel ADM pode enviar/alterar/apagar.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Leitura pública das imagens do bucket
drop policy if exists "product-images leitura publica" on storage.objects;
create policy "product-images leitura publica"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

-- Envio só para usuário logado (painel ADM)
drop policy if exists "product-images envio adm" on storage.objects;
create policy "product-images envio adm"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

-- Alteração só para usuário logado (painel ADM)
drop policy if exists "product-images alteracao adm" on storage.objects;
create policy "product-images alteracao adm"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

-- Exclusão só para usuário logado (painel ADM)
drop policy if exists "product-images exclusao adm" on storage.objects;
create policy "product-images exclusao adm"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');
