// Hero mascot: a cut-out puppet built from Ameni's parts sheet (assets/mascot/parts).
// Each piece is placed with the matrix the rig script measured; joints (neck, shoulders,
// elbows) are groups rotated by GSAP. She raises her arm and waves, laughs while waving,
// blinks now and then, and breathes. A flat still image shows until the pieces load,
// and stays when reduced motion is on.
(() => {
  const host = document.getElementById("mascot");
  if (!host) return;

  const RIG = {"W":1274,"H":1835,"pieces":{"backhair":{"w":362,"h":450,"m":[2.85,0,0,2.85,108.15,-40.3]},"legs":{"w":239,"h":331,"m":[2.45,0,0,2.45,337.45,1024.05]},"torso":{"w":149,"h":175,"m":[3.25,0,0,3.25,388.5,595.0]},"head":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"blink":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"laugh":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"strandR":{"w":207,"h":398,"m":[2.42616,0.34097,-0.34097,2.42616,137.47,1.29]},"strandL":{"w":165,"h":390,"m":[2.42616,-0.34097,0.34097,2.42616,640.11,86.13]},"upperR":{"w":70,"h":113,"m":[2.42519,0.78799,-0.78799,2.42519,334.5,662.16]},"foreR":{"w":113,"h":129,"m":[2.16252,1.35129,-1.35129,2.16252,157.0,760.58]},"upperL":{"w":71,"h":113,"m":[2.42519,-0.78799,0.78799,2.42519,744.82,722.9]},"foreL":{"w":115,"h":130,"m":[2.16252,-1.35129,1.35129,2.16252,867.71,907.08]},"foreL_sleeve":{"w":115,"h":130,"m":[2.16252,-1.35129,1.35129,2.16252,867.71,907.08]},"wave":{"w":94,"h":113,"m":[-0.88285,1.72523,-1.72523,-0.88285,1308.44,1020.83]}},"joints":{"neck":[629,676],"shoulderR":[444,746],"shoulderL":[814,746],"elbowR":[324.33,916.25],"elbowL":[936.09,915.47]}};
  const DIR = "assets/mascot/parts/";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap) return; // the still image is the reduced-motion version

  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const img = (name) => {
    const p = RIG.pieces[name], i = el("img", "pp-" + name);
    i.src = DIR + name + ".webp"; i.alt = ""; i.width = p.w; i.height = p.h; i.decoding = "async";
    i.style.transform = `matrix(${p.m.join(",")})`;
    return i;
  };
  const joint = (name, ...kids) => {
    const g = el("div", "pp-j pp-" + name);
    const [x, y] = RIG.joints[name];
    g.style.transformOrigin = `${x}px ${y}px`;
    kids.forEach((k) => g.appendChild(k));
    return g;
  };

  const frame = el("div", "pp-frame");
  frame.style.width = RIG.W + "px"; frame.style.height = RIG.H + "px";
  const rig = el("div", "pp-j pp-rig");
  const back = joint("neck", img("backhair")); back.classList.add("pp-back");
  const face = { blink: img("blink"), laugh: img("laugh") };
  const head = joint("neck", img("head"), face.blink, face.laugh, img("strandR"), img("strandL"));
  const foreL = img("foreL"), sleeve = img("foreL_sleeve"), hand = img("wave");
  const elbowL = joint("elbowL", foreL, sleeve, hand);
  const armL = joint("shoulderL", img("upperL"), elbowL);
  const armR = joint("shoulderR", img("upperR"), joint("elbowR", img("foreR")));
  rig.append(back, img("legs"), img("torso"), head, armR, armL);
  frame.appendChild(rig);
  host.appendChild(frame);

  const fit = () => { frame.style.transform = `scale(${host.clientWidth / RIG.W})`; };
  new ResizeObserver(fit).observe(host);
  fit();

  gsap.set([face.blink, face.laugh, sleeve, hand], { autoAlpha: 0 });

  // show the puppet once every piece has loaded, so it never appears half-built
  const all = [...frame.querySelectorAll("img")];
  Promise.all(all.map((i) => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))).then(() => {
    host.classList.add("is-ready");
    start();
  });

  let waving = false;
  function wave() {
    if (waving) return null;
    waving = true;
    const tl = gsap.timeline({ onComplete: () => { waving = false; } });
    // raise the arm; switch to the open palm once the arm passes the shoulder
    tl.to(armL, { rotation: -92, duration: 0.55, ease: "back.out(1.3)" }, 0)
      .to(elbowL, { rotation: -21, duration: 0.55, ease: "power2.out" }, 0)
      .set(foreL, { autoAlpha: 0 }, 0.09).set([sleeve, hand], { autoAlpha: 1 }, 0.09)
      .to([head, back], { rotation: 3, duration: 0.5, ease: "power2.out" }, 0.05)
      .to(armR, { rotation: 4, duration: 0.5, ease: "power2.out" }, 0.05)
      .set(face.laugh, { autoAlpha: 1 }, 0.3);
    // three waves of the forearm
    for (let i = 0; i < 3; i++) {
      tl.to(elbowL, { rotation: -42, duration: 0.2, ease: "sine.inOut" })
        .to(elbowL, { rotation: -4, duration: 0.22, ease: "sine.inOut" });
    }
    // lower the arm and settle
    tl.to(elbowL, { rotation: 0, duration: 0.5, ease: "power2.inOut" }, "+=0.1")
      .to(armL, { rotation: 0, duration: 0.6, ease: "power2.inOut" }, "<")
      .set(foreL, { autoAlpha: 1 }, "<0.42").set([sleeve, hand], { autoAlpha: 0 }, "<")
      .set(face.laugh, { autoAlpha: 0 }, "<0.1")
      .to([head, back, armR], { rotation: 0, duration: 0.6, ease: "power2.inOut" }, "<");
    return tl;
  }

  function blink() {
    const tl = gsap.timeline()
      .set(face.blink, { autoAlpha: 1 })
      .set(face.blink, { autoAlpha: 0 }, 0.12);
    if (Math.random() < 0.25) { // sometimes a double blink
      tl.set(face.blink, { autoAlpha: 1 }, 0.3).set(face.blink, { autoAlpha: 0 }, 0.42);
    }
  }

  let visible = true, timers = [];
  function start() {
    // breathing: a slow rise and fall of the whole figure
    gsap.to(rig, { y: -10, duration: 2.1, ease: "sine.inOut", yoyo: true, repeat: -1 });
    const loopBlink = () => { if (visible && !waving) blink(); timers[0] = setTimeout(loopBlink, 2600 + Math.random() * 2800); };
    const loopWave = () => { if (visible) wave(); timers[1] = setTimeout(loopWave, 8000 + Math.random() * 3000); };
    timers[0] = setTimeout(loopBlink, 1800);
    timers[1] = setTimeout(loopWave, 1100);
    host.addEventListener("pointerenter", wave);
    host.addEventListener("click", wave);
    host.wave = wave; // handy for testing in the console: document.getElementById("mascot").wave()
  }

  // no waving or blinking while the hero is scrolled out of view
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);
})();
