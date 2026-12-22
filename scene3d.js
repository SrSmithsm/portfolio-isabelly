// Maquete simplificada do conjunto Bera Madeira, medida sobre a prancha de implantação.
// Tudo é geometria gerada no código (sem arquivo de modelo), para o site continuar leve.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Prancha -> maquete: 1 px da prancha = 0,117 unidade (cerca de 1 m); origem no meio do conjunto.
const K = .117, OX = 520, OZ = 430, PLAN_W = 1101, PLAN_H = 840;
const px = x => (x - OX) * K, pz = y => (y - OZ) * K;
const PLAN_CX = px(PLAN_W / 2), PLAN_CZ = pz(PLAN_H / 2);

const C = {
  ochre: 0x7C5337, cyan: 0x6E9BA0, mint: 0xBEE1D8, astra: 0xFAE9B7, pearl: 0xF9EDDC,
  wall: 0xF8F4EC, slab: 0xE9E3D8, metal: 0x55585A, frame: 0x3E4648, rail: 0x8FC0BC,
  grass: 0xA3C188, hedge: 0x6F9A63, paving: 0xE9DECB, asphalt: 0xB3B1AC, street: 0x9C9B98, sand: 0xE4D6BC, wood: 0x9A6A45,
};

const INFO = {
  'Bloco Tucunaré': 'Térreo e 3 pavimentos. Apartamentos de 2 e 3 quartos com sacada, e lojas no térreo voltadas para a área comum.',
  'Bloco Açaí': 'Térreo e 3 pavimentos. Unidades acessíveis no térreo, apartamentos de 2 e 3 quartos e circulação aberta.',
  'Bloco Cupuaçu': 'Térreo e 3 pavimentos, ao lado do salão comunitário e da academia ao ar livre.',
  'Salão comunitário': 'Espaço de convivência com pergolado, bancos e deck acessível por rampa.',
  'Campo': 'Campo de futebol cercado pela área de caminhada do conjunto.',
};

// Sorteio com semente: a maquete sai igual em toda visita
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}
const woodTex = () => canvasTex(512, 128, (g, w, h) => {
  const r = rng(11); g.fillStyle = '#A87650'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    const y = r() * h, a = 1 + r() * 4, f = .004 + r() * .012, p = r() * 6;
    g.strokeStyle = r() < .55 ? 'rgba(84,50,30,.4)' : 'rgba(220,178,136,.35)'; g.lineWidth = .6 + r() * 2;
    g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f + p) * a); g.stroke();
  }
}, 3, .5);
const speckle = (base, dots, n, rx, ry) => canvasTex(256, 256, (g, w, h) => {
  const r = rng(5); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[(r() * dots.length) | 0]; g.beginPath(); g.arc(r() * w, r() * h, .6 + r() * 2.4, 0, 7); g.fill(); }
}, rx, ry);
const ribTex = () => canvasTex(64, 8, (g, w, h) => {   // nervuras da telha metálica (multiplica a cor)
  const k = g.createLinearGradient(0, 0, w, 0);
  k.addColorStop(0, '#fff'); k.addColorStop(.6, '#f1f1f1'); k.addColorStop(.78, '#a9a9a9'); k.addColorStop(.9, '#fff'); k.addColorStop(1, '#fff');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
});

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...extra });

export function initScene(stage) {
  const labelsEl = document.getElementById('labels');
  const info = document.getElementById('info');

  // ---------- renderer / cena ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // cena parada: a sombra só é refeita quando algo se move
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Maquete 3D do conjunto Bera Madeira. Use os botões de vista e os nomes dos blocos.');
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 4, 1400);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: .07, minDistance: 30, maxDistance: 720, maxPolarAngle: 1.49, autoRotate: true, autoRotateSpeed: .45 });

  scene.add(new THREE.HemisphereLight(0xEAF4FA, 0xD2C3A6, 1.65));
  const sun = new THREE.DirectionalLight(0xFFE7C2, 2.5);
  sun.position.set(-70, 96, 62); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -92, right: 92, top: 78, bottom: -78, near: 20, far: 260 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  scene.add(sun);

  const add = (geo, m, x, y, z, parent = scene, cast = true) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---------- base da maquete e terreno ----------
  const side = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .6 });
  const BW = 132, BD = 104, BX = 3, BZ = -1;
  const top = mat(0xffffff, { map: speckle('#E6D9C1', ['#DACBAE', '#EFE4CF', '#D3C3A4'], 900, 8, 6) });
  add(box(BW, 4, BD), [side, side, top, side, side, side], BX, -2.06, BZ, scene, false);
  add(box(BW + 3, 1.4, BD + 3), side, BX, -4.6, BZ, scene, false);

  let layer = 0;
  const poly = (pts, m) => {          // recorte plano com os pontos em pixels da prancha
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(px(x), -pz(y))));
    const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), m);
    o.rotation.x = -Math.PI / 2; o.position.y = (++layer) * .022; o.receiveShadow = true; scene.add(o); return o;
  };
  const rect = (x0, y0, x1, y1, m) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], m);
  const grassM = mat(0xffffff, { map: speckle('#A5C48A', ['#94B679', '#B6D19B', '#8BAE72'], 1500, .06, .06) });
  const paveM = mat(C.paving), streetM = mat(C.street), asphM = mat(C.asphalt), lineM = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });

  poly([[78, 108], [975, 108], [930, 802], [6, 802]], grassM);
  rect(15, 3, 1068, 82, streetM);                                            // avenida
  poly([[1010, 82], [1078, 82], [1000, 852], [932, 852]], streetM);          // rua lateral
  poly([[78, 82], [990, 82], [1010, 100], [968, 780], [944, 780], [985, 108], [78, 108]], paveM); // calçada
  rect(92, 110, 385, 242, asphM); rect(560, 110, 920, 242, asphM);           // estacionamentos
  rect(385, 110, 560, 160, asphM);
  poly([[455, 165], [560, 230], [560, 520], [610, 520], [945, 512], [945, 524], [545, 524], [545, 780], [450, 780], [440, 640], [395, 560], [390, 500], [430, 480], [420, 420], [430, 380], [500, 380], [500, 290], [440, 250]], paveM);
  rect(20, 780, 936, 802, paveM);                                            // área de caminhada

  // vagas pintadas
  const stripes = [];
  for (const [a, b] of [[150, 375], [610, 905]]) for (let x = a; x <= b; x += 21) for (const y of [134, 212]) stripes.push([x, y]);
  const st = new THREE.InstancedMesh(new THREE.PlaneGeometry(.18, 4.6), lineM, stripes.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const put = (mesh, i, x, y, z, ry = 0, s = one, rx = 0) => mesh.setMatrixAt(i, m4.compose(v3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, 0, 'YXZ')), s));
  stripes.forEach(([x, y], i) => put(st, i, px(x), .3, pz(y), .5, one, -Math.PI / 2)); scene.add(st);

  // carros: carroceria e cabine
  const spots = [[193, 134, C.cyan], [284, 134, C.astra], [148, 208, 0x5C8FB8], [626, 134, C.cyan], [693, 134, C.astra], [803, 134, 0x55585A], [840, 134, 0xF4F1EA], [630, 206, 0x8D8FB5], [686, 206, 0xD8D5CD], [780, 206, C.ochre]];
  const carB = new THREE.InstancedMesh(box(1.85, .75, 4.1), mat(0xffffff, { roughness: .35 }), spots.length);
  const carT = new THREE.InstancedMesh(box(1.6, .6, 2.1), mat(0x39464A, { roughness: .2 }), spots.length);
  spots.forEach(([x, y, c], i) => { put(carB, i, px(x), .85, pz(y), .5); carB.setColorAt(i, col.set(c)); put(carT, i, px(x), 1.45, pz(y), .5); });
  carB.castShadow = carT.castShadow = true; scene.add(carB, carT);

  // praça com cercas-vivas em arco e bancos
  const gx = px(472), gz = pz(440);
  const plaza = add(new THREE.CircleGeometry(4.6, 40), mat(0xF1E6D2), gx, .34, gz, scene, false); plaza.rotation.x = -Math.PI / 2;
  for (const a of [.25, Math.PI + .25]) {
    const h = add(new THREE.TorusGeometry(4.1, .62, 8, 28, Math.PI - .5), mat(C.hedge, { flatShading: true }), gx, .7, gz); h.rotation.set(-Math.PI / 2, 0, a);
  }
  for (const [dx, dz] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) add(box(1.9, .45, .6), mat(C.wood), gx + dx, .55, gz + dz);

  // campo com marcação e traves
  const field = rect(60, 522, 238, 757, mat(0x7FB47A));
  const fx = px(149), fz = pz(639.5), fw = 19, fd = 25.4;
  const ln = (w, d, x, z) => { const o = add(new THREE.PlaneGeometry(w, d), lineM, fx + x, .42, fz + z, scene, false); o.rotation.x = -Math.PI / 2; o.receiveShadow = false; };
  ln(fw, .16, 0, -fd / 2); ln(fw, .16, 0, fd / 2); ln(.16, fd, -fw / 2, 0); ln(.16, fd, fw / 2, 0); ln(fw, .16, 0, 0);
  for (const s of [-1, 1]) {
    ln(10, .16, 0, s * (fd / 2 - 4.2)); ln(.16, 4.2, -5, s * (fd / 2 - 2.1)); ln(.16, 4.2, 5, s * (fd / 2 - 2.1));
    const g = mat(0xffffff); add(box(5, .14, .14), g, fx, 2.2, fz + s * fd / 2); for (const x of [-2.5, 2.5]) add(box(.14, 2.2, .14), g, fx + x, 1.1, fz + s * fd / 2);
  }
  const circ = add(new THREE.RingGeometry(3.6, 3.76, 40), lineM, fx, .42, fz, scene, false); circ.rotation.x = -Math.PI / 2; circ.receiveShadow = false;

  // playground: pisos emborrachados, brinquedo de madeira e escorregador
  poly([[250, 518], [300, 512], [318, 560], [296, 620], [250, 618]], mat(0xEFB08C));
  poly([[250, 618], [300, 620], [328, 660], [322, 712], [250, 712]], mat(0x9DBAE0));
  poly([[318, 540], [350, 512], [410, 520], [416, 560], [360, 640], [322, 600]], mat(0xF3DC9B));
  const woodM = mat(C.wood), toy = new THREE.Group(); toy.position.set(px(385), 0, pz(545)); scene.add(toy);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(box(.22, 4.4, .22), woodM, x, 2.2, z, toy);
  add(box(2.3, .18, 2.3), woodM, 0, 2, 0, toy); const cap = add(new THREE.ConeGeometry(1.9, 1.2, 4), mat(0x88B27C), 0, 4.9, 0, toy); cap.rotation.y = Math.PI / 4;
  const sl = add(box(1, .12, 4.4), mat(0xF4F1EA), 0, 1.2, 2.9, toy); sl.rotation.x = .5;
  [[266, 550, 0xC0473C], [276, 590, 0x4F86B5], [268, 650, C.ochre], [290, 690, 0xC0473C], [310, 668, 0xE5B94E]].forEach(([x, y, c]) => {
    const m = mat(c); add(box(1.7, .16, .16), m, px(x), 1.9, pz(y)); for (const s of [-.8, .8]) add(box(.16, 1.9, .16), m, px(x) + s, .95, pz(y));
  });

  // ---------- seleção: casca colorida em volta do objeto (sem pós-processamento) ----------
  const selMat = new THREE.MeshBasicMaterial({ color: C.ochre, side: THREE.BackSide });
  const hovMat = new THREE.MeshBasicMaterial({ color: 0x3A666B, side: THREE.BackSide });
  const GREY = new THREE.Color(0xCBC4B8);
  const entries = new Map(), pickTargets = [], blocks = [], noRay = () => {};

  function addShells(group, t = .42) {
    return group.children.filter(m => m.isMesh && !m.isInstancedMesh && m.userData.shell).map(m => {
      m.geometry.computeBoundingBox();
      const s = m.geometry.boundingBox.getSize(new THREE.Vector3());
      const o = new THREE.Mesh(m.geometry, selMat);
      o.position.copy(m.position); o.quaternion.copy(m.quaternion);
      o.scale.set(1 + 2 * t / Math.max(s.x, .2), 1 + 2 * t / Math.max(s.y, .2), 1 + 2 * t / Math.max(s.z, .2));
      o.visible = false; o.raycast = noRay; group.add(o); return o;
    });
  }
  function register(name, group, single = null) {
    const mats = new Map();
    (group || single).traverse(o => {
      if (!o.isMesh) return;
      o.userData.pick = name; pickTargets.push(o);
      if (o.material.color && !mats.has(o.material)) mats.set(o.material, o.material.color.clone());
    });
    entries.set(name, { group, shells: group ? addShells(group) : [], mats, targetY: 0, label: null, single });
  }
  const shell = o => { o.userData.shell = true; return o; };

  // ---------- blocos: duas alas de apartamentos com circulação aberta no meio e cobertura dupla ----------
  const FH = 2.9, FLOORS = 4, TOP = FH * FLOORS;
  const rib = ribTex();
  function makeBlock(name, roofColor, x0, y0, x1, y1) {
    const g = new THREE.Group(); g.position.set(px((x0 + x1) / 2), 0, pz((y0 + y1) / 2));
    const W = (x1 - x0) * K, D = (y1 - y0) * K, len = W - 2.6;      // planta da cobertura -> corpo
    const half = D / 2 - 2.2, core = 3, dep = half - core;          // ala vai de "core" até "half"
    const wall = mat(C.wall), slabM = mat(C.slab), frameM = mat(C.frame), metal = mat(C.metal, { roughness: .6 });
    const glass = mat(0x8FB2BC, { roughness: .12, metalness: .35 }), railM = mat(C.rail, { transparent: true, opacity: .62, roughness: .25 });

    for (const s of [-1, 1]) shell(add(box(len, TOP, dep), wall, 0, TOP / 2, s * (core + dep / 2), g));
    for (let i = 1; i <= FLOORS; i++) {
      add(box(len + .3, .2, dep + .3), slabM, 0, i * FH, 0, g).position.z = core + dep / 2;
      add(box(len + .3, .2, dep + .3), slabM, 0, i * FH, -(core + dep / 2), g);
      if (i < FLOORS) add(box(len, .2, 2.6), slabM, 0, i * FH, 0, g);                   // passarela central
    }
    for (const s of [-1, 1]) for (let i = 1; i < FLOORS; i++) add(box(.08, 1, core * 2), railM, s * len / 2, i * FH + .6, 0, g, false);

    // fachadas: porta-janela com sacada, janelinha do banheiro e janela do quarto, como nas elevações
    const n = Math.round(len / 5.1), bay = len / n, up = FLOORS - 1, N = n * 2;
    const inst = (geo, m, c, cast = false) => { const o = new THREE.InstancedMesh(geo, m, c); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
    const doorF = inst(box(2.05, 2.25, .1), frameM, N * up), doorG = inst(box(.88, 2.05, .14), glass, N * up * 2);
    const winF = inst(box(1.2, 1.15, .1), frameM, N * FLOORS), winG = inst(box(1.02, .97, .14), glass, N * FLOORS);
    const bath = inst(box(.8, .42, .14), frameM, N * up);
    const slab = inst(box(3.5, .16, 1.3), slabM, N * up, true), rail = inst(box(3.5, .95, .06), railM, N * up), bar = inst(box(3.56, .07, .1), frameM, N * up * 2, true);
    const side2 = inst(box(.06, .95, 1.25), railM, N * up * 2), pil = inst(box(.26, TOP, .22), slabM, (n + 1) * 2, true);
    const shop = inst(box(2.5, 2.1, .14), glass, N), shopF = inst(box(2.7, 2.25, .1), frameM, N), awn = inst(box(3.1, .12, 1.1), mat(roofColor), N, true);
    let a = 0, b = 0, c = 0, d = 0, e = 0, w = 0, p = 0, h = 0;
    for (const s of [-1, 1]) {
      const zf = s * (half + .04);
      for (let k = 0; k <= n; k++) put(pil, p++, -len / 2 + k * bay, TOP / 2, s * (half + .08));
      for (let k = 0; k < n; k++) {
        const x = -len / 2 + (k + .5) * bay, f = k % 2 ? 1 : -1;       // apartamentos espelhados, par a par
        for (let i = 1; i < FLOORS; i++) {
          const y = i * FH, bx = x - f * .75;
          put(doorF, a, bx - f * .35, y + 1.25, zf); put(doorG, b++, bx - f * .35 - .49, y + 1.25, zf); put(doorG, b++, bx - f * .35 + .49, y + 1.25, zf);
          put(slab, a, bx, y + .06, s * (half + .65)); put(rail, a, bx, y + .62, s * (half + 1.27));
          put(bar, c++, bx, y + 1.12, s * (half + 1.27)); put(bar, c++, bx, y + .62, s * (half + 1.29));
          put(side2, d++, bx - 1.72, y + .62, s * (half + .65)); put(side2, d++, bx + 1.72, y + .62, s * (half + .65));
          put(bath, a++, x + f * 1.75, y + 2.05, zf);
          put(winF, w, bx + f * 1.35, y + 1.55, zf); put(winG, w++, bx + f * 1.35, y + 1.55, zf);
        }
        const loja = k > 0 && k < n - 1 && k % 3;
        if (loja) { put(shopF, h, x, 1.25, zf); put(shop, h, x, 1.22, zf); put(awn, h++, x, 2.5, s * (half + .55)); }
        else { put(winF, w, x, 1.6, zf); put(winG, w++, x, 1.6, zf); }
      }
    }
    winF.count = winG.count = w; shop.count = shopF.count = awn.count = h;

    // cobertura dupla: águas de baixo sobre as alas, e outra mais alta sobre a circulação (saída do ar quente)
    const rt = rib.clone(); rt.repeat.set(W / 1.6, 1); rt.needsUpdate = true;
    const roofM = mat(roofColor, { map: rt, roughness: .5, metalness: .15 });
    const soffit = mat(0xC9BEAC);
    const slope = (zA, yA, zB, yB) => {
      const L = Math.hypot(zB - zA, yB - yA);
      for (const s of [-1, 1]) {
        const o = shell(add(box(W, .22, L), [metal, metal, roofM, soffit, metal, metal], 0, (yA + yB) / 2, s * (zA + zB) / 2, g));
        o.rotation.x = s * Math.atan2(yA - yB, zB - zA);
      }
    };
    slope(D / 4 - .6, TOP + 2.0, D / 2, TOP + .55);
    slope(0, TOP + 4.3, D / 4 + .5, TOP + 2.95);
    const post = inst(box(.18, 1.5, .18), metal, (n + 1) * 2, true); let pi = 0;
    for (const s of [-1, 1]) for (let k = 0; k <= n; k++) put(post, pi++, -len / 2 + k * bay, TOP + 2.2, s * (D / 4 - .3));
    const gable = new THREE.Shape([[-(half), 0], [half, 0], [D / 4 - .4, 1.75], [-(D / 4 - .4), 1.75]].map(v => new THREE.Vector2(...v)));
    for (const s of [-1, 1]) { const o = add(new THREE.ShapeGeometry(gable), mat(C.wall, { side: THREE.DoubleSide }), s * (len / 2 - .1), TOP + .1, 0, g); o.rotation.y = Math.PI / 2; }

    g.userData = { name, top: TOP + 5 };
    scene.add(g); blocks.push(g); register(name, g);
  }
  makeBlock('Bloco Tucunaré', 0x9DBBD6, 95, 245, 387, 490);
  makeBlock('Bloco Açaí', 0xD98E6C, 558, 245, 922, 493);
  makeBlock('Bloco Cupuaçu', 0x93AEB6, 545, 523, 911, 768);

  // ---------- apoio ----------
  const pav = new THREE.Group(); pav.position.set(px(472), 0, pz(326)); scene.add(pav);  // pavilhão de vidro da entrada
  add(box(5.4, 2.9, 7.2), mat(0xA9C9CC, { transparent: true, opacity: .5, roughness: .1 }), 0, 1.5, 0, pav, false);
  for (const x of [-2.7, 2.7]) for (const z of [-3.6, -1.2, 1.2, 3.6]) add(box(.18, 2.9, .18), mat(C.wall), x, 1.5, z, pav);
  add(box(7.4, .35, 9.4), mat(C.wall), 0, 3.15, 0, pav); add(box(4, .7, 6), mat(0xA9C9CC, { roughness: .15 }), 0, 3.65, 0, pav); add(box(5.2, .3, 7.2), mat(C.wall), 0, 4.15, 0, pav);

  const salao = new THREE.Group(); salao.position.set(px(404), 0, pz(702));
  shell(add(box(13, .5, 15.5), woodM, -.8, .3, 0, salao));
  const sw = mat(C.wall);
  shell(add(box(4.6, 3.6, 13), sw, -1.6, 2.3, 0, salao)); shell(add(box(3.6, 2.9, 13), sw, 2.5, 1.95, 0, salao));
  const srM = mat(0xDAD3C6, { roughness: .6 });                       // duas águas desencontradas, como no render
  const r1 = shell(add(box(6.2, .22, 14.6), srM, -1.9, 4.45, 0, salao)); r1.rotation.z = .16;
  const r2 = shell(add(box(4.6, .22, 14.6), srM, 2.9, 3.65, 0, salao)); r2.rotation.z = -.13;
  for (let i = 0; i < 6; i++) add(box(.2, 3, .2), woodM, -6.8, 1.9, -6.6 + i * 2.64, salao);
  add(box(.24, .24, 13.6), woodM, -6.8, 3.4, 0, salao);
  for (let i = 0; i < 18; i++) add(box(3.2, .16, .14), woodM, -5.4, 3.5, -6.5 + i * .765, salao);
  for (const z of [-3, 0.5, 4]) add(box(.12, 1.1, 1.5), mat(C.frame), -3.94, 2.6, z, salao);
  scene.add(salao); register('Salão comunitário', salao); register('Campo', null, field);

  const tank = new THREE.Group(); tank.position.set(px(937), 0, pz(560)); scene.add(tank);   // caixa d'água das elevações
  add(new THREE.CylinderGeometry(.85, 1, 11, 20), mat(0xDAD7D0), 0, 5.5, 0, tank);
  add(new THREE.CylinderGeometry(1.9, .85, 1.6, 24), mat(0xDAD7D0), 0, 11.8, 0, tank); add(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 24), mat(0xE6E2DA), 0, 14.2, 0, tank);
  add(box(4, 2.8, 4.6), mat(C.wall), px(63), 1.4, pz(463)); add(box(4.8, .25, 5.4), mat(0xC9B79A), px(63), 2.95, pz(463));

  // ---------- árvores: copa de três volumes, com as cores da prancha ----------
  const GR = [0x7FAE6B, 0x93BD7A, 0x6A9A62, 0x7DB39B, 0x9CC08A], T = [];
  const tree = (x, y, s, c) => T.push([px(x), pz(y), s, c]);
  tree(411, 185, 1.45, 0xE39A7F); tree(521, 188, 1.4, 0xE9BE62); tree(957, 204, 1.5, 0xB9A65A); tree(950, 262, 1, 0x62A892); tree(953, 306, 1, GR[1]);
  tree(396, 588, 1.4, 0xE39A7F); tree(507, 570, 1.35, 0xE9BE62); tree(470, 488, 1.05, 0x9A9550); tree(512, 474, .85, 0xA8A05A); tree(420, 262, .9, GR[1]);
  for (const y of [525, 588, 647, 712, 768]) tree(38, y, 1.05, GR[(y * 7) % 5]);
  const r = rng(77);
  for (let x = 22; x < 915; x += 41) tree(x + r() * 12, 826 + r() * 8, .7 + r() * .45, [0x62A892, 0xE0A6A0, 0xB9A65A, GR[0], GR[1], 0x5FA38F][(r() * 6) | 0]);
  for (const y of [300, 360, 420]) tree(68 - y * .02, y, .7, GR[(y / 60) | 0]);
  const ico = new THREE.IcosahedronGeometry(1, 2), P = ico.attributes.position;
  for (let i = 0; i < P.count; i++) {                                      // amassa a esfera para virar copa
    v3.fromBufferAttribute(P, i); const k = 1 + .1 * Math.sin(v3.x * 7 + v3.y * 5) * Math.cos(v3.z * 6 + v3.y * 3); P.setXYZ(i, v3.x * k, v3.y * k, v3.z * k);
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .3, 1, 7), mat(0x7A5B42), T.length);
  const crowns = new THREE.InstancedMesh(ico, mat(0xffffff, { flatShading: true, roughness: 1 }), T.length * 3);
  const sc = new THREE.Vector3();
  T.forEach(([x, z, s, c], i) => {
    const h = 2.6 * s; put(trunks, i, x, h / 2, z, 0, sc.set(s, h, s));
    [[0, h + 1.35 * s, 0, 1.9], [1.05, h + .55 * s, .5, 1.35], [-.9, h + .5 * s, -.65, 1.4]].forEach(([dx, y, dz, k], j) => {
      const a = i * 2.4, cx = dx * Math.cos(a) - dz * Math.sin(a), cz = dx * Math.sin(a) + dz * Math.cos(a);
      put(crowns, i * 3 + j, x + cx * s, y, z + cz * s, a + j, sc.set(k * s, k * s * .86, k * s));
      crowns.setColorAt(i * 3 + j, col.set(c).offsetHSL(0, 0, [.02, -.035, -.015][j]));
    });
  });
  trunks.castShadow = crowns.castShadow = crowns.receiveShadow = true; scene.add(trunks, crowns);

  // postes de luz ao longo dos caminhos
  const lampAt = [[430, 505], [540, 505], [700, 508], [880, 505], [440, 770], [600, 790], [250, 790], [436, 262]];
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .1, 5, 6), mat(0xDEDBD4), lampAt.length), heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .16, .5, 10), mat(0xDEDBD4), lampAt.length);
  lampAt.forEach(([x, y], i) => { put(poles, i, px(x), 2.5, pz(y)); put(heads, i, px(x), 5.2, pz(y)); }); poles.castShadow = true; scene.add(poles, heads);

  renderer.shadowMap.needsUpdate = true;

  // ---------- rótulos ----------
  const labels = blocks.map(b => {
    const name = b.userData.name, el = document.createElement('button');
    el.className = 'label'; el.textContent = name.replace('Bloco ', '');
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', () => select(selected === name ? null : name));
    el.addEventListener('mouseenter', () => setHover(name));
    el.addEventListener('mouseleave', () => setHover(null));
    labelsEl.append(el); entries.get(name).label = el;
    return { el, group: b };
  });
  const tmp = new THREE.Vector3();
  function placeLabels() {
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const { el, group } of labels) {
      tmp.copy(group.position); tmp.y += group.userData.top; tmp.project(camera);
      el.style.display = camera.position.y > 12 && tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 ? '' : 'none';
      const m = el.offsetWidth / 2 + 8;
      el.style.left = THREE.MathUtils.clamp((tmp.x + 1) / 2 * w, m, w - m) + 'px';
      el.style.top = Math.max(44, (1 - tmp.y) / 2 * h - 14) + 'px';
    }
  }

  // ---------- estados: hover (leve) e selecionado (forte) ----------
  let selected = null, hovered = null, tween = null, intro = null;
  const hint = document.getElementById('hint'), spinBtn = document.getElementById('spin');
  const viewBtns = [...document.querySelectorAll('[data-view]')];
  function applyState() {
    for (const [name, e] of entries) {
      const isSel = name === selected, isHov = name === hovered && !isSel, dim = !!selected && !isSel;
      e.shells.forEach(s => { s.visible = isSel || isHov; s.material = isSel ? selMat : hovMat; });
      e.targetY = isSel && e.group ? 1.4 : 0;
      for (const [m, base] of e.mats) m.color.copy(base).lerp(GREY, dim ? .6 : 0);
      if (e.single && (isSel || isHov)) e.single.material.color.offsetHSL(0, .08, isSel ? .13 : .06);
      if (e.label) {
        for (const [k, on] of [['selected', isSel], ['hover', isHov], ['dim', dim]]) e.label.classList.toggle(k, on);
        e.label.setAttribute('aria-pressed', String(isSel));
      }
    }
  }
  function setHover(name) {
    if (name === hovered) return;
    hovered = name; renderer.domElement.classList.toggle('hovering', !!name); applyState();
  }
  function flyTo(pos, target) {
    tween = { t: 0, fromP: camera.position.clone(), toP: pos, fromT: controls.target.clone(), toT: target };
  }
  function select(name) {
    selected = name;
    if (name) {
      endIntro();
      info.querySelector('h4').textContent = name; info.querySelector('p').textContent = INFO[name] || '';
      info.hidden = false; hint.classList.add('hide'); setSpin(false); mark(null);
      const e = entries.get(name), c = e.group ? e.group.position : v3.set(fx, 0, fz);
      const to = new THREE.Vector3(c.x, 5, c.z), dir = camera.position.clone().sub(controls.target);
      dir.setLength(Math.min(dir.length(), fitRadius() * .68));       // aproxima do objeto, mantendo o ângulo
      flyTo(to.clone().add(dir), to);
    } else info.hidden = true;
    applyState();
  }
  info.querySelector('.close').addEventListener('click', () => select(null));
  addEventListener('keydown', e => { if (e.key === 'Escape' && open && selected) select(null); });

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickTargets, false)[0]?.object.userData.pick ?? null;
  }
  let downAt = null, moveQueued = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (intro || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const name = pick(e); select(name && name !== selected ? name : null);   // clicar no vazio desmarca
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || intro) return;
    if (!moveQueued) requestAnimationFrame(() => { setHover(pick(moveQueued)); moveQueued = null; });
    moveQueued = e;
  });
  renderer.domElement.addEventListener('pointerleave', () => { moveQueued = null; setHover(null); });

  // ---------- vistas ----------
  const POL = 1.02, AZ = .62, HOME = new THREE.Vector3(BX + 1, -12, BZ + 5);
  const halfV = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  // Menor distância em que os cantos da base cabem na tela (em tela estreita, deixa as pontas saírem um pouco)
  const probe = new THREE.PerspectiveCamera(), corners = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-5.3, 0]) corners.push(new THREE.Vector3(BX + x * (BW + 3) / 2, y, BZ + z * (BD + 3) / 2));
  corners.push(new THREE.Vector3(px(241), 21, pz(300)));
  let fitFor = 0, fitVal = 200;
  function fitRadius() {
    if (fitFor === camera.aspect) return fitVal;
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 5; probe.far = 2000; probe.updateProjectionMatrix();
    const maxX = camera.aspect < 1 ? 1.22 : .94, maxY = .93;
    for (fitVal = 120; fitVal < 700; fitVal += 4) {
      probe.position.copy(orbit(fitVal, POL, AZ, HOME)); probe.lookAt(HOME); probe.updateMatrixWorld();
      if (corners.every(c => { v3.copy(c).project(probe); return Math.abs(v3.x) < maxX && Math.abs(v3.y) < maxY; })) break;
    }
    fitFor = camera.aspect; return fitVal;
  }
  const planHeight = () => Math.max(PLAN_H * K, PLAN_W * K / camera.aspect) / 2 / halfV(); // vista de cima do tamanho da prancha
  const orbit = (rad, pol, az, t) => new THREE.Vector3().setFromSphericalCoords(rad, pol, az).add(t);
  const VIEWS = {
    perspectiva: () => [orbit(fitRadius(), POL, AZ, HOME), HOME.clone()],
    topo: () => { const t = new THREE.Vector3(PLAN_CX, 0, PLAN_CZ); return [orbit(planHeight() * 1.06, .0001, 0, t), t]; },
    rua: () => [new THREE.Vector3(px(462), 2.6, pz(118)), new THREE.Vector3(px(474), 5, pz(430))],
  };
  function setSpin(on) { controls.autoRotate = on; if (on) view = null; spinBtn.textContent = on ? 'Pausar giro' : 'Girar'; }
  let view = null;                       // vista ativa; vira null quando a pessoa gira ou seleciona
  const mark = v => { view = v; viewBtns.forEach(b => { b.classList.toggle('active', b.dataset.view === v); b.setAttribute('aria-pressed', String(b.dataset.view === v)); }); };
  viewBtns.forEach(btn => btn.addEventListener('click', () => {
    endIntro(); if (selected) select(null);
    setSpin(false); mark(btn.dataset.view); flyTo(...VIEWS[btn.dataset.view]());
  }));
  spinBtn.addEventListener('click', () => { const on = !controls.autoRotate; endIntro(); setSpin(on); });
  controls.addEventListener('start', () => { tween = null; mark(null); });

  // ---------- abertura: a prancha vira volume ----------
  const plan = document.getElementById('plan');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function endIntro() {
    if (!intro) return;
    intro = null; stage.classList.remove('intro'); controls.enabled = true; plan.style.opacity = 0; setSpin(true);
  }
  function driveIntro(dt) {
    intro.t = Math.min(1, intro.t + dt / 3);
    const p = THREE.MathUtils.clamp((intro.t - .16) / .84, 0, 1), k = p * p * p * (p * (p * 6 - 15) + 10), L = THREE.MathUtils.lerp;
    controls.target.set(L(PLAN_CX, HOME.x, k), L(0, HOME.y, k), L(PLAN_CZ, HOME.z, k));
    camera.position.copy(orbit(L(planHeight(), fitRadius(), k), L(.0001, POL, k), AZ * k, controls.target));
    camera.lookAt(controls.target);
    plan.style.opacity = 1 - THREE.MathUtils.smoothstep(intro.t, .12, .42);   // alinhada com a vista de cima
    if (intro.t >= 1) endIntro();
  }

  // A roda do mouse rola a PÁGINA; só aproxima com Ctrl + roda (ou pinça no touchpad).
  const wheelTip = document.getElementById('wheel-tip'); let tipTimer = 0;
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    e.stopPropagation();
    if (!open || intro) return;
    wheelTip.classList.add('show'); clearTimeout(tipTimer); tipTimer = setTimeout(() => wheelTip.classList.remove('show'), 1400);
  }, { capture: true });

  // ---------- loop: só desenha com a maquete aberta e na tela ----------
  let lastFit = 0;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const f = fitRadius();                                               // mudou de formato: mantém o enquadramento
    if (lastFit && f !== lastFit && !intro && view !== 'rua') {
      if (view) { const [p, t] = VIEWS[view](); tween = null; camera.position.copy(p); controls.target.copy(t); }
      else {
        const k = f / lastFit; camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);
        if (tween) { tween.fromP.copy(camera.position); tween.fromT.copy(controls.target); tween.t = 0; tween.toP.sub(tween.toT).multiplyScalar(k).add(tween.toT); }
      }
    }
    lastFit = f; if (open) frame();
  }
  const clock = new THREE.Clock();
  const sA = new THREE.Spherical(), sB = new THREE.Spherical();
  function frame() {
    const dt = Math.min(clock.getDelta(), .12);
    if (tween) {
      tween.t = Math.min(tween.t + dt / 1.3, 1); const k = 1 - Math.pow(1 - tween.t, 3);
      // caminho em arco: distância, inclinação e giro mudam juntos, sem tranco ao chegar na vista de cima
      sA.setFromVector3(v3.subVectors(tween.fromP, tween.fromT)); sB.setFromVector3(v3.subVectors(tween.toP, tween.toT));
      const L = THREE.MathUtils.lerp, turn = Math.atan2(Math.sin(sB.theta - sA.theta), Math.cos(sB.theta - sA.theta));
      controls.target.lerpVectors(tween.fromT, tween.toT, k);
      camera.position.setFromSphericalCoords(L(sA.radius, sB.radius, k), L(sA.phi, sB.phi, k), sA.theta + turn * k).add(controls.target);
      if (tween.t === 1) tween = null;
    }
    for (const e of entries.values()) if (e.group) {
      const dy = e.targetY - e.group.position.y;
      if (Math.abs(dy) > .002) { e.group.position.y += dy * Math.min(1, dt * 8); renderer.shadowMap.needsUpdate = true; }
    }
    if (intro) driveIntro(dt); else controls.update(dt);
    renderer.render(scene, camera); placeLabels();
  }
  let visible = false, open = false, seen = false;
  const run = () => { clock.getDelta(); renderer.setAnimationLoop(open && visible && !document.hidden ? frame : null); };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);
  new ResizeObserver(resize).observe(stage);

  function openModel() {
    if (open) return;
    open = true; stage.classList.add('open'); resize();
    // no celular: deslizar na vertical rola a página; na horizontal gira; pinça aproxima
    renderer.domElement.style.touchAction = 'pan-y';
    if (!seen) {
      const [p, t] = VIEWS.perspectiva(); camera.position.copy(p); controls.target.copy(t); mark('perspectiva');
      if (!reduce) { intro = { t: 0 }; stage.classList.add('intro'); controls.enabled = false; controls.autoRotate = false; plan.style.opacity = 1; }
      else setSpin(false);
      seen = true;
    }
    frame(); run();
  }
  function closeModel() {
    if (!open) return;
    endIntro(); select(null); open = false; stage.classList.remove('open'); run();
  }
  return { openModel, closeModel };
}
