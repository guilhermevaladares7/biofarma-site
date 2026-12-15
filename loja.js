(function () {

  const CHAVE_CARRINHO = "biofarma-carrinho-v2";
  const QUANTIDADE_MAXIMA = 20;
  const QUANTIDADE_PARA_DESCONTO = 3;
  const PERCENTUAL_DESCONTO = 5;
  const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const grade = document.getElementById("grade-produtos");
  const fundoEscuro = document.getElementById("fundo-escuro");
  const modal = document.getElementById("modal");
  const modalFoto = document.getElementById("modal-foto");
  const modalInfo = document.getElementById("modal-info");
  const modalFechar = document.getElementById("modal-fechar");
  const gaveta = document.getElementById("gaveta");
  const botaoAbrir = document.getElementById("abrir-carrinho");
  const botaoFechar = document.getElementById("fechar-carrinho");
  const listaItens = document.getElementById("itens");
  const caixaVazia = document.getElementById("carrinho-vazio");
  const textoTotal = document.getElementById("total");
  const avisoValor = document.getElementById("aviso-valor");
  const resumoItens = document.getElementById("resumo-itens");
  const contagem = document.getElementById("contagem");
  const botaoContinuar = document.getElementById("continuar");
  const avisoAdicionado = document.getElementById("aviso-adicionado");
  const textoAviso = document.getElementById("texto-aviso");
  const faixaDesconto = document.getElementById("faixa-desconto");
  const textoDesconto = document.getElementById("texto-desconto");
  const barraDesconto = document.getElementById("barra-desconto");
  const linhaSubtotal = document.getElementById("linha-subtotal");
  const textoSubtotal = document.getElementById("subtotal");
  const linhaDesconto = document.getElementById("linha-desconto");
  const textoValorDesconto = document.getElementById("valor-desconto");
  let temporizadorAviso = null;
  let elementoQueAbriu = null;

  let carrinho = lerCarrinho();

  function lerCarrinho() {
    try {
      const salvo = localStorage.getItem(CHAVE_CARRINHO);
      if (salvo) {
        return JSON.parse(salvo).filter(function (item) {
          return buscarOpcao(item) !== null;
        });
      } else {
        return [];
      }
    } catch (erro) {
      return [];
    }
  }

  function salvarCarrinho() {
    try {
      localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));
    } catch (erro) {
    }
  }

  function buscarOpcao(item) {
    const produto = PRODUTOS.find(function (p) {
      return p.id === item.produtoId;
    });
    if (!produto) {
      return null;
    }
    const forma = produto.formas[item.formaIndex];
    if (!forma) {
      return null;
    }
    const opcao = forma.opcoes[item.opcaoIndex];
    if (!opcao) {
      return null;
    }
    return { produto: produto, forma: forma, opcao: opcao };
  }

  function temPreco(opcao) {
    return typeof opcao.preco === "number";
  }

  function descreverOpcao(forma, opcao) {
    if (opcao.rotulo) {
      return opcao.rotulo;
    } else if (forma.unidade === "g") {
      return forma.nome + " " + opcao.quantidade + " g";
    } else {
      return opcao.quantidade + " " + forma.unidade;
    }
  }

  function menorPreco(produto) {
    let menor = null;
    produto.formas.forEach(function (forma) {
      forma.opcoes.forEach(function (opcao) {
        if (temPreco(opcao)) {
          if (menor === null || opcao.preco < menor) {
            menor = opcao.preco;
          }
        }
      });
    });
    return menor;
  }

  function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) {
      elemento.className = classe;
    }
    if (texto !== undefined) {
      elemento.textContent = texto;
    }
    return elemento;
  }

  function criarIcone(forma) {
    const icone = criarElemento("div", "icone-produto");
    if (forma.unidade === "g") {
      icone.classList.add("po");
    }
    icone.appendChild(criarElemento("span"));
    icone.setAttribute("aria-hidden", "true");
    return icone;
  }

  function preencherFoto(moldura, produto, forma, carregarJa) {
    moldura.textContent = "";
    if (produto.foto) {
      const imagem = document.createElement("img");
      imagem.src = produto.foto;
      imagem.alt = produto.nome;
      if (produto.posicaoFoto) {
        imagem.style.objectPosition = produto.posicaoFoto;
      } else {
        imagem.style.objectPosition = "center";
      }
      if (!carregarJa) {
        imagem.loading = "lazy";
      }
      imagem.addEventListener("error", function () {
        imagem.remove();
        moldura.appendChild(criarIcone(forma));
      });
      moldura.appendChild(imagem);
    } else {
      moldura.appendChild(criarIcone(forma));
    }
  }

  function criarContador(valor, minimo, aoMudar, nome) {
    const contador = criarElemento("div", "contador");
    const menos = criarElemento("button", "", "−");
    menos.type = "button";
    menos.setAttribute("aria-label", "Diminuir " + nome);
    if (valor <= minimo) {
      menos.disabled = true;
    }
    menos.addEventListener("click", function () {
      aoMudar(-1);
    });
    const mais = criarElemento("button", "", "+");
    mais.type = "button";
    mais.setAttribute("aria-label", "Aumentar " + nome);
    if (valor >= QUANTIDADE_MAXIMA) {
      mais.disabled = true;
    }
    mais.addEventListener("click", function () {
      aoMudar(1);
    });
    contador.appendChild(menos);
    contador.appendChild(criarElemento("output", "", String(valor)));
    contador.appendChild(mais);
    return contador;
  }

  function criarChips(rotulo, opcoes, selecionado, aoEscolher) {
    const grupo = criarElemento("fieldset", "grupo");
    grupo.appendChild(criarElemento("legend", "", rotulo));
    const chips = criarElemento("div", "chips");
    opcoes.forEach(function (texto, indice) {
      const chip = criarElemento("button", "chip", texto);
      chip.type = "button";
      if (indice === selecionado) {
        chip.setAttribute("aria-pressed", "true");
      } else {
        chip.setAttribute("aria-pressed", "false");
      }
      chip.addEventListener("click", function () {
        aoEscolher(indice);
      });
      chips.appendChild(chip);
    });
    grupo.appendChild(chips);
    return grupo;
  }

  function criarCartao(produto) {
    const cartao = criarElemento("button", "produto");
    cartao.type = "button";
    cartao.setAttribute("aria-label", "Ver detalhes de " + produto.nome);

    const moldura = criarElemento("div", "foto-produto");
    preencherFoto(moldura, produto, produto.formas[0], false);
    cartao.appendChild(moldura);

    const corpo = criarElemento("div", "produto-corpo");
    corpo.appendChild(criarElemento("h3", "", produto.nome));
    corpo.appendChild(criarElemento("p", "resumo", produto.resumo));

    const rodape = criarElemento("div", "produto-rodape");
    const precoBloco = criarElemento("div", "a-partir");
    const menor = menorPreco(produto);
    if (menor === null) {
      precoBloco.appendChild(criarElemento("small", "", "Preço"));
      precoBloco.appendChild(criarElemento("strong", "consulta", "Sob consulta"));
    } else {
      let quantasOpcoes = 0;
      produto.formas.forEach(function (forma) {
        quantasOpcoes = quantasOpcoes + forma.opcoes.length;
      });
      if (quantasOpcoes > 1) {
        precoBloco.appendChild(criarElemento("small", "", "A partir de"));
      } else {
        precoBloco.appendChild(criarElemento("small", "", "Preço"));
      }
      precoBloco.appendChild(criarElemento("strong", "", formatoReal.format(menor)));
    }
    rodape.appendChild(precoBloco);
    rodape.appendChild(criarElemento("span", "botao botao-contorno ver-detalhes", "Ver detalhes"));
    corpo.appendChild(rodape);
    cartao.appendChild(corpo);

    cartao.addEventListener("click", function () {
      abrirModal(produto, cartao);
    });
    return cartao;
  }

  function abrirModal(produto, origem) {
    const estado = { formaIndex: 0, opcaoIndex: 0, quantidade: 1 };
    elementoQueAbriu = origem;
    preencherFoto(modalFoto, produto, produto.formas[0], true);

    function desenhar() {
      modalInfo.textContent = "";
      const forma = produto.formas[estado.formaIndex];
      const opcao = forma.opcoes[estado.opcaoIndex];

      const titulo = criarElemento("h2", "", produto.nome);
      titulo.id = "modal-titulo";
      modalInfo.appendChild(titulo);
      modalInfo.appendChild(criarElemento("p", "descricao", produto.descricao));

      if (produto.composicao && produto.composicao.length > 0) {
        const bloco = criarElemento("div");
        bloco.appendChild(criarElemento("p", "bloco-titulo", "Composição"));
        const lista = criarElemento("div", "composicao");
        produto.composicao.forEach(function (ativo) {
          lista.appendChild(criarElemento("span", "", ativo));
        });
        bloco.appendChild(lista);
        modalInfo.appendChild(bloco);
      }

      if (produto.beneficios && produto.beneficios.length > 0) {
        const bloco = criarElemento("div");
        bloco.appendChild(criarElemento("p", "bloco-titulo", "Benefícios"));
        const lista = criarElemento("ul", "beneficios");
        produto.beneficios.forEach(function (beneficio) {
          lista.appendChild(criarElemento("li", "", beneficio));
        });
        bloco.appendChild(lista);
        modalInfo.appendChild(bloco);
      }

      if (produto.modoDeUso) {
        const bloco = criarElemento("div");
        bloco.appendChild(criarElemento("p", "bloco-titulo", "Modo de uso"));
        bloco.appendChild(criarElemento("p", "modo-uso", produto.modoDeUso));
        modalInfo.appendChild(bloco);
      }

      if (produto.observacao) {
        modalInfo.appendChild(criarElemento("p", "observacao", produto.observacao));
      }

      if (produto.formas.length > 1) {
        const nomesFormas = produto.formas.map(function (f) {
          return f.nome;
        });
        modalInfo.appendChild(criarChips("Forma", nomesFormas, estado.formaIndex, function (indice) {
          estado.formaIndex = indice;
          estado.opcaoIndex = 0;
          desenhar();
        }));
      }

      let rotulo = "Quantidade de cápsulas";
      if (forma.titulo) {
        rotulo = forma.titulo;
      } else if (forma.unidade === "g") {
        rotulo = "Tamanho";
      }
      const nomesOpcoes = forma.opcoes.map(function (o) {
        if (o.rotulo) {
          return o.rotulo;
        } else if (forma.unidade === "g") {
          return o.quantidade + " g";
        } else {
          return o.quantidade + " cápsulas";
        }
      });
      modalInfo.appendChild(criarChips(rotulo, nomesOpcoes, estado.opcaoIndex, function (indice) {
        estado.opcaoIndex = indice;
        desenhar();
      }));

      const compra = criarElemento("div", "compra");
      const linhaPreco = criarElemento("div", "linha-preco");
      let preco = null;
      if (temPreco(opcao)) {
        preco = criarElemento("div", "preco", formatoReal.format(opcao.preco * estado.quantidade));
        if (estado.quantidade > 1) {
          preco.appendChild(criarElemento("small", "", estado.quantidade + " × " + formatoReal.format(opcao.preco)));
        } else {
          preco.appendChild(criarElemento("small", "", descreverOpcao(forma, opcao)));
        }
      } else {
        preco = criarElemento("div", "preco consulta", "Preço sob consulta");
        preco.appendChild(criarElemento("small", "", "O farmacêutico informa o valor no WhatsApp"));
      }
      linhaPreco.appendChild(preco);
      linhaPreco.appendChild(criarContador(estado.quantidade, 1, function (diferenca) {
        const nova = estado.quantidade + diferenca;
        if (nova >= 1 && nova <= QUANTIDADE_MAXIMA) {
          estado.quantidade = nova;
          desenhar();
        }
      }, "quantidade"));
      compra.appendChild(linhaPreco);

      const adicionar = criarElemento("button", "botao botao-azul adicionar", "Adicionar ao carrinho");
      adicionar.type = "button";
      adicionar.addEventListener("click", function () {
        voarProCarrinho(adicionar, estado.quantidade);
        adicionarAoCarrinho(produto.id, estado.formaIndex, estado.opcaoIndex, estado.quantidade);
        adicionar.textContent = "Adicionado ✓";
        adicionar.classList.add("adicionado");
        adicionar.disabled = true;
        setTimeout(function () {
          fecharModal();
          mostrarAviso(produto.nome);
        }, 650);
      });
      compra.appendChild(adicionar);
      compra.appendChild(criarElemento("p", "aviso-saude", "Informações de caráter informativo. Em caso de dúvida, consulte seu médico, nutricionista ou o farmacêutico."));
      modalInfo.appendChild(compra);
    }

    desenhar();
    modalInfo.scrollTop = 0;
    modal.scrollTop = 0;
    modal.classList.add("aberto");
    fundoEscuro.classList.add("aberto");
    document.body.classList.add("travado");
    esconderAviso();
    setTimeout(function () {
      modalFechar.focus();
    }, 50);
  }

  function fecharModal() {
    if (!modal.classList.contains("aberto")) {
      return;
    }
    modal.classList.remove("aberto");
    if (!gaveta.classList.contains("aberta")) {
      fundoEscuro.classList.remove("aberto");
      document.body.classList.remove("travado");
    }
    if (elementoQueAbriu) {
      elementoQueAbriu.focus();
    }
  }

  function voarProCarrinho(origem, quantidade) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const de = origem.getBoundingClientRect();
    const para = botaoAbrir.getBoundingClientRect();
    const x0 = de.left + de.width / 2;
    const y0 = de.top + de.height / 2;
    const x1 = para.left + para.width / 2;
    const y1 = para.top + para.height / 2;
    const cx = (x0 + x1) / 2 - (x1 - x0) * 0.15;
    const cy = Math.min(y0, y1) - 140;
    const quantas = Math.min(Math.max(quantidade, 1), 3);
    for (let i = 0; i < quantas; i++) {
      const pilula = document.createElement("span");
      pilula.className = "pilula-voando";
      pilula.setAttribute("aria-hidden", "true");
      document.body.appendChild(pilula);
      const desvio = (i - (quantas - 1) / 2) * 26;
      const giroFinal = 420 + i * 90;
      const t0 = performance.now() + i * 90;
      const duracao = 760;
      pilula.style.transform = "translate(" + x0 + "px, " + y0 + "px) translate(-50%, -50%) scale(0)";
      function quadro(agora) {
        let t = (agora - t0) / duracao;
        if (t < 0) {
          requestAnimationFrame(quadro);
          return;
        }
        if (t > 1) {
          t = 1;
        }
        let e = 0;
        if (t < 0.5) {
          e = 2 * t * t;
        } else {
          e = 1 - Math.pow(-2 * t + 2, 2) / 2;
        }
        const u = 1 - e;
        const x = u * u * x0 + 2 * u * e * (cx + desvio) + e * e * x1;
        const y = u * u * y0 + 2 * u * e * (cy - Math.abs(desvio)) + e * e * y1;
        let escala = 1;
        if (t < 0.15) {
          escala = t / 0.15;
        } else {
          escala = 1 - 0.5 * e;
        }
        pilula.style.transform = "translate(" + x + "px, " + y + "px) translate(-50%, -50%) rotate(" + (giroFinal * e) + "deg) scale(" + escala + ")";
        if (t < 1) {
          requestAnimationFrame(quadro);
        } else {
          pilula.remove();
          botaoAbrir.classList.remove("recebeu");
          void botaoAbrir.offsetWidth;
          botaoAbrir.classList.add("recebeu");
          contagem.classList.remove("pulo");
          void contagem.offsetWidth;
          contagem.classList.add("pulo");
        }
      }
      requestAnimationFrame(quadro);
    }
  }

  function adicionarAoCarrinho(produtoId, formaIndex, opcaoIndex, quantidade) {
    const existente = carrinho.find(function (item) {
      return item.produtoId === produtoId && item.formaIndex === formaIndex && item.opcaoIndex === opcaoIndex;
    });
    if (existente) {
      existente.quantidade = Math.min(existente.quantidade + quantidade, QUANTIDADE_MAXIMA);
    } else {
      carrinho.push({ produtoId: produtoId, formaIndex: formaIndex, opcaoIndex: opcaoIndex, quantidade: quantidade });
    }
    salvarCarrinho();
    desenharCarrinho();
    contagem.classList.remove("pulo");
    void contagem.offsetWidth;
    contagem.classList.add("pulo");
  }

  function alterarQuantidade(indice, diferenca) {
    const item = carrinho[indice];
    const nova = item.quantidade + diferenca;
    if (nova <= 0) {
      carrinho.splice(indice, 1);
    } else if (nova <= QUANTIDADE_MAXIMA) {
      item.quantidade = nova;
    }
    salvarCarrinho();
    desenharCarrinho();
  }

  function removerItem(indice) {
    carrinho.splice(indice, 1);
    salvarCarrinho();
    desenharCarrinho();
  }

  function ganhouDesconto() {
    return contarUnidades() >= QUANTIDADE_PARA_DESCONTO;
  }

  function calcularDesconto() {
    if (ganhouDesconto()) {
      return Math.round(calcularSubtotal() * PERCENTUAL_DESCONTO) / 100;
    } else {
      return 0;
    }
  }

  function calcularTotal() {
    return calcularSubtotal() - calcularDesconto();
  }

  function calcularSubtotal() {
    let total = 0;
    carrinho.forEach(function (item) {
      const opcao = buscarOpcao(item).opcao;
      if (temPreco(opcao)) {
        total = total + opcao.preco * item.quantidade;
      }
    });
    return total;
  }

  function temItemSobConsulta() {
    return carrinho.some(function (item) {
      return !temPreco(buscarOpcao(item).opcao);
    });
  }

  function contarUnidades() {
    let unidades = 0;
    carrinho.forEach(function (item) {
      unidades = unidades + item.quantidade;
    });
    return unidades;
  }

  function montarMensagem() {
    const linhas = ["Olá! Gostaria de fazer este pedido pelo site da Biofarma:", ""];
    carrinho.forEach(function (item) {
      const info = buscarOpcao(item);
      let valor = "valor a consultar";
      if (temPreco(info.opcao)) {
        valor = formatoReal.format(info.opcao.preco * item.quantidade);
      }
      linhas.push("• " + item.quantidade + "x " + info.produto.nome + " (" + descreverOpcao(info.forma, info.opcao) + ") — " + valor);
    });
    linhas.push("");
    if (ganhouDesconto()) {
      linhas.push("Subtotal: " + formatoReal.format(calcularSubtotal()));
      linhas.push("Desconto de " + PERCENTUAL_DESCONTO + "% (" + QUANTIDADE_PARA_DESCONTO + " produtos ou mais): − " + formatoReal.format(calcularDesconto()));
    }
    if (temItemSobConsulta()) {
      linhas.push("Total estimado (sem os itens sob consulta): " + formatoReal.format(calcularTotal()));
    } else {
      linhas.push("Total estimado: " + formatoReal.format(calcularTotal()));
    }
    return linhas.join("\n");
  }

  function desenharCarrinho() {
    listaItens.textContent = "";
    carrinho.forEach(function (item, indice) {
      const info = buscarOpcao(item);
      const linha = criarElemento("li", "item");
      const miniatura = criarElemento("div", "miniatura");
      preencherFoto(miniatura, info.produto, info.forma, false);
      linha.appendChild(miniatura);
      linha.appendChild(criarElemento("strong", "", info.produto.nome));
      if (temPreco(info.opcao)) {
        linha.appendChild(criarElemento("span", "valor", formatoReal.format(info.opcao.preco * item.quantidade)));
      } else {
        linha.appendChild(criarElemento("span", "valor consulta", "Sob consulta"));
      }
      linha.appendChild(criarElemento("span", "detalhe", descreverOpcao(info.forma, info.opcao)));
      const acoes = criarElemento("div", "acoes-item");
      acoes.appendChild(criarContador(item.quantidade, 0, function (diferenca) {
        alterarQuantidade(indice, diferenca);
      }, info.produto.nome));
      linha.appendChild(acoes);
      const remover = criarElemento("button", "remover", "Remover");
      remover.type = "button";
      remover.addEventListener("click", function () {
        removerItem(indice);
      });
      linha.appendChild(remover);
      listaItens.appendChild(linha);
    });

    const unidades = contarUnidades();
    textoTotal.textContent = formatoReal.format(calcularTotal());
    desenharDesconto(unidades);
    if (temItemSobConsulta()) {
      avisoValor.textContent = "Itens sob consulta não entram no total. O farmacêutico confirma valores e prazo no WhatsApp.";
    } else {
      avisoValor.textContent = "O valor final e o prazo são confirmados pelo farmacêutico no WhatsApp.";
    }

    if (carrinho.length === 0) {
      caixaVazia.hidden = false;
      contagem.hidden = true;
      resumoItens.textContent = "";
      botaoContinuar.setAttribute("aria-disabled", "true");
      botaoContinuar.href = "#";
    } else {
      caixaVazia.hidden = true;
      contagem.hidden = false;
      contagem.textContent = String(unidades);
      if (unidades === 1) {
        resumoItens.textContent = "1 item";
      } else {
        resumoItens.textContent = unidades + " itens";
      }
      botaoContinuar.removeAttribute("aria-disabled");
      botaoContinuar.href = "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(montarMensagem());
    }
  }

  function desenharDesconto(unidades) {
    if (unidades === 0) {
      faixaDesconto.hidden = true;
      linhaSubtotal.hidden = true;
      linhaDesconto.hidden = true;
      return;
    }
    faixaDesconto.hidden = false;
    const progresso = Math.min(unidades / QUANTIDADE_PARA_DESCONTO, 1);
    barraDesconto.style.width = (progresso * 100) + "%";
    if (ganhouDesconto()) {
      faixaDesconto.classList.add("ganhou");
      textoDesconto.textContent = "Você ganhou " + PERCENTUAL_DESCONTO + "% de desconto!";
      linhaSubtotal.hidden = false;
      linhaDesconto.hidden = false;
      textoSubtotal.textContent = formatoReal.format(calcularSubtotal());
      textoValorDesconto.textContent = "− " + formatoReal.format(calcularDesconto());
    } else {
      faixaDesconto.classList.remove("ganhou");
      const faltam = QUANTIDADE_PARA_DESCONTO - unidades;
      if (faltam === 1) {
        textoDesconto.textContent = "Falta 1 produto pra ganhar " + PERCENTUAL_DESCONTO + "% de desconto";
      } else {
        textoDesconto.textContent = "Faltam " + faltam + " produtos pra ganhar " + PERCENTUAL_DESCONTO + "% de desconto";
      }
      linhaSubtotal.hidden = true;
      linhaDesconto.hidden = true;
    }
  }

  function abrirCarrinho() {
    fecharModal();
    gaveta.classList.add("aberta");
    fundoEscuro.classList.add("aberto");
    document.body.classList.add("travado");
    botaoAbrir.setAttribute("aria-expanded", "true");
    esconderAviso();
    setTimeout(function () {
      botaoFechar.focus();
    }, 50);
  }

  function fecharCarrinho() {
    gaveta.classList.remove("aberta");
    fundoEscuro.classList.remove("aberto");
    document.body.classList.remove("travado");
    botaoAbrir.setAttribute("aria-expanded", "false");
    botaoAbrir.focus();
  }

  function mostrarAviso(nomeProduto) {
    textoAviso.textContent = nomeProduto + " adicionado";
    avisoAdicionado.classList.add("visivel");
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(esconderAviso, 3500);
  }

  function esconderAviso() {
    avisoAdicionado.classList.remove("visivel");
  }

  botaoAbrir.addEventListener("click", abrirCarrinho);
  botaoFechar.addEventListener("click", fecharCarrinho);
  modalFechar.addEventListener("click", fecharModal);
  fundoEscuro.addEventListener("click", function () {
    if (modal.classList.contains("aberto")) {
      fecharModal();
    } else {
      fecharCarrinho();
    }
  });
  document.getElementById("ver-carrinho").addEventListener("click", abrirCarrinho);
  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
      if (modal.classList.contains("aberto")) {
        fecharModal();
      } else if (gaveta.classList.contains("aberta")) {
        fecharCarrinho();
      }
    }
  });

  const cartoes = {};
  PRODUTOS.forEach(function (produto, indice) {
    const cartao = criarCartao(produto);
    cartao.id = "produto-" + produto.id;
    cartao.style.setProperty("--i", indice % 4);
    cartoes[produto.id] = cartao;
    grade.appendChild(cartao);
  });
  desenharCarrinho();

  function abrirPeloEndereco() {
    const id = decodeURIComponent(location.hash.replace("#", ""));
    if (!id || !cartoes[id]) {
      return;
    }
    const produto = PRODUTOS.find(function (p) {
      return p.id === id;
    });
    cartoes[id].scrollIntoView({ block: "center" });
    abrirModal(produto, cartoes[id]);
  }
  window.addEventListener("hashchange", abrirPeloEndereco);
  abrirPeloEndereco();

  const busca = document.getElementById("busca");
  const semResultado = document.getElementById("sem-resultado");
  const contadorProdutos = document.getElementById("contador-produtos");

  function normalizar(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function textoDoProduto(produto) {
    let partes = [produto.nome, produto.resumo || "", produto.descricao || ""];
    if (produto.composicao) {
      partes = partes.concat(produto.composicao);
    }
    if (produto.beneficios) {
      partes = partes.concat(produto.beneficios);
    }
    return normalizar(partes.join(" "));
  }

  function filtrar() {
    const termo = normalizar(busca.value.trim());
    let visiveis = 0;
    PRODUTOS.forEach(function (produto) {
      const cartao = cartoes[produto.id];
      if (!termo || textoDoProduto(produto).indexOf(termo) !== -1) {
        cartao.hidden = false;
        visiveis = visiveis + 1;
      } else {
        cartao.hidden = true;
      }
    });
    semResultado.hidden = visiveis !== 0;
    if (visiveis === 1) {
      contadorProdutos.textContent = "1 produto";
    } else {
      contadorProdutos.textContent = visiveis + " produtos";
    }
  }

  if (busca) {
    busca.addEventListener("input", filtrar);
    filtrar();
  }

  Object.keys(cartoes).forEach(function (id, indice) {
    const cartao = cartoes[id];
    cartao.setAttribute("data-revelar", "");
    cartao.setAttribute("data-tilt", "6");
    window.ativarTilt(cartao);
  });
  window.revelar(grade.querySelectorAll("[data-revelar]"));
})();
