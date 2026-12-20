// Walk mode: Ameni walks down a small engineering street, one building per project.
// The stage is 720 units tall and scaled to the window; the camera follows her.
// Controls: arrow keys or A/D, scroll or trackpad, drag, on-screen arrows, Tab between
// buildings, a click on a building (walks there; a second click opens it), Enter to open.
// Reduced motion: no walking, she steps from building to building.
(() => {
  const H = 720, GROUND = 552, FEET = 604;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const scene = $("#scene"), stage = $("#stage"), intro = $("#intro");
  const L = { clouds: $("#l-clouds"), far: $("#l-far"), mid: $("#l-mid"), street: $("#l-street"), front: $("#l-front") };
  const PARA = { clouds: 0.08, far: 0.22, mid: 0.55, street: 1, front: 1.18 };

  // ---------- drawings (flat vector, one svg per building) ----------
  const ln = "ln";
  const r = (x, y, w, h, c, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c} ${ln}"/>`;
  const rp = (x, y, w, h, c, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`;
  const c = (x, y, rad, cl) => `<circle cx="${x}" cy="${y}" r="${rad}" class="${cl} ${ln}"/>`;
  const poly = (pts, cl) => `<polygon points="${pts}" class="${cl} ${ln}"/>`;
  const path = (d, cl, sw) => `<path d="${d}" class="${cl}" fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const win = (x, y, w, h) => r(x, y, w, h, "f-glass", 3) + `<path d="M${x + w / 2} ${y + 3}V${y + h - 3}" class="${ln}" stroke-width="2"/>`;
  const svg = (w, h, body) => `<svg class="bld" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;

  const DRAW = {
    lab: () => svg(360, 330,
      r(116, 110, 8, 70, "f-metald") + r(236, 110, 8, 70, "f-metald") +
      r(50, 26, 260, 100, "f-paper", 8) +
      path("M 100 56 H 260 A 20 20 0 0 1 260 96 H 100 A 20 20 0 0 1 100 56 Z", "s-asphalt", 16) +
      `<path d="M 100 56 H 260 A 20 20 0 0 1 260 96 H 100 A 20 20 0 0 1 100 56 Z" class="s-road" fill="none" stroke-width="2" stroke-dasharray="6 8"/>` +
      `<g class="car" data-path="M 100 56 H 260 A 20 20 0 0 1 260 96 H 100 A 20 20 0 0 1 100 56 Z"><rect x="-9" y="-6" width="18" height="12" rx="3" class="f-signal ln" stroke-width="2"/></g>` +
      `<text x="66" y="116" class="t-sign">MetaDrive · PPO</text>` +
      r(30, 180, 300, 150, "f-w2") + r(20, 168, 320, 16, "f-r3") +
      win(54, 206, 64, 50) + win(242, 206, 64, 50) + r(150, 256, 60, 74, "f-wood") + c(198, 294, 3, "f-line") +
      `<path d="M300 168V122" class="${ln}"/>` + `<circle cx="300" cy="118" r="6" class="f-alarm ${ln} blinky" stroke-width="2"/>`),

    pump: () => svg(380, 300,
      r(14, 110, 64, 190, "f-metal") + `<ellipse cx="46" cy="110" rx="32" ry="10" class="f-metald ${ln}"/>` +
      `<path d="M14 160H78M14 230H78" class="${ln}" stroke-width="2"/>` +
      path("M 78 180 H 96", "s-line", 16) + path("M 78 180 H 96", "s-metal", 10) +
      r(90, 120, 190, 180, "f-w3") + r(82, 106, 206, 18, "f-r1") +
      win(110, 148, 80, 56) + r(208, 214, 52, 86, "f-wood") + c(250, 258, 3, "f-line") +
      c(150, 254, 20, "f-paper") + `<path d="M150 254 L162 242" class="${ln}" stroke-width="2.5"/>` +
      `<circle cx="262" cy="136" r="6" class="f-signal ${ln}" stroke-width="2"/>` +
      path("M 280 172 H 340 V 236", "s-line", 26) + path("M 280 172 H 340 V 236", "s-metal", 20) +
      `<path d="M 280 172 H 340 V 236" class="s-signal flow" fill="none" stroke-width="6" stroke-linecap="round"/>` +
      c(340, 262, 30, "f-metald") + `<g class="rotor" data-spin="340 262 -3">${c(340, 262, 13, "f-metal")}<path d="M340 249V275M327 262H353" class="${ln}" stroke-width="2.5"/></g>` +
      r(296, 290, 88, 10, "f-line")),

    factory: () => svg(420, 330,
      `<circle cx="337" cy="22" r="10" class="smoke"/><circle cx="337" cy="22" r="12" class="smoke"/><circle cx="337" cy="22" r="9" class="smoke"/>` +
      r(320, 40, 34, 120, "f-brick") + r(314, 32, 46, 12, "f-line") +
      r(20, 150, 360, 180, "f-w2") +
      poly("20,150 20,104 110,150 110,104 200,150 200,104 290,150 290,104 380,150", "f-r2") +
      win(40, 180, 46, 42) + win(110, 180, 46, 42) + win(254, 180, 46, 42) + win(324, 180, 46, 42) +
      r(160, 240, 90, 90, "f-metal") + `<path d="M160 258H250M160 276H250M160 294H250M160 312H250" class="${ln}" stroke-width="2"/>` +
      r(20, 10, 214, 58, "f-paper", 14) + poly("70,68 92,68 76,88", "f-paper") +
      `<text x="38" y="45" class="t-mono">SELECT ?alerts …</text>`),

    office: () => svg(300, 380,
      c(236, 22, 14, "f-glass") + `<path d="M246 32 L262 48" class="${ln}" stroke-width="7"/>` +
      r(30, 60, 240, 320, "f-w1") + r(22, 48, 256, 16, "f-r1") +
      [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => (i === 1 && j === 1)
        ? r(56 + 70 * i, 86 + 56 * j, 48, 40, "f-glass", 3) + r(66 + 70 * i, 104 + 56 * j, 28, 6, "f-paper") + r(68 + 70 * i, 98 + 56 * j, 24, 6, "f-paper") + r(64 + 70 * i, 110 + 56 * j, 32, 6, "f-paper")
        : win(56 + 70 * i, 86 + 56 * j, 48, 40)).join("")).join("") +
      poly("104,312 196,312 186,296 114,296", "f-r2") +
      r(122, 312, 56, 68, "f-glass2") + `<path d="M150 314V378" class="${ln}" stroke-width="2"/>`),

    clinic: () => svg(340, 300,
      r(20, 110, 300, 190, "f-w3") + r(10, 96, 320, 18, "f-r1") +
      c(170, 184, 54, "f-paper") + `<circle cx="170" cy="184" r="44" class="f-fundus"/>` +
      path("M188 178 C 170 160, 150 150, 132 160 M188 180 C 170 196, 150 210, 136 206 M190 178 C 200 160, 205 150, 202 140 M190 184 C 204 196, 206 208, 200 222", "s-vessel", 2.5) +
      `<circle cx="190" cy="180" r="9" class="f-disc"/>` + c(170, 184, 44, "f-none") +
      win(40, 214, 60, 48) + r(240, 220, 56, 80, "f-glass2") + `<path d="M268 222V298" class="${ln}" stroke-width="2"/>`),

    workshop: () => svg(360, 320,
      poly("8,142 180,40 352,142", "f-woodd") +
      r(30, 130, 300, 190, "f-wood") +
      `<path d="M60 134V318M90 134V318M270 134V318M300 134V318" class="${ln}" stroke-width="1.5" opacity=".35"/>` +
      c(180, 98, 24, "f-glass") + r(161, 89, 38, 18, "f-line", 6) + `<circle cx="172" cy="98" r="4" class="f-signal"/><circle cx="188" cy="98" r="4" class="f-signal"/>` +
      r(120, 210, 120, 110, "f-woodd") + `<path d="M120 210L180 320M240 210L180 320M180 210V320" class="${ln}" stroke-width="2"/>` +
      r(46, 166, 56, 28, "f-paper", 4) + `<text x="56" y="186" class="t-sign">CNC</text>` +
      win(258, 166, 56, 44)),

    depot: () => svg(440, 266,
      r(20, 110, 250, 156, "f-w4") + r(10, 96, 270, 18, "f-r3") + r(42, 146, 206, 120, "f-woodd") +
      [["f-bing", 52], ["f-binb", 118], ["f-biny", 184]].map(([cl, x], i) =>
        r(x, 206, 54, 60, cl, 4) + r(x - 3, 198, 60, 10, "f-line", 3) + rp(x + 12, 222, 30, 6, "f-paper") +
        rp(x + 12, 232 + i * 7, 30, 26 - i * 7, "f-signal") + r(x + 12, 222, 30, 36, "f-none")).join("") +
      r(282, 168, 96, 72, "f-metal") + r(372, 184, 58, 56, "f-bing", 6) + r(384, 192, 34, 22, "f-glass", 3) +
      c(306, 248, 17, "f-line") + c(306, 248, 6, "f-metal") + c(404, 248, 17, "f-line") + c(404, 248, 6, "f-metal")),

    hall: () => svg(420, 340,
      poly("20,120 180,40 340,120", "f-w1") + c(180, 92, 14, "f-glass") +
      r(30, 140, 300, 170, "f-w2") + r(20, 120, 320, 20, "f-w4") +
      [0, 1, 2, 3, 4].map((i) => r(44 + 62 * i, 140, 24, 170, "f-w1")).join("") +
      r(160, 232, 40, 78, "f-woodd") +
      r(10, 310, 340, 12, "f-w4") + r(0, 322, 360, 18, "f-w4") +
      r(376, 260, 6, 80, "f-woodd") + r(406, 260, 6, 80, "f-woodd") + r(366, 214, 54, 52, "f-wood", 3) +
      r(372, 220, 18, 22, "f-paper") + r(394, 222, 20, 16, "f-paper") + r(376, 246, 32, 14, "f-paper")),

    post: () => svg(340, 290,
      `<g transform="translate(40 0)">` +
      r(30, 110, 240, 180, "f-w4") + poly("16,116 150,40 284,116", "f-r2") +
      r(126, 70, 48, 32, "f-paper", 2) + `<path d="M126 72 L150 90 L174 72" class="${ln}" fill="none" stroke-width="2.5"/>` +
      win(56, 150, 72, 56) + r(172, 200, 60, 90, "f-wood") + c(222, 246, 3, "f-line") + `</g>` +
      r(14, 236, 8, 54, "f-woodd") + r(0, 204, 36, 38, "f-mail", 12) + rp(8, 220, 20, 4, "f-line")),
  };

  const lamp = () => `<svg width="44" height="210" viewBox="0 0 44 210" aria-hidden="true">
    <circle cx="30" cy="20" r="26" class="lamp-glow" opacity=".0" style="filter:blur(6px)"/>
    <rect x="9" y="20" width="6" height="190" class="f-metald ${ln}" stroke-width="2"/>
    <path d="M12 22 Q12 8 28 8" class="${ln}" fill="none" stroke-width="4"/>
    <rect x="20" y="8" width="20" height="10" rx="3" class="f-lamp ${ln}" stroke-width="2"/></svg>`;

  // ---------- the street ----------
  const SPOTS = [
    { id: "x-prince", draw: "lab", sign: "PRINCE Lab", kind: "Research, Jul – Sep 2026", title: "PRINCE Research Lab", q: "Teaching an agent to negotiate traffic priority at intersections",
      body: "A six-stage pipeline in MetaDrive: scenario design, MDP formulation, PPO training with Stable-Baselines3 and evaluation, on a 59-dimensional observation space.",
      links: [["Read about it", "index.html#x-rl"]] },
    { id: "p-pulseguard", draw: "pump", sign: "PulseGuard", kind: "Project, anomaly detection", title: "PulseGuard", q: "How do you catch a pump fault when nobody labelled the data?",
      body: "8 sensors, no training labels, and an IF/THEN rule behind every alarm. Autoencoder F1 = 0.74 on SKAB; 3 rules reproduce 86% of its decisions.",
      links: [["Case study", "case-studies/pulseguard.html"], ["Code", "https://github.com/ameni-dhouib/PulseGuard"]] },
    { id: "p-factorymind", draw: "factory", sign: "FactoryMind", kind: "Project, knowledge graph and LLM", title: "FactoryMind", q: "Can an engineer ask a factory a question in plain English?",
      body: "A SOSA/SSN knowledge graph of a plant's pumps, sensors and alerts, with an assistant that turns questions into safe SPARQL and shows its work.",
      links: [["Case study", "case-studies/factorymind.html"], ["Code", "https://github.com/ameni-dhouib/FactoryMind"]] },
    { id: "p-claimsense", draw: "office", sign: "ClaimSense", kind: "Project, fraud ranking", title: "ClaimSense", q: "Which insurance claims deserve a human look first?",
      body: "TF-IDF + XGBoost on French claim text, PDFs and OCR scans saves 49% of review work at 90% fraud recall.",
      links: [["Case study", "case-studies/claimsense.html"], ["Code", "https://github.com/ameni-dhouib/ClaimSense"]] },
    { id: "x-crns", draw: "clinic", sign: "CRNS Sfax", kind: "Research internship, Jun – Jul 2026", title: "CRNS, Digital Research Centre of Sfax", q: "Adapting a medical foundation model without labels",
      body: "BiomedParse adapted to retinal fundus images with the MLMP test-time method on IDRiD, in a pipeline that fits on a single T4 GPU.",
      links: [["Read about it", "index.html#x-cv"]] },
    { id: "p-vr", draw: "workshop", sign: "CarpentryWorkshopVR", kind: "Project, VR training", title: "CarpentryWorkshopVR", q: "How do you practise on a CNC machine before touching a real one?",
      body: "A carpentry workshop in virtual reality: run a CNC machine with SVG engraving, use hand tools, assemble parts and follow safety procedures.",
      links: [["Code", "https://github.com/ameni-dhouib/carpentry-workshop-simulator"]] },
    { id: "p-greenbin", draw: "depot", sign: "GreenBin", kind: "Project, smart city", title: "GreenBin", q: "Why send a truck to a bin that is still half empty?",
      body: "Live fill levels, collection routes by fill level and truck capacity, and fuel and CO₂ reports, built for the Municipality of Sfax.",
      links: [["Case study", "case-studies/greenbin.html"], ["Code", "https://github.com/ameni-dhouib/GreenBin"]] },
    { id: "p-smarttender", draw: "hall", sign: "SmartTenderAI", kind: "Hackathon, ARSII AI Night Challenge 2025", title: "SmartTenderAI", q: "Which public tenders is a company actually eligible for?",
      body: "Reads the public tenders on TUNEPS, Tunisia's e-procurement portal, and ranks them by a company's profile and eligibility. Built in one night.",
      links: [["Case study", "case-studies/smarttender.html"]] },
    { id: "contact", draw: "post", sign: "Post office", kind: "Contact", title: "Let's talk", q: "Applying to IC DT-P and AI-ENGAGE for 2026–27.",
      body: "Happy to walk you through any repository on a call.",
      links: [["Email me", "mailto:adhouib02@gmail.com"], ["GitHub", "https://github.com/ameni-dhouib"], ["LinkedIn", "https://www.linkedin.com/in/ameni-dhouib-10a6b52a2/"], ["CV", "assets/Ameni-Dhouib-CV.pdf"]] },
  ];

  const spotsEl = $("#spots");
  let x = 980;
  const GAP = 190;
  SPOTS.forEach((s, i) => {
    const a = document.createElement("a");
    a.className = "spot";
    a.id = "b-" + s.id;
    a.href = s.links[0][1];
    if (/^https?:/.test(a.href) && !a.href.startsWith(location.origin)) { a.target = "_blank"; a.rel = "noopener"; }
    a.setAttribute("aria-label", `${s.title}. ${s.q}`);
    a.innerHTML = DRAW[s.draw]() + `<span class="sign">${s.sign}</span>`;
    spotsEl.appendChild(a);
    const w = parseFloat(a.querySelector("svg").getAttribute("width"));
    a.style.left = x + "px";
    s.el = a; s.x = x; s.w = w; s.cx = x + w / 2;
    if (i < SPOTS.length - 1) {
      const l = document.createElement("div");
      l.innerHTML = lamp();
      const svgEl = l.firstElementChild;
      svgEl.style.left = (x + w + GAP / 2 - 22) + "px";
      svgEl.style.top = (GROUND - 210 + 8) + "px";
      L.street.appendChild(svgEl);
    }
    x += w + GAP;
  });
  const WW = x + 300;           // street length
  const START = 560, END = SPOTS[SPOTS.length - 1].cx;

  // ---------- scenery (seeded, so it is the same street every visit) ----------
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const scenery = () => {
    const vw = innerWidth / k + 600;
    // far hills and wind turbines
    const fw = WW * PARA.far + vw;
    let d1 = `M0 ${H}`, d2 = `M0 ${H}`;
    for (let px = 0; px <= fw; px += 40) {
      d1 += ` L${px} ${360 - 50 * Math.sin(px / 310) - 26 * Math.sin(px / 113 + 1)}`;
      d2 += ` L${px} ${430 - 34 * Math.sin(px / 220 + 2) - 16 * Math.sin(px / 77)}`;
    }
    d1 += ` L${fw} ${H} Z`; d2 += ` L${fw} ${H} Z`;
    let turbines = "";
    for (let tx = 760; tx < fw; tx += 520 + rnd() * 300) {
      const ty = 360 - 50 * Math.sin(tx / 310) - 26 * Math.sin(tx / 113 + 1) + 6;
      turbines += `<path d="M${tx} ${ty}L${tx} ${ty - 110}" class="s-paper" stroke-width="4"/>` +
        `<g data-spin="${tx} ${ty - 110} ${0.6 + rnd() * 0.5}"><path d="M${tx} ${ty - 110}L${tx} ${ty - 160}M${tx} ${ty - 110}L${tx + 43} ${ty - 85}M${tx} ${ty - 110}L${tx - 43} ${ty - 85}" class="s-paper" stroke-width="5" stroke-linecap="round"/></g>` +
        `<circle cx="${tx}" cy="${ty - 110}" r="4" class="f-paper"/>`;
    }
    L.far.innerHTML = `<svg width="${fw}" height="${H}" style="left:0;top:0"><path d="${d1}" class="f-far2"/>${turbines}<path d="${d2}" class="f-far"/></svg>`;

    // mid: meadow band and trees behind the buildings
    const mw = WW * PARA.mid + vw;
    let trees = "";
    for (let tx = 40; tx < mw; tx += 70 + rnd() * 120) {
      const s = 0.7 + rnd() * 0.6, h = 70 * s, cy = GROUND - 30 - h;
      if (rnd() < 0.55) trees += `<rect x="${tx - 4}" y="${cy}" width="8" height="${GROUND - cy}" class="f-trunk"/><circle cx="${tx}" cy="${cy}" r="${34 * s}" class="f-mid"/><circle cx="${tx + 14 * s}" cy="${cy + 10 * s}" r="${22 * s}" class="f-midd"/>`;
      else trees += `<rect x="${tx - 3}" y="${GROUND - 40}" width="6" height="40" class="f-trunk"/><polygon points="${tx - 26 * s},${GROUND - 34} ${tx},${GROUND - 34 - 120 * s} ${tx + 26 * s},${GROUND - 34}" class="f-midd"/>`;
    }
    L.mid.innerHTML = `<svg width="${mw}" height="${H}" style="left:0;top:0"><rect x="0" y="${GROUND - 90}" width="${mw}" height="${H - GROUND + 90}" class="f-grass"/>${trees}</svg>`;

    // front: grass verge with bushes and flowers
    const fr = WW * PARA.front + vw;
    let bush = "";
    for (let bx = 0; bx < fr; bx += 60 + rnd() * 140) {
      const s = 0.6 + rnd() * 0.7;
      bush += `<circle cx="${bx}" cy="${676}" r="${22 * s}" class="f-grassd"/><circle cx="${bx + 20 * s}" cy="${670}" r="${26 * s}" class="f-grassd"/><circle cx="${bx + 42 * s}" cy="${680}" r="${18 * s}" class="f-grassd"/>`;
      if (rnd() < 0.5) bush += `<circle cx="${bx + 8}" cy="${662}" r="4" class="f-flower"/><circle cx="${bx + 30}" cy="${672}" r="3.5" class="f-flower"/>`;
    }
    L.front.innerHTML = `<svg width="${fr}" height="${H}" style="left:0;top:0"><rect x="0" y="648" width="${fr}" height="72" class="f-grass"/>${bush}</svg>`;

    // clouds
    const cw = WW * PARA.clouds + vw;
    let cl = "";
    for (let cx = 120; cx < cw + 300; cx += 260 + rnd() * 260) {
      const cy = 80 + rnd() * 140, s = 0.6 + rnd() * 0.7;
      cl += `<svg class="cloud" width="${180 * s}" height="${70 * s}" viewBox="0 0 180 70" style="left:${cx}px;top:${cy}px;animation-duration:${60 + rnd() * 50}s"><path d="M20 60h140a20 20 0 0 0 0-40 30 30 0 0 0-52-14A34 34 0 0 0 44 22a20 20 0 0 0-24 38z"/></svg>`;
    }
    L.clouds.innerHTML = cl;
    spinners = [...document.querySelectorAll("[data-spin]")].map((g) => {
      const [cx, cy, sp] = g.dataset.spin.split(" ").map(Number);
      return { g, cx, cy, sp, a: rnd() * 120 };
    });
  };
  let spinners = [];

  // ---------- the walker ----------
  const walker = $("#walker");
  const RIG = {"W":1274,"H":1835,"pieces":{"backhair":{"w":362,"h":450,"m":[2.85,0,0,2.85,108.15,-40.3]},"legs":{"w":239,"h":331,"m":[2.45,0,0,2.45,337.45,1024.05]},"torso":{"w":149,"h":175,"m":[3.25,0,0,3.25,388.5,595.0]},"head":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"blink":{"w":247,"h":247,"m":[2.55,0,0,2.55,312.8,74.2]},"strandR":{"w":207,"h":398,"m":[2.42616,0.34097,-0.34097,2.42616,137.47,1.29]},"strandL":{"w":165,"h":390,"m":[2.42616,-0.34097,0.34097,2.42616,640.11,86.13]},"upperR":{"w":70,"h":113,"m":[2.42519,0.78799,-0.78799,2.42519,334.5,662.16]},"foreR":{"w":113,"h":129,"m":[2.16252,1.35129,-1.35129,2.16252,157.0,760.58]},"upperL":{"w":71,"h":113,"m":[2.42519,-0.78799,0.78799,2.42519,744.82,722.9]},"foreL":{"w":115,"h":130,"m":[2.16252,-1.35129,1.35129,2.16252,867.71,907.08]}},"joints":{"neck":[629,676],"shoulderR":[444,746],"shoulderL":[814,746],"elbowR":[324.33,916.25],"elbowL":[936.09,915.47]}};
  const P = {};
  if (!reduce) {
    const el = (t, cl) => { const n = document.createElement(t); if (cl) n.className = cl; return n; };
    const img = (name, clip) => {
      const p = RIG.pieces[name], i = el("img");
      i.src = "assets/mascot/parts/" + name + ".webp"; i.alt = ""; i.width = p.w; i.height = p.h; i.decoding = "async";
      i.style.transform = `matrix(${p.m.join(",")})`;
      if (clip) i.style.clipPath = clip;
      return i;
    };
    const joint = (name, ...kids) => { const g = el("div", "pp-j"); const [jx, jy] = RIG.joints[name]; g.style.transformOrigin = `${jx}px ${jy}px`; kids.forEach((kk) => g.appendChild(kk)); return g; };
    const frame = el("div", "pp-frame");
    frame.style.width = RIG.W + "px"; frame.style.height = RIG.H + "px";
    P.legA = el("div", "pp-j"); P.legA.appendChild(img("legs", "inset(0 50% 0 0)"));
    P.legB = el("div", "pp-j"); P.legB.appendChild(img("legs", "inset(0 0 0 50%)"));
    P.blink = img("blink"); P.blink.style.visibility = "hidden";
    P.head = joint("neck", img("head"), P.blink, img("strandR"), img("strandL"));
    P.back = joint("neck", img("backhair"));
    P.armR = joint("shoulderR", img("upperR"), joint("elbowR", img("foreR")));
    P.armL = joint("shoulderL", img("upperL"), joint("elbowL", img("foreL")));
    P.upper = el("div", "pp-j");
    P.upper.append(P.back, img("torso"), P.head, P.armR, P.armL);
    frame.append(P.legA, P.legB, P.upper);
    walker.appendChild(frame);
    P.frame = frame;
    const fit = () => { frame.style.transform = `scale(${walker.clientWidth / RIG.W})`; };
    new ResizeObserver(fit).observe(walker); fit();
    Promise.all([...frame.querySelectorAll("img")].map((i) => (i.decode ? i.decode() : Promise.resolve()).catch(() => {})))
      .then(() => walker.classList.add("is-ready"));
    const blink = () => { P.blink.style.visibility = "visible"; setTimeout(() => { P.blink.style.visibility = "hidden"; }, 130); setTimeout(blink, 2600 + Math.random() * 3200); };
    setTimeout(blink, 1800);
  }
  const ARM_REST = 34; // arms hang closer to the body than in the hero's open pose

  // ---------- state, camera and layout ----------
  let k = 1, viewW = 1200;
  let pos = START, target = START, cam = 0, vel = 0, hold = 0, phase = 0;
  const clampPos = (v) => Math.max(START - 200, Math.min(END + 60, v));

  const layout = () => {
    k = Math.max(0.55, Math.min(innerHeight / H, 1.25));
    // tall, narrow screens: fit about 600 units of street across, the sky fills the rest
    if (innerWidth / innerHeight < 0.9) k = Math.min(k, innerWidth / 600);
    viewW = innerWidth / k;
    intro.style.left = Math.max(START - viewW * 0.36 + 28, Math.min(140, START - 420)) + "px";
    intro.style.width = Math.min(560, viewW - 56) + "px";
    stage.style.transform = `scale(${k})`;
    stage.style.width = viewW + "px";
    stage.style.top = Math.max(0, innerHeight - H * k) + "px";
    L.street.style.width = WW + "px";
    scenery();
  };

  // ---------- card, map, menu ----------
  const card = $("#card"), cardKind = $("#card-kind"), cardTitle = $("#card-title"), cardQ = $("#card-q"), cardBody = $("#card-body"), cardLinks = $("#card-links");
  const map = $("#map"), list = $("#work-list"), workBtn = $("#work-btn");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  SPOTS.forEach((s) => {
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" aria-label="Walk to ${s.title}"><span class="tip">${s.sign}</span></button>`;
    li.firstChild.addEventListener("click", () => goTo(s));
    map.appendChild(li); s.dot = li.firstChild;
    if (s.id !== "contact") {
      const wi = document.createElement("li");
      wi.innerHTML = `<button type="button">${s.title}<span>${s.kind.split(",")[0]}</span></button>`;
      wi.firstChild.addEventListener("click", () => { closeMenu(); goTo(s); });
      list.appendChild(wi);
    }
  });
  const closeMenu = () => { list.hidden = true; workBtn.setAttribute("aria-expanded", "false"); };
  workBtn.addEventListener("click", () => { const open = list.hidden; list.hidden = !open; workBtn.setAttribute("aria-expanded", String(open)); if (open) list.querySelector("button").focus(); });
  addEventListener("click", (e) => { if (!e.target.closest(".w-menu")) closeMenu(); });
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => goTo(SPOTS.find((s) => s.id === b.dataset.go))));

  let near = null;
  const showCard = (s) => {
    if (s === near) return;
    near?.el.classList.remove("is-near"); near?.dot.removeAttribute("aria-current");
    near = s;
    if (!s) { card.hidden = true; history.replaceState(null, "", location.pathname); return; }
    s.el.classList.add("is-near"); s.dot.setAttribute("aria-current", "true");
    cardKind.textContent = s.kind; cardTitle.textContent = s.title; cardQ.textContent = s.q; cardBody.textContent = s.body;
    cardLinks.innerHTML = "";
    s.links.forEach(([label, href], i) => {
      const a = document.createElement("a");
      a.href = href; a.textContent = label;
      if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
      if (href.endsWith(".pdf")) a.setAttribute("download", "");
      if (i === 0 && fine) a.insertAdjacentHTML("beforeend", "<kbd>Enter</kbd>");
      cardLinks.appendChild(a);
    });
    card.hidden = false;
    history.replaceState(null, "", "#" + s.id);
  };

  const goTo = (s) => { if (!s) return; target = s.cx; if (reduce) pos = target; };

  // ---------- input ----------
  const keys = new Set();
  addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const k2 = e.key;
    if (k2 === "ArrowRight" || k2 === "d" || k2 === "D") { if (reduce) { stepSpot(1); } else keys.add(1); e.preventDefault(); }
    else if (k2 === "ArrowLeft" || k2 === "a" || k2 === "A") { if (reduce) { stepSpot(-1); } else keys.add(-1); e.preventDefault(); }
    else if (k2 === "Enter" && near && !e.target.closest("a, button")) { near.el.click(); }
    else if (k2 === "Escape") closeMenu();
  });
  addEventListener("keyup", (e) => {
    if (["ArrowRight", "d", "D"].includes(e.key)) keys.delete(1);
    if (["ArrowLeft", "a", "A"].includes(e.key)) keys.delete(-1);
  });
  addEventListener("blur", () => keys.clear());
  const stepSpot = (dir) => {
    const list2 = dir > 0 ? SPOTS.filter((s) => s.cx > pos + 5) : SPOTS.filter((s) => s.cx < pos - 5).reverse();
    goTo(list2[0] || (dir < 0 ? { cx: START } : null));
  };

  scene.addEventListener("wheel", (e) => {
    if (e.target.closest(".card, .w-list")) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (reduce) { if (Math.abs(d) > 20 && !wheelLock) { wheelLock = true; stepSpot(Math.sign(d)); setTimeout(() => { wheelLock = false; }, 450); } return; }
    target = clampPos(target + d / k * 0.9);
  }, { passive: false });
  let wheelLock = false;

  // drag the street (touch or mouse); a drag never counts as a click on a building
  let drag = null, dragged = false;
  scene.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".card, .w-bar, .map, .pad, .w-list")) return;
    drag = { x: e.clientX, t: target }; dragged = false;
  });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) dragged = true;
    if (dragged && !reduce) target = clampPos(drag.t - dx / k * 1.4);
  });
  addEventListener("pointerup", () => { drag = null; });
  addEventListener("pointercancel", () => { drag = null; });

  // a click on a building walks there first; at the door it opens
  SPOTS.forEach((s) => {
    s.el.addEventListener("click", (e) => {
      if (dragged) { e.preventDefault(); dragged = false; return; }
      if (Math.abs(pos - s.cx) > Math.max(110, s.w / 2)) { e.preventDefault(); goTo(s); }
    });
    s.el.addEventListener("focus", () => { if (!drag) goTo(s); });
  });

  document.querySelectorAll(".pad-btn").forEach((b) => {
    const dir = Number(b.dataset.dir);
    const on = (e) => { e.preventDefault(); if (reduce) stepSpot(dir); else hold = dir; };
    const off = () => { hold = 0; };
    b.addEventListener("pointerdown", on);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, off));
  });

  // day and night (the same setting as the site's light and dark theme)
  const sky = $("#sky-toggle"), root = document.documentElement;
  const skyLabel = () => sky.setAttribute("aria-label", root.classList.contains("dark") ? "Switch to day" : "Switch to night");
  skyLabel();
  sky.addEventListener("click", () => { root.classList.toggle("dark"); localStorage.setItem("theme", root.classList.contains("dark") ? "dark" : "light"); skyLabel(); });

  // ---------- loop ----------
  const cars = [...document.querySelectorAll("[data-path]")].map((g) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", g.dataset.path);
    return { g, p, len: 0, t: Math.random() };
  });
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const dir = hold || (keys.has(1) ? 1 : 0) - (keys.has(-1) ? 1 : 0);
    if (dir) { vel = dir * 430; target = pos = clampPos(pos + vel * dt); }
    else {
      const want = Math.max(-620, Math.min(620, (target - pos) * 3.2));
      vel += (want - vel) * Math.min(1, dt * 10);
      pos += vel * dt;
      if (Math.abs(target - pos) < 0.5 && Math.abs(vel) < 4) { pos = target; vel = 0; }
    }
    // camera keeps her a little left of centre, so you see what is coming
    const want = Math.max(0, Math.min(WW - viewW, pos - viewW * 0.36));
    cam += reduce ? want - cam : (want - cam) * Math.min(1, dt * 7);
    for (const key in L) L[key].style.transform = `translate3d(${-cam * PARA[key]}px,0,0)`;

    // walker
    const speed = Math.abs(vel);
    const lean = Math.max(-1, Math.min(1, vel / 430));
    walker.style.transform = `translate3d(${pos - 59}px, ${FEET - 170}px, 0) rotate(${lean * 2.5}deg)`;
    if (!reduce && P.frame) {
      const moving = Math.min(1, speed / 120);
      phase += dt * (speed > 4 ? 11 * (0.55 + 0.45 * Math.min(1, speed / 430)) : 0);
      const s = Math.sin(phase);
      const breathe = Math.sin(now / 650) * 6 * (1 - moving);
      P.legA.style.transform = `translateY(${-Math.max(0, s) * 64 * moving}px)`;
      P.legB.style.transform = `translateY(${-Math.max(0, -s) * 64 * moving}px)`;
      P.upper.style.transform = `translateY(${-Math.abs(s) * 16 * moving + breathe}px)`;
      P.armR.style.transform = `rotate(${-ARM_REST + s * 9 * moving}deg)`;
      P.armL.style.transform = `rotate(${ARM_REST + s * 9 * moving}deg)`;
      P.head.style.transform = P.back.style.transform = `rotate(${s * 1.6 * moving + lean * -1.5}deg)`;
    }

    // nearest building
    const n = SPOTS.find((s) => Math.abs(pos - s.cx) < Math.max(110, s.w / 2 - 10));
    showCard(n || null);

    if (!reduce) {
      spinners.forEach((sp) => { sp.a += sp.sp * dt * 120; sp.g.setAttribute("transform", `rotate(${sp.a.toFixed(1)} ${sp.cx} ${sp.cy})`); });
      cars.forEach((cr) => { if (!cr.len) cr.len = cr.p.getTotalLength(); cr.t = (cr.t + dt / 6) % 1; const pt = cr.p.getPointAtLength(cr.t * cr.len); cr.g.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); });
    }
    requestAnimationFrame(frame);
  };

  layout();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 120); });

  // deep link: world.html#p-pulseguard starts at that building
  const fromHash = SPOTS.find((s) => s.id === decodeURIComponent(location.hash.slice(1)));
  if (fromHash) { pos = target = fromHash.cx; }
  cam = Math.max(0, Math.min(WW - viewW, pos - viewW * 0.36));
  requestAnimationFrame(frame);
})();
