// Bornato.com: smooth scroll, reveal on scroll, lazy loops, file-type switcher, video player, FAQ, e-mail menu.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = motion.matches;
  const header = document.querySelector(".top");
  const headH = () => (header ? header.offsetHeight : 0) + 14;

  /* 1. Keep the OS preference unless this visitor opts into smooth scrolling. */
  const smoothButton = header.querySelector("[data-smooth]");
  const preference = "bornato.smoothScroll";
  let optedIn = false;
  try { optedIn = localStorage.getItem(preference) === "on"; } catch {}
  const smooth = () => !motion.matches || optedIn;
  let lenis;
  try {
    if (window.Lenis) {
      lenis = new window.Lenis({
        autoRaf: true, lerp: 0.1, smoothWheel: smooth(), anchors: false,
        // The site handles reduced motion, including explicit opt-in, below.
        respectReducedMotion: false
      });
    }
  } catch {
    // The rest of the page and the independent scroll fallback still work.
  }

  let frame = 0;
  let destination = 0;
  let wheeling = false;
  function cancelScroll() {
    cancelAnimationFrame(frame);
    frame = 0;
    wheeling = false;
  }
  function updateScrolling() {
    cancelScroll();
    smoothButton.hidden = !motion.matches;
    smoothButton.setAttribute("aria-pressed", String(smooth()));
    if (lenis) {
      lenis.options.smoothWheel = smooth();
      if (!smooth()) lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    }
  }
  smoothButton.addEventListener("click", () => {
    optedIn = !optedIn;
    try { localStorage.setItem(preference, optedIn ? "on" : "off"); } catch {}
    updateScrolling();
  });
  motion.addEventListener("change", updateScrolling);
  updateScrolling();

  const ease = t => 1 - (1 - t) ** 3;
  // Used only if the local scrolling library fails to load.
  function fallbackScroll(top, duration) {
    cancelScroll();
    const from = window.scrollY;
    const start = performance.now();
    destination = Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      window.scrollTo({top: from + (destination - from) * ease(t), behavior: "instant"});
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }
  if (!lenis) {
    for (const event of ["keydown", "touchstart", "pointerdown", "resize"]) {
      window.addEventListener(event, cancelScroll, {passive: true});
    }
    window.addEventListener("wheel", event => {
      if (!smooth() || !event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
          !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
          event.target.closest?.("[data-lenis-prevent]")) {
        cancelScroll();
        return;
      }
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      fallbackScroll((frame && wheeling ? destination : scrollY) + event.deltaY * unit, 360);
      wheeling = true;
    }, {passive: false});
  }
  const goTo = (target) => {
    const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - headH();
    if (lenis) lenis.scrollTo(top, { duration: 1, easing: ease, immediate: !smooth() });
    else if (smooth()) fallbackScroll(top, 1000);
    else window.scrollTo({ top, behavior: "instant" });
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
    "feed": [960645, 2000000],
    "totem": [1234723, 2000000],
    "tv": [1323857, 2000000],
    "led": [777528, 2000000],
    "display-belo-horizonte": [206922, 500000],
    "display-brasilia": [214544, 500000],
    "display-florianopolis": [205392, 500000],
    "display-fortaleza": [208204, 500000],
    "display-goiania": [220315, 500000],
    "display-manaus": [200813, 500000],
    "display-porto-alegre": [209910, 500000],
    "display-rio-de-janeiro": [213827, 500000],
    "display-salvador": [221199, 500000],
    "display-sao-paulo": [205292, 500000],
    "story": [1926265, 2000000],
    "feed.gif": [4055907, 5000000],
    "feed.zip": [351097, 600000],
    "feed-steps.gif": [420278, 5000000],
    "feed-steps": [263236, 2000000],
    "feed-steps.zip": [351096, 600000],
    "feed.jpg": [163857, 750000],
    "display-sao-paulo.gif": [147173, 150000],
    "display-sao-paulo.zip": [351099, 600000],
    "display-sao-paulo-steps.gif": [84184, 150000],
    "display-sao-paulo-steps": [57977, 500000],
    "display-sao-paulo-steps.zip": [351098, 600000],
    "display-sao-paulo.jpg": [26043, 150000],
    "agencia": [5096120],
    "dooh": [8397161],
    "a-conta": [15007505]
  };
  const fileSize = bytes => {
    const mb = bytes >= 1000000;
    const size = bytes / (mb ? 1000000 : 1000);
    return size.toLocaleString("pt-BR", { maximumFractionDigits: mb ? 2 : 1 }) + (mb ? " MB" : " KB");
  };
  function showSize(label, key, format) {
    const [bytes, cap] = sizes[key];
    label.dataset.valid = String(bytes <= cap);
    const amount = document.createElement("span");
    amount.textContent = fileSize(bytes) + " / " + fileSize(cap);
    const labelFormat = document.createElement("bdi");
    labelFormat.textContent = format;
    label.replaceChildren(labelFormat, " ", amount);
    label.title = bytes.toLocaleString("pt-BR") + " bytes de " + cap.toLocaleString("pt-BR") + " permitidos na demonstração";
  }
  document.querySelectorAll("[data-export]").forEach(el => showSize(el, el.dataset.export, "MP4"));

  /* File format and motion are independent. JPG is a single backup image. */
  const types = document.querySelector("[data-types]");
  if (types) {
    const tabs = [...types.querySelectorAll("[data-type]")];
    const modes = [...types.querySelectorAll("[data-mode]")];
    const pieces = [...types.querySelectorAll(".type-piece")];
    const info = {
      mp4: ["MP4", "Vídeo de 10 segundos pra redes sociais, TV e telas de loja."],
      html5: ["HTML5", "O banner roda no navegador. O peso inclui o ZIP completo, com código e imagens."],
      gif: ["GIF", "No banner de 300×250, até a versão animada cabe em 150 KB."],
      jpg: ["JPG", "Uma imagem fixa da primeira oferta, pra usar como alternativa ao banner animado."]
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
        const source = "assets/video/" + key + ".mp4?v=pomare2";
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
          layer.src = "assets/tipos/html5-" + name + (steps ? "/steps.html" : "/index.html") + "?v=pomare2";
        } else {
          layer = new Image();
          layer.alt = title;
          const version = format === "gif" && !steps ? (name === "feed" ? 3 : 4) : 2;
          layer.src = "assets/tipos/" + name + suffix + ext + "?v=pomare" + version;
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
  let rotationTimer;
  const visibleParts = new Set();

  function keepRowVisible() {
    if (sheet.scrollHeight <= sheet.clientHeight) return;
    const sheetTop = sheet.getBoundingClientRect().top + sheet.clientTop;
    const top = sheetTop + sheetHead.offsetHeight;
    const bottom = sheetTop + sheet.clientHeight;
    const row = selectedRow.getBoundingClientRect();
    if (row.top < top) sheet.scrollTop += row.top - top;
    else if (row.bottom > bottom) sheet.scrollTop += row.bottom - bottom;
  }

  function updateRotation() {
    clearTimeout(rotationTimer);
    rotation.hidden = motion.matches;
    rotation.classList.toggle("is-paused", rotationPaused);
    rotationLabel.textContent = rotationPaused ? "Retomar troca automática" : "Pausar troca automática";

    const running = !rotationPaused && !motion.matches && !document.hidden &&
      visibleParts.size === 2 && offers.hidden && !sheet.contains(document.activeElement);
    summary.setAttribute("aria-live", running ? "off" : "polite");
    if (running) {
      rotationTimer = setTimeout(() => {
        selectCity(rows[(rows.indexOf(selectedRow) + 1) % rows.length]);
      }, 5000);
    }
  }

  function showPrice() {
    offers.pause();
    offers.hidden = true;
    preview.hidden = false;
    const [city, , price] = selectedRow.children;
    showSize(proof.querySelector("[data-city-weight]"), "display-" + selectedRow.dataset.city, "MP4");
    summary.textContent = city.textContent + " · " + price.textContent;
    offerButton.textContent = "▶ Ver as ofertas desta praça";
    updateRotation();
  }

  function selectCity(row) {
    if (row !== selectedRow) {
      const [city, product, price] = Array.from(row.children, cell => cell.textContent);
      selectedRow.setAttribute("aria-pressed", "false");
      row.setAttribute("aria-pressed", "true");
      selectedRow = row;

      // Hide the previous offer while the selected city's price art loads.
      preview.style.visibility = "hidden";
      preview.onload = () => { preview.style.visibility = ""; };
      preview.onerror = () => {
        preview.style.visibility = "";
        preview.alt = "Veja a oferta na prancha das 10 praças.";
      };
      preview.alt = product + " em " + city + " por " + price;
      preview.src = "assets/video/display-" + row.dataset.city + ".jpg?v=pomare2";
    }
    showPrice();
    keepRowVisible();
  }

  offers.addEventListener("ended", showPrice);
  offerButton.addEventListener("click", () => {
    if (!offers.hidden) {
      showPrice();
      return;
    }
    const row = selectedRow;
    preview.hidden = true;
    offers.src = "assets/video/display-" + row.dataset.city + ".mp4?v=pomare2";
    offers.hidden = false;
    summary.textContent = row.firstElementChild.textContent;
    offerButton.textContent = "Voltar ao preço";
    updateRotation();
    offers.play().catch(error => {
      if (error.name !== "AbortError" && row === selectedRow && !offers.hidden) showPrice();
    });
  });
  sheet.addEventListener("click", (event) => {
    const row = event.target.closest("[data-city]");
    if (!row) return;
    rotationPaused = true;
    selectCity(row);
  });
  rotation.addEventListener("click", () => {
    rotationPaused = !rotationPaused;
    updateRotation();
  });
  sheet.addEventListener("focusin", updateRotation);
  sheet.addEventListener("focusout", () => queueMicrotask(updateRotation));
  document.addEventListener("visibilitychange", updateRotation);
  motion.addEventListener("change", updateRotation);
  const cityVisibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .15) visibleParts.add(entry.target);
      else visibleParts.delete(entry.target);
    }
    updateRotation();
  }, { threshold: .15 });
  cityVisibility.observe(sheet);
  cityVisibility.observe(proof);
  const resizeSheet = () => {
    sheet.toggleAttribute("data-lenis-prevent", sheet.scrollHeight > sheet.clientHeight);
    keepRowVisible();
  };
  resizeSheet();
  if ("ResizeObserver" in window) new ResizeObserver(resizeSheet).observe(sheet);
  showPrice();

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
      const source = "assets/video/" + film + ".mp4";
      if (source !== v.getAttribute("src")) {
        v.pause();
        box.classList.remove("playing", "started");
        v.controls = false;
        play.hidden = false;
        bar.hidden = false;
        duration = Number(seconds);
        v.dataset.poster = "assets/img/" + film + "-poster.jpg";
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
        if (box.getBoundingClientRect().bottom > window.innerHeight) goTo(box);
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
