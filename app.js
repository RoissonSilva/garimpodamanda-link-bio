// Página pública do link da bio.
(function () {
  var db = window.supabaseClient;
  var elLinks = document.getElementById("links");

  function mostrarEstado(texto) {
    elLinks.innerHTML = "";
    var p = document.createElement("p");
    p.className = "estado";
    p.textContent = texto;
    elLinks.appendChild(p);
  }

  if (!db) {
    mostrarEstado(
      "Página em configuração. Cole a URL e a chave anon do Supabase no arquivo config.js (veja o README)."
    );
    return;
  }

  function renderPerfil(perfil) {
    if (!perfil) return;
    if (perfil.name) {
      document.getElementById("nome").textContent = perfil.name;
      document.title = perfil.name + " | Achadinhos";
    }
    if (perfil.bio) document.getElementById("bio").textContent = perfil.bio;

    var avatar = document.getElementById("avatar");
    var fallback = document.getElementById("avatar-fallback");
    if (perfil.avatar_url) {
      avatar.src = perfil.avatar_url;
      avatar.style.display = "inline-block";
      fallback.style.display = "none";
      avatar.onerror = function () {
        avatar.style.display = "none";
        fallback.style.display = "block";
      };
    } else {
      fallback.style.display = "block";
      if (perfil.name) fallback.textContent = perfil.name.charAt(0).toUpperCase();
    }

    var social = document.getElementById("social");
    social.innerHTML = "";
    if (perfil.instagram) {
      var aInsta = document.createElement("a");
      aInsta.href = "https://instagram.com/" + perfil.instagram.replace(/^@/, "");
      aInsta.target = "_blank";
      aInsta.rel = "noopener";
      aInsta.textContent = "📷 Instagram";
      social.appendChild(aInsta);
    }
    if (perfil.tiktok) {
      var aTik = document.createElement("a");
      aTik.href = "https://www.tiktok.com/@" + perfil.tiktok.replace(/^@/, "");
      aTik.target = "_blank";
      aTik.rel = "noopener";
      aTik.textContent = "🎵 TikTok";
      social.appendChild(aTik);
    }
  }

  function botoesDoProduto(link) {
    // Um botão por loja que tiver link preenchido.
    var lojas = [
      { campo: "url_tiktok", rotulo: "Comprar no TikTok Shop", classe: "btn-loja-tiktok" },
      { campo: "url_shopee", rotulo: "Comprar na Shopee", classe: "btn-loja-shopee" },
      { campo: "url_mercado_livre", rotulo: "Comprar no Mercado Livre", classe: "btn-loja-mercado-livre" },
      { campo: "url_amazon", rotulo: "Comprar na Amazon", classe: "btn-loja-amazon" }
    ];
    var botoes = [];
    lojas.forEach(function (loja) {
      var url = (link[loja.campo] || "").trim();
      if (url && url !== "#") botoes.push({ url: url, rotulo: loja.rotulo, classe: loja.classe });
    });
    // Produto antigo, só com a coluna url: vira botão da loja dele.
    if (!botoes.length && link.url && link.url !== "#") {
      var porLoja = {
        tiktok_shop: lojas[0],
        shopee: lojas[1],
        mercado_livre: lojas[2],
        amazon: lojas[3]
      };
      var lojaAntiga = porLoja[link.store] || lojas[0];
      botoes.push({ url: link.url, rotulo: lojaAntiga.rotulo, classe: lojaAntiga.classe });
    }
    return botoes;
  }

  function renderLinks(links) {
    elLinks.innerHTML = "";
    if (!links.length) {
      mostrarEstado("Nenhum achadinho por aqui ainda. Volta logo! 🛒");
      return;
    }

    links.forEach(function (link) {
      var card = document.createElement("div");
      card.className = "link-card";

      var topo = document.createElement("div");
      topo.className = "link-card-topo";

      if (link.image_url) {
        var img = document.createElement("img");
        img.src = link.image_url;
        img.alt = link.title;
        img.loading = "lazy";
        img.onerror = function () {
          var fb = document.createElement("div");
          fb.className = "link-thumb-fallback";
          fb.textContent = "🛍️";
          img.replaceWith(fb);
        };
        topo.appendChild(img);
      } else {
        var fb2 = document.createElement("div");
        fb2.className = "link-thumb-fallback";
        fb2.textContent = "🛍️";
        topo.appendChild(fb2);
      }

      var info = document.createElement("div");
      info.className = "link-info";

      var titulo = document.createElement("div");
      titulo.className = "link-title";
      titulo.textContent = link.title;
      info.appendChild(titulo);
      topo.appendChild(info);
      card.appendChild(topo);

      var botoes = botoesDoProduto(link);
      var areaBotoes = document.createElement("div");
      areaBotoes.className = "link-botoes";

      if (!botoes.length) {
        var desativado = document.createElement("button");
        desativado.type = "button";
        desativado.className = "btn-loja btn-loja-desativado";
        desativado.textContent = "Link em breve";
        desativado.disabled = true;
        areaBotoes.appendChild(desativado);
      } else {
        botoes.forEach(function (botao) {
          var a = document.createElement("a");
          a.className = "btn-loja " + botao.classe;
          a.href = botao.url;
          a.target = "_blank";
          a.rel = "noopener sponsored";
          a.textContent = botao.rotulo;
          a.addEventListener("click", function () {
            // Conta o clique sem travar a abertura do link.
            db.rpc("increment_click", { link_id: link.id }).then(function () {});
          });
          areaBotoes.appendChild(a);
        });
      }

      card.appendChild(areaBotoes);
      elLinks.appendChild(card);
    });
  }

  db.from("profile")
    .select("*")
    .eq("id", 1)
    .single()
    .then(function (res) {
      if (!res.error) renderPerfil(res.data);
    });

  db.from("links")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .then(function (res) {
      if (res.error) {
        mostrarEstado("Não consegui carregar os achadinhos agora. Tenta de novo em instantes.");
        return;
      }
      renderLinks(res.data || []);
    });
})();
