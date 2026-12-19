// The mascot sitting on a card corner, like a person perched on a shelf. Two of her:
//  - on Projects she swings her legs;
//  - on Skills she takes notes on a notepad, looking up now and then.
// Both use the hero puppet's pieces (assets/mascot/parts) placed in a sitting pose: knees on the
// card's top edge, shins hanging over the card. A forward kick seen from the front mostly makes
// the shin look shorter, so each swing shortens one shin a little while the other drops back.
// Decorative only: aria-hidden, no pointer events. A still pose for reduced motion.
(() => {
  const DIR = "assets/mascot/parts/";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SWING = {"W":1019,"H":1700,"edge":1198.5,"pieces":{"backhair":{"w":362,"h":450,"m":[2.85,0,0,2.85,-1.85,-38.3]},"shinR":{"w":239,"h":331,"m":[2.44403,0.1709,-0.1709,2.44403,249.7,875.1]},"shinL":{"w":239,"h":331,"m":[2.44403,-0.1709,0.1709,2.44403,206.64,916.11]},"seat":{"w":239,"h":331,"m":[2.45,0,0,1.3475,227.45,1026.05]},"torso":{"w":149,"h":175,"m":[3.25,0,0,3.25,278.5,597]},"head":{"w":247,"h":247,"m":[2.55,0,0,2.55,202.8,76.2]},"blink":{"w":247,"h":247,"m":[2.55,0,0,2.55,202.8,76.2]},"strandR":{"w":207,"h":398,"m":[2.42616,0.34097,-0.34097,2.42616,27.47,3.29]},"strandL":{"w":165,"h":390,"m":[2.42616,-0.34097,0.34097,2.42616,530.11,88.13]},"upperR":{"w":70,"h":113,"m":[2.53603,-0.26655,0.26655,2.53603,199.86,715.95]},"foreR":{"w":113,"h":129,"m":[2.52518,0.35489,-0.35489,2.52518,77.74,878.05]},"upperL":{"w":71,"h":113,"m":[2.53603,0.26655,-0.26655,2.53603,650.2,698.76]},"foreL":{"w":115,"h":130,"m":[2.52518,-0.35489,0.35489,2.52518,687.55,917]}},"joints":{"neck":[519,678],"kneeR":[379.35,1198.53],"kneeL":[663.55,1198.53]}};
  const WRITER = {"W":1010,"H":1704,"edge":1200.5,"pieces":{"backhair":{"w":362,"h":450,"m":[2.85,0,0,2.85,0.15,-36.3]},"shinR":{"w":239,"h":331,"m":[2.44403,0.1709,-0.1709,2.44403,251.7,877.1]},"shinL":{"w":239,"h":331,"m":[2.44403,-0.1709,0.1709,2.44403,208.64,918.11]},"seat":{"w":239,"h":331,"m":[2.45,0,0,1.3475,229.45,1028.05]},"torso":{"w":149,"h":175,"m":[3.25,0,0,3.25,280.5,599.0]},"head":{"w":247,"h":247,"m":[2.55,0,0,2.55,204.8,78.2]},"blink":{"w":247,"h":247,"m":[2.55,0,0,2.55,204.8,78.2]},"strandR":{"w":207,"h":398,"m":[2.42616,0.34097,-0.34097,2.42616,29.47,5.29]},"strandL":{"w":165,"h":390,"m":[2.42616,-0.34097,0.34097,2.42616,532.11,90.13]},"upperL":{"w":71,"h":113,"m":[2.53603,0.26655,-0.26655,2.53603,652.2,700.76]},"foreL":{"w":115,"h":130,"m":[0.6169,2.47425,-2.47425,0.6169,777.72,892.03]},"upperR":{"w":70,"h":113,"m":[2.52518,-0.35489,0.35489,2.52518,200.83,722.65]},"foreR":{"w":113,"h":129,"m":[0.17788,-2.54379,2.54379,0.17788,244.18,1176.31]},"notepad":{"w":400,"h":330,"m":[0.99255,-0.12187,0.12187,0.99255,294.38,945.6]},"pencil":{"w":280,"h":60,"m":[0.42262,0.90631,-0.90631,0.42262,446.85,903.46]}},"joints":{"neck":[521,680],"kneeR":[381.35,1200.53],"kneeL":[665.55,1200.53],"elbowR":[303.08,955.48]}};

  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };

  function build(RIG, layout) {
    const img = (name) => {
      const p = RIG.pieces[name], i = el("img");
      i.src = DIR + name + ".webp";
      i.alt = ""; i.width = p.w; i.height = p.h; i.decoding = "async"; i.loading = "lazy";
      i.style.transform = `matrix(${p.m.join(",")})`;
      return i;
    };
    const joint = (name, kids) => {
      const g = el("div", "pp-j");
      const [x, y] = RIG.joints[name];
      g.style.transformOrigin = `${x}px ${y}px`;
      kids.forEach((k) => g.appendChild(k));
      return g;
    };
    const host = el("div", "sitter");
    host.setAttribute("aria-hidden", "true");
    host.style.aspectRatio = `${RIG.W} / ${RIG.H}`;
    const frame = el("div", "pp-frame");
    frame.style.width = RIG.W + "px"; frame.style.height = RIG.H + "px";
    const parts = { blink: img("blink") };
    parts.blink.style.visibility = "hidden";
    parts.kneeR = joint("kneeR", [img("shinR")]);
    parts.kneeL = joint("kneeL", [img("shinL")]);
    parts.head = joint("neck", [img("head"), parts.blink, img("strandR"), img("strandL")]);
    parts.back = joint("neck", [img("backhair")]);
    parts.body = el("div", "pp-j");
    frame.append(parts.back, parts.kneeR, parts.kneeL, img("seat"), parts.body);
    layout(parts, img, joint);
    host.appendChild(frame);
    const fit = () => {
      const k = host.clientWidth / RIG.W;
      frame.style.transform = `scale(${k})`;
      host.style.top = `${-RIG.edge * k}px`;   // knees exactly on the card's top edge
    };
    new ResizeObserver(fit).observe(host);
    return { host, parts, ready: () => Promise.all([...frame.querySelectorAll("img")].map((i) => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))) };
  }

  // sit on the top-right card of the grid's first row, whatever the column count
  function mountOnGrid(host, grid, cardSel) {
    const place = () => {
      const cards = [...grid.querySelectorAll(cardSel)];
      if (!cards.length) return;
      const top = cards[0].offsetTop;
      const firstRow = cards.filter((c) => Math.abs(c.offsetTop - top) < 4);
      const card = firstRow[firstRow.length - 1];
      if (host.parentNode === card) return;
      grid.querySelectorAll(".has-sitter").forEach((c) => { if (c.contains(host)) c.classList.remove("has-sitter"); });
      card.classList.add("has-sitter");
      card.appendChild(host);
    };
    place();
    let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(place, 150); });
  }

  function whileVisible(host, start, stop) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(host);
  }
  function blinker(blink) {
    let timer;
    const once = () => { blink.style.visibility = "visible"; setTimeout(() => { blink.style.visibility = "hidden"; }, 120); };
    const loop = () => { once(); timer = setTimeout(loop, 2800 + Math.random() * 3000); };
    return { start: () => { clearTimeout(timer); timer = setTimeout(loop, 1500); }, stop: () => clearTimeout(timer) };
  }

  // 1. Projects: swinging her legs
  const pGrid = document.querySelector(".projects-grid");
  if (pGrid) {
    const s = build(SWING, (p, img) => { p.body.append(img("torso"), p.head, img("upperR"), img("foreR"), img("upperL"), img("foreL")); });
    s.host.classList.add("sitter-projects");
    mountOnGrid(s.host, pGrid, ".project");
    s.ready().then(() => {
      s.host.classList.add("is-ready");
      if (reduce || !window.gsap) return;
      const { kneeR, kneeL, head, back, body, blink } = s.parts;
      const swing = gsap.timeline({ repeat: -1, paused: true, defaults: { duration: 0.62, ease: "sine.inOut" } });
      swing.to(kneeR, { scaleY: 0.8, rotation: -3 }, 0).to(kneeL, { scaleY: 1, rotation: 3 }, 0)
           .to(kneeR, { scaleY: 1, rotation: 3 }, 0.62).to(kneeL, { scaleY: 0.8, rotation: -3 }, 0.62);
      const sway = gsap.timeline({ repeat: -1, yoyo: true, paused: true, defaults: { duration: 1.9, ease: "sine.inOut" } });
      sway.fromTo([head, back], { rotation: -2.5 }, { rotation: 2.5 }, 0).fromTo(body, { y: 0 }, { y: -6 }, 0);
      const b = blinker(blink);
      whileVisible(s.host, () => { swing.play(); sway.play(); b.start(); }, () => { swing.pause(); sway.pause(); b.stop(); });
    });
  }

  // 2. Skills: taking notes, looking up from the page now and then
  const sGrid = document.querySelector(".skills-grid");
  if (sGrid) {
    const s = build(WRITER, (p, img, joint) => {
      p.elbowR = joint("elbowR", [img("foreR"), img("pencil")]);
      p.body.append(img("torso"), p.head, img("upperL"), img("foreL"), img("notepad"), img("upperR"), p.elbowR);
    });
    s.host.classList.add("sitter-skills");
    mountOnGrid(s.host, sGrid, ".card");
    s.ready().then(() => {
      s.host.classList.add("is-ready");
      if (reduce || !window.gsap) return;
      const { kneeR, kneeL, head, back, elbowR, blink } = s.parts;
      gsap.set([head, back], { rotation: 4 });           // looking down at the page
      // one "line" of handwriting: quick little strokes moving right, then back to the line start
      const write = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.25 });
      for (let i = 0; i < 6; i++) {
        write.to(elbowR, { rotation: i % 2 ? 1.2 : -1.6, x: 5 * (i + 1), duration: 0.13, ease: "sine.inOut" });
      }
      write.to(elbowR, { rotation: 0, x: 0, duration: 0.28, ease: "power2.inOut" });
      // every few lines she stops, lifts her head to think, then goes back to writing
      const think = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 4.5, delay: 3.5 });
      think.call(() => write.pause())
           .to([head, back], { rotation: -1.5, duration: 0.45, ease: "power2.out" })
           .to({}, { duration: 1.3 })
           .to([head, back], { rotation: 4, duration: 0.45, ease: "power2.inOut" })
           .call(() => write.play());
      const legs = gsap.timeline({ paused: true, repeat: -1, yoyo: true, defaults: { duration: 1.1, ease: "sine.inOut" } });
      legs.fromTo(kneeR, { scaleY: 1 }, { scaleY: 0.9 }, 0).fromTo(kneeL, { scaleY: 0.92 }, { scaleY: 1 }, 0);
      const b = blinker(blink);
      whileVisible(s.host, () => { write.play(); think.play(); legs.play(); b.start(); },
                           () => { write.pause(); think.pause(); legs.pause(); b.stop(); });
    });
  }
})();
