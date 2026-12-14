# Garimpo da Manda — Link da Bio

Sistema próprio de link da bio: página pública com os produtos e painel
ADM para você alterar tudo sozinho, sem mexer em código depois de pronto.

- **Página pública:** `index.html` (é esse link que vai na bio)
- **Painel ADM:** `admin.html` (ex.: `seusite.vercel.app/admin`)
- **Banco de dados:** Supabase (grátis)
- **Hospedagem:** Vercel (grátis)

---

## Passo 1 — Criar o banco no Supabase (grátis)

1. Entre em [supabase.com](https://supabase.com) e clique em **Start your project**.
2. Faça login (pode ser com a conta do GitHub).
3. Clique em **New project**, dê um nome (ex.: `garimpodamanda`),
   crie uma senha forte para o banco e guarde essa senha.
4. Escolha a região mais perto do Brasil (ex.: **South America (São Paulo)**)
   e clique em **Create new project**. Espera uns 2 minutos até ficar pronto.

## Passo 2 — Criar as tabelas

1. No menu da esquerda do Supabase, clique em **SQL Editor**.
2. Clique em **New query**.
3. Abra o arquivo **`supabase-schema.sql`** deste projeto, copie **tudo**
   e cole no editor.
4. Clique em **Run**. Tem que aparecer "Success".

Isso cria as tabelas do perfil e dos links, a segurança (visitante só lê,
só você logado altera), a contagem de cliques, o espaço de imagens
(bucket público `product-images`, para enviar foto do produto e do
perfil direto do celular pelo painel) e já deixa os 3 produtos
atuais cadastrados (copo térmico, triturador e descascador de uvas),
com os links vazios para você preencher depois no painel.

## Passo 3 — Criar seu usuário do painel ADM

1. No menu da esquerda, clique em **Authentication**.
2. Clique em **Add user** → **Create new user**.
3. Coloque seu e-mail e uma senha. Marque **Auto Confirm User**.
4. Clique em **Create user**.

É esse e-mail e senha que você vai usar para entrar no painel ADM.

> Dica: em **Authentication > Providers > Email**, desmarque
> "Allow new users to sign up" para ninguém mais conseguir criar conta.

## Passo 4 — Pegar as chaves e colar no config.js

1. No Supabase, vá em **Project Settings** (engrenagem) → **API**.
2. Copie a **Project URL** (algo como `https://abcdefgh.supabase.co`).
3. Copie a chave **`anon` `public`**.
4. Abra o arquivo **`config.js`** deste projeto e cole nos lugares indicados:

```js
window.SUPABASE_URL = "https://abcdefgh.supabase.co";
window.SUPABASE_ANON_KEY = "eyJhbGciOi...";
```

⚠️ **Nunca** cole a chave `service_role` no site. Só a `anon public`.

## Passo 5 — Publicar na Vercel

O código já está no GitHub, então:

1. Entre em [vercel.com](https://vercel.com) e faça login com o GitHub.
2. Clique em **Add New…** → **Project**.
3. Importe o repositório **`garimpodamanda-link-bio`**.
4. Não mude nada nas configurações (é site estático, sem build) e clique
   em **Deploy**.
5. Pronto: a Vercel te dá um endereço tipo
   `garimpodamanda-link-bio.vercel.app`. É esse endereço que vai na bio
   do Instagram e do TikTok.

Toda vez que o código mudar no GitHub, a Vercel publica sozinha.

## Passo 6 — Usar o painel ADM

1. Abra `seusite.vercel.app/admin` e entre com o e-mail e senha do Passo 3.
2. Em **Perfil**, ajuste nome, bio e os @. A foto/logo você escolhe
   direto da galeria do celular em **Foto/logo do celular** (aparece a
   prévia na hora; o envio acontece ao tocar em **Salvar perfil**).
   Se preferir, também pode colar a URL de uma imagem no campo opcional.
3. Em **Novo link/produto**, cadastre o título, escolha a **foto do
   produto direto da galeria do celular** (com prévia; o envio acontece
   ao tocar em **Salvar link** — ou cole a URL da foto no campo
   opcional) e cole
   o link de afiliado de **cada loja que você tiver**: TikTok Shop,
   Shopee, Mercado Livre e Amazon. Pode deixar vazio o que não tiver —
   na página pública só aparece botão para a loja com link preenchido
   (ex.: "Comprar na Shopee"). Se nenhum link estiver preenchido, o
   produto mostra "Link em breve". Salve.
4. Na lista **Meus links** você pode editar, excluir, subir/descer a ordem,
   ativar/desativar e ver quantos cliques cada produto recebeu.

Preencha os links reais de afiliado dos 3 produtos iniciais, loja por loja.

> **Já tinha criado o banco antes?** Se o seu Supabase já existia antes
> dos links por loja, rode o arquivo **`migration-links-lojas.sql`** no
> SQL Editor (SQL Editor → New query → cole tudo → Run) para adicionar
> as colunas `url_tiktok`, `url_shopee`, `url_mercado_livre` e
> `url_amazon`. E para liberar o envio de foto do celular pelo painel,
> rode também o **`migration-storage-imagens.sql`** (cria o bucket
> público `product-images`: visitante só vê as imagens, só você logado
> envia/altera/apaga). Quem cria o banco do zero com o
> `supabase-schema.sql` não precisa das migrations.

---

## Arquivos do projeto

| Arquivo | O que é |
|---|---|
| `index.html` + `app.js` | Página pública do link da bio |
| `admin.html` + `admin.js` | Painel ADM (login + edição) |
| `styles.css` | Visual rosa e amarelo |
| `config.js` | Suas chaves do Supabase |
| `supabase-client.js` | Conexão com o Supabase |
| `supabase-schema.sql` | Tabelas, segurança e dados iniciais |
| `migration-links-lojas.sql` | Só para banco já criado: adiciona as colunas de link por loja |
| `migration-storage-imagens.sql` | Só para banco já criado: cria o bucket de imagens do upload pelo painel |
| `vercel.json` | Configuração da Vercel |
