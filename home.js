(function () {
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  function menorPreco(produto) {
    let menor = null;
    produto.formas.forEach(function (forma) {
      forma.opcoes.forEach(function (opcao) {
        if (typeof opcao.preco === "number") {
          if (menor === null || opcao.preco < menor) {
            menor = opcao.preco;
          }
        }
      });
    });
    return menor;
  }

  function descreverPrimeira(produto) {
    const forma = produto.formas[0];
    const opcao = forma.opcoes[0];
    let quantidade = "";
    if (opcao.rotulo) {
      quantidade = opcao.rotulo;
    } else if (forma.unidade === "g") {
      quantidade = opcao.quantidade + " g";
    } else {
      quantidade = opcao.quantidade + " " + forma.unidade;
    }
    let uso = "Uso oral";
    if (forma.nome === "Creme") {
      uso = "Uso externo";
    }
    return quantidade + " · " + uso;
  }

  const grade = document.getElementById("grade-home");
  if (grade && typeof PRODUTOS !== "undefined") {
    const comPreco = PRODUTOS.filter(function (p) {
      return menorPreco(p) !== null;
    });
    comPreco.slice(0, 8).forEach(function (produto, i) {
      const cartao = document.createElement("a");
      cartao.className = "cartao-produto";
      cartao.href = "loja.html#" + produto.id;
      cartao.setAttribute("data-revelar", "");
      cartao.setAttribute("data-tilt", "7");
      cartao.style.setProperty("--i", i % 4);
      const foto = document.createElement("div");
      foto.className = "foto";
      const img = document.createElement("img");
      img.src = produto.foto;
      img.alt = produto.nome;
      img.loading = "lazy";
      img.width = 600;
      img.height = 600;
      foto.appendChild(img);
      const info = document.createElement("div");
      info.className = "info";
      const titulo = document.createElement("h3");
      titulo.textContent = produto.nome;
      const resumo = document.createElement("p");
      resumo.textContent = produto.resumo;
      const linha = document.createElement("div");
      linha.className = "linha-preco";
      const preco = document.createElement("div");
      preco.className = "preco";
      const rotulo = document.createElement("small");
      let quantasOpcoes = 0;
      produto.formas.forEach(function (f) {
        quantasOpcoes = quantasOpcoes + f.opcoes.length;
      });
      if (quantasOpcoes > 1) {
        rotulo.textContent = "a partir de";
      } else {
        rotulo.textContent = "preço";
      }
      const valor = document.createElement("strong");
      valor.textContent = formatoReal.format(menorPreco(produto));
      preco.appendChild(rotulo);
      preco.appendChild(valor);
      const mais = document.createElement("span");
      mais.className = "mais";
      mais.setAttribute("aria-hidden", "true");
      mais.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      linha.appendChild(preco);
      linha.appendChild(mais);
      info.appendChild(titulo);
      info.appendChild(resumo);
      info.appendChild(linha);
      cartao.appendChild(foto);
      cartao.appendChild(info);
      grade.appendChild(cartao);
      window.ativarTilt(cartao);
    });
    window.revelar(grade.querySelectorAll("[data-revelar]"));
    const total = document.getElementById("total-produtos");
    if (total) {
      total.setAttribute("data-contar", String(PRODUTOS.length));
      total.textContent = String(PRODUTOS.length);
    }
  }

  const precoExemplo = document.querySelector("[data-preco-exemplo]");
  if (precoExemplo && typeof PRODUTOS !== "undefined") {
    const d3 = PRODUTOS.find(function (p) {
      return p.id === "vitamina-d3";
    });
    if (d3) {
      const opcao = d3.formas[0].opcoes.find(function (o) {
        return o.quantidade === 60;
      });
      if (opcao && typeof opcao.preco === "number") {
        precoExemplo.textContent = formatoReal.format(opcao.preco);
      }
    }
  }

  const mensagens = document.getElementById("mensagens");
  const passos = document.querySelectorAll("#passos .passo");
  if (mensagens) {
    const baloes = Array.from(mensagens.querySelectorAll(".balao"));
    const digitando = document.createElement("div");
    digitando.className = "digitando";
    digitando.setAttribute("aria-hidden", "true");
    digitando.innerHTML = "<i></i><i></i><i></i>";
    let timers = [];
    let rodando = false;

    function marcarPasso(n) {
      passos.forEach(function (p, i) {
        p.classList.remove("ativo");
        p.classList.remove("feito");
        if (i < n) {
          p.classList.add("feito");
        }
        if (i === n) {
          p.classList.add("ativo");
        }
      });
    }

    function limpar() {
      timers.forEach(clearTimeout);
      timers = [];
      baloes.forEach(function (b) {
        b.classList.remove("chegou");
      });
      if (digitando.parentNode) {
        digitando.remove();
      }
    }

    function tocar(rapido) {
      limpar();
      rodando = true;
      let tempo = 400;
      let digitar = 1400;
      let intervalo = 1100;
      if (rapido === true) {
        tempo = 150;
        digitar = 800;
        intervalo = 650;
      }
      baloes.forEach(function (balao) {
        const daLoja = balao.classList.contains("loja");
        if (daLoja) {
          timers.push(setTimeout(function () {
            mensagens.insertBefore(digitando, balao);
          }, tempo));
          tempo = tempo + digitar;
        }
        timers.push(setTimeout(function () {
          if (digitando.parentNode) {
            digitando.remove();
          }
          balao.classList.add("chegou");
          marcarPasso(parseInt(balao.getAttribute("data-passo"), 10));
        }, tempo));
        tempo = tempo + intervalo;
      });
      timers.push(setTimeout(function () {
        rodando = false;
      }, tempo));
    }

    if (reduzir || !("IntersectionObserver" in window)) {
      baloes.forEach(function (b) {
        b.classList.add("chegou");
      });
      marcarPasso(3);
    } else {
      const obs = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting && !rodando) {
          tocar();
          obs.disconnect();
        }
      }, { threshold: 0.4 });
      obs.observe(mensagens);
    }
    const rever = document.getElementById("rever-conversa");
    if (rever) {
      rever.addEventListener("click", function () {
        tocar(false);
      });
    }

    function escrever(balao, partes, hora) {
      balao.textContent = "";
      partes.forEach(function (parte) {
        if (parte.forte) {
          const forte = document.createElement("strong");
          forte.textContent = parte.texto;
          balao.appendChild(forte);
        } else {
          balao.appendChild(document.createTextNode(parte.texto));
        }
      });
      const span = document.createElement("span");
      span.className = "hora";
      span.textContent = hora;
      balao.appendChild(span);
    }

    const legendaConversa = document.getElementById("legenda-conversa");
    let esperaPedido = null;
    document.addEventListener("pedido-montado", function (e) {
      const produto = e.detail.produto;
      const opcao = e.detail.opcao;
      const descricao = produto.nome + ", " + opcao.quantidade + " cápsulas";
      escrever(baloes[0], [{ texto: "Olá! Montei pelo site: " + descricao + "." }], "14:02");
      escrever(baloes[1], [{ texto: "Boa tarde! " + descricao + ": " }, { texto: formatoReal.format(opcao.preco), forte: true }, { texto: ". Posso manipular?" }], "14:03");
      if (legendaConversa) {
        legendaConversa.textContent = "Assim chega o seu pedido";
      }
      clearTimeout(esperaPedido);
      if (reduzir) {
        return;
      }
      esperaPedido = setTimeout(function () {
        tocar(true);
      }, 450);
    });
  }

  const seletor = document.getElementById("formula-rotulo");
  const campoNome = document.getElementById("nome-rotulo");
  const etiqueta = document.getElementById("etiqueta");
  const fotoRotulo = document.getElementById("foto-rotulo");
  const pedirRotulo = document.getElementById("pedir-rotulo");
  if (seletor && typeof PRODUTOS !== "undefined") {
    PRODUTOS.forEach(function (produto) {
      const opcao = document.createElement("option");
      opcao.value = produto.id;
      opcao.textContent = produto.nome;
      seletor.appendChild(opcao);
    });
    seletor.value = "vitamina-d3";
    document.getElementById("etiqueta-data").textContent = new Date().toLocaleDateString("pt-BR");
    let temporizador = null;

    function imprimir() {
      etiqueta.classList.remove("imprimindo");
      void etiqueta.offsetWidth;
      etiqueta.classList.add("imprimindo");
    }

    function atualizar(trocou) {
      const produto = PRODUTOS.find(function (p) {
        return p.id === seletor.value;
      });
      if (!produto) {
        return;
      }
      const nome = campoNome.value.trim();
      let mostrado = "Maria Aparecida";
      if (nome) {
        mostrado = nome;
      }
      document.getElementById("etiqueta-nome").textContent = mostrado;
      document.getElementById("etiqueta-formula").textContent = produto.nome;
      document.getElementById("etiqueta-detalhes").textContent = descreverPrimeira(produto);
      if (trocou) {
        fotoRotulo.classList.add("trocando");
        setTimeout(function () {
          fotoRotulo.src = produto.foto;
          fotoRotulo.alt = "Pote de " + produto.nome + " da Biofarma";
          fotoRotulo.classList.remove("trocando");
        }, 250);
        imprimir();
      }
      let mensagem = "Olá! Quero um orçamento de " + produto.nome + ".";
      if (nome) {
        mensagem = "Olá! Sou " + nome + " e quero um orçamento de " + produto.nome + ".";
      }
      pedirRotulo.href = window.linkWhatsapp(mensagem);
    }

    seletor.addEventListener("change", function () {
      atualizar(true);
    });
    campoNome.addEventListener("input", function () {
      atualizar(false);
      clearTimeout(temporizador);
      temporizador = setTimeout(imprimir, 450);
    });
    document.getElementById("montar").addEventListener("submit", function (e) {
      e.preventDefault();
      window.open(pedirRotulo.href, "_blank", "noopener");
    });
    atualizar(false);
    document.addEventListener("pedido-montado", function (e) {
      if (seletor.value !== e.detail.produto.id) {
        seletor.value = e.detail.produto.id;
        atualizar(true);
      }
    });
  }

  const trilha = document.getElementById("trilha");
  if (trilha) {
    const balanca = document.getElementById("visor-balanca");
    const capsulas = document.getElementById("visor-capsulas");
    function animarNumero(el, final, casas, sufixo, atraso, duracao) {
      if (reduzir) {
        el.textContent = final.toFixed(casas).replace(".", ",") + sufixo;
        return;
      }
      setTimeout(function () {
        const t0 = performance.now();
        function passo(agora) {
          const p = Math.min(1, (agora - t0) / duracao);
          const e = 1 - Math.pow(1 - p, 3);
          el.textContent = (final * e).toFixed(casas).replace(".", ",") + sufixo;
          if (p < 1) {
            requestAnimationFrame(passo);
          }
        }
        requestAnimationFrame(passo);
      }, atraso);
    }
    function ativar() {
      trilha.classList.add("ativa");
      animarNumero(balanca, 0.25, 4, " g", 500, 1600);
      animarNumero(capsulas, 60, 0, " cápsulas", 1100, 1500);
    }
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting) {
          ativar();
          obs.disconnect();
        }
      }, { threshold: 0.12 });
      obs.observe(trilha);
    } else {
      ativar();
    }
  }

  const tipos = document.getElementById("tipos");
  if (tipos) {
    const botoes = Array.from(tipos.querySelectorAll(".tipo"));
    const fotoTipo = document.getElementById("foto-tipo");
    const legendaTipo = document.getElementById("legenda-tipo");
    const linkTipo = document.getElementById("link-tipo");
    const tempo = 4500;
    let atual = 0;
    let ciclo = null;
    botoes.forEach(function (b) {
      const pre = new Image();
      pre.src = b.getAttribute("data-foto");
    });

    function mostrar(i) {
      atual = i;
      botoes.forEach(function (b, j) {
        if (j === i) {
          b.classList.add("ativo");
          b.setAttribute("aria-pressed", "true");
        } else {
          b.classList.remove("ativo");
          b.setAttribute("aria-pressed", "false");
        }
      });
      const b = botoes[i];
      const novaFoto = b.getAttribute("data-foto");
      legendaTipo.textContent = b.getAttribute("data-legenda");
      fotoTipo.alt = b.getAttribute("data-legenda");
      const link = b.getAttribute("data-link");
      if (link === "receita") {
        linkTipo.textContent = "Pedir orçamento →";
        linkTipo.href = window.linkWhatsapp("Olá! Quero fazer um orçamento. Vou enviar a foto da receita.");
        linkTipo.target = "_blank";
      } else {
        linkTipo.textContent = "Ver na loja →";
        linkTipo.href = "loja.html#" + link;
        linkTipo.removeAttribute("target");
      }
      if (!fotoTipo.src.endsWith(novaFoto)) {
        fotoTipo.classList.add("trocando");
        setTimeout(function () {
          fotoTipo.src = novaFoto;
          fotoTipo.classList.remove("trocando");
        }, 260);
      }
    }

    function parar() {
      clearInterval(ciclo);
      ciclo = null;
      tipos.classList.remove("rodando");
    }

    function rodar() {
      if (reduzir || ciclo) {
        return;
      }
      tipos.style.setProperty("--tempo-tipo", tempo + "ms");
      tipos.classList.add("rodando");
      ciclo = setInterval(function () {
        mostrar((atual + 1) % botoes.length);
      }, tempo);
    }

    botoes.forEach(function (b, i) {
      b.addEventListener("click", function () {
        parar();
        mostrar(i);
      });
      b.addEventListener("mouseenter", function () {
        if (window.matchMedia("(pointer: fine)").matches) {
          parar();
          mostrar(i);
        }
      });
    });
    mostrar(0);
    if ("IntersectionObserver" in window) {
      let interagiu = false;
      tipos.addEventListener("pointerdown", function () {
        interagiu = true;
      });
      tipos.addEventListener("mouseenter", function () {
        interagiu = true;
      });
      const obs = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting && !interagiu) {
          rodar();
        } else {
          parar();
        }
      }, { threshold: 0.3 });
      obs.observe(tipos);
    }
  }

  const vitrine = document.getElementById("vitrine-hero");
  if (vitrine && !reduzir && window.matchMedia("(pointer: fine)").matches) {
    const pilulas = vitrine.querySelectorAll(".pilula");
    const fundo = vitrine.querySelector(".capsula-fundo");
    document.querySelector(".hero").addEventListener("pointermove", function (e) {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      pilulas.forEach(function (p, i) {
        const f = (i + 1) * 14;
        p.style.transform = "translate(" + (x * f) + "px, " + (y * f) + "px) rotate(var(--r))";
      });
      if (fundo) {
        fundo.style.transform = "translate(" + (x * -10) + "px, " + (y * -10) + "px) rotate(-24deg)";
      }
    });
  }
})();
