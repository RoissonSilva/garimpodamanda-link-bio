// Cria o cliente do Supabase usando as chaves do config.js.
// Se as chaves ainda forem os placeholders, retorna null e as
// páginas mostram um aviso de configuração pendente.
(function () {
  var url = window.SUPABASE_URL || "";
  var anonKey = window.SUPABASE_ANON_KEY || "";
  var configurado =
    url.indexOf("http") === 0 &&
    anonKey.length > 20 &&
    url.indexOf("COLE_AQUI") === -1 &&
    anonKey.indexOf("COLE_AQUI") === -1;

  window.SUPABASE_CONFIGURADO = configurado;
  window.supabaseClient = configurado
    ? window.supabase.createClient(url, anonKey)
    : null;

  window.LOJAS = {
    tiktok_shop: "TikTok Shop",
    mercado_livre: "Mercado Livre",
    shopee: "Shopee",
    amazon: "Amazon",
    outro: "Achadinho"
  };
})();
