// Bornato.com: reveals, media, proof sheet, FAQ and contact menu.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = motion.matches;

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
    if (v.dataset.poster && !v.poster) {
      v.poster = v.dataset.poster;
      if (v.closest(".type-screen")) v.parentElement.style.backgroundImage = 'url("' + v.poster + '")';
    }
    if (v.dataset.src && !v.getAttribute("src")) v.src = v.dataset.src;
  };
  const loops = [...document.querySelectorAll("video[data-src]")];
  const near = new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting) { loadMedia(e.target); near.unobserve(e.target); }
  }, { rootMargin: "900px 0px" });
  const onScreen = new IntersectionObserver((ents) => {
    for (const e of ents) {
      const v = e.target;
      if (e.isIntersecting && (!motion.matches || v.closest(".type-screen")) && !v.closest(".layer:not(.on)")) { loadMedia(v); v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    }
  }, { rootMargin: "80px 0px" });
  loops.forEach((v) => { near.observe(v); onScreen.observe(v); });
  document.querySelectorAll("video[data-poster]:not([data-src])").forEach((v) => near.observe(v));

  /* Measured exports. Decimal KB and MB, as in the campaign brief. */
  const sizes = {
    "feed": [2102678],
    "totem": [2591645],
    "tv": [2750036],
    "led": [1389322],
    "display-belo-horizonte": [136002, 150000],
    "display-brasilia": [147696, 150000],
    "display-florianopolis": [143232, 150000],
    "display-fortaleza": [145740, 150000],
    "display-goiania": [140020, 150000],
    "display-manaus": [141868, 150000],
    "display-porto-alegre": [141303, 150000],
    "display-rio-de-janeiro": [143667, 150000],
    "display-salvador": [142961, 150000],
    "display-sao-paulo": [139719, 150000],
    "story": [2316093],
    "feed.gif": [1489447],
    "feed.zip": [351097],
    "feed-steps.gif": [420278],
    "feed-steps": [263236],
    "feed-steps.zip": [351096],
    "feed.jpg": [218927],
    "display-sao-paulo.gif": [38558, 150000],
    "display-sao-paulo.zip": [146545, 150000],
    "display-sao-paulo-steps.gif": [84184, 150000],
    "display-sao-paulo-steps": [57977, 150000],
    "display-sao-paulo-steps.zip": [146544, 150000],
    "display-sao-paulo.jpg": [31315, 150000],
    "agencia": [5393016],
    "dooh": [8610737],
    "a-conta": [15101707]
  };
  const fileSize = bytes => {
    const mb = bytes >= 1000000;
    const size = bytes / (mb ? 1000000 : 1000);
    return size.toLocaleString("pt-BR", { maximumFractionDigits: mb ? 2 : 1 }) + (mb ? " MB" : " KB");
  };
  function showSize(label, key, format) {
    const [bytes, cap] = sizes[key];
    if (cap) label.dataset.valid = String(bytes <= cap);
    else delete label.dataset.valid;
    const amount = document.createElement("span");
    amount.textContent = fileSize(bytes) + (cap ? " / " + fileSize(cap) : "");
    const labelFormat = document.createElement("bdi");
    labelFormat.textContent = format;
    label.replaceChildren(labelFormat, " ", amount);
    label.title = bytes.toLocaleString("pt-BR") + " bytes" +
      (cap ? " de " + cap.toLocaleString("pt-BR") + " bytes previstos para este exemplo" : "");
  }
  document.querySelectorAll("[data-export]").forEach(el => showSize(el, el.dataset.export, "MP4"));

  /* File format and motion are independent. JPG is a single backup image. */
  const types = document.querySelector("[data-types]");
  if (types) {
    const tabs = [...types.querySelectorAll("[data-type]")];
    const modes = [...types.querySelectorAll("[data-mode]")];
    const pieces = [...types.querySelectorAll(".type-piece")];
    const info = {
      mp4: ["MP4", "Vídeo de 10 segundos para redes sociais, TV e telas de loja."],
      html5: ["HTML5", "O banner roda no navegador. O peso indicado é o do ZIP completo, com código e imagens."],
      gif: ["GIF", "O banner animado de 300×250 cabe no teto de 150 KB deste exemplo."],
      jpg: ["JPG", "Imagem fixa da primeira oferta para uso como alternativa ao banner animado."]
    };
    let format = calm ? "jpg" : "mp4";
    let mode = "motion";
    // Use layout width so the rotation and hover effects do not change the iframe scale.
    const resize = new ResizeObserver(entries => {
      for (const { target, contentRect } of entries) {
        target.style.setProperty("--s", contentRect.width / Number(target.closest("[data-w]").dataset.w));
      }
    });
    for (const piece of pieces) {
      resize.observe(piece.querySelector(".type-screen"));
    }
    function switchLayer(piece, initial) {
      const name = piece.dataset.piece;
      const base = name === "feed" ? name : "display-sao-paulo";
      const steps = mode === "steps" && format !== "jpg";
      const suffix = steps ? "-steps" : "";
      const ext = { mp4: "", html5: ".zip", gif: ".gif", jpg: ".jpg" }[format];
      const key = base + suffix + ext;
      const screen = piece.querySelector(".type-screen");
      const video = screen.querySelector("video");
      const title = piece.querySelector("b").textContent + ", " + info[format][0] +
        (format === "jpg" ? "" : steps ? ", passo a passo" : ", animado");
      showSize(piece.querySelector(".weight"), key, format === "html5" ? "ZIP" : info[format][0]);
      let layer = video;
      if (format === "mp4") {
        const source = "assets/video/" + key + ".mp4" + (steps ? (name === "display" ? "?v=display150k" : "?v=pomare2") : "?v=review103");
        if (source !== video.dataset.src) {
          video.dataset.src = source;
          video.src = source;
        }
        video.setAttribute("aria-label", title);
        if (!initial) {
          loadMedia(video);
          video.currentTime = 0;
          video.play().catch(() => {});
        }
      } else {
        video.pause();
        if (format === "html5") {
          layer = document.createElement("iframe");
          layer.title = title;
          layer.style.width = piece.dataset.w + "px";
          layer.style.height = piece.dataset.h + "px";
          if (location.protocol !== "file:") layer.setAttribute("sandbox", "allow-scripts");
          layer.tabIndex = -1;
          const folder = name === "display" ? "html5-display-150k" : "html5-feed";
          layer.src = "assets/tipos/" + folder + (steps ? "/steps.html" : "/index.html") + "?v=display150k";
        } else {
          layer = new Image();
          layer.alt = title;
          const version = steps ? "pomare2" : "review103";
          layer.src = "assets/tipos/" + name + suffix + ext + "?v=" + version;
        }
        layer.className = "layer";
        layer.dataset.layer = format;
        screen.append(layer);
      }
      // A static poster stays underneath while the next file loads.
      for (const old of screen.querySelectorAll(".layer")) {
        old.classList.toggle("on", old === layer);
        old.setAttribute("aria-hidden", String(old !== layer));
        if (old !== layer && old !== video) {
          if (calm) old.remove();
          else setTimeout(() => old.remove(), 250);
        }
      }
    }
    function show(initial = false) {
      for (const tab of tabs) {
        tab.setAttribute("aria-selected", String(tab.dataset.type === format));
        tab.tabIndex = tab.dataset.type === format ? 0 : -1;
      }
      types.querySelector(".playback").hidden = format === "jpg";
      for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
      for (const piece of pieces) switchLayer(piece, initial);
      types.querySelector(".type-name").textContent = info[format][0];
      types.querySelector(".type-desc").textContent = info[format][1];
      types.querySelector(".type-note").textContent = format === "jpg" ? "uma oferta por imagem" :
        mode === "steps" ? "3 ofertas + cartela final, sem transições" : "mesmas ofertas, com movimento";
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => { format = tab.dataset.type; show(); });
      tab.addEventListener("keydown", event => {
        const target = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (target == null) return;
        event.preventDefault();
        const next = tabs[(target + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });
    modes.forEach(button => button.addEventListener("click", () => {
      mode = button.dataset.mode;
      show();
    }));
    show(true);
  }

  /* Match the spreadsheet row to the original art from that city. */
  const sheet = document.querySelector(".sheet");
  const rows = [...sheet.querySelectorAll("[data-city]")];
  const sheetHead = sheet.querySelector(".sheet-head");
  const rotation = document.querySelector(".city-rotation");
  const rotationLabel = rotation.querySelector("span");
  const proof = document.querySelector(".proof-print");
  const preview = proof.querySelector("img");
  const summary = proof.querySelector("figcaption");
  const offers = proof.querySelector("video");
  const offerButton = proof.querySelector("button");
  let selectedRow = rows.find(row => row.getAttribute("aria-pressed") === "true");
  let rotationPaused = false;
  let manualPlay = false;
  let previewVisible = false;
  let playbackAttempt = 0;

  function keepRowVisible() {
    if (sheet.scrollHeight <= sheet.clientHeight) return;
    const sheetTop = sheet.getBoundingClientRect().top + sheet.clientTop;
    const top = sheetTop + sheetHead.offsetHeight;
    const bottom = sheetTop + sheet.clientHeight;
    const row = selectedRow.getBoundingClientRect();
    if (row.top < top) sheet.scrollTop += row.top - top;
    else if (row.bottom > bottom) sheet.scrollTop += row.bottom - bottom;
  }

  function showPoster() {
    offers.hidden = true;
    preview.hidden = false;
    offerButton.textContent = "▶ Ver as ofertas desta praça";
  }

  function updateCity() {
    const [city, product, price] = Array.from(selectedRow.children, cell => cell.textContent);
    const key = "display-" + selectedRow.dataset.city;
    const poster = "assets/video/" + key + ".jpg?v=review103";
    playbackAttempt++;
    offers.pause();
    offers.removeAttribute("src");
    offers.load();
    showPoster();
    preview.style.visibility = preview.getAttribute("src") === poster && preview.complete ? "" : "hidden";
    preview.alt = product + " em " + city + " por " + price;
    preview.src = poster;
    summary.textContent = city + " · " + price;
    offers.setAttribute("aria-label", "Ofertas em " + city);
    showSize(proof.querySelector("[data-city-weight]"), key, "MP4");
  }

  function stopOnError() {
    rotationPaused = true;
    manualPlay = false;
    offers.removeAttribute("src");
    offers.load();
    showPoster();
    updatePlayback();
  }

  function updatePlayback() {
    rotation.hidden = motion.matches;
    offerButton.hidden = !motion.matches;
    rotation.classList.toggle("is-paused", rotationPaused);
    rotationLabel.textContent = rotationPaused ? "Retomar troca automática" : "Pausar troca automática";

    const automatic = !motion.matches && !rotationPaused;
    const running = (automatic || manualPlay) && previewVisible && !document.hidden;
    summary.setAttribute("aria-live", automatic && running ? "off" : "polite");
    if (!running) {
      playbackAttempt++;
      offers.pause();
      return;
    }
    if (!offers.paused) return;
    if (!offers.hasAttribute("src")) {
      offers.src = "assets/video/display-" + selectedRow.dataset.city + ".mp4?v=review103";
    }
    const attempt = ++playbackAttempt;
    offers.play().then(() => {
      if (attempt !== playbackAttempt) return;
      offers.hidden = false;
      preview.hidden = true;
      offerButton.textContent = "Voltar ao preço";
    }).catch(error => {
      if (attempt === playbackAttempt && error.name !== "AbortError") stopOnError();
    });
  }

  function selectCity(row, revealRow = true) {
    selectedRow.setAttribute("aria-pressed", "false");
    selectedRow = row;
    selectedRow.setAttribute("aria-pressed", "true");
    updateCity();
    if (revealRow) keepRowVisible();
    updatePlayback();
  }

  preview.addEventListener("load", () => { preview.style.visibility = ""; });
  preview.addEventListener("error", () => {
    preview.style.visibility = "";
    preview.alt = "Veja a oferta na folha de aprovação das 10 praças.";
  });
  offers.addEventListener("ended", () => {
    if (!motion.matches && !rotationPaused) {
      const next = rows[(rows.indexOf(selectedRow) + 1) % rows.length];
      selectCity(next, !sheet.contains(document.activeElement));
    } else {
      manualPlay = false;
      showPoster();
      updatePlayback();
    }
  });
  offers.addEventListener("error", () => {
    if (offers.error && offers.hasAttribute("src")) stopOnError();
  });
  offerButton.addEventListener("click", () => {
    manualPlay = !manualPlay;
    if (manualPlay) offers.currentTime = 0;
    else showPoster();
    updatePlayback();
  });
  sheet.addEventListener("click", event => {
    const row = event.target.closest("[data-city]");
    if (row && row !== selectedRow) selectCity(row);
  });
  rotation.addEventListener("click", () => {
    rotationPaused = !rotationPaused;
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
  motion.addEventListener("change", () => {
    manualPlay = false;
    if (motion.matches) showPoster();
    updatePlayback();
  });
  const cityVisibility = new IntersectionObserver(([entry]) => {
    previewVisible = entry.intersectionRatio >= 0.15;
    updatePlayback();
  }, { threshold: 0.15 });
  cityVisibility.observe(proof);
  if ("ResizeObserver" in window) new ResizeObserver(keepRowVisible).observe(sheet);
  updateCity();
  updatePlayback();

  /* 5. One player for all three audiences. Each film has a shareable fragment. */
  document.querySelectorAll("[data-player]").forEach((box) => {
    const v = box.querySelector("video");
    v.controls = false;
    const play = box.querySelector(".p-big");
    const watch = document.querySelector("#filmes");
    const choices = [...watch.querySelectorAll("button[data-film]")];
    const download = watch.querySelector("[data-download]");
    const bar = box.querySelector(".p-bar");
    const request = watch.querySelector("[data-sample]");
    const films = {
      agencias: {
        description: "A partir do KV aprovado pela agência, desdobramos a campanha para 10 praças e 6 formatos.",
        action: "Pedir amostra gratuita",
        message: "Quero combinar uma amostra gratuita com o KV da agência sob acordo de confidencialidade. Como funciona?"
      },
      dooh: {
        description: "A partir da peça do anunciante, veja as adaptações para TV do caixa, totem e faixa de LED.",
        action: "Pedir amostra gratuita",
        message: "Quero combinar uma amostra gratuita para nossa rede de telas sob acordo de confidencialidade. Podemos conferir as especificações do circuito?"
      },
      varejo: {
        description: "Da planilha da semana à loja, veja como conferimos o preço de cada praça.",
        action: "Pedir amostra gratuita",
        message: "Quero combinar uma amostra gratuita das ofertas da semana por loja sob acordo de confidencialidade. Podemos falar sobre o escopo e o prazo?"
      }
    };
    let duration = Number(choices[0].dataset.seconds);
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
      const source = "assets/video/" + film + ".mp4?v=review103";
      if (source !== v.getAttribute("src")) {
        v.pause();
        box.classList.remove("playing", "started");
        v.controls = false;
        play.hidden = false;
        bar.hidden = false;
        duration = Number(seconds);
        v.dataset.poster = "assets/img/" + film + "-poster.jpg?v=review103";
        v.poster = v.dataset.poster;
        v.src = source;
        v.load();
        sync();
      }
      for (const button of choices) button.setAttribute("aria-pressed", String(button === choice));
      v.setAttribute("aria-label", description);
      play.setAttribute("aria-label", choice.getAttribute("aria-label"));
      play.querySelector("span").textContent = seconds + " s";
      watch.querySelector(".film-copy").textContent = description;
      request.textContent = action + " ↗";
      request.href = "https://wa.me/5511945312453?text=" + encodeURIComponent("Oi, Charles! " + message);
      download.textContent = "Baixar vídeo · " + fileSize(sizes[film][0]) + " ↓";
      download.href = source;
      download.download = "Bornato-Studios-" + audience + ".mp4";
    }
    function openSharedFilm() {
      const button = choices.find(item => item.dataset.audience === location.hash.slice(1));
      if (button) selectFilm(button);
    }
    function startFilm() {
      v.play().catch(error => {
        if (error.name === "AbortError") return;
        v.controls = true;
        play.hidden = true;
        bar.hidden = true;
      });
    }
    for (const button of choices) {
      button.addEventListener("click", () => {
        selectFilm(button);
        history.replaceState(null, "", "#" + button.dataset.audience);
        startFilm();
      });
    }
    selectFilm(choices.find(item => item.dataset.audience === location.hash.slice(1)) || choices[0]);
    window.addEventListener("hashchange", openSharedFilm);
    const toggle = () => {
      if (!v.paused && !v.ended) v.pause();
      else startFilm();
    };
    play.addEventListener("click", toggle);
    box.querySelector(".p-play").addEventListener("click", toggle);
    v.addEventListener("click", () => {
      if (!v.controls) toggle();
    });
    v.addEventListener("play", () => {
      box.classList.add("playing", "started");
      if (document.activeElement === play) box.querySelector(".p-play").focus({preventScroll:true});
    });
    v.addEventListener("pause", () => box.classList.remove("playing"));
    v.addEventListener("ended", () => { box.classList.remove("playing", "started"); });
    v.addEventListener("timeupdate", sync); v.addEventListener("loadedmetadata", sync);
    let videoVisible = false;
    const offscreen = new IntersectionObserver(([entry]) => {
      const leftScreen = videoVisible && !entry.isIntersecting;
      videoVisible = entry.isIntersecting;
      if (leftScreen && !document.fullscreenElement && !v.webkitDisplayingFullscreen) v.pause();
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
  window.addEventListener("scroll", () => { if (!menu.hidden) close(); }, {passive: true});

  const y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();
})();
