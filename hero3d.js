// Hero: a 3D graph of my work orbiting the portrait. Nodes are projects (dark) and
// research (blue); edges link related work. It turns slowly, tilts toward the mouse,
// fades nodes that pass behind the photo, and each label jumps to that project.

const host = document.getElementById("hero3d");

const NODES = [
  { label: "PulseGuard", href: "#p-pulseguard" },
  { label: "FactoryMind", href: "#p-factorymind" },
  { label: "RL in MetaDrive", href: "#x-rl", research: true },
  { label: "CarpentryWorkshopVR", href: "#p-vr" },
  { label: "GreenBin", href: "#p-greenbin" },
  { label: "ClaimSense", href: "#p-claimsense" },
  { label: "BiomedParse TTA", href: "#x-cv", research: true },
];
// related work: the pipeline, the digital twins, the ML work
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 5], [1, 5], [0, 2], [2, 6], [3, 0]];

if (host) {
  Promise.all([import("three")]).then(([THREE]) => build(THREE)).catch(() => host.remove());
}

function build(THREE) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.set(0, 0, 5);

  const graph = new THREE.Group();
  scene.add(graph);

  // node positions on a slightly uneven ring around the portrait
  const R = 0.98; // portrait edge sits at about 0.73
  const pos = NODES.map((_, i) => {
    const a = (i / NODES.length) * Math.PI * 2;
    const r = R + (i % 2 ? 0.04 : -0.02);
    return new THREE.Vector3(Math.cos(a) * r, (i % 3 - 1) * 0.08, Math.sin(a) * r);
  });

  const nodeGeo = new THREE.SphereGeometry(0.022, 20, 14);
  const ink = new THREE.Color(), blue = new THREE.Color(0x0ea5e9);
  const nodes = NODES.map((n, i) => {
    const mesh = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({ transparent: true }));
    mesh.position.copy(pos[i]);
    graph.add(mesh);
    return mesh;
  });
  // a soft halo ring around each research node
  const halos = NODES.map((n, i) => {
    if (!n.research) return null;
    const h = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.042, 32), new THREE.MeshBasicMaterial({ color: blue, transparent: true, side: THREE.DoubleSide }));
    h.position.copy(pos[i]);
    graph.add(h);
    return h;
  });

  const edgePos = new Float32Array(EDGES.length * 6);
  const edgeCol = new Float32Array(EDGES.length * 8);
  EDGES.forEach(([a, b], k) => {
    edgePos.set([pos[a].x, pos[a].y, pos[a].z, pos[b].x, pos[b].y, pos[b].z], k * 6);
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
  const colAttr = new THREE.BufferAttribute(edgeCol, 4);
  edgeGeo.setAttribute("color", colAttr);
  graph.add(new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));

  // labels
  const layer = host.querySelector(".hero3d-labels");
  const labels = NODES.map((n) => {
    const a = document.createElement("a");
    a.className = "node-label" + (n.research ? " is-research" : "");
    a.href = n.href;
    a.tabIndex = -1; // decorative shortcut; the same content is in the page
    a.textContent = n.label;
    layer.appendChild(a);
    return a;
  });

  // colours follow the light/dark theme
  const readInk = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--foreground").trim().split(/\s+/);
    ink.setStyle(`hsl(${v[0]}, ${v[1]}, ${v[2]})`);
    nodes.forEach((m, i) => m.material.color.copy(NODES[i].research ? blue : ink));
  };
  readInk();
  new MutationObserver(readInk).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const photo = host.parentElement.querySelector(".mascot") || host.parentElement.querySelector("img");
  let photoRX = 0, photoRY = 0, hostLeft = 0, labelW = [];
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w) return;
    // the figure hides nodes passing behind it (an ellipse around the mascot)
    photoRX = photo.clientWidth * 0.46; photoRY = photo.clientHeight * 0.5;
    // keep labels inside the page: the canvas is wider than the column
    hostLeft = host.getBoundingClientRect().left + scrollX;
    labelW = labels.map((el) => el.offsetWidth);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the ring's width when the box is taller than wide (mascot hero)
    camera.fov = w >= h ? 24 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(12)) * (h / w)));
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(() => { resize(); draw(); }).observe(host);
  resize();

  // pointer tilt with a spring-like ease, so it never snaps
  let tx = 0, ty = 0, cx = 0, cy = 0;
  if (finePointer && !reduce) {
    addEventListener("pointermove", (e) => {
      tx = (e.clientY / innerHeight - 0.5) * 0.5;
      ty = (e.clientX / innerWidth - 0.5) * 0.7;
    }, { passive: true });
  }

  const wp = new THREE.Vector3(), sp = new THREE.Vector3();
  const depth = (z) => 0.1 + 0.9 * THREE.MathUtils.smoothstep(z, -0.25, 0.2);
  let spin = 0.9, t = 0, grow = reduce ? 1 : 0, last = performance.now();

  function draw() {
    const w = host.clientWidth, h = host.clientHeight;
    graph.rotation.set(0.62 + cx, spin + cy, 0);
    graph.position.y = -0.16; // front arc runs below the face, back arc above the head
    graph.scale.setScalar(0.75 + 0.25 * grow);
    graph.updateMatrixWorld();
    const fade = [];
    nodes.forEach((m, i) => {
      m.position.y = pos[i].y + (reduce ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.02);
      m.getWorldPosition(wp);
      sp.copy(wp).project(camera);
      const dx = ((sp.x + 1) / 2) * w - w / 2, dy = ((1 - sp.y) / 2) * h - h / 2;
      // behind the photo: hidden, as if the portrait were solid
      const covered = wp.z < 0 && (dx / photoRX) ** 2 + (dy / photoRY) ** 2 < 1;
      const f = (covered ? 0 : depth(wp.z)) * grow;
      fade[i] = f;
      m.material.opacity = f;
      if (halos[i]) {
        halos[i].position.y = m.position.y;
        halos[i].lookAt(camera.position);
        halos[i].material.opacity = f * (0.5 + 0.3 * Math.sin(t * 2 + i));
      }
      const el = labels[i];
      const pageW = document.documentElement.clientWidth, half = (labelW[i] || 0) / 2 + 8;
      const lx = Math.min(Math.max(((sp.x + 1) / 2) * w, half - hostLeft), pageW - hostLeft - half);
      el.style.transform = `translate(${lx}px, ${((1 - sp.y) / 2) * h}px) translate(-50%, -150%)`;
      el.style.opacity = String(Math.max(0, (f - 0.35) / 0.65));
      el.classList.toggle("is-back", f < 0.6);
    });
    EDGES.forEach(([a, b], k) => {
      const o = k * 8;
      const col = NODES[a].research && NODES[b].research ? blue : ink;
      for (const [j, n] of [[0, a], [4, b]]) {
        edgeCol[o + j] = col.r; edgeCol[o + j + 1] = col.g; edgeCol[o + j + 2] = col.b;
        edgeCol[o + j + 3] = fade[n] * 0.35;
      }
    });
    colAttr.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;
    spin += dt * 0.12;
    grow = Math.min(1, grow + dt * 0.9);
    cx += (tx - cx) * Math.min(1, dt * 3);
    cy += (ty - cy) * Math.min(1, dt * 3);
    draw();
  }

  host.classList.add("is-on");
  if (reduce) { draw(); return; }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { last = performance.now(); renderer.setAnimationLoop(frame); }
    else renderer.setAnimationLoop(null);
  }).observe(host);
}
