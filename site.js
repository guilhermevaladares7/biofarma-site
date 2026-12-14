(function () {
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = window.matchMedia("(pointer: coarse)").matches;

  function linkWhatsapp(mensagem) {
    let texto = MENSAGEM_PADRAO;
    if (mensagem) {
      texto = mensagem;
    }
    return "https://wa.me/" + NUMERO_WHATSAPP + "?text=" + encodeURIComponent(texto);
  }
  window.linkWhatsapp = linkWhatsapp;

  document.querySelectorAll("[data-whatsapp]").forEach(function (link) {
    link.href = linkWhatsapp(link.getAttribute("data-whatsapp"));
    link.target = "_blank";
    link.rel = "noopener";
  });

  function iniciarAbertura() {
    const abertura = document.querySelector(".abertura");
    if (!abertura) {
      document.documentElement.classList.add("aberto");
      return;
    }
    const palco = abertura.querySelector(".palco-logo");
    const logoFinal = abertura.querySelector(".logo-final");
    const canvas = abertura.querySelector("canvas");
    const barra = abertura.querySelector(".barra-carga span");
    let jaViu = false;
    try {
      jaViu = sessionStorage.getItem("biofarma-abertura") === "1";
      sessionStorage.setItem("biofarma-abertura", "1");
    } catch (erro) {
    }
    const inicio = performance.now();
    let duracaoMinima = 1900;
    if (jaViu || reduzir) {
      duracaoMinima = 450;
    }
    let carregou = document.readyState === "complete";
    let fechou = false;

    function fechar() {
      if (fechou) {
        return;
      }
      fechou = true;
      if (barra) {
        barra.style.width = "100%";
      }
      abertura.classList.add("pronta");
      setTimeout(function () {
        abertura.classList.add("saindo");
        document.documentElement.classList.add("aberto");
        setTimeout(function () {
          abertura.remove();
        }, 700);
      }, 260);
    }

    function talvezFechar() {
      if (carregou && performance.now() - inicio >= duracaoMinima) {
        fechar();
      }
    }

    window.addEventListener("load", function () {
      carregou = true;
      talvezFechar();
    }, { once: true });
    setTimeout(talvezFechar, duracaoMinima);
    setTimeout(fechar, 4500);

    let progresso = 0;
    const timerBarra = setInterval(function () {
      if (fechou || !barra) {
        clearInterval(timerBarra);
        return;
      }
      progresso = progresso + (92 - progresso) * 0.12;
      barra.style.width = progresso + "%";
    }, 90);

    if (jaViu || reduzir || !canvas) {
      abertura.classList.add("pronta");
      return;
    }

    const imagem = new Image();
    imagem.src = logoFinal.getAttribute("src");
    imagem.onload = function () {
      const ctx = canvas.getContext("2d");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = abertura.clientWidth;
      const H = abertura.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = palco.getBoundingClientRect();
      const ar = abertura.getBoundingClientRect();
      const ox = r.left - ar.left;
      const oy = r.top - ar.top;
      const lw = Math.round(r.width);
      const lh = Math.round(r.height);
      const fora = document.createElement("canvas");
      fora.width = lw;
      fora.height = lh;
      const fctx = fora.getContext("2d");
      fctx.drawImage(imagem, 0, 0, lw, lh);
      let dados;
      try {
        dados = fctx.getImageData(0, 0, lw, lh).data;
      } catch (erro) {
        abertura.classList.add("pronta");
        return;
      }
      const passo = Math.max(3, Math.round(lw / 120));
      const particulas = [];
      for (let y = 0; y < lh; y += passo) {
        for (let x = 0; x < lw; x += passo) {
          const i = ((y + (passo >> 1)) * lw + (x + (passo >> 1))) * 4;
          if (dados[i + 3] > 140) {
            const angulo = Math.random() * Math.PI * 2;
            const distancia = Math.max(W, H) * (0.35 + Math.random() * 0.45);
            particulas.push({
              hx: ox + x,
              hy: oy + y,
              sx: ox + lw / 2 + Math.cos(angulo) * distancia,
              sy: oy + lh / 2 + Math.sin(angulo) * distancia,
              cor: "rgb(" + dados[i] + "," + dados[i + 1] + "," + dados[i + 2] + ")",
              atraso: (x / lw) * 0.45 + Math.random() * 0.25
            });
          }
        }
      }
      const t0 = performance.now();
      const montagem = 1100;
      function suave(p) {
        return 1 - Math.pow(1 - p, 4);
      }
      function quadro(agora) {
        const t = (agora - t0) / montagem;
        ctx.clearRect(0, 0, W, H);
        let todas = true;
        particulas.forEach(function (p) {
          const local = Math.min(1, Math.max(0, (t - p.atraso) / (1 - 0.7)));
          if (local < 1) {
            todas = false;
          }
          const e = suave(local);
          const x = p.sx + (p.hx - p.sx) * e;
          const y = p.sy + (p.hy - p.sy) * e;
          ctx.globalAlpha = Math.min(1, local * 2.5);
          ctx.fillStyle = p.cor;
          const tamanho = passo * (0.55 + 0.45 * e);
          ctx.fillRect(x, y, tamanho, tamanho);
        });
        ctx.globalAlpha = 1;
        if (todas) {
          abertura.classList.add("pronta");
          setTimeout(function () {
            ctx.clearRect(0, 0, W, H);
          }, 450);
          return;
        }
        if (!fechou) {
          requestAnimationFrame(quadro);
        }
      }
      requestAnimationFrame(quadro);
    };
  }
  iniciarAbertura();

  const topo = document.querySelector(".topo");
  const botaoMenu = document.querySelector(".abrir-menu");
  const menu = document.querySelector(".menu");
  if (botaoMenu && menu) {
    botaoMenu.addEventListener("click", function () {
      const abrir = botaoMenu.getAttribute("aria-expanded") !== "true";
      botaoMenu.setAttribute("aria-expanded", String(abrir));
      if (abrir) {
        menu.classList.add("aberto");
      } else {
        menu.classList.remove("aberto");
      }
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        botaoMenu.setAttribute("aria-expanded", "false");
        menu.classList.remove("aberto");
      });
    });
  }

  const flutuante = document.querySelector(".zap-flutuante");
  function aoRolar() {
    const y = window.scrollY;
    if (topo) {
      if (y > 8) {
        topo.classList.add("rolou");
      } else {
        topo.classList.remove("rolou");
      }
    }
    if (flutuante) {
      if (y > 420) {
        flutuante.classList.add("aparece");
      } else {
        flutuante.classList.remove("aparece");
      }
    }
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  function revelar(elementos) {
    if (reduzir || !("IntersectionObserver" in window)) {
      elementos.forEach(function (el) {
        el.classList.add("visivel");
      });
      return;
    }
    const observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          observador.unobserve(entrada.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    elementos.forEach(function (el) {
      observador.observe(el);
    });
  }
  window.revelar = revelar;
  revelar(document.querySelectorAll("[data-revelar]"));

  function ativarTilt(cartao) {
    if (reduzir || toque) {
      return;
    }
    let brilho = cartao.querySelector(".brilho-tilt");
    if (!brilho) {
      brilho = document.createElement("span");
      brilho.className = "brilho-tilt";
      cartao.appendChild(brilho);
    }
    const forca = parseFloat(cartao.getAttribute("data-tilt")) || 8;
    cartao.addEventListener("pointermove", function (e) {
      const r = cartao.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cartao.classList.add("inclinando");
      cartao.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * forca) + "deg) rotateY(" + ((px - 0.5) * forca) + "deg) translateY(-4px)";
      cartao.style.setProperty("--bx", (px * 100) + "%");
      cartao.style.setProperty("--by", (py * 100) + "%");
    });
    cartao.addEventListener("pointerleave", function () {
      cartao.classList.remove("inclinando");
      cartao.style.transform = "";
    });
  }
  window.ativarTilt = ativarTilt;
  document.querySelectorAll("[data-tilt]").forEach(ativarTilt);

  function iniciarColmeia(area) {
    const canvas = document.createElement("canvas");
    canvas.className = "colmeia-canvas";
    canvas.setAttribute("aria-hidden", "true");
    area.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const RAIO = 28;
    const ALCANCE = 200;
    let largura = 0;
    let altura = 0;
    let celulas = [];
    let quadro = null;
    let visivel = false;
    const mouse = { x: -9999, y: -9999 };

    function medir() {
      const caixa = area.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = caixa.width;
      altura = caixa.height;
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      canvas.style.width = largura + "px";
      canvas.style.height = altura + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      celulas = [];
      const passoX = Math.sqrt(3) * RAIO;
      const passoY = RAIO * 1.5;
      for (let linha = -1; linha * passoY < altura + RAIO * 2; linha++) {
        for (let coluna = -1; coluna * passoX < largura + passoX; coluna++) {
          let x = coluna * passoX;
          if (Math.abs(linha % 2) === 1) {
            x = x + passoX / 2;
          }
          celulas.push({ x: x, y: linha * passoY, brilho: 0, fase: Math.random() * Math.PI * 2 });
        }
      }
      if (reduzir) {
        desenhar(0);
      }
    }

    function hexagono(x, y, r) {
      ctx.beginPath();
      for (let lado = 0; lado < 6; lado++) {
        const a = (Math.PI / 180) * (60 * lado - 30);
        const px = x + r * Math.cos(a);
        const py = y + r * Math.sin(a);
        if (lado === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
    }

    function desenhar(t) {
      ctx.clearRect(0, 0, largura, altura);
      ctx.lineWidth = 1.4;
      celulas.forEach(function (c) {
        const onda = 0.5 + 0.5 * Math.sin(t * 0.0007 + c.x * 0.004 + c.y * 0.006);
        const dx = c.x - mouse.x;
        const dy = c.y - mouse.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        let alvo = 0;
        if (d < ALCANCE) {
          alvo = 1 - d / ALCANCE;
        }
        c.brilho = c.brilho + (alvo - c.brilho) * 0.08;
        const piscada = Math.pow(Math.max(0, Math.sin(t * 0.00035 + c.fase * 9)), 18);
        hexagono(c.x, c.y, RAIO - 2);
        const preenchimento = c.brilho * 0.3 + piscada * 0.2;
        if (preenchimento > 0.01) {
          ctx.fillStyle = "rgba(157, 183, 255, " + preenchimento.toFixed(3) + ")";
          ctx.fill();
        }
        const contorno = 0.05 + onda * 0.06 + c.brilho * 0.45 + piscada * 0.2;
        ctx.strokeStyle = "rgba(29, 59, 198, " + contorno.toFixed(3) + ")";
        ctx.stroke();
      });
    }

    function animar(t) {
      desenhar(t);
      quadro = requestAnimationFrame(animar);
    }
    function comecar() {
      if (quadro === null && !reduzir) {
        quadro = requestAnimationFrame(animar);
      }
    }
    function parar() {
      if (quadro !== null) {
        cancelAnimationFrame(quadro);
        quadro = null;
      }
    }
    area.addEventListener("pointermove", function (e) {
      if (e.pointerType === "mouse") {
        const caixa = area.getBoundingClientRect();
        mouse.x = e.clientX - caixa.left;
        mouse.y = e.clientY - caixa.top;
      }
    });
    area.addEventListener("pointerleave", function () {
      mouse.x = -9999;
      mouse.y = -9999;
    });
    if ("ResizeObserver" in window) {
      new ResizeObserver(medir).observe(area);
    } else {
      window.addEventListener("resize", medir);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        visivel = entradas[0].isIntersecting;
        if (visivel) {
          comecar();
        } else {
          parar();
        }
      }).observe(area);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        parar();
      } else if (visivel) {
        comecar();
      }
    });
    medir();
  }
  document.querySelectorAll("[data-colmeia]").forEach(iniciarColmeia);

  const HORARIOS = { 0: null, 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 12] };
  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function situacao() {
    const agora = new Date();
    const dia = agora.getDay();
    const hora = agora.getHours() + agora.getMinutes() / 60;
    const hoje = HORARIOS[dia];
    if (hoje && hora >= hoje[0] && hora < hoje[1]) {
      return { aberto: true, texto: "Aberto agora · fecha às " + hoje[1] + "h" };
    }
    if (hoje && hora < hoje[0]) {
      return { aberto: false, texto: "Fechado · abre hoje às " + hoje[0] + "h" };
    }
    for (let i = 1; i <= 7; i++) {
      const prox = (dia + i) % 7;
      if (HORARIOS[prox]) {
        let quando = DIAS[prox];
        if (i === 1) {
          quando = "amanhã";
        }
        return { aberto: false, texto: "Fechado · abre " + quando + " às " + HORARIOS[prox][0] + "h" };
      }
    }
    return { aberto: false, texto: "" };
  }
  document.querySelectorAll("[data-status]").forEach(function (alvo) {
    const s = situacao();
    alvo.textContent = s.texto;
    if (s.aberto) {
      alvo.classList.add("aberto");
    } else {
      alvo.classList.add("fechado");
    }
  });

  document.querySelectorAll("[data-anos]").forEach(function (alvo) {
    const agora = new Date();
    let anos = agora.getFullYear() - 2010;
    if (agora.getMonth() < 7 || (agora.getMonth() === 7 && agora.getDate() < 2)) {
      anos = anos - 1;
    }
    alvo.setAttribute("data-contar", String(anos));
    alvo.textContent = String(anos);
  });

  function contar(alvo) {
    const final = parseFloat(alvo.getAttribute("data-contar"));
    if (isNaN(final) || reduzir) {
      return;
    }
    const sufixo = alvo.getAttribute("data-sufixo") || "";
    const t0 = performance.now();
    const dur = 1400;
    function passo(agora) {
      const p = Math.min(1, (agora - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      alvo.textContent = Math.round(final * e) + sufixo;
      if (p < 1) {
        requestAnimationFrame(passo);
      }
    }
    requestAnimationFrame(passo);
  }
  if ("IntersectionObserver" in window) {
    const obsContar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          contar(entrada.target);
          obsContar.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.6 });
    document.querySelectorAll("[data-contar]").forEach(function (el) {
      obsContar.observe(el);
    });
  }

  const inclinados = document.querySelectorAll("[data-inclinar]");
  if (inclinados.length && !reduzir) {
    function atualizarInclinados() {
      const h = window.innerHeight;
      inclinados.forEach(function (el) {
        const r = el.getBoundingClientRect();
        let p = (h - r.top) / (h * 0.6);
        p = Math.max(0, Math.min(1, p));
        const rot = (1 - p) * 18;
        const esc = 0.92 + p * 0.08;
        el.style.transform = "perspective(1400px) rotateX(" + rot.toFixed(2) + "deg) scale(" + esc.toFixed(3) + ")";
      });
    }
    window.addEventListener("scroll", atualizarInclinados, { passive: true });
    window.addEventListener("resize", atualizarInclinados);
    atualizarInclinados();
  }

  document.querySelectorAll("[data-ano-atual]").forEach(function (alvo) {
    alvo.textContent = String(new Date().getFullYear());
  });
})();
