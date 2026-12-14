(function () {
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  const abertura = document.querySelector(".abertura");
  if (abertura) {
    let jaViu = false;
    try {
      jaViu = sessionStorage.getItem("biofarma-abertura") === "1";
      sessionStorage.setItem("biofarma-abertura", "1");
    } catch (erro) {
    }
    let minimo = 1250;
    if (jaViu) {
      minimo = 550;
    }
    if (reduzir) {
      minimo = 200;
    }
    const inicio = performance.now();
    let aberta = false;
    function abrir() {
      if (aberta) {
        return;
      }
      aberta = true;
      const espera = Math.max(0, minimo - (performance.now() - inicio));
      setTimeout(function () {
        abertura.classList.add("abrindo");
        document.documentElement.classList.add("aberto");
        setTimeout(function () {
          abertura.classList.add("fim");
        }, 1000);
      }, espera);
    }
    if (document.readyState === "complete") {
      abrir();
    } else {
      window.addEventListener("load", abrir, { once: true });
    }
    setTimeout(abrir, 3500);
  } else {
    document.documentElement.classList.add("aberto");
  }

  const barra = document.querySelector(".barra");
  const botaoMenu = document.querySelector(".abrir-menu");
  const menu = document.querySelector(".barra nav");
  if (botaoMenu && menu) {
    botaoMenu.addEventListener("click", function () {
      const abrirMenu = botaoMenu.getAttribute("aria-expanded") !== "true";
      botaoMenu.setAttribute("aria-expanded", String(abrirMenu));
      if (abrirMenu) {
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
  const heroi = document.querySelector("[data-heroi]");
  let ultimoY = window.scrollY;
  function aoRolar() {
    const y = window.scrollY;
    if (barra) {
      if (y > 10) {
        barra.classList.add("rolou");
      } else {
        barra.classList.remove("rolou");
      }
      const menuAberto = menu && menu.classList.contains("aberto");
      if (y > ultimoY && y > 400 && !menuAberto) {
        barra.classList.add("escondida");
      } else {
        barra.classList.remove("escondida");
      }
    }
    if (flutuante) {
      let limite = 500;
      if (heroi) {
        limite = heroi.offsetHeight * 0.8;
      }
      if (y > limite) {
        flutuante.classList.add("aparece");
      } else {
        flutuante.classList.remove("aparece");
      }
    }
    ultimoY = y;
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const blocos = document.querySelectorAll("[data-revelar]");
  blocos.forEach(function (bloco) {
    Array.from(bloco.children).forEach(function (filho, i) {
      filho.style.setProperty("--i", i);
    });
  });
  if ("IntersectionObserver" in window && !reduzir) {
    const observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          observador.unobserve(entrada.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    blocos.forEach(function (bloco) {
      observador.observe(bloco);
    });
  } else {
    blocos.forEach(function (bloco) {
      bloco.classList.add("visivel");
    });
  }

  const HORARIOS = {
    0: null,
    1: [8, 18],
    2: [8, 18],
    3: [8, 18],
    4: [8, 18],
    5: [8, 18],
    6: [8, 12]
  };
  const NOMES_DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  function situacaoAgora() {
    const agora = new Date();
    const dia = agora.getDay();
    const hora = agora.getHours() + agora.getMinutes() / 60;
    const hoje = HORARIOS[dia];
    if (hoje && hora >= hoje[0] && hora < hoje[1]) {
      return { aberto: true, texto: "Aberto agora, fecha às " + hoje[1] + "h" };
    }
    if (hoje && hora < hoje[0]) {
      return { aberto: false, texto: "Fechado agora, abre hoje às " + hoje[0] + "h" };
    }
    for (let i = 1; i <= 7; i++) {
      const proximo = (dia + i) % 7;
      if (HORARIOS[proximo]) {
        let quando = NOMES_DIAS[proximo];
        if (i === 1) {
          quando = "amanhã";
        }
        return { aberto: false, texto: "Fechado agora, abre " + quando + " às " + HORARIOS[proximo][0] + "h" };
      }
    }
    return { aberto: false, texto: "" };
  }
  document.querySelectorAll("[data-status]").forEach(function (alvo) {
    const situacao = situacaoAgora();
    alvo.textContent = situacao.texto;
    if (situacao.aberto) {
      alvo.classList.add("aberto");
    } else {
      alvo.classList.add("fechado");
    }
  });

  document.querySelectorAll("[data-anos]").forEach(function (alvo) {
    const fundacao = new Date(2010, 7, 2);
    const agora = new Date();
    let anos = agora.getFullYear() - fundacao.getFullYear();
    const fezAniversario = agora.getMonth() > 7 || (agora.getMonth() === 7 && agora.getDate() >= 2);
    if (!fezAniversario) {
      anos = anos - 1;
    }
    alvo.textContent = String(anos);
  });

  document.querySelectorAll("[data-ano-atual]").forEach(function (alvo) {
    alvo.textContent = String(new Date().getFullYear());
  });
})();
