// Bornato.com: smooth scroll, reveal on scroll, lazy loops, file-type switcher, video player, FAQ, e-mail menu.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector(".top");
  const headH = () => (header ? header.offsetHeight : 0) + 14;

  /* 1. smooth scroll (wheel + header links) */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true, lerp: calm ? 0.2 : 0.1, wheelMultiplier: 1, anchors: false });
  }
  const goTo = (target) => {
    const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - headH();
    if (lenis) lenis.scrollTo(top, { duration: calm ? 0.6 : 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const el = id === "inicio" || id === "" ? 0 : document.getElementById(id);
    if (el === null) return;
    e.preventDefault();
    goTo(el);
    history.replaceState(null, "", "#" + id);
  });

  /* 2. reveal blocks as they come into view */
  const revealSel = [
    "section:not(.hero) > h2", ".sub", ".video-frame", ".film-actions",
    ".proof", ".postit", ".stats-note", ".fmt-grid .card", ".types .files-title", ".type-tabs",
    ".type-piece", ".type-info", ".checklist li", ".steps li", ".promise p", ".letter",
    ".pilot-card", ".faq h2", ".faq details", ".contact > *"
  ].join(",");
  const rv = [...document.querySelectorAll(revealSel)];
  const seen = new Map();
  rv.forEach((el) => {
    const p = el.parentElement; const i = seen.get(p) || 0; seen.set(p, i + 1);
    el.classList.add("rv"); el.style.setProperty("--d", Math.min(i, 6) * 70 + "ms");
  });
  if ("IntersectionObserver" in window) {
    const ro = new IntersectionObserver((ents) => {
      for (const e of ents) if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach((el) => ro.observe(el));
  } else rv.forEach((el) => el.classList.add("in"));

  /* 3. loops: posters and files load near the screen, play only on screen */
  const loadMedia = (v) => {
    if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster;
    if (v.dataset.src && !v.getAttribute("src")) v.src = v.dataset.src;
  };
  const loops = [...document.querySelectorAll("video[data-src]")];
  const near = new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting) { loadMedia(e.target); near.unobserve(e.target); }
  }, { rootMargin: "900px 0px" });
  const onScreen = new IntersectionObserver((ents) => {
    for (const e of ents) {
      const v = e.target;
      if (e.isIntersecting && !v.closest(".layer:not(.on)")) { loadMedia(v); v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    }
  }, { rootMargin: "80px 0px" });
  loops.forEach((v) => { near.observe(v); onScreen.observe(v); });
  document.querySelectorAll("video[data-poster]:not([data-src])").forEach((v) => near.observe(v));

  /* 4. file-type switcher */
  const types = document.querySelector("[data-types]");
  if (types) {
    const files = {
      feed: { html5: "assets/tipos/html5-feed/index.html", gif: "assets/tipos/feed.gif", jpg: "assets/tipos/feed.jpg" },
      display: { html5: "assets/tipos/html5-display/index.html", gif: "assets/tipos/display.gif", jpg: "assets/tipos/display.jpg" }
    };
    const info = {
      mp4: ["MP4", "Vídeo de 10 s e 15 s, pra redes sociais e pra todas as telas: TV, totem, painel e LED."],
      html5: ["HTML5", "Banner animado em .zip, leve e clicável, pronto pra subir na mídia. Esse aqui é o arquivo de verdade, rodando no seu navegador."],
      gif: ["GIF", "Animação leve pra onde o vídeo não roda: e-mail marketing, portais e mídias mais antigas."],
      jpg: ["Estático", "JPG e PNG de backup, pra quando a mídia pede imagem fixa ou o HTML5 não carrega."]
    };
    const pieces = [...types.querySelectorAll(".type-piece")];
    const fit = (piece) => {
      const scr = piece.querySelector(".type-screen");
      scr.style.setProperty("--s", scr.clientWidth / Number(piece.dataset.w));
    };
    if ("ResizeObserver" in window) { const rz = new ResizeObserver(() => pieces.forEach(fit)); pieces.forEach((p) => rz.observe(p)); }
    pieces.forEach(fit);
    const make = (piece, type) => {
      const src = files[piece.dataset.piece][type];
      let el;
      if (type === "html5") {
        el = document.createElement("iframe");
        el.title = "Banner HTML5 " + piece.dataset.w + "×" + piece.dataset.h; el.loading = "lazy";
        el.setAttribute("scrolling", "no"); el.tabIndex = -1;
        el.style.width = piece.dataset.w + "px"; el.style.height = piece.dataset.h + "px";
        el.dataset.src = src;
      } else {
        el = document.createElement("img"); el.alt = piece.querySelector("b").textContent + " " + piece.dataset.w + "×" + piece.dataset.h + ", " + info[type][0];
        el.decoding = "async"; el.dataset.src = src;
      }
      el.className = "layer"; el.dataset.layer = type;
      piece.querySelector(".type-screen").appendChild(el);
      return el;
    };
    const show = (type) => {
      types.querySelectorAll(".type-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.type === type)));
      pieces.forEach((piece) => {
        let layer = piece.querySelector('[data-layer="' + type + '"]') || make(piece, type);
        if (layer.dataset.src) layer.src = layer.dataset.src + (type === "gif" ? "?t=" + Date.now() : ""); // restart the animation each time
        piece.querySelectorAll(".layer").forEach((l) => {
          const on = l === layer; l.classList.toggle("on", on);
          if (l.tagName === "VIDEO") { if (on) { loadMedia(l); l.currentTime = 0; l.play().catch(() => {}); } else l.pause(); }
          if (l.tagName === "IFRAME" && !on) setTimeout(() => { if (!l.classList.contains("on")) l.removeAttribute("src"); }, 450);
        });
      });
      const box = types.querySelector(".type-info");
      box.classList.add("swap");
      setTimeout(() => {
        box.querySelector(".type-name").textContent = info[type][0];
        box.querySelector(".type-desc").textContent = info[type][1];
        box.classList.remove("swap");
      }, 180);
    };
    types.querySelector(".type-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-type]"); if (b) show(b.dataset.type);
    });
    types.querySelector(".type-tabs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const bs = [...types.querySelectorAll(".type-tabs button")];
      const i = bs.findIndex((b) => b.getAttribute("aria-selected") === "true");
      const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
      n.focus(); show(n.dataset.type);
    });
  }

  /* Match the spreadsheet row to the original art from that city. */
  const sheet = document.querySelector(".sheet");
  const proof = document.querySelector(".proof-print");
  const preview = proof.querySelector("img");
  const summary = proof.querySelector("figcaption");
  const offers = proof.querySelector("video");
  const offerButton = proof.querySelector("button");
  const selectedRow = () => sheet.querySelector('[aria-pressed="true"]');
  function showPrice() {
    offers.pause();
    offers.hidden = true;
    preview.hidden = false;
    const [city, , price] = selectedRow().children;
    summary.textContent = city.textContent + " · " + price.textContent;
    offerButton.textContent = "▶ Ver as ofertas desta praça";
  }
  offers.addEventListener("ended", showPrice);
  offerButton.addEventListener("click", () => {
    if (!offers.hidden) {
      showPrice();
      return;
    }
    const row = selectedRow();
    preview.hidden = true;
    offers.src = "assets/video/display-" + row.dataset.city + ".mp4";
    offers.hidden = false;
    summary.textContent = row.firstElementChild.textContent;
    offerButton.textContent = "Voltar ao preço";
    offers.play().catch(() => {
      if (row === selectedRow()) showPrice();
    });
  });
  sheet.addEventListener("click", (event) => {
    const row = event.target.closest("[data-city]");
    if (!row) return;
    if (row === selectedRow()) {
      showPrice();
      return;
    }
    const [city, product, price] = Array.from(row.children, cell => cell.textContent);
    selectedRow().setAttribute("aria-pressed", "false");
    row.setAttribute("aria-pressed", "true");
    // Never leave the previous city's price beside the new caption during a slow image request.
    preview.style.visibility = "hidden";
    preview.onload = () => { preview.style.visibility = ""; };
    preview.onerror = () => {
      preview.style.visibility = "";
      preview.alt = "Veja a oferta na prancha das 10 praças.";
    };
    preview.src = "assets/video/display-" + row.dataset.city + ".jpg";
    preview.alt = product + " em " + city + " por " + price;
    showPrice();
    if (!calm) proof.animate([{scale: ".97"}, {scale: "1"}], {duration: 220});
  });

  /* 5. One player for all three audiences. Each film has a shareable fragment. */
  document.querySelectorAll("[data-player]").forEach((box) => {
    const v = box.querySelector("video");
    v.controls = false;
    const play = box.querySelector(".p-big");
    const watch = document.querySelector("#filmes");
    const choices = [...watch.querySelectorAll("button[data-film]")];
    const download = watch.querySelector("[data-download]");
    const request = watch.querySelector("[data-sample]");
    const films = {
      agencias: {
        description: "A agência aprova o KV. A gente adapta pra 10 praças e 6 formatos, sem assinar as peças.",
        action: "Pedir uma amostra pra agência",
        message: "Quero combinar uma amostra com o KV da agência. Como funciona?"
      },
      dooh: {
        description: "O anunciante mandou uma peça. Veja a adaptação pra TV do caixa, totem e faixa de LED.",
        action: "Conversar sobre meu circuito",
        message: "Quero orçar uma campanha pra nossa rede de telas. Podemos conferir as especificações do circuito?"
      },
      varejo: {
        description: "Da planilha da semana à loja, veja como a gente confere o preço de cada praça.",
        action: "Orçar minha campanha de varejo",
        message: "Quero orçar as ofertas da semana por loja. Podemos falar sobre o volume e o prazo?"
      }
    };
    let duration = 21;
    const fill = box.querySelector(".p-fill"), track = box.querySelector(".p-track"), time = box.querySelector(".p-time");
    const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    const sync = () => {
      const d = v.duration || duration, p = (v.currentTime / d) * 100;
      fill.style.width = p + "%"; track.setAttribute("aria-valuenow", Math.round(p));
      time.textContent = fmt(v.currentTime) + " / " + fmt(d);
    };
    function selectFilm(choice) {
      const {audience, film, seconds} = choice.dataset;
      const {description, action, message} = films[audience];
      box.dataset.film = film;
      const source = "assets/video/" + film + ".mp4";
      if (source !== v.getAttribute("src")) {
        v.pause();
        box.classList.remove("playing", "started");
        duration = Number(seconds);
        v.dataset.poster = "assets/img/" + film + "-poster.jpg";
        v.poster = v.dataset.poster;
        v.src = source;
        v.load();
        sync();
      }
      for (const button of choices) button.setAttribute("aria-pressed", String(button === choice));
      v.setAttribute("aria-label", description);
      play.querySelector("span").textContent = seconds + " s";
      watch.querySelector(".film-copy").textContent = description;
      request.textContent = action + " ↗";
      request.href = "https://wa.me/5511945312453?text=" + encodeURIComponent("Oi, Charles! " + message);
      download.href = source;
      download.download = "Bornato-Studios-" + audience + ".mp4";
    }
    function openSharedFilm() {
      const button = choices.find(item => item.dataset.audience === location.hash.slice(1));
      if (button) selectFilm(button);
    }
    for (const button of choices) {
      button.addEventListener("click", () => {
        selectFilm(button);
        history.replaceState(null, "", "#" + button.dataset.audience);
      });
    }
    selectFilm(choices.find(item => item.dataset.audience === location.hash.slice(1)) || choices[0]);
    window.addEventListener("hashchange", openSharedFilm);
    const toggle = () => {
      if (!v.paused && !v.ended) {
        v.pause();
        return;
      }
      v.play().catch(error => {
        if (error.name !== "AbortError") {
          v.controls = true;
          play.hidden = true;
          box.querySelector(".p-bar").hidden = true;
        }
      });
    };
    play.addEventListener("click", toggle);
    box.querySelector(".p-play").addEventListener("click", toggle);
    v.addEventListener("click", toggle);
    v.addEventListener("play", () => {
      box.classList.add("playing", "started");
      if (document.activeElement === play) box.querySelector(".p-play").focus({preventScroll:true});
    });
    v.addEventListener("pause", () => box.classList.remove("playing"));
    v.addEventListener("ended", () => { box.classList.remove("playing", "started"); });
    v.addEventListener("timeupdate", sync); v.addEventListener("loadedmetadata", sync);
    const offscreen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !v.webkitDisplayingFullscreen) v.pause();
    });
    offscreen.observe(v);
    const vol = box.querySelector(".p-volume");
    const paintVol = () => {
      const lv = v.muted ? 0 : v.volume;
      vol.value = lv; vol.style.setProperty("--v", lv * 100 + "%");
      box.classList.toggle("muted", v.muted || v.volume === 0);
    };
    try { const saved = parseFloat(localStorage.getItem("bornato-vol")); if (saved >= 0 && saved <= 1) v.volume = saved; } catch (e) {}
    v.addEventListener("volumechange", () => { paintVol(); try { if (!v.muted) localStorage.setItem("bornato-vol", v.volume); } catch (e) {} });
    vol.addEventListener("input", () => { v.volume = parseFloat(vol.value); v.muted = v.volume === 0; });
    vol.addEventListener("wheel", (e) => { e.preventDefault(); v.muted = false; v.volume = Math.min(1, Math.max(0, v.volume + (e.deltaY < 0 ? 0.05 : -0.05))); }, { passive: false });
    box.querySelector(".p-mute").addEventListener("click", () => { if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = 0.6; } else v.muted = true; });
    paintVol();
    box.querySelector(".p-fs").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.requestFullscreen) box.requestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    const seek = (x) => {
      const r = track.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (x - r.left) / r.width));
      if (v.duration) { v.currentTime = p * v.duration; sync(); }
    };
    let drag = false;
    track.addEventListener("pointerdown", (e) => { drag = true; track.setPointerCapture(e.pointerId); seek(e.clientX); });
    track.addEventListener("pointermove", (e) => { if (drag) seek(e.clientX); });
    track.addEventListener("pointerup", () => { drag = false; });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
      if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
    });
    box.addEventListener("keydown", (e) => { if (e.key === " " && e.target === box) { e.preventDefault(); toggle(); } });
  });

  /* 6. FAQ: animated open and close */
  document.querySelectorAll(".faq details").forEach((d) => {
    const s = d.querySelector("summary"), a = d.querySelector(".faq-a");
    let anim = null;
    s.addEventListener("click", (e) => {
      e.preventDefault();
      if (anim) anim.cancel();
      const opening = !d.open;
      if (opening) d.open = true;
      const h = a.scrollHeight;
      d.classList.toggle("opening", opening);
      if (calm) { if (!opening) d.open = false; return; }
      anim = a.animate(
        opening ? [{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }] : [{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }],
        { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" }
      );
      anim.onfinish = () => { anim = null; if (!opening) d.open = false; d.classList.remove("opening"); };
    });
  });

  /* 7. e-mail: a menu instead of a bare mailto (many computers have no mail app set up) */
  const menu = document.createElement("div");
  menu.className = "mail-menu"; menu.hidden = true; menu.setAttribute("role", "menu");
  document.body.appendChild(menu);
  let openFor = null;
  const close = () => { menu.hidden = true; openFor = null; };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="mailto:"]');
    if (menu.contains(e.target)) return;
    if (!a) { close(); return; }
    e.preventDefault();
    if (openFor === a) { close(); return; }
    const url = new URL(a.href); const to = decodeURIComponent(url.pathname); const su = url.searchParams.get("subject") || "";
    const q = (s) => encodeURIComponent(s);
    menu.innerHTML =
      '<a role="menuitem" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=' + q(to) + "&su=" + q(su) + '">Abrir no Gmail</a>' +
      '<a role="menuitem" target="_blank" rel="noopener" href="https://outlook.live.com/mail/0/deeplink/compose?to=' + q(to) + "&subject=" + q(su) + '">Abrir no Outlook</a>' +
      '<a role="menuitem" href="' + a.href + '">App de e-mail</a>' +
      '<button role="menuitem" type="button" data-copy="' + to + '">Copiar e-mail</button>';
    menu.hidden = false; openFor = a;
    const r = a.getBoundingClientRect(), mw = menu.offsetWidth;
    menu.style.left = Math.max(10, Math.min(window.innerWidth - mw - 10, r.left + r.width / 2 - mw / 2)) + "px";
    const below = r.bottom + menu.offsetHeight + 10 <= innerHeight;
    menu.style.top = window.scrollY + (below ? r.bottom + 10 : r.top - menu.offsetHeight - 10) + "px";
  });
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (b) {
      const done = () => { b.textContent = "Copiado! ✓"; setTimeout(close, 1100); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, () => { b.textContent = b.dataset.copy; });
      else b.textContent = b.dataset.copy;
      return;
    }
    if (e.target.closest("a")) setTimeout(close, 50);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  if (lenis) lenis.on("scroll", () => { if (!menu.hidden) close(); });

  const y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();
})();
