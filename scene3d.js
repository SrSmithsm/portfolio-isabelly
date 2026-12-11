// Volumetria simplificada do conjunto Bera Madeira.
// Tudo é geometria simples gerada no código (sem arquivo de modelo), para o site continuar leve.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const C = {
  ochre: 0x7C5337, cyan: 0x6E9BA0, mint: 0xBEE1D8, astra: 0xFAE9B7, pearl: 0xF9EDDC,
  wall: 0xF6F0E6, column: 0xE2D7C6, glass: 0x4E6C72, grass: 0x9DBB8E, grassDark: 0x7FA374,
  paving: 0xEDE5D6, asphalt: 0x8E8A85, sand: 0xE6D8BF, wood: 0x9A6A45,
};

const INFO = {
  'Bloco Tucunaré': 'Térreo e 3 pavimentos. Apartamentos de 2 e 3 quartos com sacada, e lojas no térreo voltadas para a área comum.',
  'Bloco Açaí': 'Térreo e 3 pavimentos. Unidades acessíveis no térreo, apartamentos de 2 e 3 quartos e circulação aberta.',
  'Bloco Cupuaçu': 'Térreo e 3 pavimentos, ao lado do salão comunitário e da academia ao ar livre.',
  'Salão comunitário': 'Espaço de convivência com pergolado, bancos e deck acessível por rampa.',
  'Campo': 'Campo de futebol cercado pela área de caminhada do conjunto.',
};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...extra });

export function initScene(stage) {
  const poster = document.getElementById('poster');
  const labelsEl = document.getElementById('labels');
  const info = document.getElementById('info');

  // ---------- renderer / cena ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // cena estática: a sombra é calculada uma vez só
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 600);
  camera.position.set(95, 70, 95);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .07;
  controls.minDistance = 30;
  controls.maxDistance = 220;
  controls.maxPolarAngle = 1.47;
  controls.autoRotate = true;
  controls.autoRotateSpeed = .5;
  controls.target.set(0, 4, 0);

  scene.add(new THREE.HemisphereLight(0xFDF6E8, 0x8AA48A, 1.1));
  const sun = new THREE.DirectionalLight(0xFFF0D6, 2.4);
  sun.position.set(60, 90, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 250 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  // ---------- terreno ----------
  const flat = (w, d, color, x = 0, z = 0, y = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
    scene.add(m); return m;
  };
  flat(240, 200, C.sand, 0, 0, -0.05);
  flat(112, 78, C.grass, 0, 2, 0);
  flat(240, 10, 0x6f6b66, 0, -46, 0.01);           // avenida
  flat(112, 4, C.paving, 0, -39, 0.02);            // calçada
  flat(104, 9, C.asphalt, 0, -32, 0.02);           // estacionamento
  flat(8, 70, C.paving, -3, 4, 0.03);              // eixo central de pedestres
  flat(104, 4, C.paving, 0, 37, 0.03);             // área de caminhada
  flat(4, 70, C.paving, 52, 4, 0.03);

  // praça central
  const ring = new THREE.Mesh(new THREE.CircleGeometry(8, 40), mat(C.paving));
  ring.rotation.x = -Math.PI / 2; ring.position.set(-3, 0.04, -4); ring.receiveShadow = true; scene.add(ring);
  const garden = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, .35, 40), mat(C.grassDark));
  garden.position.set(-3, .18, -4); garden.receiveShadow = true; scene.add(garden);

  // campo
  const field = flat(26, 16, 0x7DAE73, -31, 20, 0.04);
  const fl = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(24, 14)),
    new THREE.LineBasicMaterial({ color: 0xffffff }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(-31, .06, 20); scene.add(fl);
  const mid = new THREE.Mesh(new THREE.PlaneGeometry(.15, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  mid.rotation.x = -Math.PI / 2; mid.position.set(-31, .06, 20); scene.add(mid);

  // carros no estacionamento
  const carGeo = new THREE.BoxGeometry(2, 1.3, 4.2);
  const carColors = [C.cyan, C.pearl, C.ochre, C.mint, 0x5b5b5b, C.astra];
  const cars = new THREE.InstancedMesh(carGeo, mat(0xffffff, { roughness: .5 }), 30);
  let ci = 0; const m4 = new THREE.Matrix4(); const col = new THREE.Color();
  for (let x = -48; x <= 48 && ci < 30; x += 3.2) {
    if (Math.abs(x + 3) < 5 || Math.sin(x * 7.1) > .55) continue; // acesso e vagas livres
    m4.makeTranslation(x, .7, -32.5);
    cars.setMatrixAt(ci, m4); cars.setColorAt(ci, col.set(carColors[ci % carColors.length])); ci++;
  }
  cars.count = ci; cars.castShadow = true; scene.add(cars);

  // ---------- blocos ----------
  const blocks = [];
  const H = 2.75, FLOORS = 4;

  // ---------- seleção: casca colorida em volta do objeto (sem pós-processamento) ----------
  const selMat = new THREE.MeshBasicMaterial({ color: C.ochre, side: THREE.BackSide });
  const hovMat = new THREE.MeshBasicMaterial({ color: 0x3A666B, side: THREE.BackSide });
  const GREY = new THREE.Color(0xB9B2A8);
  const entries = new Map();   // nome -> { group, shells, mats, targetY, label }
  const pickTargets = [];      // malhas que respondem ao clique
  const noRay = () => {};

  function addShells(group, thickness = .35) {
    const shells = [];
    group.children.slice().forEach(m => {
      if (!m.isMesh || m.isInstancedMesh) return;
      const g = m.geometry; g.computeBoundingBox();
      const s = g.boundingBox.getSize(new THREE.Vector3());
      if (Math.max(s.x, s.y, s.z) < 1.5) return; // peças pequenas não precisam de casca
      const shell = new THREE.Mesh(g, selMat);
      shell.position.copy(m.position); shell.rotation.copy(m.rotation);
      shell.scale.set(1 + 2 * thickness / Math.max(s.x, .2), 1 + 2 * thickness / Math.max(s.y, .2), 1 + 2 * thickness / Math.max(s.z, .2));
      shell.visible = false; shell.raycast = noRay; shell.renderOrder = -1;
      group.add(shell); shells.push(shell);
    });
    return shells;
  }

  function register(name, group, single = null) {
    const root = group || single;
    const mats = new Map();
    root.traverse(o => {
      if (!o.isMesh || o.raycast === noRay) return;
      o.userData.pick = name; pickTargets.push(o);
      if (o.material && o.material.color && !mats.has(o.material)) mats.set(o.material, o.material.color.clone());
    });
    entries.set(name, { group, shells: group ? addShells(group) : [], mats, targetY: 0, label: null, single });
  }

  function makeBlock(name, roofColor, x, z, len = 38, dep = 11) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.name = name;
    const wall = mat(C.wall); const slabM = mat(0xEFE7DA);
    const bodyD = dep - 2.6, bodyZ = -1.3;

    const body = new THREE.Mesh(new THREE.BoxGeometry(len, FLOORS * H, bodyD), wall);
    body.position.set(0, FLOORS * H / 2, bodyZ); g.add(body);

    // lajes com a circulação/sacada em balanço na frente
    const slabG = new THREE.BoxGeometry(len + .6, .24, dep);
    for (let i = 1; i <= FLOORS; i++) {
      const s = new THREE.Mesh(slabG, slabM); s.position.set(0, i * H, 0); g.add(s);
    }
    // guarda-corpos (frente e fundos)
    const railM = new THREE.MeshStandardMaterial({ color: C.cyan, transparent: true, opacity: .6, roughness: .4 });
    const railG = new THREE.BoxGeometry(len, 1, .06);
    for (let i = 1; i < FLOORS; i++) {
      const r = new THREE.Mesh(railG, railM); r.position.set(0, i * H + .62, dep / 2 - .05); g.add(r);
    }
    // pilares na borda da circulação
    const nBays = Math.floor(len / 3.2);
    const colG = new THREE.BoxGeometry(.32, FLOORS * H, .32);
    const cols = new THREE.InstancedMesh(colG, mat(C.column), nBays + 1);
    for (let b = 0; b <= nBays; b++) {
      m4.makeTranslation(-len / 2 + b * (len / nBays), FLOORS * H / 2, dep / 2 - .3); cols.setMatrixAt(b, m4);
    }
    g.add(cols);
    // janelas nas duas fachadas
    const winG = new THREE.BoxGeometry(1.4, 1.25, .1);
    const wins = new THREE.InstancedMesh(winG, mat(C.glass, { roughness: .25, metalness: .2 }), nBays * FLOORS * 2);
    let wi = 0;
    for (let f = 0; f < FLOORS; f++) for (let b = 0; b < nBays; b++) for (const side of [1, -1]) {
      const wx = -len / 2 + (b + .5) * (len / nBays);
      m4.makeTranslation(wx, f * H + 1.5, bodyZ + side * (bodyD / 2 + .03)); wins.setMatrixAt(wi++, m4);
    }
    g.add(wins);
    // caixas de escada nas pontas
    const stairM = mat(0xE9E0D1);
    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(3.6, FLOORS * H + 1.4, 4.6), stairM);
      st.position.set(sx * (len / 2 + 1.8), (FLOORS * H + 1.4) / 2, 1.6); g.add(st);
      const stripes = new THREE.Mesh(new THREE.BoxGeometry(3.7, .12, 4.7), mat(C.column));
      for (let f = 1; f <= FLOORS; f++) { const s2 = stripes.clone(); s2.position.set(sx * (len / 2 + 1.8), f * H, 1.6); g.add(s2); }
    }
    // cobertura: aba + telhado em duas águas, como nas fachadas
    const roofM = mat(roofColor, { roughness: .6, metalness: .25 });
    const eave = new THREE.Mesh(new THREE.BoxGeometry(len + 2, .4, dep + 1.4), roofM);
    eave.position.set(0, FLOORS * H + .55, 0); g.add(eave);
    const tri = new THREE.Shape();
    const w = (dep + 1.6) / 2;
    tri.moveTo(-w, 0); tri.lineTo(w, 0); tri.lineTo(0, 1.7); tri.closePath();
    const roofG = new THREE.ExtrudeGeometry(tri, { depth: len + 2.4, bevelEnabled: false });
    roofG.translate(0, 0, -(len + 2.4) / 2); roofG.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofG, roofM); roof.position.set(0, FLOORS * H + 1.25, 0); g.add(roof);

    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.pick = name; } });
    g.userData = { name, top: FLOORS * H + 3.2 };
    scene.add(g); blocks.push(g); register(name, g);
    return g;
  }

  makeBlock('Bloco Tucunaré', C.cyan, -27, -16);
  makeBlock('Bloco Açaí', 0xB8744F, 24, -16);
  makeBlock('Bloco Cupuaçu', 0x8FB5AE, 24, 17).rotation.y = Math.PI;

  // ---------- apoio: guarita de vidro, salão comunitário, lavanderia ----------
  const pav = new THREE.Group(); pav.position.set(-3, 0, 9);
  const pavGlass = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 4.6), mat(0x9FC3C4, { transparent: true, opacity: .55, roughness: .15 }));
  pavGlass.position.y = 1.5; pav.add(pavGlass);
  const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(7, .5, 5.6), mat(C.wall)); pavRoof.position.y = 3.25; pav.add(pavRoof);
  scene.add(pav);

  const salao = new THREE.Group(); salao.position.set(-8, 0, 28);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(14, 3.4, 8), mat(C.wall)); sb.position.y = 2.1; salao.add(sb);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, .4, 12), mat(C.wood)); deck.position.set(0, .2, 1.5); salao.add(deck);
  const sTri = new THREE.Shape(); sTri.moveTo(-5, 0); sTri.lineTo(5, 0); sTri.lineTo(0, 2.2); sTri.closePath();
  const sRoof = new THREE.Mesh(new THREE.ExtrudeGeometry(sTri, { depth: 15, bevelEnabled: false }).translate(0, 0, -7.5).rotateY(Math.PI / 2), mat(0xD9D3CA));
  sRoof.position.y = 3.8; salao.add(sRoof);
  // pergolado de madeira na frente
  const slat = new THREE.BoxGeometry(.18, .25, 4);
  const slats = new THREE.InstancedMesh(slat, mat(C.wood), 26);
  for (let i = 0; i < 26; i++) { m4.makeTranslation(-7.2 + i * .58, 3, -6.2); slats.setMatrixAt(i, m4); }
  salao.add(slats);
  for (const px of [-7, 7]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.25, 3, .25), mat(C.wood)); p.position.set(px, 1.5, -8); salao.add(p); }
  salao.rotation.y = Math.PI;
  salao.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(salao);
  register('Salão comunitário', salao);
  register('Campo', null, field);

  const lav = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 6), mat(C.wall));
  lav.position.set(-3, 1.6, -22); lav.castShadow = true; scene.add(lav);

  // playground e academia (cores de destaque)
  const toyG = new THREE.BoxGeometry(1.2, 2, 1.2);
  [[8, 2, C.ochre], [10, 4, C.cyan], [7, 5, C.astra], [37, 2, 0xC0473C], [40, 3, 0x3E63A8], [43, 2, 0xC0473C]]
    .forEach(([x, z, c]) => { const t = new THREE.Mesh(toyG, mat(c)); t.position.set(x, 1, z); t.castShadow = true; scene.add(t); });

  // ---------- árvores (instanciadas: 2 draw calls para todas) ----------
  const treeSpots = [];
  for (let x = -52; x <= 52; x += 7) treeSpots.push([x, 34.5], [x + 3, -27.2]);
  for (let z = -22; z <= 30; z += 7) treeSpots.push([-53, z], [53.5, z + 2]);
  treeSpots.push([-12, -4], [6, -4], [-3, -14], [-14, 8], [8, 9], [-45, 6], [-17, 6], [-17, 32], [8, 33], [38, -2]);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .3, 2.6, 6), mat(0x6E5038), treeSpots.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(0xffffff, { flatShading: true }), treeSpots.length);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const greens = [0x6F9A63, 0x86AE76, 0x5E8A58, 0x9CBF84];
  treeSpots.forEach(([x, z], i) => {
    const s = 1.6 + ((i * 37) % 10) / 10 * 1.3;
    trunks.setMatrixAt(i, m4.makeTranslation(x, 1.3, z));
    q.setFromEuler(new THREE.Euler(0, i, 0));
    crowns.setMatrixAt(i, m4.compose(pos.set(x, 2.4 + s * .8, z), q, sc.set(s, s * 1.1, s)));
    crowns.setColorAt(i, col.set(greens[i % greens.length]));
  });
  trunks.castShadow = crowns.castShadow = true;
  scene.add(trunks, crowns);

  renderer.shadowMap.needsUpdate = true;

  // ---------- rótulos ----------
  const labels = blocks.map(b => {
    const el = document.createElement('button');
    el.className = 'label'; el.textContent = b.name.replace('Bloco ', '');
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', () => select(selected === b.name ? null : b.name));
    el.addEventListener('mouseenter', () => setHover(b.name));
    el.addEventListener('mouseleave', () => setHover(null));
    labelsEl.append(el);
    entries.get(b.name).label = el;
    return { el, group: b, anchor: new THREE.Vector3() };
  });
  const tmp = new THREE.Vector3();
  function placeLabels() {
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const l of labels) {
      l.anchor.set(l.group.position.x, l.group.position.y + l.group.userData.top, l.group.position.z);
      tmp.copy(l.anchor).project(camera);
      l.el.style.display = tmp.z < 1 ? '' : 'none';
      l.el.style.left = ((tmp.x + 1) / 2 * w) + 'px';
      l.el.style.top = ((1 - tmp.y) / 2 * h - 14) + 'px';
    }
  }

  // ---------- estados: hover (leve) e selecionado (forte) ----------
  let selected = null, hovered = null;
  const hint = document.getElementById('hint');
  function applyState() {
    for (const [name, e] of entries) {
      const isSel = name === selected, isHov = name === hovered && !isSel;
      e.shells.forEach(s => { s.visible = isSel || isHov; s.material = isSel ? selMat : hovMat; });
      e.targetY = isSel && e.group ? 1.4 : 0;
      const dim = selected && !isSel;
      for (const [m, base] of e.mats) m.color.copy(base).lerp(GREY, dim ? .55 : 0);
      if (e.single && isSel) e.single.material.color.copy(e.mats.get(e.single.material)).offsetHSL(0, .05, .08);
      if (e.label) {
        e.label.classList.toggle('selected', isSel);
        e.label.classList.toggle('hover', isHov);
        e.label.classList.toggle('dim', !!dim);
        e.label.setAttribute('aria-pressed', String(isSel));
      }
    }
    renderer.shadowMap.needsUpdate = true;
  }
  function setHover(name) {
    if (name === hovered) return;
    hovered = name;
    renderer.domElement.classList.toggle('hovering', !!name);
    applyState();
  }
  function select(name) {
    selected = name;
    if (name) {
      info.querySelector('h4').textContent = name;
      info.querySelector('p').textContent = INFO[name] || '';
      info.hidden = false;
      hint.classList.add('hide');
      controls.autoRotate = false; spinBtn.textContent = 'Girar';
      // centraliza a câmera no objeto escolhido, mantendo o ângulo atual
      const e = entries.get(name), obj = e.group || e.single;
      const to = new THREE.Vector3(obj.position.x, 4, obj.position.z);
      const delta = to.clone().sub(controls.target);
      tween = { t: 0, fromP: camera.position.clone(), toP: camera.position.clone().add(delta),
                fromT: controls.target.clone(), toT: to };
    } else info.hidden = true;
    applyState();
  }
  info.querySelector('.close').addEventListener('click', () => select(null));

  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickTargets, false)[0];
    return hit ? hit.object.userData.pick : null;
  }
  let downAt = null, moveQueued = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const name = pick(e);
    select(name && name === selected ? null : name); // clicar no vazio ou no mesmo objeto desmarca
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    if (!moveQueued) requestAnimationFrame(() => { setHover(pick(moveQueued)); moveQueued = null; });
    moveQueued = e;
  });
  renderer.domElement.addEventListener('pointerleave', () => setHover(null));

  // ---------- vistas e giro ----------
  const VIEWS = {
    perspectiva: { pos: [95, 70, 95], target: [0, 4, 0] },
    topo: { pos: [0.01, 175, 0.01], target: [0, 0, 0] },
    rua: { pos: [-22, 5, -58], target: [4, 7, -10] },
  };
  let tween = null;
  document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b === btn));
    const v = VIEWS[btn.dataset.view];
    tween = { t: 0, fromP: camera.position.clone(), toP: new THREE.Vector3(...v.pos),
              fromT: controls.target.clone(), toT: new THREE.Vector3(...v.target) };
  }));
  const spinBtn = document.getElementById('spin');
  spinBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    spinBtn.textContent = controls.autoRotate ? 'Pausar giro' : 'Girar';
  });
  controls.addEventListener('start', () => { tween = null; });

  // ---------- loop: só desenha quando a seção está na tela ----------
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 52 : 35; // tela estreita: lente mais aberta para caber o conjunto
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), .05);
    if (tween) {
      tween.t = Math.min(tween.t + dt / 1.3, 1);
      const k = 1 - Math.pow(1 - tween.t, 3);
      camera.position.lerpVectors(tween.fromP, tween.toP, k);
      controls.target.lerpVectors(tween.fromT, tween.toT, k);
      if (tween.t === 1) tween = null;
    }
    for (const e of entries.values()) {
      if (!e.group) continue;
      const dy = e.targetY - e.group.position.y;
      if (Math.abs(dy) > .001) { e.group.position.y += dy * Math.min(1, dt * 8); renderer.shadowMap.needsUpdate = true; }
    }
    controls.update(dt);
    renderer.render(scene, camera);
    placeLabels();
  }
  let visible = false;
  const run = () => renderer.setAnimationLoop(visible && !document.hidden ? frame : null);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; clock.getDelta(); run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);

  frame();
  poster.classList.add('hide');
}
