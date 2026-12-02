/* ==========================================================================
   SER · Centro de Mando — script.js (vanilla, sin librerías externas)
   Cada módulo corre dentro de safe(): si uno falla, los demás siguen y el contenido
   queda visible. El número de WhatsApp vive SOLO en la constante de abajo.
   ========================================================================== */

// Número de WhatsApp del negocio (10 dígitos, sin 52). Vacío = se ocultan botones y formulario.
const WHATSAPP_NUMBER = "5577611036";

(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js-ok"); // el script arrancó: desactiva los respaldos CSS de 3.2–3.4 s

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const safe = (fn, name) => { try { fn(); } catch (e) { console.warn("[SER] módulo con error:", name || fn.name, e); } };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- WhatsApp ---------- */
  const waOK = /^\d{10}$/.test(String(WHATSAPP_NUMBER).trim());
  const waUrl = (msg) => "https://wa.me/52" + String(WHATSAPP_NUMBER).trim() + "?text=" + encodeURIComponent(msg);

  safe(function initWhatsApp() {
    if (!waOK) {
      root.classList.add("no-wa");
      console.warn("[SER] WHATSAPP_NUMBER vacío o inválido: se ocultan los botones de WhatsApp y el formulario.");
      return;
    }
    $$("[data-wa]").forEach((a) => {
      a.href = waUrl(a.dataset.waMsg || "Hola, me gustaría información sobre las capacitaciones de SER.");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
  }, "whatsapp");

  /* ---------- Cargador ---------- */
  let readyDone = false;
  function setReady() { if (readyDone) return; readyDone = true; root.classList.add("is-ready"); }

  safe(function initLoader() {
    const L = $("#loader");
    if (!L || reduce) { if (L) L.style.display = "none"; setReady(); return; }
    const pct = $("#loaderPct");
    const t0 = performance.now();
    let done = false;
    (function count() {
      if (done) return;
      const p = clamp((performance.now() - t0) / 1650, 0, 1);
      if (pct) pct.textContent = Math.round(p * 100);
      requestAnimationFrame(count);
    })();
    function hide() {
      if (done) return;
      done = true;
      if (pct) pct.textContent = "100";
      L.classList.add("is-out");
      setTimeout(setReady, 350);
      setTimeout(() => { L.style.display = "none"; setReady(); }, 720);
    }
    let scheduled = false;
    function schedule() {
      if (scheduled) return; scheduled = true;
      const el = performance.now() - t0;
      const at = clamp(el, 1200, 1700);
      setTimeout(hide, Math.max(0, at - el));
    }
    if (document.readyState === "complete") schedule(); else window.addEventListener("load", schedule);
    setTimeout(schedule, 1700);
    setTimeout(() => { hide(); L.style.display = "none"; setReady(); }, 2400); // failsafe final
  }, "loader");
  setTimeout(setReady, 3000);

  /* ---------- Cabecera, menú y barra de progreso ---------- */
  const hdr = $(".hdr");
  safe(function initMenu() {
    const burger = $(".burger"), menu = $("#menu");
    if (!burger || !menu) return;
    const set = (open) => {
      root.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menu.setAttribute("aria-hidden", String(!open));
    };
    burger.addEventListener("click", () => set(!root.classList.contains("menu-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) { set(false); burger.focus(); } });
    window.matchMedia("(min-width: 960px)").addEventListener("change", (e) => { if (e.matches) set(false); });
  }, "menu");

  /* ---------- Revelado por scroll (IO + respaldo geométrico) ---------- */
  const pending = new Set();
  let io = null;
  safe(function initReveal() {
    $$("[data-stagger]").forEach((p) => {
      $$(":scope > [data-reveal], :scope > [data-reveal-m]", p).forEach((el, i) => el.style.setProperty("--d", (i * 0.09).toFixed(2) + "s"));
    });
    const els = $$("[data-reveal], [data-reveal-m]");
    els.forEach((el) => pending.add(el));
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) show(e.target); });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
      els.forEach((el) => io.observe(el));
    }
    geoReveal();
    window.addEventListener("load", () => setTimeout(geoReveal, 2000));
    setTimeout(geoReveal, 2500);
    setTimeout(geoReveal, 4000);
  }, "reveal");
  function show(el) { el.classList.add("is-in"); pending.delete(el); if (io) io.unobserve(el); }
  function geoReveal() {
    const vh = window.innerHeight;
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.96 && (r.width || r.height)) show(el);
    });
  }

  /* ---------- Año del pie ---------- */
  safe(function () { const y = $("#year"); if (y) y.textContent = new Date().getFullYear(); }, "year");

  /* ---------- Botones magnéticos (solo puntero fino) ---------- */
  safe(function initMagnetic() {
    if (!finePointer || reduce) return;
    $$("[data-magnetic]").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--tx", ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px");
        b.style.setProperty("--ty", ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
    });
  }, "magnetic");

  /* ---------- Hero: inclinación del medallón ---------- */
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const medalEl = $("#medalTilt");
  safe(function initTilt() {
    const hero = $(".hero");
    if (!hero || !medalEl) return;
    if (finePointer && !reduce) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        tilt.ty = ((e.clientX - r.left) / r.width - 0.5) * 24;   // rotateY ±12°
        tilt.tx = -((e.clientY - r.top) / r.height - 0.5) * 24;  // rotateX ±12°
      });
      hero.addEventListener("pointerleave", () => { tilt.tx = 0; tilt.ty = 0; });
    } else if (!reduce && "DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
      window.addEventListener("deviceorientation", (e) => {
        if (e.gamma == null) return;
        tilt.ty = clamp(e.gamma, -30, 30) * 0.4;
        tilt.tx = clamp((e.beta || 0) - 45, -30, 30) * -0.4;
      });
    }
  }, "tilt");

  /* ---------- Hero: partículas ---------- */
  safe(function initParticles() {
    const cv = $("#fx"); const hero = $(".hero");
    if (!cv || !cv.getContext || !hero) return;
    const ctx = cv.getContext("2d");
    const colors = ["#D01F26", "#FF6B0B", "#2BC77A", "#3D6BFF"];
    let w = 0, h = 0, dpr = 1, parts = [], running = false, visible = true, raf = 0, last = 0;
    const count = () => (window.innerWidth < 768 ? 36 : 70);
    const mk = (fresh) => ({
      x: Math.random() * w, y: fresh ? Math.random() * h : h + 10,
      vy: 0.25 + Math.random() * 0.55, r: 1 + Math.random() * 1.8,
      c: colors[(Math.random() * 4) | 0], ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8, amp: 8 + Math.random() * 18
    });
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = hero.clientWidth; h = hero.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: count() }, () => mk(true));
      if (reduce) draw(0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const x = p.x + Math.sin(t * 0.001 * p.sp + p.ph) * p.amp;
        p._x = x;
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.shadowBlur = 0; ctx.lineWidth = 1;
      for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const dx = parts[i]._x - parts[j]._x, dy = parts[i].y - parts[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 12100) {
            ctx.globalAlpha = 0.12 * (1 - Math.sqrt(d2) / 110);
            ctx.strokeStyle = "#9DB0D8";
            ctx.beginPath(); ctx.moveTo(parts[i]._x, parts[i].y); ctx.lineTo(parts[j]._x, parts[j].y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    function loop(t) {
      if (!running) return;
      const dt = Math.min(48, t - last || 16); last = t;
      const k = dt / 16.7;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]; p.y -= p.vy * k;
        if (p.y < -10) parts[i] = mk(false);
      }
      draw(t);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (reduce || running || !visible || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    resize();
    window.addEventListener("resize", () => { resize(); });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
    start();
  }, "particles");

  /* ---------- Manifiesto: scrub por palabra ---------- */
  let manif = null;
  safe(function initManifiesto() {
    const box = $("#manifText");
    if (!box || reduce) return;
    const words = [];
    (function walk(node, bold) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span");
            s.className = "mw" + (bold ? " mw--b" : "");
            s.textContent = tok;
            words.push(s); frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n, bold || n.tagName === "STRONG");
      });
    })(box, false);
    manif = { box, words };
    root.classList.add("scrub");
    updateManifiesto();
  }, "manifiesto");
  function updateManifiesto() {
    if (!manif) return;
    const vh = window.innerHeight, r = manif.box.getBoundingClientRect();
    const start = vh * 0.85, end = vh * 0.35;
    const p = clamp((start - r.top) / (start - end + r.height * 0.6), 0, 1);
    const n = manif.words.length;
    manif.words.forEach((w, i) => {
      const a = clamp(p * (n + 4) - i, 0, 1);
      w.style.setProperty("--a", a.toFixed(3));
    });
  }

  /* ---------- Perfiles: inclinación + brillo con el puntero ---------- */
  safe(function initPerfiles() {
    if (!finePointer || reduce) return;
    $$(".perfil__card").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
        c.style.setProperty("--rx", (-(py - 0.5) * 10).toFixed(2) + "deg");
        c.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        c.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }, "perfiles");

  /* ---------- Frentes: scrollytelling anclado ---------- */
  let frentes = null;
  safe(function initFrentes() {
    const wrap = $("#frentesWrap");
    if (!wrap) return;
    const items = $$(".frente", wrap), rails = $$(".rail li", wrap);
    const mq = window.matchMedia("(min-width: 960px)");
    frentes = { wrap, items, rails, mq, active: -1 };
    const apply = () => {
      root.classList.toggle("pin-on", mq.matches);
      frentes.active = -1;
      if (mq.matches) updateFrentes();
      else items.forEach((it, i) => { it.classList.toggle("is-active", i === 0); });
    };
    mq.addEventListener("change", apply);
    apply();
  }, "frentes");
  function updateFrentes() {
    if (!frentes || !root.classList.contains("pin-on")) return;
    const { wrap, items, rails } = frentes;
    const r = wrap.getBoundingClientRect();
    const total = Math.max(1, r.height - window.innerHeight);
    const p = clamp(-r.top / total, 0, 0.9999);
    const k = p * 4, idx = Math.floor(k);
    if (idx !== frentes.active) {
      items.forEach((it, i) => it.classList.toggle("is-active", i === idx));
      frentes.active = idx;
    }
    items[idx].style.setProperty("--fp", (k - idx).toFixed(3));
    rails.forEach((li, i) => li.style.setProperty("--rf", clamp(k - i, 0, 1).toFixed(3)));
  }

  /* ---------- Campo: la foto que se abre ---------- */
  let campo = null;
  safe(function initCampo() {
    const sec = $("#campo");
    if (!sec || reduce) return;
    campo = { sec, media: $(".campo__media", sec), text: $(".campo__text", sec), tag: $(".campo__tag", sec), img: $(".campo__media img", sec) };
    root.classList.add("scrub");
    updateCampo();
  }, "campo");
  function updateCampo() {
    if (!campo) return;
    const { sec, media } = campo;
    const r = sec.getBoundingClientRect();
    const total = Math.max(1, r.height - window.innerHeight);
    const p = clamp(-r.top / total, 0, 1);
    const q = clamp(p / 0.75, 0, 1);
    const e = 1 - Math.pow(1 - q, 2);
    media.style.setProperty("--iy", ((1 - e) * 18).toFixed(2) + "%");
    media.style.setProperty("--ix", ((1 - e) * 22).toFixed(2) + "%");
    media.style.setProperty("--r", ((1 - e) * 32).toFixed(1) + "px");
    media.style.setProperty("--s", (1 + (1 - e) * 0.25).toFixed(3));
    sec.style.setProperty("--tg", clamp(q * 2.4, 0, 1).toFixed(3));
    const tp = clamp((q - 0.55) / 0.3, 0, 1);
    sec.style.setProperty("--tp", tp.toFixed(3));
    sec.classList.toggle("is-open", q > 0.55);
  }

  /* ---------- Método: línea de vida ---------- */
  let metodo = null;
  safe(function initMetodo() {
    const list = $("#metodoList"); if (!list) return;
    const box = list.parentElement;
    const nodes = $$(".nodo", list);
    metodo = { list, box, nodes, fr: [0, 0.33, 0.66, 1], horizontal: false };
    const measure = () => {
      const horizontal = window.matchMedia("(min-width: 960px)").matches;
      metodo.horizontal = horizontal;
      const lr = list.getBoundingClientRect();
      const pos = nodes.map((n) => { const r = n.getBoundingClientRect(); return horizontal ? r.left + r.width / 2 : r.top + r.height / 2; });
      const a = pos[0], b = pos[pos.length - 1], span = Math.max(1, b - a);
      metodo.fr = pos.map((p) => (p - a) / span);
      metodo.firstY = a + window.scrollY;
      metodo.spanY = span;
      if (!horizontal) {
        const br = box.getBoundingClientRect();
        box.style.setProperty("--ls", (a - br.top) + "px");
        box.style.setProperty("--lh", span + "px");
      } else {
        box.style.removeProperty("--ls"); box.style.removeProperty("--lh");
      }
      updateMetodo();
    };
    metodo.measure = measure;
    measure();
    window.addEventListener("resize", () => requestAnimationFrame(measure));
    window.addEventListener("load", () => setTimeout(measure, 300));
  }, "metodo");
  function updateMetodo() {
    if (!metodo) return;
    const vh = window.innerHeight;
    let p;
    if (metodo.horizontal) {
      const r = metodo.list.getBoundingClientRect();
      p = clamp((vh * 0.85 - r.top) / (vh * 0.5), 0, 1);
    } else {
      const y = metodo.firstY - window.scrollY;
      p = clamp((vh * 0.7 - y) / metodo.spanY, 0, 1);
    }
    metodo.box.style.setProperty("--p", p.toFixed(3));
    metodo.nodes.forEach((n, i) => n.classList.toggle("on", p >= metodo.fr[i] - 0.001 && (p > 0 || i === 0 ? p >= metodo.fr[i] - 0.001 : false)));
  }

  /* ---------- Escenarios: cronómetro y pasos en bucle ---------- */
  safe(function initEscenarios() {
    const tabs = $$(".esc-tab"), panels = $$(".esc-panel"), timer = $("#escTimer"), cta = $("#escCta");
    if (!tabs.length) return;
    let cur = 0, start = performance.now(), running = false, visible = true, raf = 0, shown = -1, lit = -1;
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    const steps = () => $$(".step", panels[cur]);
    function setLit(n) {
      if (n === lit) return; lit = n;
      steps().forEach((s, i) => s.classList.toggle("on", i < n));
    }
    function select(i, focus) {
      cur = i;
      tabs.forEach((t, k) => { const on = k === i; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, k) => p.classList.toggle("is-active", k === i));
      if (cta) cta.dataset.waMsg = "Hola, me interesa capacitar a mi equipo para: " + panels[i].dataset.name + ".";
      if (cta && waOK) cta.href = waUrl(cta.dataset.waMsg);
      if (focus) tabs[i].focus();
      lit = -1; shown = -1; start = performance.now();
      if (reduce) { steps().forEach((s) => s.classList.add("on")); if (timer) timer.textContent = "05:00 / 05:00"; }
      else { root.classList.add("esc-run"); setLit(0); if (timer) timer.textContent = "00:00 / 05:00"; }
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        const k = e.key;
        if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].indexOf(k) < 0) return;
        e.preventDefault();
        let n = i;
        if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % tabs.length;
        else if (k === "ArrowLeft" || k === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
        else if (k === "Home") n = 0; else n = tabs.length - 1;
        select(n, true);
      });
    });
    function loop(now) {
      if (!running) return;
      const t = (now - start) / 1000;
      const sec = Math.floor(clamp(t / 14, 0, 1) * 300);
      if (sec !== shown) { shown = sec; if (timer) timer.textContent = fmt(sec) + " / 05:00"; }
      setLit(clamp(Math.floor((t - 0.8) / 1.6) + 1, 0, 4));
      if (t > 16) { start = now; lit = -1; shown = -1; setLit(0); }
      raf = requestAnimationFrame(loop);
    }
    function go() { if (reduce || running || !visible || document.hidden) return; running = true; raf = requestAnimationFrame(loop); }
    function halt() { running = false; cancelAnimationFrame(raf); }
    select(0);
    const area = $(".esc__grid");
    if ("IntersectionObserver" in window && area) {
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) { start = performance.now(); go(); } else halt(); }).observe(area);
    } else go();
    document.addEventListener("visibilitychange", () => (document.hidden ? halt() : go()));
  }, "escenarios");

  /* ---------- Bento: foco que sigue al cursor ---------- */
  safe(function initBento() {
    if (!finePointer) return;
    $$(".cell").forEach((c) => c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px");
      c.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
    }));
  }, "bento");

  /* ---------- Muro de campo + lightbox ---------- */
  safe(function initMuro() {
    const cards = $$(".muro__set .mcard");
    // duplicar cada fila para el bucle continuo
    $$(".muro__track").forEach((tr) => {
      const set = $(".muro__set", tr); if (!set) return;
      const clone = set.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      $$("button", clone).forEach((b) => { b.tabIndex = -1; b.dataset.clone = "1"; });
      $$("img", clone).forEach((im) => { im.alt = ""; });
      tr.appendChild(clone);
    });
    const originals = cards;
    originals.forEach((c, i) => { c.dataset.idx = i; });
    const keyOf = (c) => (c.dataset.kind === "img" ? c.dataset.src : "p" + c.dataset.col + c.dataset.row);
    const all = $$(".muro__set .mcard");
    const lb = $("#lightbox"), media = $("#lbMedia"), cap = $("#lbCap");
    if (!lb) return;
    let idx = 0, lastFocus = null;
    function render(i) {
      idx = (i + originals.length) % originals.length;
      const c = originals[idx];
      media.innerHTML = "";
      if (c.dataset.kind === "img") {
        const im = new Image(); im.src = c.dataset.src; im.alt = c.dataset.alt; media.appendChild(im);
      } else {
        const wrap = document.createElement("div"); wrap.className = "lb__panel";
        const pn = document.createElement("span"); pn.className = "panel";
        pn.style.setProperty("--col", c.dataset.col); pn.style.setProperty("--row", c.dataset.row);
        const im = new Image(); im.src = $(".panel img", c).src; im.alt = c.dataset.alt;
        pn.appendChild(im); wrap.appendChild(pn); media.appendChild(wrap);
      }
      cap.textContent = c.dataset.alt;
    }
    function open(i) {
      lastFocus = document.activeElement;
      render(i);
      lb.hidden = false; root.style.overflow = "hidden";
      $(".lb__close", lb).focus();
    }
    function close() { lb.hidden = true; root.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    all.forEach((c) => c.addEventListener("click", () => {
      const k = keyOf(c);
      const i = originals.findIndex((o) => keyOf(o) === k);
      open(i < 0 ? 0 : i);
    }));
    $$("[data-lb-close]", lb).forEach((b) => b.addEventListener("click", close));
    $(".lb__prev", lb).addEventListener("click", () => render(idx - 1));
    $(".lb__next", lb).addEventListener("click", () => render(idx + 1));
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") render(idx - 1);
      else if (e.key === "ArrowRight") render(idx + 1);
      else if (e.key === "Tab") {
        const f = $$("button", lb).filter((b) => !b.hidden);
        if (!f.length) return;
        const first = f[0], lastB = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastB.focus(); }
        else if (!e.shiftKey && document.activeElement === lastB) { e.preventDefault(); first.focus(); }
        else if (!lb.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });
  }, "muro");

  /* ---------- FAQ ---------- */
  safe(function initFaq() {
    $$(".faq-item").forEach((item) => {
      const q = $(".faq-q", item);
      q.addEventListener("click", () => {
        const open = !item.classList.contains("open");
        item.classList.toggle("open", open);
        q.setAttribute("aria-expanded", String(open));
      });
    });
  }, "faq");

  /* ---------- Formulario → WhatsApp ---------- */
  safe(function initForm() {
    const form = $("#waForm"); if (!form) return;
    const nombre = $("#f-nombre"), grupo = $("#f-grupo"), msg = $("#f-msg"), ok = $("#formOk");
    const bad = (el, errId, text) => {
      const f = el.closest(".field"); f.classList.toggle("is-bad", !!text);
      const e = $("#" + errId); if (e) e.textContent = text || "";
      el.setAttribute("aria-invalid", text ? "true" : "false");
    };
    nombre.addEventListener("input", () => { if (nombre.value.trim()) bad(nombre, "e-nombre", ""); });
    grupo.addEventListener("change", () => bad(grupo, "e-grupo", ""));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!waOK) return;
      let valid = true;
      if (!nombre.value.trim()) { bad(nombre, "e-nombre", "Escribe tu nombre para saber con quién hablamos."); valid = false; } else bad(nombre, "e-nombre", "");
      if (!grupo.value) { bad(grupo, "e-grupo", "Elige quién se va a capacitar."); valid = false; } else bad(grupo, "e-grupo", "");
      if (!valid) { (nombre.value.trim() ? grupo : nombre).focus(); if (ok) ok.textContent = ""; return; }
      const frentesSel = $$('input[name="frente"]:checked', form).map((i) => i.value);
      let text = "Hola, soy " + nombre.value.trim() + ". Quiero capacitar a " + grupo.value + ".";
      if (frentesSel.length) text += " Frentes de interés: " + frentesSel.join(", ") + ".";
      if (msg.value.trim()) text += " " + msg.value.trim();
      if (ok) ok.textContent = "Abriendo WhatsApp…";
      const w = window.open(waUrl(text), "_blank", "noopener");
      if (!w) window.location.href = waUrl(text);
    });
  }, "form");

  /* ---------- Botón flotante: etiqueta «¿Hablamos?» ---------- */
  safe(function initWaTip() {
    const tip = $("#waTip"); if (!tip || !waOK) return;
    const cycle = () => { tip.classList.add("show"); setTimeout(() => tip.classList.remove("show"), 5000); };
    setTimeout(() => { cycle(); setInterval(cycle, 25000); }, 4000);
  }, "waTip");

  /* ---------- Bucle principal: scroll, marquesina, tilt ---------- */
  const cinta = $(".cinta__skew");
  const cintaBand = $(".cinta");
  const cintaTrack = $(".cinta__track");
  let skew = 0, rate = 1, lastY = window.scrollY, lastSY = -1, lastVW = -1, lastVH = -1, cintaVisible = true;
  if (cintaBand && "IntersectionObserver" in window) {
    new IntersectionObserver((en) => { cintaVisible = en[0].isIntersecting; }).observe(cintaBand);
  }
  const progress = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    root.style.setProperty("--scroll", clamp(window.scrollY / max, 0, 1).toFixed(4));
  };
  function frame() {
    const y = window.scrollY, vw = window.innerWidth, vh = window.innerHeight;
    if (y !== lastSY || vw !== lastVW || vh !== lastVH) {
      const first = lastSY < 0;
      lastSY = y; lastVW = vw; lastVH = vh;
      safe(progress, "progress");
      if (hdr) hdr.classList.toggle("is-solid", y > 40);
      if (!reduce) {
        safe(updateManifiesto, "manif");
        safe(updateFrentes, "frentes");
        safe(updateCampo, "campo");
      }
      safe(updateMetodo, "metodo");
      if (pending.size) safe(geoReveal, "geo");
      if (first) lastY = y;
    }
    // marquesina: inclinación según velocidad de scroll
    if (!reduce && cinta) {
      const v = y - lastY; lastY = y;
      const target = clamp(v * 0.25, -6, 6);
      skew += (target - skew) * 0.1;
      if (cintaVisible || Math.abs(skew) > 0.02) {
        cinta.style.setProperty("--skew", skew.toFixed(3));
        const wantRate = 1 + Math.min(2, Math.abs(skew) / 3);
        rate += (wantRate - rate) * 0.08;
        if (cintaTrack && cintaTrack.getAnimations) { const a = cintaTrack.getAnimations()[0]; if (a) a.playbackRate = rate; }
      }
    }
    // medallón: suavizado hacia el objetivo
    if (medalEl && !reduce) {
      tilt.x += (tilt.tx - tilt.x) * 0.08; tilt.y += (tilt.ty - tilt.y) * 0.08;
      medalEl.style.setProperty("--rx", tilt.x.toFixed(2) + "deg");
      medalEl.style.setProperty("--ry", tilt.y.toFixed(2) + "deg");
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener("resize", () => { requestAnimationFrame(geoReveal); });
  window.addEventListener("scroll", () => { requestAnimationFrame(geoReveal); }, { passive: true });
})();
