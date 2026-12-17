(() => {
  const byId = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll(".tabs a")];
  const email = byId("email");
  const address = email.pathname;
  const encode = encodeURIComponent;

  const gallery = document.querySelector(".gallery");
  const cards = new Map([...gallery.children].map(card => [card.dataset.piece, card]));
  const priorities = {
    agencias: ["festival-recife", "festival-belem", "display-sao-paulo"],
    varejo: ["tv", "oferta-recife", "story"],
    dooh: ["totem", "tv", "led"]
  };
  const topics = {
    agencias: "a campanha da agência",
    varejo: "as ofertas das lojas",
    dooh: "as telas do circuito"
  };
  let current, stop;

  function select(tab) {
    if (current === tab) return;
    current = tab;
    stop?.();
    const order = new Set([...priorities[tab.dataset.sector], ...cards.keys()]);
    gallery.replaceChildren(...Array.from(order, key => cards.get(key)));
    for (const item of tabs) {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
      byId(item.getAttribute("aria-controls")).hidden = !active;
    }
    for (const note of document.querySelectorAll("[data-route]")) {
      note.hidden = note.dataset.route !== tab.dataset.sector;
    }
    const panel = byId(tab.getAttribute("aria-controls"));
    const subject = panel.dataset.subject;
    document.title = tab.dataset.title + " | Bornato Studios";
    byId("brief").textContent = panel.querySelector(".prompt").textContent;
    byId("contact-whatsapp").href = panel.querySelector("[data-quote]").href;
    for (const link of document.querySelectorAll("[data-intent]")) {
      const topic = topics[tab.dataset.sector];
      const text = link.dataset.intent === "sample"
        ? "Oi, Charles! Queria ver uma amostra para " + topic + ". Como funciona o acordo de confidencialidade?"
        : "Oi, Charles! Quero orçar um piloto pago para " + topic + ".";
      link.href = "https://wa.me/5511945312453?text=" + encode(text);
    }
    email.href = "mailto:" + address + "?subject=" + encode(subject);
    const to = encode(address);
    byId("gmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + to + "&su=" + encode(subject);
    byId("outlook").href = "https://outlook.live.com/mail/0/deeplink/compose?to=" + to + "&subject=" + encode(subject);
  }

  // A path identifies the buyer even when the fragment points to a section.
  function readRoute() {
    const legacy = tabs.find(tab => location.hash === "#" + tab.dataset.sector);
    if (legacy) {
      history.replaceState(null, "", legacy.pathname + location.search);
      window.scrollTo(0, 0);
    }
    const path = location.pathname.replace(/index\.html$/, "");
    select(tabs.find(tab => tab.pathname === path) || tabs[0]);
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (tab !== current || location.hash) history.pushState(null, "", tab.pathname + location.search);
      select(tab);
    });
    tab.addEventListener("keydown", event => {
      const last = tabs.length - 1;
      const index = { ArrowLeft: i ? i - 1 : last, ArrowRight: i === last ? 0 : i + 1,
        Home: 0, End: last, " ": i }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      tabs[index].focus({ preventScroll: true });
      tabs[index].click();
    });
  });
  window.addEventListener("popstate", readRoute);
  window.addEventListener("hashchange", readRoute);
  readRoute();

  // Keep the native email link available alongside webmail and copy.
  document.querySelector(".mail").hidden = false;
  const copy = byId("copy");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address);
      copy.textContent = "Copiado!";
      setTimeout(() => { copy.textContent = "Copiar e-mail"; }, 2000);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "E-mail selecionado";
    }
  });
  byId("year").textContent = new Date().getFullYear();

  // Only one user-requested preview runs at a time. Press again to return to the still.
  const strip = cards.get("led").querySelector(".preview");
  const zoom = byId("zoom");
  const pause = byId("pause");
  zoom.addEventListener("click", () => {
    const enlarged = strip.classList.toggle("enlarged");
    zoom.setAttribute("aria-pressed", String(enlarged));
    zoom.textContent = enlarged ? "Ver faixa inteira" : "Ampliar faixa";
    if (enlarged) {
      strip.tabIndex = 0;
      strip.setAttribute("role", "region");
      strip.setAttribute("aria-label", "Faixa ampliada. Use as setas para percorrer a imagem.");
      strip.focus({ preventScroll: true });
      strip.scrollLeft = strip.scrollWidth * .39 - strip.clientWidth / 2;
    } else {
      strip.removeAttribute("tabindex");
      strip.removeAttribute("role");
      strip.removeAttribute("aria-label");
      strip.scrollLeft = 0;
    }
  });
  pause.addEventListener("click", () => {
    const video = strip.querySelector("video");
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  for (const card of document.querySelectorAll("[data-piece]")) {
    const area = card.querySelector(".preview");
    const still = area.querySelector("img");
    const name = card.dataset.piece;
    const asset = name === "feed" ? "feed" : "display";
    for (const button of card.querySelectorAll("[data-type]")) {
      const type = button.dataset.type;
      const original = button.querySelector("b").textContent;
      const label = card.querySelector("h3").textContent + " " + type.toUpperCase();
      button.addEventListener("click", () => {
        const closing = button.getAttribute("aria-pressed") === "true";
        if (stop) stop();
        if (closing) return;
        let media, observer;
        if (type === "mp4") {
          media = document.createElement("video");
          media.muted = true;
          media.playsInline = true;
          media.controls = name !== "led";
          if (name === "led") {
            pause.hidden = false;
            pause.textContent = "Reproduzir vídeo";
            media.onplay = () => { pause.textContent = "Pausar vídeo"; };
            media.onpause = () => { pause.textContent = "Reproduzir vídeo"; };
          }
          media.setAttribute("aria-label", label);
          media.poster = still.src;
          media.src = "/assets/video/" + name + ".mp4";
        } else if (type === "html5") {
          media = document.createElement("iframe");
          media.title = label;
          media.tabIndex = -1;
          media.setAttribute("sandbox", "allow-scripts");
          const width = asset === "feed" ? 1080 : 300;
          media.width = width;
          media.height = asset === "feed" ? 1080 : 250;
          media.src = "/assets/tipos/html5-" + asset + "/index.html";
          observer = new ResizeObserver(([entry]) => {
            media.style.transform = "scale(" + entry.contentRect.width / width + ")";
          });
          observer.observe(area);
        } else {
          media = new Image();
          media.src = "/assets/tipos/" + asset + "." + type;
          media.alt = label;
        }
        button.querySelector("b").textContent = "Fechar prévia";
        still.hidden = true;
        button.setAttribute("aria-pressed", "true");
        area.append(media);
        if (type === "mp4") media.play().catch(() => {});
        stop = () => {
          observer?.disconnect();
          if (type === "mp4") media.pause();
          if (name === "led") pause.hidden = true;
          button.querySelector("b").textContent = original;
          media.remove();
          still.hidden = false;
          button.setAttribute("aria-pressed", "false");
          stop = null;
        };
      });
    }
  }
})();
