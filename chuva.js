(function () {
  const canvas = document.getElementById("chuva");
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext("2d");
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CORES = [["#ffffff", "#9db7ff"], ["#ffffff", "#08113a"], ["#9db7ff", "#08113a"], ["#ffffff", "#f4b740"]];
  const G = 1500;
  let W = 0;
  let H = 0;
  let r = 8;
  let L = 22;
  let pilulas = [];
  let limite = 60;
  let rodando = false;
  let ultimo = 0;
  let quietoDesde = 0;
  let fila = [];
  let pega = null;
  let visivel = false;
  let comecou = false;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (W < 600) {
      r = 7;
      L = 18;
    } else {
      r = 9;
      L = 25;
    }
    limite = Math.round(Math.max(14, Math.min(64, W / 17)));
  }

  function quantasIniciais() {
    return Math.round(Math.max(12, Math.min(40, W / 30)));
  }

  function novaPilula(x, y) {
    const angulo = Math.random() * Math.PI;
    const dx = Math.cos(angulo) * L / 2;
    const dy = Math.sin(angulo) * L / 2;
    const giro = (Math.random() - 0.5) * 3;
    const a = { x: x - dx, y: y - dy, px: x - dx + giro, py: y - dy - 2 };
    const b = { x: x + dx, y: y + dy, px: x + dx - giro, py: y + dy - 2 };
    const cor = CORES[Math.floor(Math.random() * CORES.length)];
    return { a: a, b: b, cor: cor };
  }

  function despejar(n, xCentro, espalhar, atraso) {
    const agora = performance.now();
    for (let i = 0; i < n; i++) {
      fila.push({
        em: agora + atraso + i * 45 + Math.random() * 40,
        fazer: function () {
          if (pilulas.length >= limite) {
            return;
          }
          let x = Math.random() * (W - 2 * (L + r)) + L + r;
          if (xCentro !== null) {
            x = xCentro + (Math.random() - 0.5) * espalhar;
            if (x < L + r) {
              x = L + r;
            }
            if (x > W - L - r) {
              x = W - L - r;
            }
          }
          const y = -20 - Math.random() * 60;
          pilulas.push(novaPilula(x, y));
        }
      });
    }
    animar();
  }

  function integrar(p, dt) {
    const vx = (p.x - p.px) * 0.99;
    const vy = (p.y - p.py) * 0.99;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + G * dt * dt;
  }

  function paredes(p) {
    if (p.y > H - r) {
      const vx = p.x - p.px;
      p.y = H - r;
      p.py = p.y;
      p.px = p.x - vx * 0.6;
    }
    if (p.x < r) {
      p.x = r;
    }
    if (p.x > W - r) {
      p.x = W - r;
    }
  }

  function haste(pl) {
    const dx = pl.b.x - pl.a.x;
    const dy = pl.b.y - pl.a.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    const dif = (d - L) / d / 2;
    pl.a.x += dx * dif;
    pl.a.y += dy * dif;
    pl.b.x -= dx * dif;
    pl.b.y -= dy * dif;
  }

  function colidir(p, q) {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const min = r * 2;
    if (Math.abs(dx) >= min || Math.abs(dy) >= min) {
      return;
    }
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min || d2 < 0.0001) {
      return;
    }
    const d = Math.sqrt(d2);
    const empurra = (min - d) / 2;
    const ux = dx / d;
    const uy = dy / d;
    p.x -= ux * empurra;
    p.y -= uy * empurra;
    q.x += ux * empurra;
    q.y += uy * empurra;
  }

  function colisoes() {
    const pontos = [];
    for (let i = 0; i < pilulas.length; i++) {
      pontos.push(pilulas[i].a);
      pontos.push(pilulas[i].b);
      const m = { x: (pilulas[i].a.x + pilulas[i].b.x) / 2, y: (pilulas[i].a.y + pilulas[i].b.y) / 2, meio: pilulas[i] };
      pontos.push(m);
    }
    for (let i = 0; i < pontos.length; i++) {
      const dono = Math.floor(i / 3);
      for (let j = i + 1; j < pontos.length; j++) {
        if (Math.floor(j / 3) !== dono) {
          colidir(pontos[i], pontos[j]);
        }
      }
    }
    for (let i = 0; i < pilulas.length; i++) {
      const m = pontos[i * 3 + 2];
      const pl = pilulas[i];
      const cx = (pl.a.x + pl.b.x) / 2;
      const cy = (pl.a.y + pl.b.y) / 2;
      const ox = m.x - cx;
      const oy = m.y - cy;
      pl.a.x += ox;
      pl.a.y += oy;
      pl.b.x += ox;
      pl.b.y += oy;
    }
  }

  function passo(dt) {
    for (let i = 0; i < pilulas.length; i++) {
      integrar(pilulas[i].a, dt);
      integrar(pilulas[i].b, dt);
    }
    if (pega) {
      pega.ponto.x = pega.x;
      pega.ponto.y = pega.y;
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < pilulas.length; i++) {
        haste(pilulas[i]);
      }
      colisoes();
      for (let i = 0; i < pilulas.length; i++) {
        paredes(pilulas[i].a);
        paredes(pilulas[i].b);
      }
      if (pega) {
        pega.ponto.x = pega.x;
        pega.ponto.y = pega.y;
      }
    }
  }

  function desenharPilula(pl) {
    const cx = (pl.a.x + pl.b.x) / 2;
    const cy = (pl.a.y + pl.b.y) / 2;
    const ang = Math.atan2(pl.b.y - pl.a.y, pl.b.x - pl.a.x);
    const meio = L / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(-meio, -r);
    ctx.arc(-meio, 0, r, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = pl.cor[0];
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(meio, -r);
    ctx.arc(meio, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, r);
    ctx.closePath();
    ctx.fillStyle = pl.cor[1];
    ctx.fill();
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineWidth = r * 0.45;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.moveTo(-meio + 2, -r * 0.45);
    ctx.lineTo(meio - 2, -r * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < pilulas.length; i++) {
      desenharPilula(pilulas[i]);
    }
  }

  function energia() {
    let total = 0;
    for (let i = 0; i < pilulas.length; i++) {
      const pl = pilulas[i];
      total += Math.abs(pl.a.x - pl.a.px) + Math.abs(pl.a.y - pl.a.py) + Math.abs(pl.b.x - pl.b.px) + Math.abs(pl.b.y - pl.b.py);
    }
    return total / Math.max(1, pilulas.length * 2);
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
    while (fila.length > 0 && fila[0].em <= agora) {
      fila.shift().fazer();
    }
    passo(dt / 2);
    passo(dt / 2);
    desenhar();
    const parado = energia() < 0.04 && fila.length === 0 && !pega;
    if (parado) {
      if (!quietoDesde) {
        quietoDesde = agora;
      }
    } else {
      quietoDesde = 0;
    }
    if ((quietoDesde && agora - quietoDesde > 700) || !visivel) {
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
    if (!rodando && visivel) {
      rodando = true;
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  }

  function assentarDireto() {
    pilulas = [];
    const n = quantasIniciais();
    for (let i = 0; i < n; i++) {
      const x = Math.random() * (W - 2 * (L + r)) + L + r;
      const y = H - r - Math.random() * 40;
      pilulas.push(novaPilula(x, y));
    }
    for (let k = 0; k < 260; k++) {
      passo(1 / 120);
    }
    desenhar();
  }

  function pontoMaisPerto(x, y) {
    let melhor = null;
    let menor = (r * 2.6) * (r * 2.6);
    pilulas.forEach(function (pl) {
      [pl.a, pl.b].forEach(function (p) {
        const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
        if (d < menor) {
          menor = d;
          melhor = p;
        }
      });
    });
    return melhor;
  }

  function local(e) {
    const caixa = canvas.getBoundingClientRect();
    return { x: e.clientX - caixa.left, y: e.clientY - caixa.top };
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (reduzir) {
      return;
    }
    const p = local(e);
    if (e.pointerType === "mouse") {
      const ponto = pontoMaisPerto(p.x, p.y);
      if (ponto) {
        pega = { ponto: ponto, x: p.x, y: p.y };
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = "grabbing";
        animar();
        return;
      }
    }
    despejar(5, p.x, 60, 0);
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!pega) {
      return;
    }
    const p = local(e);
    pega.x = p.x;
    pega.y = p.y;
  });

  function soltar() {
    if (!pega) {
      return;
    }
    pega = null;
    canvas.style.cursor = "";
    animar();
  }
  canvas.addEventListener("pointerup", soltar);
  canvas.addEventListener("pointercancel", soltar);

  let largura = 0;
  window.addEventListener("resize", function () {
    if (canvas.clientWidth === largura) {
      return;
    }
    largura = canvas.clientWidth;
    medir();
    if (comecou) {
      assentarDireto();
    }
  });

  medir();
  largura = canvas.clientWidth;

  if (reduzir || !("IntersectionObserver" in window)) {
    visivel = true;
    comecou = true;
    assentarDireto();
    return;
  }

  const obs = new IntersectionObserver(function (entradas) {
    visivel = entradas[0].isIntersecting;
    if (visivel && !comecou && entradas[0].intersectionRatio >= 0.5) {
      comecou = true;
      despejar(quantasIniciais(), null, 0, 200);
    }
    if (visivel) {
      animar();
    }
  }, { threshold: [0, 0.5] });
  obs.observe(canvas);
})();
