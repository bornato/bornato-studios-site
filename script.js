// Bornato.com: reveals, media, proof sheet, FAQ and contact menu.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = motion.matches;

  /* 2. reveal blocks as they come into view */
  const revealSel = [
    "section:not(.hero) > h2", ".sub",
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
      else if (!v.paused) {
        v.pause();
        // Hero loops start on a settled frame (#t= in the file URL) and park there when paused, never mid-transition.
        if (v.dataset.rest) v.currentTime = parseFloat(v.dataset.rest);
      }
    }
  }, { rootMargin: "80px 0px" });
  loops.forEach((v) => { near.observe(v); onScreen.observe(v); });
  document.querySelectorAll("video[data-poster]:not([data-src])").forEach((v) => near.observe(v));

  /* Measured exports. Decimal KB and MB, as in the campaign brief. */
  const sizes = {
    "feed": 2102678,
    "story": 2316093,
    "totem": 2591645,
    "tv": 2750036,
    "led": 1389322,
    "display-sao-paulo": 345107,
    "display-rio-de-janeiro": 351028,
    "display-belo-horizonte": 337832,
    "display-curitiba": 334856,
    "display-recife": 332063,
    "feed.gif": 1489447,
    "feed.jpg": 218927,
    "display-sao-paulo.gif": 142542,
    "display-sao-paulo.jpg": 31315,
    "display-sao-paulo.zip": 106412,
    "feed.zip": 381627
  };
  const fileSize = bytes => {
    const mb = bytes >= 1000000;
    const size = bytes / (mb ? 1000000 : 1000);
    return size.toLocaleString("pt-BR", { maximumFractionDigits: mb ? 2 : 1 }) + (mb ? " MB" : " KB");
  };
  function showSize(label, key, format) {
    const bytes = sizes[key];
    const amount = document.createElement("span");
    amount.textContent = fileSize(bytes);
    const labelFormat = document.createElement("bdi");
    labelFormat.textContent = format;
    label.replaceChildren(labelFormat, " ", amount);
    label.title = bytes.toLocaleString("pt-BR") + " bytes";
  }
  document.querySelectorAll("[data-export]").forEach(el => {
    // Display is a banner format: it ships as an HTML5 ZIP (the delivered file, under the 150 KB display cap).
    if (el.dataset.export.startsWith("display")) showSize(el, "display-sao-paulo.zip", "HTML5");
    else showSize(el, el.dataset.export, "MP4");
  });

  /* JPG is a single backup image. */
  const types = document.querySelector("[data-types]");
  if (types) {
    const tabs = [...types.querySelectorAll("[data-type]")];
    const pieces = [...types.querySelectorAll(".type-piece")];
    const info = {
      mp4: ["MP4", "Vídeo de 10 segundos para redes sociais, TV e telas de loja."],
      html5: ["HTML5", "Veja a animação em HTML5 no feed e no banner."],
      gif: ["GIF", "As ofertas se alternam em uma imagem animada."],
      jpg: ["JPG", "Imagem fixa da primeira oferta para uso como alternativa ao banner animado."]
    };
    let format = calm ? "jpg" : "mp4";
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
      const ext = { mp4: "", html5: ".zip", gif: ".gif", jpg: ".jpg" }[format];
      const key = base + ext;
      const screen = piece.querySelector(".type-screen");
      const video = screen.querySelector("video");
      const title = piece.querySelector("b").textContent + ", " + info[format][0] +
        (format === "jpg" ? "" : ", animado");
      const weight = piece.querySelector(".weight");
      // HTML5: the weight is the delivered ZIP's, and the frame below plays that same ZIP's page.
      showSize(weight, key, info[format][0]);
      let layer = video;
      if (format === "mp4") {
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
          layer.src = "assets/tipos/html5-" + (name === "display" ? "display" : "feed") + "/index.html?v=ofertas-3";
        } else {
          layer = new Image();
          layer.alt = title;
          layer.src = "assets/tipos/" + name + ext + "?v=ofertas-4";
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
      for (const piece of pieces) switchLayer(piece, initial);
      types.querySelector(".type-name").textContent = info[format][0];
      types.querySelector(".type-desc").textContent = info[format][1];
      types.querySelector(".type-note").textContent = format === "jpg" ? "uma oferta por imagem" :
        "mesmas ofertas, com movimento";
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
    show(true);
  }

  /* Match the spreadsheet row to the original art from that city. */
  const sheet = document.querySelector(".sheet");
  const rows = [...sheet.querySelectorAll("[data-city]")];
  const sheetHead = sheet.querySelector(".sheet-head");
  const proof = document.querySelector(".proof-print");
  const preview = proof.querySelector("img");
  const summary = proof.querySelector("figcaption");
  const offers = proof.querySelector("video");
  const offerButton = proof.querySelector("button");
  let selectedRow = rows.find(row => row.getAttribute("aria-pressed") === "true");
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
    manualPlay = false;
    offers.hidden = true;
    preview.hidden = false;
    offerButton.textContent = "▶ Ver as ofertas desta praça";
  }

  function updateCity() {
    const [city, product, price] = Array.from(selectedRow.children, cell => cell.textContent);
    const key = "display-" + selectedRow.dataset.city;
    const poster = "assets/video/" + key + "." + (selectedRow.dataset.posterExt || "jpg") + "?v=ofertas-1";
    playbackAttempt++;
    offers.pause();
    offers.removeAttribute("src");
    offers.load();
    showPoster();
    preview.style.visibility = preview.getAttribute("src") === poster && preview.complete ? "" : "hidden";
    preview.alt = product + " em " + city + " por " + price;
    preview.src = poster;
    summary.textContent = city;
    offers.setAttribute("aria-label", "Ofertas em " + city);
    showSize(proof.querySelector("[data-city-weight]"), key, "MP4");
  }

  function stopOnError() {
    offers.removeAttribute("src");
    offers.load();
    showPoster();
    updatePlayback();
  }

  function updatePlayback() {
    if (!manualPlay || !previewVisible || document.hidden) {
      playbackAttempt++;
      offers.pause();
      return;
    }
    if (!offers.paused) return;
    if (!offers.hasAttribute("src")) {
      offers.src = "assets/video/display-" + selectedRow.dataset.city + ".mp4?v=ofertas-1";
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

  function selectCity(row) {
    selectedRow.setAttribute("aria-pressed", "false");
    selectedRow = row;
    selectedRow.setAttribute("aria-pressed", "true");
    updateCity();
    keepRowVisible();
    updatePlayback();
  }

  preview.addEventListener("load", () => { preview.style.visibility = ""; });
  preview.addEventListener("error", () => { preview.style.visibility = ""; });
  offers.addEventListener("ended", showPoster);
  offerButton.hidden = false;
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
    if (row) selectCity(row);
  });
  document.addEventListener("visibilitychange", updatePlayback);
  motion.addEventListener("change", () => {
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
