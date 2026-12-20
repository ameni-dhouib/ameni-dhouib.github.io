// Bottom-of-page meadow: the mascot runs back and forth, arms up and laughing,
// and a speech bubble invites the visitor into walk mode (world.html).
// Built from the same puppet parts as the hero mascot. Runs only while visible.
// Reduced motion: she stands still with her arms up and the bubble shown.
(function () {
  const host = document.getElementById("runner");
  const bubble = document.getElementById("runner-bubble");
  const track = document.querySelector(".meadow-scene");
  if (!host || !bubble || !track) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const RIG = {"W":1274,"H":1835,"pieces":{"backhair":{"w":362,"h":450,"m":[2.85,0,0,2.85,108.15,-40.3]},"legs":{"w":239,"h":331,"m":[2.45,0,0,2.45,337.45,1024.05]},"torso":{"w":149,"h":175,"m":[3.25,0,0,3.25,388.5,595.0]},"head":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"blink":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"laugh":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"strandR":{"w":207,"h":398,"m":[2.42616,0.34097,-0.34097,2.42616,137.47,1.29]},"strandL":{"w":165,"h":390,"m":[2.42616,-0.34097,0.34097,2.42616,640.11,86.13]},"upperR":{"w":70,"h":113,"m":[2.42519,0.78799,-0.78799,2.42519,334.5,662.16]},"foreR":{"w":113,"h":129,"m":[2.16252,1.35129,-1.35129,2.16252,157.0,760.58]},"upperL":{"w":71,"h":113,"m":[2.42519,-0.78799,0.78799,2.42519,744.82,722.9]},"foreL_sleeve":{"w":115,"h":130,"m":[2.16252,-1.35129,1.35129,2.16252,867.71,907.08]},"wave":{"w":94,"h":113,"m":[-0.88285,1.72523,-1.72523,-0.88285,1308.44,1020.83]}},"joints":{"neck":[629,676],"shoulderR":[444,746],"shoulderL":[814,746],"elbowR":[324.33,916.25],"elbowL":[936.09,915.47]}};

  const el = (t, cl) => { const n = document.createElement(t); if (cl) n.className = cl; return n; };
  const img = (name, clip) => {
    const p = RIG.pieces[name], i = el("img");
    i.src = "assets/mascot/parts/" + name + ".webp"; i.alt = ""; i.width = p.w; i.height = p.h; i.decoding = "async";
    i.style.transform = `matrix(${p.m.join(",")})`;
    if (clip) i.style.clipPath = clip;
    return i;
  };
  const joint = (name, ...kids) => { const g = el("div", "pp-j"); const [jx, jy] = RIG.joints[name]; g.style.transformOrigin = `${jx}px ${jy}px`; kids.forEach((k) => g.appendChild(k)); return g; };

  const P = {};
  const frame = el("div", "pp-frame");
  frame.style.width = RIG.W + "px"; frame.style.height = RIG.H + "px";
  P.legA = el("div", "pp-j"); P.legA.appendChild(img("legs", "inset(0 50% 0 0)"));
  P.legB = el("div", "pp-j"); P.legB.appendChild(img("legs", "inset(0 0 0 50%)"));
  P.head = joint("neck", img("head"), img("laugh"), img("strandR"), img("strandL"));
  P.back = joint("neck", img("backhair"));
  P.elbowR = joint("elbowR", img("foreR"));
  P.armR = joint("shoulderR", img("upperR"), P.elbowR);
  P.elbowL = joint("elbowL", img("foreL_sleeve"), img("wave"));
  P.armL = joint("shoulderL", img("upperL"), P.elbowL);
  P.upper = el("div", "pp-j");
  P.upper.append(P.back, img("torso"), P.head, P.armR, P.armL);
  frame.append(P.legA, P.legB, P.upper);
  host.querySelector(".runner-body").appendChild(frame);
  const flip = host.querySelector(".runner-flip");

  const fit = () => { frame.style.transform = `scale(${host.clientWidth / RIG.W})`; };
  new ResizeObserver(fit).observe(host); fit();
  Promise.all([...frame.querySelectorAll("img")].map((i) => (i.decode ? i.decode() : Promise.resolve()).catch(() => {})))
    .then(() => host.classList.add("is-ready"));

  // arms up in a cheer
  const UP_R = 96, UP_L = -96;
  const pose = (s, run) => {
    P.legA.style.transform = `translateY(${-Math.max(0, s) * 110 * run}px)`;
    P.legB.style.transform = `translateY(${-Math.max(0, -s) * 110 * run}px)`;
    P.upper.style.transform = `translateY(${-Math.abs(s) * 34 * run}px)`;
    P.armR.style.transform = `rotate(${UP_R + s * 14 * run}deg)`;
    P.armL.style.transform = `rotate(${UP_L + s * 14 * run}deg)`;
    P.elbowR.style.transform = `rotate(${-18 - s * 10 * run}deg)`;
    P.elbowL.style.transform = `rotate(${-22 + s * 10 * run}deg)`;
    P.head.style.transform = P.back.style.transform = `rotate(${s * 2.5 * run}deg)`;
  };

  let x = 0, dir = 1, phase = 0, last = 0, raf = 0, visible = false, inView = false, pause = 0;
  const bounds = () => {
    const w = track.clientWidth, b = host.clientWidth;
    return { min: w * 0.06, max: w * 0.94 - b, w, b };
  };
  const place = () => {
    const { w, b } = bounds();
    host.style.transform = `translate3d(${x}px,0,0)`;
    flip.style.transform = dir < 0 ? "scaleX(-1)" : "none";
    const bw = bubble.offsetWidth;
    const left = Math.max(12, Math.min(w - bw - 12, x + b / 2 - bw / 2));
    bubble.style.transform = `translate3d(${left}px,0,0)`;
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const { min, max } = bounds();
    let run = 1;
    if (pause > 0) { pause -= dt; run = 0; }
    else {
      x += dir * Math.max(110, track.clientWidth * 0.14) * dt;
      if (x > max) { x = max; dir = -1; pause = 0.9; }
      if (x < min) { x = min; dir = 1; pause = 0.9; }
    }
    phase += dt * 15 * run;
    pose(Math.sin(phase), run);
    place();
    raf = visible ? requestAnimationFrame(tick) : 0;
  };

  x = bounds().min + track.clientWidth * 0.12;
  if (reduce) {
    x = (bounds().min + bounds().max) / 2;
    pose(0, 0); place();
    new ResizeObserver(() => { x = (bounds().min + bounds().max) / 2; place(); }).observe(track);
    return;
  }
  pose(0, 0); place();
  const sync = () => {
    visible = inView && !document.hidden;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
  };
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { rootMargin: "100px" }).observe(track);
  document.addEventListener("visibilitychange", sync);
})();
