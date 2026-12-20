document.documentElement.classList.add("js");

// Live pump twin: simulated sensor stream scored the way PulseGuard does it
// (deviation from the machine's own normal baseline, 10 s average, persistence filter).
(() => {
  const canvas = document.getElementById("twin-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const toggle = document.getElementById("twin-toggle");
  const roFlow = document.getElementById("ro-flow");
  const roScore = document.getElementById("ro-score");
  const roState = document.getElementById("ro-state");
  const rule = document.getElementById("twin-rule");

  const N = 150;                 // samples on screen (1 sample = 1 s of pump time)
  const BASE = 32.0, SD = 0.35;  // flow-rate baseline (L/min) and its spread
  const R1 = -4.09;              // PulseGuard rule R1 threshold, in std
  const CYCLE = 110;             // seconds between injected faults
  const FAULT_LEN = 28;

  let t = 0, alarmRun = 0, wasAlarm = false;
  const data = [];
  const rand = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  function sample() {
    const phase = t % CYCLE;
    const fault = phase >= 70 && phase < 70 + FAULT_LEN;
    let drop = 0;
    if (fault) {
      const k = phase - 70;
      drop = Math.min(1, k / 6) * 3.4 * (k > FAULT_LEN - 5 ? (FAULT_LEN - k) / 5 : 1);
    }
    const flow = BASE + rand() * SD - drop;
    const vib = 0.5 + rand() * 0.06 + (fault ? 0.12 + rand() * 0.05 : 0);
    data.push({ flow, vib, fault });
    const last = data.slice(-10);
    const avg = last.reduce((s, d) => s + d.flow, 0) / last.length;
    const z = (avg - BASE) / (SD / Math.sqrt(3)) / 1.6;
    const score = Math.max(0, -z) / -R1; // 1.0 = rule threshold
    alarmRun = score >= 1 ? alarmRun + 1 : 0;
    const d = data[data.length - 1];
    d.score = score; d.z = z; d.alarm = alarmRun >= 3;
    if (data.length > N) data.shift();
    t++;
  }

  const C = {
    trace: "#38bdf8", trace2: "#94a3b8", grid: "#1e293b", text: "#94a3b8",
    alarm: "#f87171", band: "rgba(248,113,113,0.14)",
  };

  function draw() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const padL = 44, padR = 10;
    const plotW = W - padL - padR;
    const x = (i) => padL + (i / (N - 1)) * plotW;
    const lanes = [
      { y0: 14, h: 120, label: "Flow", min: BASE - 4.4, max: BASE + 1.2, key: "flow", color: C.trace },
      { y0: 150, h: 70, label: "Vibr.", min: 0.3, max: 0.85, key: "vib", color: C.trace2 },
      { y0: 236, h: 90, label: "Score", min: 0, key: "score", color: C.trace, max: 3.2 },
    ];

    // fault bands
    ctx.fillStyle = C.band;
    for (let i = 0; i < data.length; i++) {
      if (!data[i].fault || (i > 0 && data[i - 1].fault)) continue;
      let j = i;
      while (j + 1 < data.length && data[j + 1].fault) j++;
      ctx.fillRect(x(i), 8, x(j) - x(i), H - 16);
    }

    ctx.font = "12px Arial, sans-serif";
    for (const L of lanes) {
      ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, L.y0 + L.h + 0.5); ctx.lineTo(W - padR, L.y0 + L.h + 0.5); ctx.stroke();
      ctx.fillStyle = C.text; ctx.fillText(L.label, 4, L.y0 + 14);
      const y = (v) => L.y0 + L.h - ((v - L.min) / (L.max - L.min)) * L.h;
      if (L.key === "score") {
        ctx.setLineDash([5, 4]); ctx.strokeStyle = C.alarm;
        ctx.beginPath(); ctx.moveTo(padL, y(1)); ctx.lineTo(W - padR, y(1)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.alarm; ctx.fillText("R1 threshold", W - padR - 80, y(1) - 6);
      }
      ctx.strokeStyle = L.color; ctx.lineWidth = L.key === "vib" ? 1.3 : 2;
      ctx.beginPath();
      data.forEach((d, i) => {
        const v = Math.min(L.max, Math.max(L.min, d[L.key]));
        i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v));
      });
      ctx.stroke();
      if (L.key === "score") {
        ctx.fillStyle = C.alarm;
        data.forEach((d, i) => {
          if (d.alarm) { ctx.beginPath(); ctx.arc(x(i), y(Math.min(L.max, d.score)), 2.6, 0, Math.PI * 2); ctx.fill(); }
        });
      }
    }

    const d = data[data.length - 1];
    window.__twin = d; // read by the 3D twin (twin3d.js)
    roFlow.textContent = d.flow.toFixed(1) + " L/min";
    roScore.textContent = d.score.toFixed(2);
    const alarm = d.alarm;
    if (alarm && !wasAlarm) {
      // restart the one-shot animations on the state box and the rule line
      for (const [el, cls] of [[roState.parentElement, "flash"], [rule, "enter"]]) {
        el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
      }
    }
    wasAlarm = alarm;
    roState.textContent = alarm ? "Alarm" : d.fault ? "Fault starting" : "Normal";
    roState.classList.toggle("is-alarm", alarm);
    rule.classList.toggle("is-alarm", alarm);
    rule.textContent = alarm
      ? `R1 fired: flow rate (10 s avg) = ${d.z.toFixed(2)} std <= ${R1} std\n→ flow collapses: likely closed valve or leak`
      : "Watching 8 sensors. No rule has fired.";
  }

  // fill the screen first so the chart is never empty
  t = 20;
  for (let i = 0; i < N; i++) sample();

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let running = !reduce, timer = null;
  const setBtn = () => {
    toggle.textContent = running ? "Pause" : "Play";
    toggle.setAttribute("aria-pressed", String(!running));
    window.__twinRunning = running;
  };
  const tick = () => { sample(); draw(); };
  let inView = false, slowing = [];
  const clearSlow = () => { slowing.forEach(clearTimeout); slowing = []; };
  const start = () => { clearSlow(); if (!timer && inView) timer = setInterval(tick, 140); };
  const stop = () => { clearInterval(timer); timer = null; };
  // pause: a few more samples at growing intervals, so the trace eases to a stop
  const slowStop = () => {
    stop(); clearSlow();
    let at = 0;
    for (const gap of [190, 260, 360]) { at += gap; slowing.push(setTimeout(tick, at)); }
  };

  // in reduced-motion mode show a frozen frame that contains the alarm
  if (reduce) { t = 0; data.length = 0; for (let i = 0; i < N; i++) sample(); }
  draw(); setBtn();

  // run only while the chart is on screen, so visitors see the first fault happen
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && running) start(); else stop();
  }, { threshold: 0.35 }).observe(canvas);

  toggle.addEventListener("click", () => { running = !running; running ? start() : slowStop(); setBtn(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (running) start(); });
})();

// highlight the section in view in the header nav
(() => {
  const links = [...document.querySelectorAll(".site-header nav a")];
  if (!links.length) return;
  const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const ind = document.querySelector(".nav-ind");
  const moveInd = () => {
    const a = links.find((l) => l.hasAttribute("aria-current"));
    if (!ind) return;
    if (!a) { ind.style.opacity = "0"; return; }
    ind.style.opacity = "1";
    if (window.gsap) gsap.to(ind, { x: a.offsetLeft, width: a.offsetWidth, duration: 0.35, ease: "power3.out", overwrite: true });
    else { ind.style.width = a.offsetWidth + "px"; ind.style.transform = `translateX(${a.offsetLeft}px)`; }
  };
  addEventListener("resize", moveInd);
  // clear the highlight when back at the top
  addEventListener("scroll", () => { if (scrollY < 200) { links.forEach((a) => a.removeAttribute("aria-current")); moveInd(); } }, { passive: true });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      map.get(e.target.id)?.setAttribute("aria-current", "true");
      moveInd();
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
})();

// theme switcher (light / dark), remembered between visits
(() => {
  const btn = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const label = () => btn.setAttribute("aria-label", root.classList.contains("dark") ? "Switch to light theme" : "Switch to dark theme");
  label();
  btn.addEventListener("click", () => {
    root.classList.toggle("dark");
    localStorage.setItem("theme", root.classList.contains("dark") ? "dark" : "light");
    label();
  });
})();

// GSAP motion: hero entrance, scroll reveals, experience line.
// gsap.matchMedia() gives reduced-motion visitors the finished state with no movement.
(() => {
  const root = document.documentElement;
  const showAll = () => {
    root.classList.remove("intro-pending");
  };
  if (!window.gsap || !window.ScrollTrigger) { showAll(); return; }
  gsap.registerPlugin(ScrollTrigger);

  // the experience line is a real element so GSAP can scrub its transform
  document.querySelectorAll(".exp").forEach((el) => {
    const line = document.createElement("span");
    line.className = "exp-line";
    line.setAttribute("aria-hidden", "true");
    el.prepend(line);
  });

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const ease = "power3.out";

    // 1. hero: one staggered entrance, non-uniform gaps, under a second
    const items = gsap.utils.toArray(".hero-copy > *");
    const gaps = [0, 0.06, 0.11, 0.17, 0.26, 0.33];
    const tl = gsap.timeline({ defaults: { ease, duration: 0.55 } });
    items.forEach((el, i) => tl.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0 }, gaps[i] ?? i * 0.06));
    tl.fromTo(".portrait", { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.8 }, 0.12);
    root.classList.remove("intro-pending");

    // 2. headings and text: batched fade-up as they enter
    const tilted = ".projects-grid .card, .skills-grid .card, .cert-grid .card";
    gsap.set(".reveal", { autoAlpha: 0, y: 12 });
    ScrollTrigger.batch(gsap.utils.toArray(".reveal").filter((el) => !el.matches(tilted)), {
      start: "top 88%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.5, ease, stagger: 0.06, overwrite: true }),
    });
    // cards tip up in 3D from their bottom edge, like panels being raised
    gsap.set(tilted, { y: 28, rotationX: 16, transformPerspective: 900, transformOrigin: "50% 100%" });
    ScrollTrigger.batch(tilted, {
      start: "top 92%",
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        autoAlpha: 1, y: 0, rotationX: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, overwrite: true,
        clearProps: "transform", // hand the transform back to the pointer tilt
      }),
    });

    // the 3D pump turns a little as you scroll through About (read by twin3d.js)
    ScrollTrigger.create({
      trigger: ".twin", start: "top bottom", end: "bottom top",
      onUpdate: (self) => { window.__twinScroll = self.progress; },
    });

    // 3. experience: the line draws down as you scroll through each entry
    gsap.utils.toArray(".exp").forEach((el) => {
      gsap.fromTo(el.querySelector(".exp-line"), { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 60%", scrub: 0.4 },
      });
    });
  });
  mm.add("(prefers-reduced-motion: reduce)", showAll);

  // images change layout once loaded, so re-measure trigger positions
  addEventListener("load", () => ScrollTrigger.refresh());
})();

// 3D tilt toward the pointer on project cards and the portrait, eased so it never snaps.
// Mouse only (touch would misfire) and off for reduced motion.
(() => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = [
    ...[...document.querySelectorAll(".project")].map((el) => ({ el, max: 6, lift: 6 })),
    { el: document.getElementById("portrait"), max: 8, lift: 0 },
  ].filter((t) => t.el);

  targets.forEach((t) => {
    const s = { rx: 0, ry: 0, z: 0, trx: 0, try: 0, tz: 0, raf: 0 };
    const loop = () => {
      s.rx += (s.trx - s.rx) * 0.14;
      s.ry += (s.try - s.ry) * 0.14;
      s.z += (s.tz - s.z) * 0.14;
      t.el.style.transform = `perspective(900px) rotateX(${s.rx.toFixed(2)}deg) rotateY(${s.ry.toFixed(2)}deg) translateZ(${s.z.toFixed(1)}px)`;
      const settled = Math.abs(s.trx - s.rx) + Math.abs(s.try - s.ry) + Math.abs(s.tz - s.z) < 0.02;
      if (settled && !s.tz) { t.el.style.transform = ""; s.raf = 0; return; }
      s.raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(loop); };
    t.el.addEventListener("pointermove", (e) => {
      const r = t.el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      s.try = (px - 0.5) * 2 * t.max;
      s.trx = (0.5 - py) * 2 * t.max;
      s.tz = t.lift;
      t.el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      t.el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      t.el.classList.add("is-tilting");
      kick();
    });
    t.el.addEventListener("pointerleave", () => {
      s.trx = s.try = s.tz = 0;
      t.el.classList.remove("is-tilting");
      kick();
    });
  });
})();
