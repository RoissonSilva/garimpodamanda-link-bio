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

  function renderLinks(links) {
    elLinks.innerHTML = "";
    if (!links.length) {
      mostrarEstado("Nenhum achadinho por aqui ainda. Volta logo! 🛒");
      return;
    }

    links.forEach(function (link) {
      var card = document.createElement("a");
      card.className = "link-card";
      card.href = link.url || "#";
      card.target = "_blank";
      card.rel = "noopener sponsored";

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
        card.appendChild(img);
      } else {
        var fb2 = document.createElement("div");
        fb2.className = "link-thumb-fallback";
        fb2.textContent = "🛍️";
        card.appendChild(fb2);
      }

      var info = document.createElement("div");
      info.className = "link-info";

      var titulo = document.createElement("div");
      titulo.className = "link-title";
      titulo.textContent = link.title;
      info.appendChild(titulo);

      var badge = document.createElement("span");
      badge.className = "store-badge";
      badge.textContent = window.LOJAS[link.store] || window.LOJAS.outro;
      info.appendChild(badge);

      card.appendChild(info);

      var cta = document.createElement("span");
      cta.className = "link-cta";
      cta.textContent = "Ver oferta";
      card.appendChild(cta);

      card.addEventListener("click", function () {
        // Conta o clique sem travar a abertura do link.
        db.rpc("increment_click", { link_id: link.id }).then(function () {});
      });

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
