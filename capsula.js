(function () {
  const canvas = document.getElementById("capsula");
  if (!canvas || typeof PRODUTOS === "undefined") {
    return;
  }
  const ctx = canvas.getContext("2d");
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const seletor = document.getElementById("produto-capsula");
  const chipsQtd = document.getElementById("chips-qtd");
  const ativosEl = document.getElementById("ativos");
  const precoEl = document.getElementById("preco-capsula");
  const qtdEl = document.getElementById("qtd-capsulas");
  const pedirEl = document.getElementById("pedir-capsula");
  const PALETA = ["#f4b740", "#ffffff", "#9db7ff", "#1d3bc6", "#ffd98a", "#c9d6ff"];
  const AZUL = "#1d3bc6";
  const MARINHO = "#08113a";

  function formaCapsulas(produto) {
    const forma = produto.formas.find(function (f) {
      return f.unidade === "cápsulas";
    });
    if (!forma) {
      return null;
    }
    const temPreco = forma.opcoes.some(function (o) {
      return typeof o.preco === "number";
    });
    if (!temPreco) {
      return null;
    }
    return forma;
  }

  const lista = PRODUTOS.filter(function (p) {
    return formaCapsulas(p) !== null;
  });
  if (lista.length === 0) {
    return;
  }

  const coresPorProduto = {};
  lista.forEach(function (produto, i) {
    let ativos = [];
    if (produto.composicao && produto.composicao.length > 0) {
      ativos = produto.composicao;
    } else {
      ativos = [produto.nome];
    }
    coresPorProduto[produto.id] = ativos.map(function (nome, j) {
      let cor = PALETA[(i + j) % PALETA.length];
      if (ativos.length > 1) {
        cor = PALETA[j % PALETA.length];
      }
      return { nome: nome, cor: cor };
    });
  });

  let produtoAtual = lista[0];
  let opcaoAtual = null;
  const inicial = lista.find(function (p) {
    return p.id === "vitamina-d3";
  });
  if (inicial) {
    produtoAtual = inicial;
  }

  lista.forEach(function (produto) {
    const opcao = document.createElement("option");
    opcao.value = produto.id;
    opcao.textContent = produto.nome;
    seletor.appendChild(opcao);
  });
  seletor.value = produtoAtual.id;

  let W = 0;
  let H = 0;
  let geo = null;
  let contas = [];
  let saindo = [];
  let tampa = 0;
  let tampaAlvo = 0;
  let gx = 0;
  const G = 1900;
  let rodando = false;
  let ultimo = 0;
  let geracao = 0;
  let fila = [];
  let quietoDesde = 0;
  let jaVisto = false;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const largura = Math.min(W * 0.5, 132, (H * 0.68) / 2.5);
    const altura = Math.min(H * 0.68, largura * 2.6);
    const R = largura / 2;
    const topo = (H - altura) / 2 - 4;
    geo = {
      cx: W / 2,
      R: R,
      Ri: R - 4,
      topo: topo,
      base: topo + altura,
      altura: altura,
      juncao: topo + altura * 0.44,
      r: Math.max(5, (R - 4) / 6.2)
    };
  }

  function quantasContas() {
    const larguraUtil = geo.Ri * 2;
    const alturaCorpo = geo.base - geo.juncao;
    const area = larguraUtil * alturaCorpo - (4 - Math.PI) * geo.Ri * geo.Ri / 2;
    const n = Math.floor((area * 0.78 * 0.8) / (Math.PI * geo.r * geo.r));
    return Math.max(20, Math.min(220, n));
  }

  function clarear(hex, quanto) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255;
    let g = (n >> 8) & 255;
    let b = n & 255;
    r = Math.round(r + (255 - r) * quanto);
    g = Math.round(g + (255 - g) * quanto);
    b = Math.round(b + (255 - b) * quanto);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function novaConta(cor, x, y) {
    const variacao = Math.random() * 0.18;
    return { x: x, y: y, px: x, py: y, r: geo.r * (0.9 + Math.random() * 0.2), cor: clarear(cor, variacao), base: cor };
  }

  function sortearCor() {
    const cores = coresPorProduto[produtoAtual.id];
    return cores[Math.floor(Math.random() * cores.length)].cor;
  }

  function prender(c, aberta) {
    const yMin = geo.topo + geo.R;
    const yMax = geo.base - geo.R;
    let sy = c.y;
    if (sy < yMin) {
      sy = yMin;
    }
    if (sy > yMax) {
      sy = yMax;
    }
    if (aberta && c.y < geo.juncao) {
      return;
    }
    const limite = geo.Ri - c.r;
    const dx = c.x - geo.cx;
    const dy = c.y - sy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > limite) {
      if (d === 0) {
        return;
      }
      c.x = geo.cx + (dx / d) * limite;
      c.y = sy + (dy / d) * limite;
    }
  }

  function separar() {
    for (let i = 0; i < contas.length; i++) {
      const a = contas[i];
      for (let j = i + 1; j < contas.length; j++) {
        const b = contas[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        if (Math.abs(dx) < min && Math.abs(dy) < min) {
          const d2 = dx * dx + dy * dy;
          if (d2 < min * min && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const empurra = (min - d) / 2;
            const ux = dx / d;
            const uy = dy / d;
            a.x -= ux * empurra;
            a.y -= uy * empurra;
            b.x += ux * empurra;
            b.y += uy * empurra;
          }
        }
      }
    }
  }

  function passo(dt) {
    const aberta = tampa > 0.35;
    for (let i = 0; i < contas.length; i++) {
      const c = contas[i];
      const vx = (c.x - c.px) * 0.985;
      const vy = (c.y - c.py) * 0.985;
      c.px = c.x;
      c.py = c.y;
      c.x += vx + gx * dt * dt;
      c.y += vy + G * dt * dt;
    }
    for (let k = 0; k < 3; k++) {
      separar();
      for (let i = 0; i < contas.length; i++) {
        prender(contas[i], aberta);
      }
    }
    for (let i = saindo.length - 1; i >= 0; i--) {
      const s = saindo[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy -= 900 * dt;
      s.alfa -= dt * 1.8;
      if (s.alfa <= 0) {
        saindo.splice(i, 1);
      }
    }
  }

  function energia() {
    let total = 0;
    for (let i = 0; i < contas.length; i++) {
      const c = contas[i];
      total += Math.abs(c.x - c.px) + Math.abs(c.y - c.py);
    }
    return total / Math.max(1, contas.length);
  }

  function caminhoCapsula(x, topo, base, R) {
    ctx.beginPath();
    ctx.moveTo(x - R, topo + R);
    ctx.arc(x, topo + R, R, Math.PI, 0);
    ctx.lineTo(x + R, base - R);
    ctx.arc(x, base - R, R, 0, Math.PI);
    ctx.closePath();
  }

  function desenharCorpo() {
    const g = geo;
    const topoCorpo = g.juncao - 10;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g.cx - g.R, topoCorpo);
    ctx.lineTo(g.cx - g.R, g.base - g.R);
    ctx.arc(g.cx, g.base - g.R, g.R, Math.PI, 0, true);
    ctx.lineTo(g.cx + g.R, topoCorpo);
    ctx.fillStyle = "rgba(29, 59, 198, 0.13)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = AZUL;
    ctx.stroke();
    ctx.restore();
  }

  function desenharTampa() {
    const g = geo;
    const t = tampa;
    const sobe = -Math.min(g.altura * 0.24, g.topo - 6) * t;
    const lado = Math.min(g.R * 0.85, W - g.cx - g.R * 1.45) * t;
    const giro = 0.38 * t;
    const baseTampa = g.juncao + 12;
    const raio = g.R + 3;
    ctx.save();
    ctx.translate(g.cx + lado, (g.topo + baseTampa) / 2 + sobe);
    ctx.rotate(giro);
    const meia = (baseTampa - g.topo) / 2;
    ctx.beginPath();
    ctx.moveTo(-raio, meia);
    ctx.lineTo(-raio, -meia + raio);
    ctx.arc(0, -meia + raio, raio, Math.PI, 0);
    ctx.lineTo(raio, meia);
    ctx.closePath();
    ctx.fillStyle = "rgba(8, 17, 58, 0.16)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = MARINHO;
    ctx.stroke();
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(3, raio * 0.16);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.moveTo(-raio * 0.55, -meia + raio * 0.9);
    ctx.lineTo(-raio * 0.55, meia - 12);
    ctx.stroke();
    ctx.restore();
  }

  function desenharBrilhoCorpo() {
    const g = geo;
    ctx.save();
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(3, g.R * 0.14);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.moveTo(g.cx - g.R * 0.58, g.juncao + 18);
    ctx.lineTo(g.cx - g.R * 0.58, g.base - g.R * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  function desenharConta(c, alfa) {
    ctx.globalAlpha = alfa;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = c.cor;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(8, 17, 58, 0.22)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.x - c.r * 0.35, c.y - c.r * 0.35, c.r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function desenharSombra() {
    const g = geo;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(g.cx, g.base + 12, g.R * 1.1, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 17, 58, 0.1)";
    ctx.fill();
    ctx.restore();
  }

  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    desenharSombra();
    desenharCorpo();
    for (let i = 0; i < contas.length; i++) {
      desenharConta(contas[i], 1);
    }
    for (let i = 0; i < saindo.length; i++) {
      desenharConta(saindo[i], Math.max(0, saindo[i].alfa));
    }
    desenharBrilhoCorpo();
    desenharTampa();
  }

  function processarFila(agora) {
    while (fila.length > 0 && fila[0].em <= agora) {
      const item = fila.shift();
      item.fazer();
    }
  }

  function quadro(agora) {
    if (!ultimo) {
      ultimo = agora;
    }
    let dt = (agora - ultimo) / 1000;
    ultimo = agora;
    if (dt > 0.05) {
      dt = 0.05;
    }
    processarFila(agora);
    const velocidadeTampa = 3.2;
    if (tampa < tampaAlvo) {
      tampa = Math.min(tampaAlvo, tampa + dt * velocidadeTampa);
    } else if (tampa > tampaAlvo) {
      tampa = Math.max(tampaAlvo, tampa - dt * velocidadeTampa);
    }
    const sub = dt / 2;
    passo(sub);
    passo(sub);
    desenhar();
    const parado = energia() < 0.05 && saindo.length === 0 && fila.length === 0 && tampa === tampaAlvo && gx === 0;
    if (parado) {
      if (!quietoDesde) {
        quietoDesde = agora;
      }
    } else {
      quietoDesde = 0;
    }
    if (quietoDesde && agora - quietoDesde > 600) {
      rodando = false;
      ultimo = 0;
      return;
    }
    requestAnimationFrame(quadro);
  }

  function animar() {
    if (reduzir) {
      return;
    }
    quietoDesde = 0;
    if (!rodando) {
      rodando = true;
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  }

  function assentarDireto() {
    contas = [];
    saindo = [];
    fila = [];
    tampa = 0;
    tampaAlvo = 0;
    const n = quantasContas();
    for (let i = 0; i < n; i++) {
      const x = geo.cx + (Math.random() - 0.5) * geo.Ri;
      const y = geo.base - geo.r - Math.random() * (geo.base - geo.juncao);
      contas.push(novaConta(sortearCor(), x, y));
    }
    for (let k = 0; k < 240; k++) {
      passo(1 / 120);
    }
    for (let i = 0; i < contas.length; i++) {
      contas[i].px = contas[i].x;
      contas[i].py = contas[i].y;
    }
    desenhar();
  }

  function encher() {
    geracao = geracao + 1;
    const minha = geracao;
    const agora = performance.now();
    fila = [];
    const tinhaContas = contas.length > 0;
    tampaAlvo = 1;
    if (tinhaContas) {
      contas.forEach(function (c) {
        saindo.push({ x: c.x, y: c.y, r: c.r, cor: c.cor, vx: (Math.random() - 0.5) * 260 + 120, vy: -380 - Math.random() * 420, alfa: 1 });
      });
      contas = [];
    }
    const n = quantasContas();
    let inicio = agora + 380;
    if (tinhaContas) {
      inicio = agora + 520;
    }
    const lote = 6;
    for (let i = 0; i < n; i += lote) {
      const quando = inicio + (i / lote) * 55;
      fila.push({
        em: quando,
        fazer: function () {
          if (minha !== geracao) {
            return;
          }
          for (let k = 0; k < lote && contas.length < n; k++) {
            const x = geo.cx + (Math.random() - 0.5) * geo.Ri * 1.1;
            const y = geo.topo - 20 - Math.random() * 70;
            const c = novaConta(sortearCor(), x, y);
            c.py = y - 4;
            contas.push(c);
          }
        }
      });
    }
    const fim = inicio + (n / lote) * 55 + 900;
    fila.push({
      em: fim,
      fazer: function () {
        if (minha !== geracao) {
          return;
        }
        tampaAlvo = 0;
      }
    });
    animar();
  }

  function contarAte(el, alvo) {
    const de = parseInt(el.textContent, 10) || 0;
    if (reduzir || de === alvo) {
      el.textContent = String(alvo);
      return;
    }
    const t0 = performance.now();
    function f(agora) {
      const p = Math.min(1, (agora - t0) / 500);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(de + (alvo - de) * e));
      if (p < 1) {
        requestAnimationFrame(f);
      }
    }
    requestAnimationFrame(f);
  }

  function mensagemPedido() {
    return "Olá! Montei pelo site: " + produtoAtual.nome + ", " + opcaoAtual.quantidade + " cápsulas (" + formatoReal.format(opcaoAtual.preco) + "). Pode manipular pra mim?";
  }

  function atualizarTexto(avisar) {
    contarAte(qtdEl, opcaoAtual.quantidade);
    precoEl.textContent = formatoReal.format(opcaoAtual.preco);
    pedirEl.href = window.linkWhatsapp(mensagemPedido());
    if (avisar) {
      document.dispatchEvent(new CustomEvent("pedido-montado", { detail: { produto: produtoAtual, opcao: opcaoAtual } }));
    }
  }

  function montarAtivos() {
    ativosEl.innerHTML = "";
    coresPorProduto[produtoAtual.id].forEach(function (a) {
      const item = document.createElement("span");
      item.className = "ativo-item";
      item.style.setProperty("--cor", a.cor);
      const bolinha = document.createElement("i");
      item.appendChild(bolinha);
      item.appendChild(document.createTextNode(a.nome));
      ativosEl.appendChild(item);
    });
  }

  function montarQuantidades() {
    chipsQtd.innerHTML = "";
    const forma = formaCapsulas(produtoAtual);
    const opcoes = forma.opcoes.filter(function (o) {
      return typeof o.preco === "number";
    });
    let escolhida = opcoes.find(function (o) {
      return opcaoAtual && o.quantidade === opcaoAtual.quantidade;
    });
    if (!escolhida) {
      escolhida = opcoes.find(function (o) {
        return o.quantidade === 60;
      });
    }
    if (!escolhida) {
      escolhida = opcoes[0];
    }
    opcaoAtual = escolhida;
    opcoes.forEach(function (o) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip-qtd";
      chip.textContent = o.quantidade + " cáps";
      if (o === escolhida) {
        chip.setAttribute("aria-pressed", "true");
      } else {
        chip.setAttribute("aria-pressed", "false");
      }
      chip.setAttribute("aria-label", o.quantidade + " cápsulas, " + formatoReal.format(o.preco));
      chip.addEventListener("click", function () {
        if (opcaoAtual === o) {
          return;
        }
        opcaoAtual = o;
        chipsQtd.querySelectorAll(".chip-qtd").forEach(function (outro) {
          if (outro === chip) {
            outro.setAttribute("aria-pressed", "true");
          } else {
            outro.setAttribute("aria-pressed", "false");
          }
        });
        atualizarTexto(true);
        sacudir(0.6);
      });
      chipsQtd.appendChild(chip);
    });
  }

  function escolherProduto(avisar) {
    montarQuantidades();
    montarAtivos();
    atualizarTexto(avisar);
  }

  function sacudir(forca) {
    if (reduzir) {
      return;
    }
    contas.forEach(function (c) {
      c.py += (Math.random() * 6 + 3) * forca;
      c.px += (Math.random() - 0.5) * 6 * forca;
    });
    animar();
  }

  seletor.addEventListener("change", function () {
    const produto = lista.find(function (p) {
      return p.id === seletor.value;
    });
    if (!produto) {
      return;
    }
    produtoAtual = produto;
    escolherProduto(true);
    if (reduzir) {
      assentarDireto();
    } else {
      encher();
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    if (reduzir || e.pointerType !== "mouse") {
      return;
    }
    const caixa = canvas.getBoundingClientRect();
    let rel = (e.clientX - caixa.left) / caixa.width - 0.5;
    if (rel > 0.5) {
      rel = 0.5;
    }
    if (rel < -0.5) {
      rel = -0.5;
    }
    gx = rel * G * 0.9;
    animar();
  });
  canvas.addEventListener("pointerleave", function () {
    gx = 0;
    animar();
  });
  canvas.addEventListener("pointerdown", function () {
    sacudir(1.4);
  });

  let largura = 0;
  window.addEventListener("resize", function () {
    if (canvas.clientWidth === largura) {
      return;
    }
    largura = canvas.clientWidth;
    medir();
    if (jaVisto) {
      assentarDireto();
    } else {
      desenhar();
    }
  });

  medir();
  largura = canvas.clientWidth;
  escolherProduto(false);
  desenhar();

  function primeiraVez() {
    if (jaVisto) {
      return;
    }
    jaVisto = true;
    if (reduzir) {
      assentarDireto();
    } else {
      encher();
    }
  }

  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(function (entradas) {
      if (entradas[0].isIntersecting) {
        primeiraVez();
        obs.disconnect();
      }
    }, { threshold: 0.45 });
    obs.observe(canvas);
  } else {
    primeiraVez();
  }
})();
