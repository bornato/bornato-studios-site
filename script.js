// Loops play only while on screen (and not at all with reduced motion); sources load on first view.
(() => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vids = document.querySelectorAll("video[data-src]");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target;
      if (e.isIntersecting) {
        if (!v.src) { v.src = v.dataset.src; }
        if (!still) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    }
  }, { rootMargin: "120px 0px" });
  vids.forEach((v) => io.observe(v));
  const y = document.getElementById("year"); if (y) y.textContent = new Date().getFullYear();
})();
