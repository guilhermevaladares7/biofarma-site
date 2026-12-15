(function () {
  const demo = document.getElementById("receita-demo");
  const seletor = document.getElementById("formula-rotulo");
  if (!demo || !seletor || typeof PRODUTOS === "undefined") {
    return;
  }
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const campoNome = document.getElementById("nome-rotulo");
  const etiqueta = document.getElementById("etiqueta");
  const fotoRotulo = document.getElementById("foto-rotulo");
  const pedirRotulo = document.getElementById("pedir-rotulo");
  const receita = document.getElementById("receita");
  const caneta = document.getElementById("caneta");
  const enviado = document.getElementById("enviado");
  const assinatura = receita.querySelector(".assinatura path");
  const linhas = {};
  receita.querySelectorAll("[data-linha]").forEach(function (el) {
    linhas[el.getAttribute("data-linha")] = el;
  });
  const NOME_EXEMPLO = "Maria Aparecida";
  let geracao = 0;
  let jaRodou = false;
  let rodando = false;

  PRODUTOS.forEach(function (produto) {
    const opcao = document.createElement("option");
    opcao.value = produto.id;
    opcao.textContent = produto.nome;
    seletor.appendChild(opcao);
  });
  seletor.value = "vitamina-d3";
  if (!seletor.value) {
    seletor.value = PRODUTOS[0].id;
  }
  document.getElementById("etiqueta-data").textContent = new Date().toLocaleDateString("pt-BR");

  function produtoAtual() {
    return PRODUTOS.find(function (p) {
      return p.id === seletor.value;
    });
  }

  function nomeAtual() {
    const nome = campoNome.value.trim();
    if (nome) {
      return nome;
    }
    return NOME_EXEMPLO;
  }

  function opcaoPadrao(forma) {
    let opcao = forma.opcoes.find(function (o) {
      return o.quantidade === 60;
    });
    if (!opcao) {
      opcao = forma.opcoes[0];
    }
    return opcao;
  }

  function quantidadeTexto(produto) {
    const forma = produto.formas[0];
    const opcao = opcaoPadrao(forma);
    if (opcao.rotulo) {
      return opcao.rotulo;
    }
    if (forma.unidade === "g") {
      return opcao.quantidade + " g";
    }
    return opcao.quantidade + " " + forma.unidade;
  }

  function viaTexto(produto) {
    if (produto.formas[0].nome === "Creme") {
      return "uso externo";
    }
    return "uso oral";
  }

  function usoTexto(produto) {
    if (!produto.modoDeUso) {
      return "Conforme orientação";
    }
    let texto = produto.modoDeUso.split(/,? ou conforme/)[0];
    texto = texto.split(". ")[0];
    texto = texto.replace(/\.$/, "").trim();
    if (texto.length > 34) {
      texto = texto.slice(0, 32).replace(/[ ,]+\S*$/, "") + "…";
    }
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  function preencherReceita() {
    const produto = produtoAtual();
    linhas.paciente.textContent = "Paciente: " + nomeAtual();
    linhas.formula.textContent = produto.nome;
    linhas.qtd.textContent = quantidadeTexto(produto) + " · " + viaTexto(produto);
    linhas.uso.textContent = usoTexto(produto);
  }

  function preencherEtiqueta() {
    const produto = produtoAtual();
    document.getElementById("etiqueta-nome").textContent = nomeAtual();
    document.getElementById("etiqueta-formula").textContent = produto.nome;
    let via = "Uso oral";
    if (viaTexto(produto) === "uso externo") {
      via = "Uso externo";
    }
    document.getElementById("etiqueta-detalhes").textContent = quantidadeTexto(produto) + " · " + via;
    const nome = campoNome.value.trim();
    let mensagem = "Olá! Quero um orçamento de " + produto.nome + ".";
    if (nome) {
      mensagem = "Olá! Sou " + nome + " e quero um orçamento de " + produto.nome + ".";
    }
    pedirRotulo.href = window.linkWhatsapp(mensagem);
  }

  function trocarFoto() {
    const produto = produtoAtual();
    if (fotoRotulo.getAttribute("src") === produto.foto) {
      return;
    }
    fotoRotulo.classList.add("trocando");
    setTimeout(function () {
      fotoRotulo.src = produto.foto;
      fotoRotulo.alt = "Pote de " + produto.nome + " da Biofarma";
      fotoRotulo.classList.remove("trocando");
    }, 250);
  }

  function esconderLinha(el) {
    el.style.clipPath = "inset(-8px 100% -12px -8px)";
  }

  function mostrarLinha(el) {
    el.style.clipPath = "none";
  }

  function esperar(ms) {
    return new Promise(function (resolver) {
      setTimeout(resolver, ms);
    });
  }

  function moverCaneta(x, y) {
    caneta.style.transform = "translate(" + x + "px, " + (y - 26) + "px)";
  }

  function posicaoNaReceita(el) {
    let x = 0;
    let y = 0;
    let atual = el;
    while (atual && atual !== receita) {
      x += atual.offsetLeft;
      y += atual.offsetTop;
      atual = atual.offsetParent;
    }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }

  function escrever(el, minha, porLetra) {
    return new Promise(function (resolver) {
      const texto = el.textContent;
      const duracao = Math.max(260, texto.length * porLetra);
      const pos = posicaoNaReceita(el);
      caneta.classList.add("ativa");
      const t0 = performance.now();
      function quadro(agora) {
        if (minha !== geracao) {
          resolver(false);
          return;
        }
        const t = Math.min(1, (agora - t0) / duracao);
        const resto = (1 - t) * 100;
        el.style.clipPath = "inset(-8px " + resto + "% -12px -8px)";
        const balanco = Math.sin(t * texto.length * 1.7) * 3;
        moverCaneta(pos.x + pos.w * t, pos.y + pos.h * 0.72 + balanco);
        if (t < 1) {
          requestAnimationFrame(quadro);
        } else {
          mostrarLinha(el);
          resolver(true);
        }
      }
      requestAnimationFrame(quadro);
    });
  }

  function assinar(minha) {
    return new Promise(function (resolver) {
      const comprimento = assinatura.getTotalLength();
      assinatura.style.strokeDasharray = String(comprimento);
      assinatura.style.strokeDashoffset = String(comprimento);
      const caixaAssinatura = receita.querySelector(".assinatura-caixa");
      const t0 = performance.now();
      const duracao = 700;
      function quadro(agora) {
        if (minha !== geracao) {
          resolver(false);
          return;
        }
        const t = Math.min(1, (agora - t0) / duracao);
        assinatura.style.strokeDashoffset = String(comprimento * (1 - t));
        const ponto = assinatura.getPointAtLength(comprimento * t);
        const pos = posicaoNaReceita(caixaAssinatura);
        const escala = pos.w / 160;
        moverCaneta(pos.x + ponto.x * escala, pos.y + ponto.y * escala);
        if (t < 1) {
          requestAnimationFrame(quadro);
        } else {
          caneta.classList.remove("ativa");
          resolver(true);
        }
      }
      requestAnimationFrame(quadro);
    });
  }

  function imprimirEtiqueta() {
    etiqueta.classList.remove("oculta");
    etiqueta.classList.remove("imprimindo");
    void etiqueta.offsetWidth;
    etiqueta.classList.add("imprimindo");
  }

  function mostrarTudo() {
    Object.keys(linhas).forEach(function (k) {
      mostrarLinha(linhas[k]);
    });
    assinatura.style.strokeDasharray = "";
    assinatura.style.strokeDashoffset = "";
    caneta.classList.remove("ativa");
    enviado.classList.add("visivel");
    etiqueta.classList.remove("oculta");
  }

  async function sequencia() {
    geracao = geracao + 1;
    const minha = geracao;
    rodando = true;
    preencherReceita();
    preencherEtiqueta();
    receita.classList.remove("escaneando");
    enviado.classList.remove("visivel");
    etiqueta.classList.add("oculta");
    const ordem = ["paciente", "formula", "qtd", "uso"];
    ordem.forEach(function (k) {
      esconderLinha(linhas[k]);
    });
    const comprimento = assinatura.getTotalLength();
    assinatura.style.strokeDasharray = String(comprimento);
    assinatura.style.strokeDashoffset = String(comprimento);
    await esperar(250);
    for (let i = 0; i < ordem.length; i++) {
      const ok = await escrever(linhas[ordem[i]], minha, 42);
      if (!ok) {
        return;
      }
      await esperar(110);
    }
    const assinou = await assinar(minha);
    if (!assinou) {
      return;
    }
    await esperar(250);
    if (minha !== geracao) {
      return;
    }
    receita.style.setProperty("--altura-receita", receita.offsetHeight + "px");
    receita.classList.add("escaneando");
    await esperar(650);
    if (minha !== geracao) {
      return;
    }
    enviado.classList.add("visivel");
    await esperar(450);
    if (minha !== geracao) {
      return;
    }
    imprimirEtiqueta();
    rodando = false;
  }

  async function reescrever(chaves) {
    if (rodando && !reduzir) {
      sequencia();
      return;
    }
    geracao = geracao + 1;
    const minha = geracao;
    preencherReceita();
    preencherEtiqueta();
    if (reduzir || !jaRodou) {
      return;
    }
    chaves.forEach(function (k) {
      esconderLinha(linhas[k]);
    });
    assinatura.style.strokeDasharray = "";
    assinatura.style.strokeDashoffset = "";
    etiqueta.classList.remove("oculta");
    enviado.classList.add("visivel");
    receita.classList.remove("escaneando");
    for (let i = 0; i < chaves.length; i++) {
      const ok = await escrever(linhas[chaves[i]], minha, 26);
      if (!ok) {
        return;
      }
    }
    caneta.classList.remove("ativa");
    imprimirEtiqueta();
    rodando = false;
  }

  seletor.addEventListener("change", function () {
    trocarFoto();
    reescrever(["formula", "qtd", "uso"]);
  });

  let espera = null;
  campoNome.addEventListener("input", function () {
    preencherEtiqueta();
    clearTimeout(espera);
    espera = setTimeout(function () {
      reescrever(["paciente"]);
    }, 380);
  });

  document.getElementById("montar").addEventListener("submit", function (e) {
    e.preventDefault();
    window.open(pedirRotulo.href, "_blank", "noopener");
  });

  document.addEventListener("pedido-montado", function (e) {
    if (seletor.value === e.detail.produto.id) {
      return;
    }
    seletor.value = e.detail.produto.id;
    trocarFoto();
    preencherReceita();
    preencherEtiqueta();
  });

  preencherReceita();
  preencherEtiqueta();

  if (reduzir || !("IntersectionObserver" in window)) {
    jaRodou = true;
    mostrarTudo();
    return;
  }
  Object.keys(linhas).forEach(function (k) {
    esconderLinha(linhas[k]);
  });
  const obs = new IntersectionObserver(function (entradas) {
    if (entradas[0].isIntersecting && !jaRodou) {
      jaRodou = true;
      obs.disconnect();
      sequencia();
    }
  }, { threshold: 0.45 });
  obs.observe(demo);
})();
