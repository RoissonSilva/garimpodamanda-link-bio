// Painel ADM do link da bio (Supabase Auth + CRUD).
(function () {
  var db = window.supabaseClient;

  var telaLogin = document.getElementById("tela-login");
  var telaPainel = document.getElementById("tela-painel");
  var linksCache = [];

  function mensagem(id, texto, tipo) {
    var el = document.getElementById(id);
    el.textContent = texto;
    el.className = "mensagem " + tipo;
    if (tipo === "ok") {
      setTimeout(function () { el.className = "mensagem"; }, 4000);
    }
  }

  if (!db) {
    mensagem(
      "login-mensagem",
      "Configuração pendente: cole a URL e a chave anon do Supabase no arquivo config.js (veja o README).",
      "erro"
    );
    return;
  }

  // ---------- Upload de imagens ----------
  var BUCKET_IMAGENS = "product-images";
  var previasTemporarias = {};

  function mostrarPrevia(idPrevia, origem) {
    var previa = document.getElementById(idPrevia);
    if (previasTemporarias[idPrevia]) {
      URL.revokeObjectURL(previasTemporarias[idPrevia]);
      delete previasTemporarias[idPrevia];
    }
    if (!origem) {
      previa.removeAttribute("src");
      previa.classList.add("oculto");
      return;
    }
    if (typeof origem !== "string") {
      origem = URL.createObjectURL(origem);
      previasTemporarias[idPrevia] = origem;
    }
    previa.src = origem;
    previa.classList.remove("oculto");
  }

  function configurarPrevia(idArquivo, idUrl, idPrevia) {
    var arquivo = document.getElementById(idArquivo);
    var url = document.getElementById(idUrl);
    arquivo.addEventListener("change", function () {
      mostrarPrevia(idPrevia, arquivo.files[0] || url.value.trim());
    });
    url.addEventListener("input", function () {
      if (!arquivo.files[0]) mostrarPrevia(idPrevia, url.value.trim());
    });
  }

  configurarPrevia("perfil-foto-arquivo", "perfil-foto", "perfil-foto-previa");
  configurarPrevia("link-imagem-arquivo", "link-imagem", "link-imagem-previa");

  function extensaoArquivo(arquivo) {
    var nome = arquivo.name || "";
    var extensao = nome.indexOf(".") >= 0 ? nome.split(".").pop().toLowerCase() : "";
    extensao = extensao.replace(/[^a-z0-9]/g, "");
    if (extensao) return extensao;
    var porTipo = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "image/avif": "avif",
      "image/heic": "heic",
      "image/heif": "heif"
    };
    return porTipo[arquivo.type] || "jpg";
  }

  function enviarImagem(arquivo, pasta) {
    if (!arquivo.type || arquivo.type.indexOf("image/") !== 0) {
      return Promise.reject(new Error("Escolha um arquivo de imagem válido."));
    }
    if (arquivo.size > 10 * 1024 * 1024) {
      return Promise.reject(new Error("A imagem é muito grande. Escolha uma imagem de até 10 MB."));
    }

    var nomeUnico =
      pasta + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 10) +
      "." + extensaoArquivo(arquivo);

    return db.storage
      .from(BUCKET_IMAGENS)
      .upload(nomeUnico, arquivo, {
        cacheControl: "3600",
        upsert: false,
        contentType: arquivo.type
      })
      .then(function (res) {
        if (res.error) {
          var detalhe = res.error.message || "";
          if (/bucket.*not found|not found.*bucket/i.test(detalhe)) {
            throw new Error(
              "O espaço de imagens ainda não foi criado no Supabase. Rode o arquivo migration-storage-imagens.sql no SQL Editor e tente de novo."
            );
          }
          throw new Error("Não consegui enviar a imagem. Confira a internet e tente de novo. (" + detalhe + ")");
        }
        var publica = db.storage.from(BUCKET_IMAGENS).getPublicUrl(nomeUnico);
        if (!publica.data || !publica.data.publicUrl) {
          throw new Error("A imagem foi enviada, mas não consegui pegar o endereço dela. Tente salvar de novo.");
        }
        return publica.data.publicUrl;
      });
  }

  function definirBotaoOcupado(botao, ocupado, textoOcupado, textoNormal) {
    botao.disabled = ocupado;
    botao.textContent = ocupado ? textoOcupado : textoNormal;
  }

  // ---------- Login / sessão ----------
  function mostrarPainel() {
    telaLogin.classList.add("oculto");
    telaPainel.classList.remove("oculto");
    carregarPerfil();
    carregarLinks();
  }

  function mostrarLogin() {
    telaPainel.classList.add("oculto");
    telaLogin.classList.remove("oculto");
  }

  db.auth.getSession().then(function (res) {
    if (res.data && res.data.session) mostrarPainel();
    else mostrarLogin();
  });

  document.getElementById("btn-login").addEventListener("click", function () {
    var email = document.getElementById("login-email").value.trim();
    var senha = document.getElementById("login-senha").value;
    if (!email || !senha) {
      mensagem("login-mensagem", "Preenche o e-mail e a senha.", "erro");
      return;
    }
    db.auth
      .signInWithPassword({ email: email, password: senha })
      .then(function (res) {
        if (res.error) {
          mensagem("login-mensagem", "Não consegui entrar: " + res.error.message, "erro");
          return;
        }
        mostrarPainel();
      });
  });

  document.getElementById("login-senha").addEventListener("keydown", function (e) {
    if (e.key === "Enter") document.getElementById("btn-login").click();
  });

  document.getElementById("btn-sair").addEventListener("click", function () {
    db.auth.signOut().then(mostrarLogin);
  });

  // ---------- Perfil ----------
  function carregarPerfil() {
    db.from("profile")
      .select("*")
      .eq("id", 1)
      .single()
      .then(function (res) {
        if (res.error || !res.data) return;
        document.getElementById("perfil-nome").value = res.data.name || "";
        document.getElementById("perfil-bio").value = res.data.bio || "";
        document.getElementById("perfil-foto").value = res.data.avatar_url || "";
        mostrarPrevia("perfil-foto-previa", res.data.avatar_url || "");
        document.getElementById("perfil-instagram").value = res.data.instagram || "";
        document.getElementById("perfil-tiktok").value = res.data.tiktok || "";
      });
  }

  document.getElementById("btn-salvar-perfil").addEventListener("click", function () {
    var botao = this;
    var arquivo = document.getElementById("perfil-foto-arquivo").files[0];
    var dados = {
      id: 1,
      name: document.getElementById("perfil-nome").value.trim(),
      bio: document.getElementById("perfil-bio").value.trim(),
      avatar_url: document.getElementById("perfil-foto").value.trim(),
      instagram: document.getElementById("perfil-instagram").value.trim().replace(/^@/, ""),
      tiktok: document.getElementById("perfil-tiktok").value.trim().replace(/^@/, ""),
      updated_at: new Date().toISOString()
    };
    if (!dados.name) {
      mensagem("perfil-mensagem", "O nome não pode ficar vazio.", "erro");
      return;
    }

    definirBotaoOcupado(botao, true, arquivo ? "Enviando foto…" : "Salvando…", "Salvar perfil");
    var promessaFoto = arquivo
      ? enviarImagem(arquivo, "perfil").then(function (urlPublica) {
          dados.avatar_url = urlPublica;
          document.getElementById("perfil-foto").value = urlPublica;
        })
      : Promise.resolve();

    promessaFoto
      .then(function () {
        return db.from("profile").upsert(dados);
      })
      .then(function (res) {
        if (res.error) throw new Error("Erro ao salvar o perfil: " + res.error.message);
        document.getElementById("perfil-foto-arquivo").value = "";
        mostrarPrevia("perfil-foto-previa", dados.avatar_url);
        mensagem("perfil-mensagem", "Perfil salvo! ✅", "ok");
      })
      .catch(function (erro) {
        mensagem("perfil-mensagem", erro.message || "Não consegui salvar o perfil. Tente de novo.", "erro");
      })
      .then(function () {
        definirBotaoOcupado(botao, false, "", "Salvar perfil");
      });
  });

  // ---------- Links ----------
  function limparFormularioLink() {
    document.getElementById("link-id").value = "";
    document.getElementById("link-titulo").value = "";
    document.getElementById("link-url-tiktok").value = "";
    document.getElementById("link-url-shopee").value = "";
    document.getElementById("link-url-mercado-livre").value = "";
    document.getElementById("link-url-amazon").value = "";
    document.getElementById("link-imagem").value = "";
    document.getElementById("link-imagem-arquivo").value = "";
    mostrarPrevia("link-imagem-previa", "");
    document.getElementById("link-ativo").checked = true;
    document.getElementById("form-link-titulo").textContent = "Novo link/produto";
    document.getElementById("btn-cancelar-edicao").classList.add("oculto");
  }

  document.getElementById("btn-cancelar-edicao").addEventListener("click", limparFormularioLink);

  document.getElementById("btn-salvar-link").addEventListener("click", function () {
    var botao = this;
    var id = document.getElementById("link-id").value;
    var arquivo = document.getElementById("link-imagem-arquivo").files[0];
    var urlTiktok = document.getElementById("link-url-tiktok").value.trim();
    var urlShopee = document.getElementById("link-url-shopee").value.trim();
    var urlMercadoLivre = document.getElementById("link-url-mercado-livre").value.trim();
    var urlAmazon = document.getElementById("link-url-amazon").value.trim();
    var dados = {
      title: document.getElementById("link-titulo").value.trim(),
      url_tiktok: urlTiktok,
      url_shopee: urlShopee,
      url_mercado_livre: urlMercadoLivre,
      url_amazon: urlAmazon,
      // Colunas antigas mantidas por compatibilidade:
      url: urlTiktok || urlShopee || urlMercadoLivre || urlAmazon || "#",
      store: urlTiktok ? "tiktok_shop" : urlShopee ? "shopee" : urlMercadoLivre ? "mercado_livre" : "outro",
      image_url: document.getElementById("link-imagem").value.trim(),
      active: document.getElementById("link-ativo").checked,
      updated_at: new Date().toISOString()
    };
    if (!dados.title) {
      mensagem("link-mensagem", "O título não pode ficar vazio.", "erro");
      return;
    }

    definirBotaoOcupado(botao, true, arquivo ? "Enviando foto…" : "Salvando…", "Salvar link");
    var promessaFoto = arquivo
      ? enviarImagem(arquivo, "produtos").then(function (urlPublica) {
          dados.image_url = urlPublica;
          document.getElementById("link-imagem").value = urlPublica;
        })
      : Promise.resolve();

    promessaFoto
      .then(function () {
        if (id) return db.from("links").update(dados).eq("id", id);
        var maiorOrdem = linksCache.reduce(function (max, l) {
          return Math.max(max, l.sort_order || 0);
        }, 0);
        dados.sort_order = maiorOrdem + 1;
        return db.from("links").insert(dados);
      })
      .then(function (res) {
        if (res.error) throw new Error("Erro ao salvar: " + res.error.message);
        mensagem("link-mensagem", id ? "Link atualizado! ✅" : "Link adicionado! ✅", "ok");
        limparFormularioLink();
        carregarLinks();
      })
      .catch(function (erro) {
        mensagem("link-mensagem", erro.message || "Não consegui salvar. Tente de novo.", "erro");
      })
      .then(function () {
        definirBotaoOcupado(botao, false, "", "Salvar link");
      });
  });

  function editarLink(link) {
    document.getElementById("link-id").value = link.id;
    document.getElementById("link-titulo").value = link.title || "";
    // Produto antigo (só coluna url): mostra o link no campo da loja dele.
    var legado = link.url && link.url !== "#" ? link.url : "";
    document.getElementById("link-url-tiktok").value =
      link.url_tiktok || (link.store === "tiktok_shop" ? legado : "");
    document.getElementById("link-url-shopee").value =
      link.url_shopee || (link.store === "shopee" ? legado : "");
    document.getElementById("link-url-mercado-livre").value =
      link.url_mercado_livre || (link.store === "mercado_livre" ? legado : "");
    document.getElementById("link-url-amazon").value =
      link.url_amazon || (link.store === "amazon" ? legado : "");
    document.getElementById("link-imagem").value = link.image_url || "";
    document.getElementById("link-imagem-arquivo").value = "";
    mostrarPrevia("link-imagem-previa", link.image_url || "");
    document.getElementById("link-ativo").checked = !!link.active;
    document.getElementById("form-link-titulo").textContent = "Editar link/produto";
    document.getElementById("btn-cancelar-edicao").classList.remove("oculto");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function excluirLink(link) {
    if (!confirm('Excluir "' + link.title + '"? Essa ação não tem volta.')) return;
    db.from("links")
      .delete()
      .eq("id", link.id)
      .then(function (res) {
        if (res.error) {
          alert("Erro ao excluir: " + res.error.message);
          return;
        }
        carregarLinks();
      });
  }

  function moverLink(indice, direcao) {
    var outro = indice + direcao;
    if (outro < 0 || outro >= linksCache.length) return;
    var a = linksCache[indice];
    var b = linksCache[outro];
    // Troca as ordens; se forem iguais, força valores distintos.
    var ordemA = a.sort_order;
    var ordemB = b.sort_order;
    if (ordemA === ordemB) {
      ordemA = indice + 1;
      ordemB = outro + 1;
    }
    Promise.all([
      db.from("links").update({ sort_order: ordemB }).eq("id", a.id),
      db.from("links").update({ sort_order: ordemA }).eq("id", b.id)
    ]).then(function (resultados) {
      var erro = resultados.find(function (r) { return r.error; });
      if (erro) alert("Erro ao reordenar: " + erro.error.message);
      carregarLinks();
    });
  }

  function botaoMini(texto, classe, aoClicar) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-mini" + (classe ? " " + classe : "");
    btn.textContent = texto;
    btn.addEventListener("click", aoClicar);
    return btn;
  }

  function renderLinks() {
    var lista = document.getElementById("lista-links");
    lista.innerHTML = "";
    if (!linksCache.length) {
      var p = document.createElement("p");
      p.className = "estado";
      p.textContent = "Nenhum link ainda. Adiciona o primeiro no formulário acima.";
      lista.appendChild(p);
      return;
    }

    linksCache.forEach(function (link, indice) {
      var item = document.createElement("div");
      item.className = "link-item" + (link.active ? "" : " inativo");

      var topo = document.createElement("div");
      topo.className = "link-item-topo";

      if (link.image_url) {
        var img = document.createElement("img");
        img.src = link.image_url;
        img.alt = "";
        topo.appendChild(img);
      }

      var info = document.createElement("div");
      info.className = "link-info";
      var titulo = document.createElement("div");
      titulo.className = "link-item-titulo";
      titulo.textContent = link.title;
      info.appendChild(titulo);

      var meta = document.createElement("div");
      meta.className = "link-item-meta";
      var lojasComLink = [];
      if (link.url_tiktok) lojasComLink.push("TikTok Shop");
      if (link.url_shopee) lojasComLink.push("Shopee");
      if (link.url_mercado_livre) lojasComLink.push("Mercado Livre");
      if (link.url_amazon) lojasComLink.push("Amazon");
      if (!lojasComLink.length && link.url && link.url !== "#") {
        lojasComLink.push(window.LOJAS[link.store] || window.LOJAS.outro);
      }
      meta.textContent =
        (lojasComLink.length ? lojasComLink.join(" · ") : "Sem link ainda") +
        (link.active ? "" : " · inativo");
      info.appendChild(meta);
      topo.appendChild(info);

      var cliques = document.createElement("span");
      cliques.className = "cliques";
      cliques.textContent = "👆 " + (link.clicks || 0) + " cliques";
      topo.appendChild(cliques);

      item.appendChild(topo);

      var acoes = document.createElement("div");
      acoes.className = "link-item-acoes";
      acoes.appendChild(botaoMini("⬆ Subir", "", function () { moverLink(indice, -1); }));
      acoes.appendChild(botaoMini("⬇ Descer", "", function () { moverLink(indice, 1); }));
      acoes.appendChild(botaoMini("✏️ Editar", "", function () { editarLink(link); }));
      acoes.appendChild(botaoMini("🗑 Excluir", "perigo", function () { excluirLink(link); }));
      item.appendChild(acoes);

      lista.appendChild(item);
    });
  }

  function carregarLinks() {
    db.from("links")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .then(function (res) {
        if (res.error) {
          document.getElementById("lista-links").innerHTML =
            '<p class="estado">Erro ao carregar: ' + res.error.message + "</p>";
          return;
        }
        linksCache = res.data || [];
        renderLinks();
      });
  }
})();
