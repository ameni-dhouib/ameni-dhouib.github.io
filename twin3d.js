// Generic 3D pump (not a real machine), driven by the same simulated stream as the 2D chart in main.js.
// Water particles move through the transparent pipes at a speed set by the flow rate,
// the coupling spins, the motor shakes with vibration, and the sensors turn red when R1 fires.
// Three.js loads only when the card comes near the viewport, and renders only while visible.

const host = document.getElementById("twin3d");

function start() {
  Promise.all([import("three"), import("three/addons/controls/OrbitControls.js")])
    .then(([THREE, { OrbitControls }]) => build(THREE, OrbitControls))
    .catch(() => host.classList.add("is-off")); // no WebGL or blocked: the 2D chart stays
}

if (host) {
  const near = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { near.disconnect(); start(); }
  }, { rootMargin: "400px 0px" });
  near.observe(host);
}

function build(THREE, OrbitControls) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.classList.add("is-off");
    return;
  }
  const mobile = matchMedia("(max-width: 640px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 50);
  camera.position.set(3.4, 2.5, 4.3);

  scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x334155, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x93c5fd, 0.8);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // materials
  const mat = (color, rough = 0.55, metal = 0.35) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const M = {
    base: mat(0x334155, 0.8, 0.2),
    motor: mat(0x64748b),
    dark: mat(0x1e293b, 0.6, 0.4),
    volute: mat(0x94a3b8, 0.45, 0.5),
    steel: mat(0xcbd5e1, 0.3, 0.8),
    glass: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false }),
    water: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6, roughness: 0.3 }),
    sensor: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2 }),
  };
  const ALARM = new THREE.Color(0xef4444), CALM = new THREE.Color(0x38bdf8), WATER = new THREE.Color(0x0ea5e9);

  const root = new THREE.Group();
  scene.add(root);
  const cylX = (r, len, m, seg = 32) => {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
    g.rotation.z = Math.PI / 2;
    return g;
  };
  const at = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };

  // base frame
  root.add(at(new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 1.25), M.base), -0.15, 0.06));

  // shaking part: motor + pump on the base
  const machine = new THREE.Group();
  root.add(machine);

  // motor with cooling fins, end caps, feet and terminal box
  machine.add(at(cylX(0.45, 1.3, M.motor), -0.85, 0.65));
  for (let i = 0; i < 7; i++) {
    const fin = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.022, 8, 40), M.motor);
    fin.rotation.y = Math.PI / 2;
    machine.add(at(fin, -1.38 + i * 0.17, 0.65));
  }
  machine.add(at(cylX(0.38, 0.12, M.dark), -1.56, 0.65));
  machine.add(at(cylX(0.32, 0.1, M.dark), -0.15, 0.65));
  for (const z of [-0.32, 0.32]) machine.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 0.16), M.dark), -0.85, 0.22, z));
  machine.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.3), M.dark), -0.85, 1.18));

  // shaft and coupling (the notch makes the rotation visible)
  machine.add(at(cylX(0.06, 0.55, M.steel, 16), 0.15, 0.65));
  const coupling = new THREE.Group();
  coupling.add(cylX(0.17, 0.2, M.steel));
  coupling.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), M.dark), 0, 0.17));
  machine.add(at(coupling, 0.12, 0.65));

  // pump volute, support and flanges
  machine.add(at(cylX(0.56, 0.44, M.volute, 48), 0.62, 0.65));
  machine.add(at(cylX(0.6, 0.06, M.steel, 48), 0.4, 0.65));
  machine.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.6), M.dark), 0.62, 0.17));

  // pipes: inlet along +X into the eye, outlet up and away; transparent so the flow shows
  const inlet = new THREE.LineCurve3(new THREE.Vector3(2.35, 0.65, 0), new THREE.Vector3(0.86, 0.65, 0));
  const outlet = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 1.15, 0), new THREE.Vector3(0.62, 1.55, 0),
    new THREE.Vector3(0.82, 1.86, 0), new THREE.Vector3(1.25, 1.92, 0), new THREE.Vector3(2.35, 1.92, 0),
  ], false, "catmullrom", 0.2);
  for (const c of [inlet, outlet]) root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 64, 0.12, 16), M.glass));
  root.add(at(cylX(0.17, 0.08, M.steel), 0.88, 0.65));
  const flangeUp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 32), M.steel);
  root.add(at(flangeUp, 0.62, 1.17));
  for (const x of [1.7]) {
    root.add(at(cylX(0.17, 0.08, M.steel), x, 0.65));
    root.add(at(cylX(0.17, 0.08, M.steel), x, 1.92));
  }

  // water particles
  const drop = new THREE.SphereGeometry(0.045, 10, 8);
  const streams = [
    { curve: inlet, n: 22, mesh: null, u: [] },
    { curve: outlet, n: 34, mesh: null, u: [] },
  ];
  for (const s of streams) {
    s.len = s.curve.getLength();
    s.mesh = new THREE.InstancedMesh(drop, M.water, s.n);
    for (let i = 0; i < s.n; i++) s.u.push(i / s.n);
    root.add(s.mesh);
  }
  const tmp = new THREE.Object3D(), p = new THREE.Vector3();
  const placeDrops = () => {
    for (const s of streams) {
      for (let i = 0; i < s.n; i++) {
        let u = s.u[i];
        if (!Number.isFinite(u)) u = s.u[i] = i / s.n; // recover from a bad frame instead of crashing
        s.curve.getPointAt(Math.min(Math.max(u, 0), 0.9999), p);
        tmp.position.copy(p);
        tmp.updateMatrix();
        s.mesh.setMatrixAt(i, tmp.matrix);
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    }
  };

  // 8 sensors; the flow sensor on the outlet is the one rule R1 reads
  const sensorGeo = new THREE.SphereGeometry(0.05, 16, 12);
  const sensors = [];
  const addSensor = (x, y, z, isFlow = false) => {
    const m = new THREE.Mesh(sensorGeo, isFlow ? M.sensor.clone() : M.sensor);
    root.add(at(m, x, y, z));
    sensors.push({ m, isFlow });
  };
  addSensor(-1.1, 1.1, 0.12);            // vibration 1
  addSensor(-0.45, 1.1, 0.12);           // vibration 2
  addSensor(-0.85, 1.3, 0);              // current
  addSensor(-0.7, 1.3, 0);               // voltage
  addSensor(0.62, 1.2, 0.5);             // pressure
  addSensor(0.62, 0.65, 0.58);           // fluid temperature
  addSensor(-0.15, 0.65, 0.34);          // motor temperature
  addSensor(1.45, 2.06, 0, true);        // flow (FT-101)
  const flowSensor = sensors.find((s) => s.isFlow).m;

  // soft contact shadow
  const sc = document.createElement("canvas");
  sc.width = sc.height = 128;
  const g = sc.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(15,23,42,0.45)");
  grad.addColorStop(1, "rgba(15,23,42,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  root.add(at(shadow, 0.2, 0.001));

  root.position.x = -0.35;

  // camera control: drag to orbit, no zoom or pan so the page keeps scrolling normally
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.85, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = !reduce;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.45;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.5;
  controls.addEventListener("start", () => { controls.autoRotate = false; host.classList.add("touched"); });
  controls.update();
  // touch: vertical swipes keep scrolling the page, horizontal swipes rotate the pump
  renderer.domElement.style.touchAction = "pan-y";

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  new ResizeObserver(resize).observe(host);

  // animation state, eased toward the live sample so nothing jumps
  let speed = 1, shake = 0, alarmMix = 0, spin = 0, scrollTurn = 0, last = performance.now();
  const timer = { t: 0 };

  function frame(now) {
    // never negative: after the view comes back on screen the first frame's timestamp
    // can be a little earlier than `last`, which would push drops off the pipe curve
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const s = window.__twin || { flow: 32, vib: 0.5, alarm: false };
    const live = window.__twinRunning !== false;
    const targetSpeed = live ? THREE.MathUtils.clamp((s.flow - 28.4) / 3.6, 0.08, 1.15) : 0;
    speed += (targetSpeed - speed) * Math.min(1, dt * 4);
    if (!Number.isFinite(speed)) speed = 0;
    shake += ((live ? Math.max(0, s.vib - 0.56) : 0) - shake) * Math.min(1, dt * 6);
    alarmMix += ((s.alarm ? 1 : 0) - alarmMix) * Math.min(1, dt * 5);
    timer.t += dt;

    for (const st of streams) {
      const du = (speed * 1.1 * dt) / st.len;
      if (!Number.isFinite(du)) continue;   // a bad sample must never push drops off the curve
      for (let i = 0; i < st.n; i++) { const u = (st.u[i] + du) % 1; st.u[i] = u < 0 ? u + 1 : u; }
    }
    placeDrops();
    spin += speed * dt * 14;
    coupling.rotation.x = spin;
    machine.position.y = Math.sin(timer.t * 70) * shake * 0.05;
    machine.position.z = Math.cos(timer.t * 53) * shake * 0.03;

    M.water.color.copy(WATER).lerp(ALARM, alarmMix * 0.85);
    M.water.emissive.copy(WATER).lerp(ALARM, alarmMix * 0.85);
    const pulse = 1 + alarmMix * (0.6 + 0.6 * Math.sin(timer.t * 9));
    flowSensor.material.color.copy(CALM).lerp(ALARM, alarmMix);
    flowSensor.material.emissive.copy(CALM).lerp(ALARM, alarmMix);
    flowSensor.scale.setScalar(pulse);

    // scroll-linked turn of the model (main.js sets __twinScroll from ScrollTrigger)
    const turn = ((window.__twinScroll ?? 0.5) - 0.5) * 1.1;
    scrollTurn += (turn - scrollTurn) * Math.min(1, dt * 4);
    root.rotation.y = scrollTurn;

    controls.update();
    renderer.render(scene, camera);
  }

  placeDrops();
  resize();
  host.classList.add("is-on");

  if (reduce) {
    // still image; dragging re-renders
    controls.addEventListener("change", () => renderer.render(scene, camera));
    return;
  }
  // render only while visible
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { last = performance.now(); renderer.setAnimationLoop(frame); }
    else renderer.setAnimationLoop(null);
  }).observe(host);
}
