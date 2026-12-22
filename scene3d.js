// Maquete do conjunto Bera Madeira, em metros, medida nas pranchas do projeto:
// implantação, plantas do térreo e do pavimento tipo, cortes, coberturas e fachadas.
// Tudo é geometria gerada no código (sem arquivo de modelo), para o site continuar leve.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { plant } from './verde.js?v=49';
import { parkCars } from './carros.js?v=49';
import { createPeople } from './gente.js?v=49';

// Posições em pixels da implantação técnica; 1 px = 0,0913 m. Origem no meio da base, norte para cima (-z).
const K = .0913, OX = 820, OZ = 780;
const px = x => (x - OX) * K, pz = y => (y - OZ) * K;
// A prancha humanizada (1101 x 840) nessa mesma régua: usada na abertura, quando ela vira volume
const PLAN_K = 1.369, PLAN_W = 1101 * PLAN_K, PLAN_H = 840 * PLAN_K;
const PLAN_CX = px(79 + PLAN_W / 2), PLAN_CZ = pz(78 + PLAN_H / 2);
const X0 = 40, X1 = 1520, Y0 = 78, Y1 = 1490;           // recorte da base

// ---------- relevo: superfície ajustada às cotas das pranchas (nível 64,00 = zero da maquete) ----------
const LEVELS = [[216, 290, 64.18], [200, 380, 64.20], [590, 290, 65.47], [607, 385, 65.5], [625, 520, 65.15], [730, 625, 64.75], [730, 655, 64.67], [175, 640, 63.78], [860, 300, 66.33], [1335, 300, 68], [825, 480, 65.56], [1090, 400, 67.15], [828, 800, 64.65], [862, 785, 64.77], [1298, 773, 67.67], [1345, 752, 68], [842, 752, 64.81], [790, 1120, 65.07], [790, 945, 64.61], [750, 945, 64.42], [585, 1010, 64], [1000, 760, 65.72]];
const trend = (x, y) => { const u = (x - 832) / 600, v = (y - 652) / 600; return 65.191 + 2.441 * u - .986 * v + .443 * u * v + .741 * u * u + .905 * v * v; };
const RESID = LEVELS.map(([x, y, l]) => [x, y, l - trend(x, y)]);
const BLOCKS = [
  { name: 'Bloco Tucunaré', roof: 0x9DBBD6, x0: 209, x1: 606, y0: 412, y1: 748, floor: 65.59, mods: [8.62, 8.87, 8.44, 8.82], out: [0, 1, 0, 1], north: ['apt', 'wc', 'apt', 'loja'], south: ['apt', 'apt', 'apt', 'loja'], straight: true,
    voids: [[[6.15, 6.79], [14.79, 4.14], [20.78, 6.79]], [[6.15, 6.79], [14.79, 4.14], [20.78, 6.79]]] },
  { name: 'Bloco Açaí', roof: 0xD98E6C, x0: 848, x1: 1340, y0: 414, y1: 751, floor: 68.06, mods: [8.82, 8.47, 8.82, 8.47, 8.82], out: [1, 0, 1, 0, 1], north: ['loja', 'apt', 'wc', 'apt', 'loja'], south: ['loja', 'apt', 'apt', 'apt', 'loja'], straight: true },
  { name: 'Bloco Cupuaçu', roof: 0x93AEB6, x0: 834, x1: 1327, y0: 793, y1: 1130, floor: 67.72, mods: [8.82, 8.47, 8.82, 8.47, 8.82], out: [1, 0, 1, 0, 1], north: ['loja', 'apt', 'open', 'apt', 'loja'], south: ['loja', 'apt', 'wc', 'apt', 'loja'] },
];
const VOIDS5 = [[[6.0, 6.79], [14.65, 4.14], [20.65, 9.44], [31.95, 4.14]], [[6.0, 4.14], [12.0, 9.44], [23.3, 4.14], [29.3, 6.79]]];
const clamp = THREE.MathUtils.clamp, sstep = THREE.MathUtils.smoothstep;
function G(x, y) {
  const cx = clamp(x, 150, 1400), cy = clamp(y, 200, 1160);
  let n = 0, d = .35;
  for (const [a, b, r] of RESID) { const w = Math.exp(-((cx - a) ** 2 + (cy - b) ** 2) / 11000); n += w * r; d += w; }
  let h = trend(cx, cy) + n / d;
  const m = 34, k = Math.min(sstep(x, 178 - m, 178), 1 - sstep(x, 396, 396 + m), sstep(y, 795 - m, 795), 1 - sstep(y, 1100, 1100 + m));
  h += (63.92 - h) * k;                                                    // o campo é plano
  for (const b of BLOCKS) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) h = Math.min(h, b.floor - .55);
  return h - 64;
}

const C = {
  ochre: 0x7C5337, wall: 0xFAF7F0, slab: 0xE3DED4, metal: 0x6A6D6E, frame: 0x3E4648, rail: 0xF4F2EC, railDark: 0x4B625C, glassRail: 0x86B3A6,
  glass: 0x86A9B3, hedge: 0x6F9A63, wood: 0x9A6A45,
};

const INFO = {
  'Bloco Tucunaré': 'Térreo e 3 pavimentos. Apartamentos com sacada, quatro lojas na ponta leste e banheiros públicos abertos para o estacionamento.',
  'Bloco Açaí': 'Térreo e 3 pavimentos. Lojas nas duas pontas do térreo, apartamentos no meio e rampa de acesso pela área central.',
  'Bloco Cupuaçu': 'Térreo e 3 pavimentos, com lojas nas pontas. A rampa ao norte vence o desnível e chega ao vão de entrada no meio do bloco.',
  'Lavanderia': 'Lavanderia pública na área central, com frente de vidro, cobogó nos fundos e entrada de luz entre as duas águas da cobertura.',
  'Salão comunitário': 'Salão sobre um deck, com rampa, guarda-corpo e pergolado com mesas ao lado do jardim.',
  'Espaço pet': 'Área dos cachorros, entre o campo e o playground, com uma passarela de obstáculos.',
  'Campo': 'Campo de futebol com bancos e postes de luz, ao lado da área de caminhada.',
};

function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }   // sorteio com semente: sai igual em toda visita
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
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
const ribTex = () => canvasTex(64, 8, (g, w, h) => {   // nervuras da telha metálica (multiplica a cor)
  const k = g.createLinearGradient(0, 0, w, 0);
  k.addColorStop(0, '#fff'); k.addColorStop(.6, '#f1f1f1'); k.addColorStop(.78, '#a9a9a9'); k.addColorStop(.9, '#fff'); k.addColorStop(1, '#fff');
  g.fillStyle = k; g.fillRect(0, 0, w, h);
});

// ---------- o chão: a implantação desenhada numa textura e estendida sobre o relevo ----------
const BAYS = [[[313, 351, 389, 427, 466, 525], 390, [227, 240, 254, 268, 281], 481], [[971, 1010, 1048, 1087, 1125, 1163, 1201, 1260], 391, [877, 892, 907, 922, 938], 1216]];
function groundTex(maxSize) {
  const S = Math.min(maxSize, 2560) / (X1 - X0);
  return canvasTex(Math.round((X1 - X0) * S), Math.round((Y1 - Y0) * S), g => {
    g.scale(S, S); g.translate(-X0, -Y0); g.lineJoin = 'round';
    const r = rng(5);
    const path = (pts, round = 0) => {
      g.beginPath();
      if (!round) pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      else { const n = pts.length, a = pts[n - 1], b = pts[0]; g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; g.arcTo(p[0], p[1], q[0], q[1], round); }); }
      g.closePath();
    };
    const P = (pts, c, round, line) => { path(pts, round); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.6; g.stroke(); } };
    const R = (x0, y0, x1, y1, c, round, line) => P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, round, line);
    // forma orgânica: curva suave pelos pontos médios
    const O = (pts, c, line) => {
      const n = pts.length, m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
      g.beginPath(); g.moveTo(...m(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...pts[i % n], ...m(i)); g.closePath();
      g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.8; g.stroke(); }
    };
    const tufts = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? '#8DB072' : '#B9D49E'; g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1.2 + r() * 1.6, 1.2 + r() * 1.6); } };
    const GRASS = '#A5C48A', PAVE = '#E8DDC9', EDGE = '#CDBFA6', ASPH = '#B9B6B0';

    g.fillStyle = '#E6D9C1'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    P([[180, 82], [1589, 82], [1435, 1490], [1320, 1490], [1463, 240], [1443, 192], [180, 192]], '#A5A39E');                 // as duas ruas
    P([[180, 192], [1443, 192], [1463, 222], [1330, 1400], [1316, 1400], [1443, 224], [180, 224]], PAVE, 0, EDGE);            // calçada
    P([[184, 224], [1443, 224], [1303, 1482], [45, 1482]], GRASS); tufts(184, 224, 1330, 1482, 5200);
    P([[72, 1174], [1337, 1174], [1303, 1482], [45, 1482]], '#8FB277'); { g.save(); path([[72, 1174], [1337, 1174], [1303, 1482], [45, 1482]]); g.clip(); tufts(45, 1174, 1337, 1482, 2600); g.restore(); }
    // estacionamentos e a faixa de circulação dos carros
    P([[192, 224], [1430, 224], [1424, 305], [1348, 305], [1348, 412], [200, 412], [200, 296], [192, 296]], PAVE);
    R(205, 226, 1416, 292, ASPH, 0, '#D8D3C8'); R(216, 290, 597, 390, ASPH); R(857, 290, 1332, 392, ASPH);
    // área central, travessa entre Açaí e Cupuaçu e os caminhos
    P([[600, 296], [857, 296], [857, 752], [1385, 752], [1378, 797], [834, 797], [834, 1147], [776, 1147], [776, 936], [687, 936], [668, 945], [650, 800], [480, 776], [144, 776], [144, 742], [160, 742], [178, 742], [330, 776], [612, 740]], PAVE);
    P([[205, 750], [612, 750], [470, 772], [205, 776]], GRASS, 0, EDGE);
    R(144, 776, 421, 1147, PAVE); P([[161, 793], [405, 793], [405, 1115], [161, 1115]], GRASS, 16, EDGE); tufts(384, 800, 402, 1108, 120);
    R(405, 776, 600, 1147, PAVE); P([[541, 940], [600, 940], [580, 1147], [541, 1147]], GRASS);
    for (let y = 300; y < 1140; y += 11) { g.fillStyle = 'rgba(150,130,100,.10)'; g.fillRect(612, y, 230, 1.2); }              // junta do piso
    R(609, 292, 700, 366, GRASS, 0, EDGE); R(741, 292, 840, 366, GRASS, 0, EDGE);                                            // canteiros da entrada
    for (const [a0, a1, y] of [[Math.PI, 2 * Math.PI, 645], [0, Math.PI, 667]]) { g.beginPath(); g.arc(728, y, 53, a0, a1); g.closePath(); g.fillStyle = '#93B878'; g.fill(); g.strokeStyle = '#F4EBDA'; g.lineWidth = 3; g.stroke(); }
    O([[708, 797], [825, 797], [825, 923], [742, 925], [706, 885], [704, 840]], GRASS, EDGE);                                   // ilha da árvore
    O([[590, 772], [640, 800], [668, 880], [672, 945], [590, 950], [560, 965], [575, 880], [600, 830]], GRASS, EDGE);           // jardim ao lado do playground
    // espaço pet e academia; playground de contorno orgânico
    P([[421, 780], [533, 780], [470, 846], [466, 880], [487, 912], [487, 1000], [540, 1000], [526, 1070], [421, 1070]], '#E9BFA2', 14, EDGE);
    P([[421, 925], [487, 925], [487, 1000], [540, 1000], [526, 1070], [421, 1070]], '#B5C9DC', 0);
    P([[487, 905], [512, 925], [540, 972], [538, 1000], [487, 1000]], '#93B878', 0, EDGE);
    O([[545, 768], [600, 772], [650, 800], [655, 838], [610, 834], [572, 872], [566, 920], [560, 958], [530, 950], [490, 905], [462, 872], [485, 830]], '#BFE0D5', '#8FB8AC');
    O([[545, 778], [585, 790], [600, 820], [560, 850], [515, 830]], '#F2DDA0'); O([[492, 860], [530, 846], [560, 868], [530, 890], [495, 885]], '#9CC4CF'); O([[522, 905], [560, 890], [566, 930], [545, 945]], '#EBB79B');
    R(418, 1075, 562, 1140, '#DDA184', 0, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    for (const x of [490]) { g.beginPath(); g.moveTo(x, 1075); g.lineTo(x, 1140); g.stroke(); } g.strokeRect(424, 1080, 60, 55); g.strokeRect(496, 1080, 60, 55); g.beginPath(); g.moveTo(424, 1107); g.lineTo(556, 1107); g.stroke();
    P([[78, 1147], [1338, 1147], [1335, 1174], [75, 1174]], '#EAD9BB', 0, '#C9B48F');                                            // área de caminhada
    // vagas a 45 graus, motos, vaga PcD com faixa zebrada
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    for (const [big, y, moto, z] of BAYS) {
      big.forEach(x => L(x, y - 2, x + 57, y - 59)); moto.forEach(x => L(x, y - 2, x + 25, y - 27));
      for (let i = 0; i < 6; i++) L(z - 14 + i * 9, y - 3 - i * 9, z + 3 + i * 9, y - 3 - i * 9);
      g.fillStyle = '#5C8FB8'; for (const x of [z + 1, z + 48]) g.fillRect(x - 9, y - 30, 14, 14);
    }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.setLineDash([26, 20]); g.lineWidth = 2.4; L(190, 137, 1500, 137); L(1524, 190, 1385, 1470); g.setLineDash([]);
  });
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...extra });

// Kit de peças: junta milhares de barras, degraus e esquadrias em poucos desenhos (uma malha instanciada por material)
const UNIT = new THREE.BoxGeometry(1, 1, 1), ZAX = new THREE.Vector3(0, 0, 1);
class Kit {
  constructor(parent) { this.parent = parent; this.sets = new Map(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); }
  push(m, pos, q, s) { if (!this.sets.has(m)) this.sets.set(m, []); this.sets.get(m).push(new THREE.Matrix4().compose(pos, q, s)); }
  box(m, w, h, d, x, y, z, ry = 0) { this.push(m, this.a.set(x, y, z), this.q.setFromEuler(this.e.set(0, ry, 0)), this.b.set(w, h, d)); }
  bar(m, w, h, p, q) {                                                     // barra entre dois pontos [x, y, z]
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); d.normalize();
    const up = Math.abs(d.y) > .95 ? this.q.setFromUnitVectors(ZAX, d) : this.q.setFromEuler(this.e.set(-Math.asin(d.y), Math.atan2(d.x, d.z), 0, 'YXZ')); this.e.order = 'XYZ';
    this.push(m, this.a.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), up, this.b.set(w, h, L));
  }
  rail(m, p, q, h = 1.05, rows = [.3, .55, .8, 1.05]) {                     // guarda-corpo de barras horizontais
    const L = Math.hypot(q[0] - p[0], q[2] - p[2]); if (L < .3) return;
    for (const y of rows) this.bar(m, y === h ? .08 : .05, y === h ? .08 : .05, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]]);
    const n = Math.max(1, Math.round(L / 1.6));
    for (let i = 0; i <= n; i++) { const t = i / n; this.box(m, .07, h, .07, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h / 2, p[2] + (q[2] - p[2]) * t); }
  }
  railGaps(m, p, q, gaps) {                                                // o mesmo, abrindo passagem nos acessos [x, z, raio]
    const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.ceil(L / .25), at = i => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
    let s = -1;
    for (let i = 0; i <= n; i++) { const c = at(i), open = gaps.some(([x, z, r]) => Math.hypot(c[0] - x, c[2] - z) < r); if (!open && s < 0) s = i; if ((open || i === n) && s >= 0) { this.rail(m, at(s), at(open ? i - 1 : i)); s = -1; } }
  }
  ramp(m, railM, p, q, w, th, rails = [-1, 1]) {                            // rampa de p até q
    const dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz), nx = dz / L * w / 2, nz = -dx / L * w / 2;
    this.bar(m, w, th, [p[0], p[1] - th / 2, p[2]], [q[0], q[1] - th / 2, q[2]]);
    for (const s of rails) this.rail(railM, [p[0] + nx * s * .94, p[1], p[2] + nz * s * .94], [q[0] + nx * s * .94, q[1], q[2] + nz * s * .94], .95, [.3, .62, .95]);
  }
  flush(noShadow = []) {
    for (const [m, list] of this.sets) {
      const o = new THREE.InstancedMesh(UNIT, m, list.length); list.forEach((x, i) => o.setMatrixAt(i, x));
      o.castShadow = !m.transparent && !noShadow.includes(m); o.receiveShadow = true; o.raycast = () => {}; this.parent.add(o);
    }
  }
}

export function initScene(stage) {
  const labelsEl = document.getElementById('labels');
  const info = document.getElementById('info');

  // ---------- renderer / cena ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // cena parada: a sombra só é refeita quando algo se move
  renderer.domElement.setAttribute('role', 'application');
  renderer.domElement.setAttribute('aria-label', 'Maquete 3D do conjunto Bera Madeira. Use W, A, S e D ou as setas para andar, Q e E para descer e subir, ou os botões de vista e os nomes dos blocos.');
  renderer.domElement.tabIndex = 0;
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1.5, 1200);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: false, minDistance: 26, maxDistance: 720, maxPolarAngle: 1.555, autoRotate: true, autoRotateSpeed: .45, rotateSpeed: -1 });   // a câmera vai para onde a pessoa puxa

  scene.add(new THREE.HemisphereLight(0xEAF4FA, 0xD2C3A6, 1.6));
  const sun = new THREE.DirectionalLight(0xFFE7C2, 2.5);
  sun.position.set(-84, 104, 66); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 84, bottom: -84, near: 20, far: 290 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
  scene.add(sun);

  const add = (geo, m, x, y, z, parent = scene, cast = true) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---------- base de madeira e terreno em desnível ----------
  const BW = (X1 - X0) * K, BD = (Y1 - Y0) * K, BX = px((X0 + X1) / 2), BZ = pz((Y0 + Y1) / 2), BASE = -4.4;
  const side = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .6, side: THREE.DoubleSide });
  const land = new THREE.PlaneGeometry(BW, BD, 156, 142); land.rotateX(-Math.PI / 2);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setY(i, G(lp.getX(i) / K + (X0 + X1) / 2, lp.getZ(i) / K + (Y0 + Y1) / 2));
  land.computeVertexNormals();
  add(land, mat(0xffffff, { map: groundTex(small ? 2048 : renderer.capabilities.maxTextureSize), roughness: .95 }), BX, 0, BZ, scene, false);
  for (const [a, b] of [[[X0, Y1], [X1, Y1]], [[X1, Y1], [X1, Y0]], [[X1, Y0], [X0, Y0]], [[X0, Y0], [X0, Y1]]]) {   // laterais acompanham o relevo
    const n = 60, v = [], uv = [], id = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * K;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n, h = G(x, y);
      v.push(px(x), h, pz(y), px(x), BASE, pz(y)); uv.push(L * i / n / 40, (h - BASE) / 10, L * i / n / 40, 0);
      if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); s.setIndex(id); s.computeVertexNormals();
    add(s, side, 0, 0, 0, scene, false);
  }
  add(box(BW + 3, 1.4, BD + 3), side, BX, BASE - .7, BZ, scene, false);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const put = (mesh, i, x, y, z, ry = 0, s = one, rx = 0) => mesh.setMatrixAt(i, m4.compose(v3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, 0, 'YXZ')), s));

  // ---------- seleção: casca colorida em volta do objeto (sem pós-processamento) ----------
  const selMat = new THREE.MeshBasicMaterial({ color: C.ochre, side: THREE.BackSide });
  const hovMat = new THREE.MeshBasicMaterial({ color: 0x3A666B, side: THREE.BackSide });
  const GREY = new THREE.Color(0xCBC4B8);
  const entries = new Map(), pickTargets = [], blocks = [], noRay = () => {};
  const shell = o => { o.userData.shell = true; return o; };
  function addShells(inner, t = .42) {
    return inner.children.filter(m => m.userData.shell).map(m => {
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox, s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      const geo = m.geometry.clone().translate(-c.x, -c.y, -c.z), o = new THREE.Mesh(geo, selMat);
      o.position.copy(c.applyQuaternion(m.quaternion)).add(m.position); o.quaternion.copy(m.quaternion);
      o.scale.set(1 + 2 * t / Math.max(s.x, .2), m.userData.wall ? .99 : 1 + 2 * t / Math.max(s.y, .2), 1 + 2 * t / Math.max(s.z, .2)); // parede: contorno só dos lados, sem furar a cobertura
      o.visible = false; o.raycast = noRay; inner.add(o); return o;
    });
  }
  // Cada objeto clicável: grupo no chão, conteúdo na cota do piso e uma caixa invisível que recebe o clique
  function makeGroup(x, y, level) {
    const group = new THREE.Group(), inner = new THREE.Group(); group.position.set(px(x), 0, pz(y)); inner.position.y = level - 64; group.add(inner); scene.add(group);
    return { group, inner, kit: new Kit(inner) };
  }
  function register(name, { group, inner }, hits, top, label = false, edge = .42) {
    const mats = new Map();
    group.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (!mats.has(m)) mats.set(m, m.color.clone()); });
    for (const [w, h, d, x, y, z] of hits) { const o = add(box(w, h, d), selMat, x, y, z, inner, false); o.visible = false; o.userData.pick = name; pickTargets.push(o); }
    group.userData = { name, top: inner.position.y + top }; if (label) blocks.push(group);
    entries.set(name, { group, shells: addShells(inner, edge), mats, targetY: 0, label: null });
  }

  // ---------- blocos ----------
  const FH = 2.75, WALLH = 11, HD = 14.5, DEP = 8, STEP = 2.02, BAL = .95;     // pé-direito, altura, meia-largura, ala, recuo e sacada
  const roofY = z => WALLH + .04 + (HD - Math.abs(z)) * .15;                   // água de fora, i = 15%
  const rib = ribTex(), beds = []; let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function profile(w, z0, z1, y0, s, m, x, inner) {                         // corpo da ala: a parede sobe até encostar na cobertura
    const sh = new THREE.Shape([[z0, y0], [z1, y0], [z1, roofY(z1)], [z0, roofY(z0)]].map(([z, y]) => new THREE.Vector2(-z * s, y)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); geo.rotateY(Math.PI / 2);
    const o = shell(add(geo, m, x, 0, 0, inner)); o.userData.wall = true; return o;
  }
  function makeBlock(b) {
    const o = makeGroup((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.floor), { group, inner, kit } = o;
    const L = b.mods.reduce((a, c) => a + c, 0), W = (b.x1 - b.x0) * K, voids = b.voids || VOIDS5, X = x => x - L / 2;
    const wall = mat(C.wall), slabM = mat(C.slab), frameM = mat(C.frame), metal = mat(C.metal, { roughness: .6 }), railW = mat(C.rail), railD = mat(C.railDark);
    const glass = mat(C.glass, { roughness: .12, metalness: .35 }), panel = mat(C.glassRail, { transparent: true, opacity: .5, roughness: .25 }), leafD = mat(0xD9D0C2);
    const local = (x, y) => [px(x) - group.position.x, pz(y) - group.position.z], ground = (x, z) => G((x + group.position.x) / K + OX, (z + group.position.z) / K + OZ) - inner.position.y;
    const glazed = (w, h, x, y, z, s, leaves = 2) => {                     // esquadria: marco escuro e folhas de vidro
      kit.box(frameM, w, h, .08, x, y, z); const lw = (w - .1) / leaves;
      for (let i = 0; i < leaves; i++) kit.box(glass, lw - .09, h - .16, .06, x - w / 2 + .05 + lw * (i + .5), y, z + s * .035);
    };

    let mx = 0;
    const edges = [0]; b.mods.forEach((w, k) => edges.push(edges[k] + w));
    // canteiros da circulação térrea, com as curvas das plantas baixas: ondas, voltas de esquina e meias-luas das lojas
    const lim = x => { const k = clamp(edges.findIndex(e => x < e) - 1, 0, b.mods.length - 1); return HD - (b.out[x <= 0 ? 0 : k] ? 0 : STEP) - DEP; };
    const at = ([cx, cz, r], t) => [cx + r * Math.sin(t), cz - r * Math.cos(t)], free = ([x, z]) => z < lim(x) - .01;
    const arm = (c, dir, end = Math.PI * .9) => { const p = []; for (let t = 0; t <= end; t += .13) { const q = at(c, dir * t); if (!free(q)) { let lo = t - .13, hi = t; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (free(at(c, dir * m))) lo = m; else hi = m; } p.push(at(c, dir * lo)); break; } p.push(q); } return p; };   // termina encostado na parede
    const round = c => [...arm(c, -1).reverse(), ...arm(c, 1).slice(1)];
    const wave = (a, v, d) => { const ang = (o, p) => Math.atan2(p[0] - o[0], o[1] - p[1]), p = arm(a, -1).reverse(), t1 = ang(a, v), t2 = ang(v, a), t3 = ang(v, d) - Math.PI * 2, t4 = ang(d, v); for (let k = 1; k <= 10; k++) p.push(at(a, t1 * k / 10)); for (let k = 1; k <= 18; k++) p.push(at(v, t2 + (t3 - t2) * k / 18)); for (let k = 1; k <= 10; k++) p.push(at(d, t4 * (1 - k / 10))); return [...p, ...arm(d, 1).slice(1)]; };
    const PLAN = { 'Tucunaré': [[wave([7.62, 4.65, 2.53], [13.08, 1.39, 3.82], [18.53, 4.65, 2.53]), round([25.52, 5.23, 2.48]), round([31.26, 6.5, 1.12])]],
      'Açaí': [[wave([16.17, 4.62, 2.55], [21.6, 1.33, 3.82], [27, 4.62, 2.55]), round([9.11, 5.18, 2.46]), round([35.08, 5.27, 1.99]), round([3.42, 6.5, 1.1]), round([39.9, 6.5, 1.1])]],
      'Cupuaçu': [[round([8.39, 5.41, 2.05]), round([34.2, 5.22, 2.49]), round([3.42, 6.5, 1.1]), round([39.9, 6.5, 1.1])], [round([16.35, 5.47, 2.39]), round([27.04, 5.47, 2.39])]] }[b.name.slice(6)];
    const BEDS = s => [...PLAN[0], ...(s > 0 && PLAN[1] || [])];
    // vãos livres entre os canteiros num trecho [x0, x1] da parede: é ali que a planta põe as portas
    const freeGap = (s, x0, x1) => { let g = [[x0, x1]]; for (const f of BEDS(s)) { const a = f[0][0], c = f[f.length - 1][0]; g = g.flatMap(([u, v]) => a >= v || c <= u ? [[u, v]] : [[u, a], [c, v]].filter(([m, n]) => n - m > .2)); } return g.sort((p, q) => q[1] - q[0] - p[1] + p[0])[0] || [x0, x0]; };
    b.mods.forEach((w, k) => {
      for (const s of [-1, 1]) {
        const use = (s < 0 ? b.north : b.south)[k], out = HD - (b.out[k] ? 0 : STEP), inn = out - DEP, back = out - BAL, x = X(mx), open = use === 'open';
        profile(w, inn, back, open ? FH : 0, s, wall, x, inner);
        const zf = s * (back + BAL / 2), col = (x0, x1, y0, y1) => kit.box(wall, x1 - x0, y1 - y0, BAL, x + (x0 + x1) / 2, (y0 + y1) / 2, zf);
        const first = open ? FH : 0, topY = roofY(out);
        const s1 = [.2, 3.9], bath = [3.9, 5.98], s2 = [5.98, w - .2];
        col(0, .2, first, topY); col(w - .2, w, first, topY); col(bath[0], bath[1], FH, topY);
        for (let i = 0; i <= 3; i++) {
          const y = i * FH;
          if (i) {
            kit.box(slabM, w, .2, BAL + .04, x + w / 2, y - .1, zf + s * .02);
            for (const [a, c] of [s1, s2]) balcony(a, c, y);
            glazed(1.55, 2.1, x + 2.85, y + 1.05, s * (back + .03), s); glazed(1.15, 1.1, x + 1.1, y + 1.55, s * (back + .03), s);
            glazed(1.55, 2.1, x + (s2[0] + s2[1]) / 2, y + 1.05, s * (back + .03), s);
            glazed(.8, .42, x + 5.05, y + 2.05, s * (out + .02), s);
          } else if (use === 'apt') {
            col(3.9, 4.4, 0, FH); for (const [a, c] of [[.2, 3.9], [4.4, w - .2]]) { balcony(a, c, 0); }
            glazed(1.55, 2.1, x + 2.9, 1.05, s * (back + .03), s); glazed(1.55, 2.1, x + 5.6, 1.05, s * (back + .03), s);
          } else if (!open) {
            col(.2, w - .2, 0, FH);
            if (use === 'loja') for (const c of [2.2, w - 2.2]) glazed(1.2, 1, x + c, 1.55, s * (out + .02), s);
            else for (const c of [2.6, 4.4, 7]) { kit.box(frameM, .95, 2.15, .06, x + c, 1.08, s * (out + .02)); kit.box(slabM, .8, 2.02, .05, x + c, 1.05, s * (out + .04)); }
          }
          // lado de dentro: portas e janelas voltadas para a circulação; lojas com porta de vidro
          const zi = s * (inn - .03);
          const door = c => { kit.box(frameM, .95, 2.12, .06, x + c, y + 1.06, zi); kit.box(leafD, .78, 2, .05, x + c, y + 1.02, zi - s * .03); };
          if (i) { door(w * .3); glazed(1.2, 1.05, x + w * .12, y + 1.55, zi, -s); glazed(1.3, 1.05, x + w * .77, y + 1.55, zi, -s); }
          else if (use === 'apt') {
            const [u, v] = freeGap(s, mx + .2, mx + w - .2), c = clamp(4.45, u - mx + .6, v - mx - .6), has = v - u > 1.25; if (has) door(c);   // sem vão livre, a planta só tem janelas
            for (const [q, l] of [[w * .12, 1.2], [w * .77, 1.3]]) if (!has || Math.abs(q - c) > l / 2 + .55) glazed(l, 1.05, x + q, 1.55, zi, -s);
          } else if (use === 'loja') for (const [h0, h1] of [[.2, w / 2 - .08], [w / 2 + .08, w - .2]]) {
            const [u, v] = freeGap(s, mx + h0, mx + h1).map(q => q - mx), dw = Math.min(1.5, v - u - .3), left = u - h0 > h1 - v, [m, n] = left ? [h0, u] : [v, h1];
            glazed(dw, 2.1, x + (u + v) / 2, 1.05, zi, -s); if (n - m > .8) glazed(Math.min(1.1, n - m - .2), 1.05, x + (m + n) / 2, 1.55, zi, -s);
          }
          else if (use === 'wc') for (const c of [2, w - 2]) glazed(1.1, .8, x + c, 1.7, zi, -s);
        }
        function balcony(a, c, y) {
          const z = s * (out - .05), x0 = x + a, x1 = x + c;
          kit.box(panel, c - a, .8, .03, (x0 + x1) / 2, y + .52, z);
          for (const h of [.12, .38, .64, .9, 1.08]) kit.box(railD, c - a, h > 1 ? .08 : .045, .06, (x0 + x1) / 2, y + h, z);
        }
      }
      mx += w;
    });

    // lajes dos andares: passarela central de 4 m, vãos abertos com passagens e o recorte das escadas
    const SL = [[.55, 2.05], [2.35, 3.85]], ZA = -2.9, ZB = 2.15;             // faixas das escadas, a partir de cada ponta
    const slotX = (e, i) => { const [a, c] = SL[i % 2]; return e < 0 ? [X(a), X(c)] : [X(L - c), X(L - a)]; };
    const hole = (x0, z0, x1, z1) => new THREE.Path([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => new THREE.Vector2(...p)));
    for (let i = 1; i <= 3; i++) {
      const y = i * FH, sh = new THREE.Shape([[X(.02), -6.55], [X(L - .02), -6.55], [X(L - .02), 6.55], [X(.02), 6.55]].map(p => new THREE.Vector2(...p)));
      [-1, 1].forEach((s, j) => voids[j].forEach(([a, w]) => {
        const x0 = X(a), x1 = X(a + w), zi = s * 6.45; sh.holes.push(hole(x0, Math.min(s * 2, zi), x1, Math.max(s * 2, zi)));
        kit.rail(railW, [x0, y, s * 1.95], [x1, y, s * 1.95]);
        for (const x of [x0 - .05, x1 + .05]) { const k = edges.findIndex((e, n) => X(e) <= x && x < X(edges[n + 1])), zin = HD - (b.out[k] ? 0 : STEP) - DEP; kit.rail(railW, [x, y, s * 2], [x, y, s * zin]); }
      }));
      for (const e of [-1, 1]) {
        const [x0, x1] = slotX(e, i - 1), up = i % 2 ? 1 : -1; sh.holes.push(hole(x0, ZA, x1, ZB));
        const zs = up > 0 ? ZA : ZB, ze = up > 0 ? ZB : ZA, n = 16, run = (ze - zs) / n, y0 = y - FH;
        for (let t = 0; t < n; t++) kit.box(slabM, x1 - x0, .07, Math.abs(run) + .03, (x0 + x1) / 2, y0 + (t + 1) * FH / n - .04, zs + run * (t + .5));
        for (const x of [x0 + .05, x1 - .05]) { kit.bar(metal, .08, .28, [x, y0 + .02, zs], [x, y - .12, ze]); kit.rail(railW, [x, y0 + .15, zs], [x, y, ze], .95, [.3, .62, .95]); }
        for (const x of [x0 - .04, x1 + .04]) kit.rail(railW, [x, y, ZA], [x, y, ZB]);
        const k = e < 0 ? 0 : b.mods.length - 1, zin = HD - (b.out[k] ? 0 : STEP) - DEP;
        kit.rail(railW, [e * (L / 2 - .08), y, -zin], [e * (L / 2 - .08), y, zin]);
      }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }); geo.rotateX(Math.PI / 2); add(geo, slabM, 0, y, 0, inner);
    }

    // pilares metálicos da circulação e tesouras da cobertura central
    for (const e of edges) {
      const x = X(clamp(e, .2, L - .2));
      for (const s of [-1, 1]) kit.box(railW, .26, 13.1, .26, x, 6.5, s * 4.3);
    }
    const EAVE = 13.1, RIDGE = 14.62, half = 5.5, cy = z => RIDGE - Math.abs(z) / half * (RIDGE - EAVE);
    for (const e of [...edges, ...edges.slice(1).map((v, i) => (v + edges[i]) / 2)]) {
      const x = X(clamp(e, .15, L - .15)); kit.bar(metal, .12, .14, [x, EAVE + .02, -4.6], [x, EAVE + .02, 4.6]);
      for (const s of [-1, 1]) {
        kit.bar(metal, .1, .12, [x, cy(5.3) - .12, s * 5.3], [x, cy(0) - .12, 0]);
        [4.2, 2.8, 1.4].forEach((z, i, a) => { kit.box(metal, .07, cy(z) - EAVE, .07, x, (cy(z) + EAVE) / 2 - .06, s * z); kit.bar(metal, .06, .06, [x, EAVE, s * z], [x, cy(a[i + 1] || 0) - .12, s * (a[i + 1] || 0)]); });
      }
    }
    // coberturas: águas de fora mais baixas (15%) e a central elevada (30%), por onde sai o ar quente
    const rt = rib.clone(); rt.repeat.set(W / .9, 1); rt.needsUpdate = true;
    const roofM = mat(b.roof, { map: rt, roughness: .5, metalness: .15 }), soffit = mat(0xD8D2C6);
    const slope = (zA, yA, zB, yB) => {
      const len = Math.hypot(zB - zA, yB - yA);
      for (const s of [-1, 1]) { const r = shell(add(box(W, .16, len), [metal, metal, roofM, soffit, metal, metal], 0, (yA + yB) / 2 + .09, s * (zA + zB) / 2, inner)); r.rotation.x = s * Math.atan2(yA - yB, zB - zA); }
    };
    slope(4.75, roofY(4.75), 15.25, roofY(15.25)); slope(0, RIDGE, half, EAVE);

    // plataforma do térreo sobre pilotis, com fechamento do lado do estacionamento e guarda-corpo
    const zig = s => { const p = []; b.mods.forEach((w, k) => { const z = s * (HD + .8 - (b.out[k] || (b.straight && s < 0) ? 0 : STEP)), pl = b.out[k] ? .8 : -.8; p.push([X(edges[k]) - (k ? pl : .85), z], [X(edges[k + 1]) + (k < b.mods.length - 1 ? pl : .85), z]); }); return p; };
    const north = zig(-1), south = zig(1), ring = [...north, ...south.reverse()];
    const fl = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(p => new THREE.Vector2(...p))), { depth: .3, bevelEnabled: false }); fl.rotateX(Math.PI / 2); add(fl, slabM, 0, 0, 0, inner);
    const gaps = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], n = ring[(i + 1) % ring.length], len = Math.hypot(n[0] - p[0], n[1] - p[1]); if (len < .05) continue;
      kit.bar(slabM, .18, .5, [p[0], -.32, p[1]], [n[0], -.32, n[1]]);
      ring[i].seg = [[p[0], 0, p[1]], [n[0], 0, n[1]]];
      if (b.straight && p[1] < -HD && n[1] < -HD) kit.bar(wall, .16, 2.4, [p[0], -1.3, p[1] + .05], [n[0], -1.3, n[1] + .05]);
    }
    for (const e of edges) for (const z of [-HD + .6, -4.4, 4.4, HD - .6]) { const x = X(clamp(e, .3, L - .3)), g0 = ground(x, z) - .3; if (g0 < -.6) kit.box(wall, .42, -g0, .42, x, g0 / 2, z); }

    // rampas de acesso, com os trechos e as cotas das plantas
    if (b.name.endsWith('Tucunaré')) {
      const [rx, z1] = local(620, 583), z0 = z1 - 8.1; kit.ramp(slabM, railW, [rx, -.52, z0], [rx, 0, z1 - 1.2], 1.2, .3); kit.box(slabM, 2, .3, 1.3, rx - .3, -.15, z1 - .55); gaps.push([L / 2 + .85, z1 - .55, .9]);
    } else if (b.name.endsWith('Açaí')) {
      const [xa, zt] = local(806, 482), zb = zt + 9.4, xs = [xa, xa + 1.3, xa + 2.6]; // três lances em vaivém e o trecho final já dentro do bloco
      kit.ramp(wall, railW, [xs[0], -2.5, zt], [xs[0], -1.84, zb - 1.2], 1.2, 1.1, [1]); kit.box(wall, 2.5, 1.1, 1.2, xa + .65, -2.39, zb - .6);
      kit.ramp(wall, railW, [xs[1], -1.84, zb - 1.2], [xs[1], -1.23, zt + 1.2], 1.2, 1.7); kit.box(wall, 2.5, 1.7, 1.2, xa + 1.95, -2.08, zt + .6);
      kit.ramp(wall, railW, [xs[2], -1.23, zt + 1.2], [xs[2], -.61, zb - 1.2], 1.2, 2.3, [-1]); kit.box(wall, 1.2, 2.3, 1.2, xs[2], -1.76, zb - .6);
      kit.ramp(wall, railW, [xs[2] + .6, -.61, zb - .6], [xs[2] + 3.4, .02, zb - .6], 1.2, .9); gaps.push([-L / 2 - .85, zb - .6, .9]);
    } else {
      const [x0, z] = local(862, 779), z2 = z + 1.25, F = b.floor, run = 8.76; let x = x0;
      for (const [a, c] of [[64.8, 65.53], [65.53, 66.26], [66.26, 66.99]]) { kit.ramp(slabM, railW, [x, a - F, z], [x + run, c - F, z], 1.2, .25); kit.box(slabM, 1.2, .25, 1.2, x + run + .6, c - F - .125, z); x += run + 1.2; }
      kit.box(slabM, 1.2, .25, 2.5, x - .6, 66.99 - F - .13, z + .62); kit.rail(railW, [x, 66.99 - F, z - .6], [x, 66.99 - F, z2 + .6]);
      kit.ramp(slabM, railW, [x - 1.2, 66.99 - F, z2], [x - 1.2 - run, 0, z2], 1.2, .25, [1]); gaps.push([x - 1.2 - run - .9, z2 + .4, 1.5]);
      kit.box(slabM, 2, .25, 1.6, x - 2.2 - run, -.125, z2 + .2);
      for (let i = 0; i < 7; i++) { const xx = x0 + 3 + i * 4.2, t = clamp((xx - x0) / 29.9, 0, 1), y = 64.8 + t * 2.19 - F - .25, g0 = ground(xx, z) - .2; if (y - g0 > .3) kit.box(wall, .25, y - g0, .9, xx, (y + g0) / 2, z); }
    }
    for (const p of ring) if (p.seg) kit.railGaps(railW, ...p.seg, gaps);

    const curb = mat(0xD8CFC1), earth = mat(0x5F4632), V2 = p => new THREE.Vector2(...p);
    const flat = (pts, s, top, h, m) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => V2([X(x), s * z]))), { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); add(g, m, 0, top, 0, inner).castShadow = false; };
    for (const s of [-1, 1]) for (const front of BEDS(s)) {
      const a = front[0], z = front[front.length - 1], back = [[z[0], lim(z[0])], ...edges.filter(e => e > a[0] && e < z[0]).reverse().flatMap(e => [[e, lim(e + .01)], [e, lim(e - .01)]]), [a[0], lim(a[0])]], area = [...front, ...back];
      const ins = front.map((p, k) => { const u = front[Math.max(k - 1, 0)], v = front[Math.min(k + 1, front.length - 1)], dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * .16, p[1] + dx / l * .16]; });
      flat([...ins, ...back], s, .32, .32, earth); flat([...front, ...[...ins].reverse()], s, .46, .46, curb);
      const has = (x, y) => { let k = false; for (let i = 0, j = area.length - 1; i < area.length; j = i++) { const [xi, yi] = area[i], [xj, yj] = area[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) k = !k; } return k; };
      const xs = area.map(p => p[0]), zs = area.map(p => p[1]); let row = 0;
      for (let y = Math.min(...zs) + .3; y < Math.max(...zs); y += .46, row++) for (let x = Math.min(...xs) + (row % 2 ? .55 : .25); x < Math.max(...xs); x += .58) {
        const qx = x + (rnd() - .5) * .26, qz = y + (rnd() - .5) * .22; if (!has(qx, qz)) continue;
        const df = Math.min(...front.map(p => Math.hypot(p[0] - qx, p[1] - qz))), dw = Math.min(...back.slice(1).map((p, k) => { const o = back[k], ux = p[0] - o[0], uz = p[1] - o[1], t = clamp(((qx - o[0]) * ux + (qz - o[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); return Math.hypot(o[0] + ux * t - qx, o[1] + uz * t - qz); })); if (df < .36 || dw < .22) continue;
        const kind = df < .7 || dw < .42 ? 0 : dw < 1.15 && rnd() < .55 ? 2 : rnd() < .74 ? 1 : 0;       // borda baixa, folhas largas no meio, as altas junto da parede
        beds.push([group.position.x + X(qx), inner.position.y + (kind ? .31 : .42), group.position.z + s * qz, .85 + rnd() * .4, rnd() * 6.283, kind, Math.min(dw - .03, kind ? df + .1 : df - .02)]);
      }
    }
    kit.flush([panel]);
    register(b.name, o, [[W, 15, 30.5, 0, 7.3, 0]], 15.6, true);
  }
  BLOCKS.forEach(makeBlock);

  // ---------- lavanderia pública: duas águas desencontradas, frente de vidro e cobogó nos fundos ----------
  const woodM = mat(C.wood), whiteM = mat(C.wall), brick = mat(0xC98A6B);
  {
    const o = makeGroup(726, 521, 65.4), { inner, kit } = o, w = 6.25, d = 9, wl = mat(C.wall), fr = mat(C.frame), gl = mat(C.glass, { roughness: .1, metalness: .3 }), rf = mat(0xCFCBC2), br = mat(0xB9AFA2), cb = mat(0xC98A6B);
    shell(add(box(w, 3, d), wl, 0, 1.5, 0, inner)).userData.wall = true; kit.box(br, w + .1, .9, d + .1, 0, -.25, 0);
    kit.box(fr, 4.2, 2.5, .1, 0, 1.5, d / 2 + .02); for (const x of [-1.38, 0, 1.38]) kit.box(gl, 1.28, 2.34, .08, x, 1.5, d / 2 + .05);
    kit.box(cb, 2.6, 2.2, .1, 0, 1.6, -d / 2 - .02); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) kit.box(fr, .26, .26, .06, -1.04 + i * .52, .8 + j * .52, -d / 2 - .06);
    for (const s of [-1, 1]) for (const z of [-2.6, 1.6]) { kit.box(fr, .08, 1.1, 1.8, s * (w / 2 + .02), 1.75, z); kit.box(gl, .06, .96, 1.64, s * (w / 2 + .05), 1.75, z); }
    const r1 = shell(add(box(7.5, .18, 5.2), rf, 0, 3.22, 2.4, inner)); r1.rotation.x = .06;
    kit.box(wl, 5.6, .75, 3.6, 0, 3.4, -1.7); for (let i = 0; i < 5; i++) { kit.box(fr, .98, .46, .06, -2.08 + i * 1.04, 3.62, .13); kit.box(gl, .86, .34, .05, -2.08 + i * 1.04, 3.62, .16); }
    const r2 = shell(add(box(7.5, .18, 5.6), rf, 0, 3.8, -2.2, inner)); r2.rotation.x = -.06;
    kit.ramp(br, mat(C.rail), [-w / 2 - .7, -.4, 3.4], [-w / 2 - .7, 0, .9], 1.2, .25, [-1]); kit.box(br, 1.3, .25, 1.57, -w / 2 - .65, -.125, .1);
    kit.flush(); register('Lavanderia', o, [[7.5, 4.2, 10, 0, 2.1, 0]], 5);
  }

  // ---------- salão comunitário: deck, telhado de duas águas, pergolado com mesas e rampa ----------
  {
    const o = makeGroup(645, 1038, 64.7), { group, inner, kit } = o, wl = mat(C.wall), wd = mat(C.wood), dk = mat(0xB88A62), rl = mat(C.rail), fr = mat(C.frame), gl = mat(C.glass, { roughness: .1, metalness: .3 }), rf = mat(0xD5CFC2), st = mat(0xCFC7B8);
    const lx = x => px(x) - group.position.x, lz = y => pz(y) - group.position.z;
    const ds = new THREE.Shape([[580, 953], [687, 953], [687, 936], [776, 936], [776, 1127], [580, 1127]].map(([x, y]) => new THREE.Vector2(lx(x), lz(y))));
    const dg = new THREE.ExtrudeGeometry(ds, { depth: .3, bevelEnabled: false }); dg.rotateX(Math.PI / 2); add(dg, dk, 0, 0, 0, inner);
    for (let i = 0; i < 7; i++) for (const y of [960, 1040, 1120]) kit.box(wd, .3, 1.4, .3, lx(586 + i * 31), -.9, lz(y));
    const W = 7.8, D = 13.4, sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, 3.1], [0, 4.55], [-W / 2, 3.1]].map(p => new THREE.Vector2(...p)));
    const body = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false }); body.translate(0, 0, -D / 2); shell(add(body, wl, 0, 0, 0, inner)).userData.wall = true;
    for (const s of [-1, 1]) { const r = shell(add(box(5.05, .16, 15.2), rf, s * 2.36, 3.86, 0, inner)); r.rotation.z = -s * Math.atan2(1.45, W / 2); }
    for (const s of [-1, 1]) for (const z of [-4.4, 0, 4.4]) { kit.box(fr, .08, 1.3, 2, s * (W / 2 + .02), 1.75, z); kit.box(gl, .06, 1.14, 1.84, s * (W / 2 + .05), 1.75, z); }
    kit.box(fr, 2.1, 1.5, .08, .8, 1.8, D / 2 + .02); for (const x of [-.65, 0, .65]) kit.box(gl, .58, 1.34, .06, .8 + x, 1.8, D / 2 + .05);
    kit.box(fr, 1.8, 2.2, .08, 0, 1.1, -D / 2 - .02); for (const x of [-.43, .43]) kit.box(gl, .78, 2.04, .06, x, 1.1, -D / 2 - .05);
    const pA = lx(722), pB = lx(752), z0 = lz(951), z1 = lz(1116);
    for (let i = 0; i < 6; i++) for (const x of [pA, pB]) kit.box(wd, .18, 2.7, .18, x, 1.35, z0 + (z1 - z0) * i / 5);
    for (const x of [pA, pB]) kit.box(wd, .16, .24, z1 - z0 + .5, x, 2.75, (z0 + z1) / 2);
    for (let i = 0; i <= 30; i++) kit.box(wd, pB - pA + .7, .14, .1, (pA + pB) / 2, 2.94, z0 + (z1 - z0) * i / 30);
    for (let i = 0; i < 6; i++) { const z = z0 + (z1 - z0) * (i + .5) / 6, x = (pA + pB) / 2; kit.box(wd, .85, .07, .85, x, .74, z, .78); kit.box(fr, .1, .72, .1, x, .36, z); for (const [dx, dz] of [[-.75, 0], [.75, 0], [0, .75], [0, -.75]]) kit.box(fr, .4, .45, .4, x + dx, .23, z + dz); }
    kit.box(st, 1.7, .55, lz(1120) - lz(958), lx(767), .27, (lz(1120) + lz(958)) / 2);
    const g = [[lx(730), lz(936), 1.6], [lx(580), lz(1020), .9]], ring = [[580, 953], [687, 953], [687, 936], [776, 936], [776, 1127], [580, 1127]].map(([x, y]) => [lx(x), 0, lz(y)]);
    ring.forEach((p, i) => kit.railGaps(rl, p, ring[(i + 1) % ring.length], g));
    kit.ramp(st, rl, [lx(573), -.78, lz(1127)], [lx(573), 0, lz(1030)], 1.2, .3); kit.box(st, 1.3, .3, 1.4, lx(573), -.15, lz(1022));
    kit.flush(); register('Salão comunitário', o, [[9.3, 5, 15.2, 0, 2.4, 0], [6, 3, 16, 9, 1.5, 0]], 6);
  }

  // ---------- campo ----------
  {
    const o = makeGroup(286.5, 947.5, 63.98), { group, inner, kit } = o, turf = mat(0x7FB47A), ln = new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), wh = mat(0xFFFFFF), wd = mat(C.wood), pole = mat(0xDEDBD4);
    const lx = x => px(x) - group.position.x, lz = y => pz(y) - group.position.z, line = (x0, y0, x1, y1) => kit.box(ln, Math.max(.12, Math.abs(x1 - x0) * K), .02, Math.max(.12, Math.abs(y1 - y0) * K), lx((x0 + x1) / 2), .07, lz((y0 + y1) / 2));
    shell(add(box(183 * K + .8, .12, 295 * K + .8), turf, 0, 0, 0, inner, false));
    for (const [a, b, c, d] of [[195, 800, 378, 1095], [219, 800, 336, 853], [219, 1042, 336, 1095]]) { line(a, b, c, b); line(a, d, c, d); line(a, b, a, d); line(c, b, c, d); } line(195, 947, 378, 947);
    const circ = add(new THREE.RingGeometry(3.9, 4.02, 44), ln, 0, .085, 0, inner, false); circ.rotation.x = -Math.PI / 2;
    for (const [y, s] of [[803, -1], [1092, 1]]) {
      const z = lz(y); for (const x of [-2.5, 2.5]) { kit.box(wh, .12, 2.3, .12, x, 1.15, z); kit.bar(wh, .06, .06, [x, 2.3, z], [x, .05, z + s * 1.3]); } kit.box(wh, 5.1, .12, .12, 0, 2.3, z);
      for (let i = 1; i < 8; i++) kit.bar(wh, .03, .03, [-2.5 + i * .625, 2.3, z], [-2.5 + i * .625, .05, z + s * 1.3]);
    }
    for (const y of [833, 893, 970, 1038]) { kit.box(wd, .5, .07, 1.8, lx(391), .45, lz(y)); kit.box(wd, .07, .5, 1.8, lx(394), .75, lz(y)); kit.box(wd, .4, .45, .1, lx(391), .22, lz(y) - .7); kit.box(wd, .4, .45, .1, lx(391), .22, lz(y) + .7); }
    for (const [x, y, s] of [[380, 811, -1], [187, 887, 1], [381, 942, -1], [185, 1003, 1], [380, 1088, -1]]) { kit.box(pole, .14, 7, .14, lx(x), 3.5, lz(y)); kit.box(pole, 1.6, .1, .12, lx(x) + s * .8, 7, lz(y)); kit.box(ln, .6, .08, .4, lx(x) + s * 1.7, 6.95, lz(y)); }
    kit.flush(); register('Campo', o, [[17.5, .5, 27.8, 0, .1, 0]], 3);
  }

  // ---------- espaço pet: passarela de obstáculos da prancha humanizada ----------
  const PET = G(431, 864), PETH = .7;
  {
    const o = makeGroup(431, 864, PET + 64), { group, inner, kit } = o, blue = mat(0x86B7D1), pink = mat(0xE3AEB8), org = mat(0xDD9C74), post = mat(0xF4EBDA);
    const lx = x => px(x) - group.position.x, lz = y => pz(y) - group.position.z;
    const ramp = (y0, h0, y1, h1, w, m) => { const L = Math.abs(y1 - y0) * K, a = Math.atan2(h1 - h0, L), e = shell(add(box(w, .1, Math.hypot(L, h1 - h0)), m, 0, (h0 + h1) / 2 - .05, lz((y0 + y1) / 2), inner)); e.rotation.x = -a; };
    ramp(817, .08, 845, PETH, 1.3, blue); ramp(845, PETH, 868, PETH, 1, pink); ramp(885, PETH, 910, .08, 1.3, blue);
    shell(add(box(1.9, PETH, 17 * K), org, 0, PETH / 2, lz(876.5), inner)); shell(add(box(15 * K, .35, 15 * K), pink, lx(449.5), .17, lz(876.5), inner));
    for (const y of [846, 857]) for (const e of [-.42, .42]) kit.box(post, .1, PETH - .05, .1, e, PETH / 2 - .05, lz(y));
    for (let i = 1; i < 6; i++) { const t = i / 6; kit.box(post, 1.2, .04, .06, 0, .1 + t * (PETH - .08), lz(817 + 28 * t)); kit.box(post, 1.2, .04, .06, 0, .1 + t * (PETH - .08), lz(910 - 25 * t)); }
    kit.flush(); register('Espaço pet', o, [[6, 1.4, 12.4, 2, .6, -.9]], 2, false, .13); entries.get('Espaço pet').flat = true;
  }
  const petY = (X, Z) => {                                                 // altura do piso ali, contando a passarela
    const x = X / K + OX, y = Z / K + OZ, g = G(x, y); if (Math.abs(x - 431) > 8 || y < 817 || y > 910) return g;
    return Math.max(g, PET + (y < 845 ? .08 + (y - 817) / 28 * (PETH - .08) : y < 885 ? PETH : PETH - (y - 885) / 25 * (PETH - .08)));
  };

  // ---------- caixas-d'água, área coberta, playground, academia, praça ----------
  const site = new Kit(scene), tankM = mat(0xE4E0D8), Y = (x, y) => G(x, y);
  for (const [x, y] of [[173, 644], [1348, 825]]) {
    const g = Y(x, y), X = px(x), Z = pz(y);
    add(new THREE.CylinderGeometry(.65, .65, 6.9, 20), tankM, X, g + 3.3, Z); add(new THREE.CylinderGeometry(1.3, .65, .7, 24), tankM, X, g + 7, Z); add(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 24), tankM, X, g + 8.95, Z);
    for (let i = 0; i < 8; i++) site.box(tankM, .06, .95, .06, X + Math.cos(i * .785) * 1.15, g + 11, Z + Math.sin(i * .785) * 1.15);
  }
  { const g = Y(165, 712); add(box(5.4, 2.7, 4.4), whiteM, px(165.5), g + 1.2, pz(711.5)); add(box(6.3, .2, 5.2), mat(0xC9B79A), px(165.5), g + 2.65, pz(711.5)); }
  const col3 = [0xC0473C, 0x3F78AE, 0xE5B94E, 0x5E9E86].map(c => mat(c));
  const wheel = new THREE.Group();
  { // playground: torre com escorregador e ponte, gira-gira, escorregador menor e trepa-trepa
    const g = Y(600, 790), X = px(600), Z = pz(788);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) site.box(woodM, .2, 3.6, .2, X + a, g + 1.8, Z + b);
    site.box(woodM, 2.3, .16, 2.3, X, g + 1.5, Z); for (const s of [-1, 1]) site.box(woodM, 2.2, .8, .08, X, g + 2, Z + s); const cap = add(new THREE.ConeGeometry(1.95, 1.1, 4), col3[3], X, g + 4.1, Z); cap.rotation.y = Math.PI / 4;
    site.bar(col3[2], .9, .1, [X, g + 1.55, Z + 1.1], [X, g + .25, Z + 3.9]); for (let i = 0; i < 9; i++) site.box(woodM, .3, .1, .9, X - 1.4 - i * .42, g + 1.45 - Math.sin(i / 8 * 3.14) * .3, Z);
    for (const s of [-1, 1]) site.box(woodM, .16, 2.4, .16, X - 5, g + 1.2, Z + s * .7);
    const g2 = Y(562, 835); wheel.position.set(px(562), g2, pz(835)); scene.add(wheel); add(new THREE.CylinderGeometry(1.55, 1.55, .14, 6), col3[1], 0, .35, 0, wheel); const wk = new Kit(wheel); for (let i = 0; i < 3; i++) wk.box(col3[2], 1.9, .07, .07, 0, 1, 0, i * 1.047); wk.box(col3[0], .1, .9, .1, 0, .6, 0); wk.flush([col3[2], col3[0]]);
    const g3 = Y(518, 865); site.bar(col3[2], .6, .08, [px(506), g3 + 1.5, pz(865)], [px(536), g3 + .2, pz(865)]); site.box(col3[0], .7, 1.5, .6, px(502), g3 + .75, pz(865));
    const g4 = Y(547, 908); for (const x of [537, 547, 557]) { site.box(col3[0], .1, .1, 3.4, px(x), g4 + 1.7, pz(908), .12); for (const s of [-1, 1]) site.box(col3[0], .1, 1.7, .1, px(x) + s * .2, g4 + .85, pz(908) + s * 1.6); }
  }
  [[426, 962, 1], [426, 985, 1], [475, 962, 0], [475, 985, 1], [434, 1006, 1], [432, 1035, 0], [467, 1038, 1], [506, 1014, 0], [506, 1040, 1]].forEach(([x, y, c], i) => {   // academia ao ar livre
    const g = Y(x, y), X = px(x), Z = pz(y); site.box(col3[c], .12, 1.7, .12, X, g + .85, Z); site.box(col3[c], 1.1, .1, .1, X, g + 1.65, Z, i); site.box(col3[1 - c], .5, .1, .4, X + .35, g + .6, Z); site.box(col3[c], .9, .08, .5, X, g + .1, Z);
  });
  { const g = Y(490, 1107); for (const x of [454, 526]) site.box(tankM, .05, .9, 5, px(x), g + .5, pz(1107)); }
  const benchM = mat(0xC49A66), bench = (x, y, ry = 0) => { const g = Y(x, y), X = px(x), Z = pz(y), c = Math.cos(ry), s = Math.sin(ry); site.box(benchM, 1.8, .08, .5, X, g + .46, Z, ry); site.box(benchM, 1.8, .42, .07, X + s * -.24, g + .78, Z - c * .24, ry); for (const e of [-.7, .7]) site.box(tankM, .12, .46, .45, X + c * e, g + .23, Z - s * e, ry); };
  bench(709, 622); bench(740, 622); bench(709, 674, Math.PI); bench(740, 674, Math.PI);
  [[718, 685], [723, 685], [728, 685], [733, 685]].forEach(([x, y], i) => site.box(i === 1 ? mat(C.frame) : tankM, .38, .8, .38, px(x), Y(x, y) + .55, pz(y)));

  // carros nas vagas a 45 graus
  const spots = [[351, 390, 0x6E9BA0], [427, 390, 0xE8DDC4], [1010, 391, 0x5C8FB8], [1087, 391, 0xF4F1EA], [1125, 391, 0x55585A], [971, 391, C.ochre]];
  parkCars(scene, spots.map(([x, y, c], i) => { const a = x + 19, b = y - 32; return [px(a), Y(a, b) + .02, pz(b), Math.PI * .75, c, i % 2 ? 'seda' : 'hatch']; }));
  for (const [x, y] of [[436, 262], [1060, 262], [728, 656], [860, 762], [1040, 762], [1230, 762], [690, 930], [805, 1130], [450, 1143], [250, 1143], [1000, 1143], [1200, 1143]]) { const g = Y(x, y); site.box(tankM, .08, 5.4, .08, px(x), g + 2.7, pz(y)); site.box(whiteM, .34, .3, .34, px(x), g + 5.45, pz(y), .78); }
  site.flush();

  // ---------- vegetação (verde.js) e fechamento do terreno ----------
  const green = plant({ scene, G, px, pz, K, small, beds, ochre: 0xB98A5C });
  { // fechamento baixo e escuro dos renders, na linha do lote; abre nos dois acessos de carros e nos dois de pedestres
    const slats = canvasTex(64, 8, (g, w, h) => { const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, '#fff'); k.addColorStop(.62, '#e4e4e4'); k.addColorStop(.7, '#6b6b6b'); k.addColorStop(.86, '#6b6b6b'); k.addColorStop(1, '#fff'); g.fillStyle = k; g.fillRect(0, 0, w, h); }, 12, 1);
    const kit = new Kit(scene), panel = mat(0x5A6762, { map: slats }), post = mat(0x47534F), H = 1.8;
    for (const [x0, y0, x1, y1] of [[265, 225, 700, 225], [741, 225, 1343, 225], [1408, 225, 1442, 225], [1442, 225, 1383, 754], [1379, 795, 1303, 1481], [1303, 1481, 45, 1481], [45, 1481, 127, 740], [133, 682, 184, 225], [184, 225, 201, 225]]) {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) * K / 2.5)), at = i => { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; return [px(x), G(x, y), pz(y)]; };
      for (let i = 0; i <= n; i++) {
        const p = at(i); kit.box(post, .12, H + .1, .12, p[0], p[1] + H / 2, p[2]); if (i === n) break;
        const e = at(i + 1); kit.bar(panel, .06, H - .12, [p[0], p[1] + H / 2, p[2]], [e[0], e[1] + H / 2, e[2]]); kit.bar(post, .1, .07, [p[0], p[1] + H, p[2]], [e[0], e[1] + H, e[2]]);
      }
    }
    kit.flush();
  }
  renderer.shadowMap.needsUpdate = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const people = createPeople({ scene, G, px, pz, K, reduce, pet: petY, wheel });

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
      e.targetY = isSel && !e.flat ? 1.2 : 0;
      for (const [m, base] of e.mats) m.color.copy(base).lerp(GREY, dim ? .6 : 0);
      if (e.label) {
        for (const [k, on] of [['selected', isSel], ['hover', isHov], ['dim', dim]]) e.label.classList.toggle(k, on);
        e.label.setAttribute('aria-pressed', String(isSel));
      }
    }
  }
  function setHover(name) {
    if (fly) name = null;                                                  // andando, o contorno de destaque riscaria o chão e as paredes
    if (name === hovered) return;
    hovered = name; renderer.domElement.classList.toggle('hovering', !!name); applyState();
  }
  function flyTo(pos, target, fov = FOV) {
    tween = { t: 0, fromF: camera.fov, toF: fov, fromP: camera.position.clone(), toP: pos, fromT: controls.target.clone(), toT: target };
  }
  function select(name) {
    selected = name;
    if (name) {
      endIntro(); leaveFly();
      info.querySelector('h4').textContent = name; info.querySelector('p').textContent = INFO[name] || '';
      info.hidden = false; hint.classList.add('hide'); setSpin(false); mark(null);
      const c = entries.get(name).group;
      const to = new THREE.Vector3(c.position.x, c.userData.top * .5, c.position.z), from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      flyTo(orbit(fitRadius() * (c.userData.top > 12 ? .52 : entries.get(name).flat ? .2 : .34), clamp(from.phi, .5, 1.12), from.theta, to), to);   // sempre de fora e do alto, mesmo saindo da vista do chão
    } else info.hidden = true;
    applyState();
  }
  info.querySelector('.close').addEventListener('click', () => select(null));
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !open) return; if (selected) select(null); else if (document.activeElement === renderer.domElement) renderer.domElement.blur(); });

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickTargets, false)[0]?.object.userData.pick ?? null;
  }
  let downAt = null, grabbed = false, moveQueued = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; grabbed = false; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (intro || fly || !downAt || grabbed || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const name = pick(e); select(name && name !== selected ? name : null);   // clicar no vazio desmarca
  });
  renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || intro) return;
    if (!moveQueued) requestAnimationFrame(() => { setHover(pick(moveQueued)); moveQueued = null; });
    moveQueued = e;
  });
  renderer.domElement.addEventListener('pointerleave', () => { moveQueued = null; setHover(null); });

  // ---------- vistas ----------
  const POL = .98, AZ = -.6, HOME = new THREE.Vector3(BX - 5, -1, BZ + 14);
  const FOV = 32, halfV = () => Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  // Menor distância em que os cantos da base cabem na tela (em tela estreita, deixa as pontas saírem um pouco)
  const probe = new THREE.PerspectiveCamera(), corners = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) corners.push(new THREE.Vector3(BX + x * (BW + 3) / 2, BASE - 1.4, BZ + z * (BD + 3) / 2));
  corners.push(new THREE.Vector3(px(241), 17.5, pz(412)), new THREE.Vector3(px(1300), 20, pz(414)));
  let fitFor = 0, fitVal = 200;
  function fitRadius() {
    if (fitFor === camera.aspect) return fitVal;
    probe.fov = FOV; probe.aspect = camera.aspect; probe.near = 5; probe.far = 2000; probe.updateProjectionMatrix();
    const maxX = camera.aspect < 1 ? 1.22 : .94, maxY = .93;
    for (fitVal = 120; fitVal < 700; fitVal += 4) {
      probe.position.copy(orbit(fitVal, POL, AZ, HOME)); probe.lookAt(HOME); probe.updateMatrixWorld();
      if (corners.every(c => { v3.copy(c).project(probe); return Math.abs(v3.x) < maxX && Math.abs(v3.y) < maxY; })) break;
    }
    fitFor = camera.aspect; return fitVal;
  }
  const planHeight = () => Math.max(PLAN_H * K, PLAN_W * K / camera.aspect) / 2 / halfV() + 2; // vista de cima do tamanho da prancha
  const orbit = (rad, pol, az, t) => new THREE.Vector3().setFromSphericalCoords(rad, pol, az).add(t);
  const wide = t => Math.min(74, Math.max(38, THREE.MathUtils.radToDeg(2 * Math.atan(t / camera.aspect))));   // em tela estreita a lente abre, para não cortar os lados
  const VIEWS = {
    perspectiva: () => [orbit(fitRadius(), POL, AZ, HOME), HOME.clone()],
    topo: () => { const t = new THREE.Vector3(BX, 0, BZ), h = Math.max(BD, BW / camera.aspect) / 2 / halfV(); return [orbit(h * 1.08, .0001, 0, t), t]; },
    rua: () => [new THREE.Vector3(px(712), G(712, 215) + 3.4, pz(168)), new THREE.Vector3(px(727), 4.4, pz(600)), wide(.66)],
    render: () => [new THREE.Vector3(px(728), G(728, 730) + 2.5, pz(742)), new THREE.Vector3(px(727), 3.1, pz(430)), wide(.8)],   // o mesmo lugar do render da imagem
  };
  function setSpin(on) { controls.autoRotate = on; if (on) view = null; spinBtn.textContent = on ? 'Pausar giro' : 'Girar'; }
  let view = null;                       // vista ativa; vira null quando a pessoa gira ou seleciona
  const mark = v => { view = v; viewBtns.forEach(b => { b.classList.toggle('active', b.dataset.view === v); b.setAttribute('aria-pressed', String(b.dataset.view === v)); }); };
  viewBtns.forEach(btn => btn.addEventListener('click', () => {
    endIntro(); leaveFly(); if (selected) select(null);
    setSpin(false); mark(btn.dataset.view); flyTo(...VIEWS[btn.dataset.view]());
  }));
  spinBtn.addEventListener('click', () => { const on = !controls.autoRotate; endIntro(); leaveFly(); setSpin(on); });
  controls.addEventListener('start', () => { setSpin(false); tween = null; mark(null); hint.classList.add('hide'); });

  // ---------- abertura: a prancha vira volume ----------
  const plan = document.getElementById('plan');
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
    if (e.ctrlKey || e.metaKey) { if (fly) { e.preventDefault(); e.stopPropagation(); fly.push = clamp(fly.push - e.deltaY * .01, -3, 3); } return; }
    e.stopPropagation();
    if (!open || intro || aim) return;
    wheelTip.classList.add('show'); clearTimeout(tipTimer); tipTimer = setTimeout(() => wheelTip.classList.remove('show'), 1400);
  }, { capture: true, passive: false });

  // ---------- andar pela maquete: W A S D ou setas, Q e E, Shift; arrastar olha em volta ----------
  // As letras valem com o foco em qualquer parte desta seção; as setas, só com a maquete em foco, para não travar a rolagem.
  const KEYS = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyQ: 'q', KeyE: 'e', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd', ShiftLeft: 'run', ShiftRight: 'run' };
  const section = document.getElementById('modelo'), held = new Set(), canvas = renderer.domElement;
  const caps = [...section.querySelectorAll('kbd[data-k]')];
  let fly = null, aim = false, soft = false;                                // aim: mouse travado; soft: o navegador recusou a trava
  const isDown = k => { for (const c of held) if (KEYS[c] === k) return 1; return 0; };
  const light = () => caps.forEach(c => c.classList.toggle('on', !!isDown(c.dataset.k)));
  const letGo = () => { held.clear(); light(); };
  const SOLID = [...BLOCKS.map(b => [px(b.x0) - 1.6, px(b.x1) + 1.6, pz(b.y0) - 1.6, pz(b.y1) + 1.6, b.floor - 64 + 16]),
    [px(726) - 5, px(726) + 5, pz(521) - 6.2, pz(521) + 6.2, 6], [px(645) - 6, px(645) + 6, pz(1038) - 8.8, pz(1038) + 8.8, 6]];
  const inside = (x, y, z) => SOLID.some(([a, b, c, d, t]) => x > a && x < b && z > c && z < d && y < t);
  const fw = new THREE.Vector3(), want = new THREE.Vector3();
  const heading = () => fw.set(-Math.sin(fly.yaw) * Math.cos(fly.pitch), Math.sin(fly.pitch), -Math.cos(fly.yaw) * Math.cos(fly.pitch));
  function startFly() {
    if (fly) return; setHover(null);
    endIntro(); tween = null; setSpin(false); mark(null); hint.classList.add('hide');
    camera.updateMatrixWorld(); camera.getWorldDirection(fw); const pitch = Math.asin(clamp(fw.y, -1, 1));
    if (fw.y < -.99) fw.setFromMatrixColumn(camera.matrixWorld, 1);         // olhando de cima: "frente" é o alto da tela
    fly = { yaw: Math.atan2(-fw.x, -fw.z), pitch: clamp(pitch, -1.5, .7), vel: new THREE.Vector3(), push: 0 }; controls.enabled = false;
  }
  function leaveFly() {
    setAim(false); if (!fly) return;
    fly = null; look = null; stage.classList.remove('loose'); letGo(); controls.enabled = true; camera.near = 1.5; camera.updateProjectionMatrix();
  }
  function flyStep(dt) {
    const p = camera.position, h = p.y - G(p.x / K + OX, p.z / K + OZ), ease = 1 - Math.exp(-dt * 9), f = heading();
    const lift = f.y * sstep(h, 2.6, 9), flat = Math.sqrt(1 - lift * lift), go = isDown('w') - isDown('s') + fly.push, side = isDown('d') - isDown('a'), up = isDown('e') - isDown('q');
    const sx = -Math.sin(fly.yaw), sz = -Math.cos(fly.yaw);
    want.set(sx * flat * go - sz * side, lift * go + up * .7, sz * flat * go + sx * side).multiplyScalar(clamp(h * .6, 4.5, 55) * (isDown('run') ? 2.2 : 1));
    fly.vel.lerp(want, ease); fly.push *= Math.exp(-dt * 7);
    const { x: vx, y: vy, z: vz } = fly.vel, free = inside(p.x, p.y, p.z), R = (x, z) => Math.hypot(x - BX, z - BZ);
    const ok = (x, y, z) => (free || !inside(x, y, z)) && (R(x, z) < 200 || R(x, z) <= R(p.x, p.z));
    if (ok(p.x + vx * dt, p.y, p.z)) p.x += vx * dt; if (ok(p.x, p.y, p.z + vz * dt)) p.z += vz * dt; if (ok(p.x, p.y + vy * dt, p.z)) p.y += vy * dt;   // desliza na parede em vez de atravessar
    p.y = clamp(p.y, G(p.x / K + OX, p.z / K + OZ) + 1.7, Math.max(240, p.y - Math.max(0, vy) * dt));
    if (fly.vel.lengthSq() > .05) camera.fov += (THREE.MathUtils.lerp(52, FOV, sstep(h, 6, 80)) - camera.fov) * (1 - Math.exp(-dt * 2.5));   // perto do chão a lente abre
    camera.near = clamp(h * .12, .3, 1.5); camera.updateProjectionMatrix();
    if (go && !look && !aim && fly.pitch < -.12) fly.pitch += (-.12 - fly.pitch) * (1 - Math.exp(-dt * 1.6)) * (1 - sstep(h, 3, 16));   // ao chegar ao chão, o olhar sobe para o horizonte
    camera.rotation.set(fly.pitch, fly.yaw, 0, 'YXZ');
    controls.target.copy(p).addScaledVector(heading(), f.y < -.05 ? clamp(p.y / -f.y, 27, 400) : 40);
  }
  section.addEventListener('keydown', e => {
    if (!open || !visible || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!KEYS[e.code] || (e.code.startsWith('Arrow') && document.activeElement !== canvas)) return;
    held.add(e.code); light(); if (KEYS[e.code] === 'run') return;
    e.preventDefault(); if (!fly) { startFly(); setAim(true); }              // começou a andar: o mouse trava e passa a virar a câmera sem arrastar
  });
  addEventListener('keyup', e => { held.delete(e.code); light(); });
  addEventListener('blur', letGo); section.addEventListener('focusout', e => { if (!section.contains(e.relatedTarget)) letGo(); });
  // Arrasto com o mouse: a câmera segue a mão, sem embalo. O ponteiro fica travado no lugar enquanto o botão está
  // pressionado; se o navegador recusar a trava, o arrasto vale na janela toda e continua girando na borda.
  const LOOK = .0028;                                                      // radianos por pixel ao andar
  let look = null, holding = false, edge = null;                           // look: última posição do ponteiro
  controls.mouseButtons.LEFT = null;                                       // o botão esquerdo é todo daqui; roda, botão direito e toque seguem no OrbitControls
  const isLocked = () => document.pointerLockElement === canvas;
  function turn(dx, dy) {
    if (fly) { fly.yaw -= dx * LOOK; fly.pitch = clamp(fly.pitch - dy * LOOK, -1.5, .7); }
    else if (controls.enabled) { const k = 2 * Math.PI * controls.rotateSpeed / canvas.clientHeight * (aim ? .45 : 1); controls._rotateLeft(dx * k); controls._rotateUp(dy * k); }
  }
  const edgeStep = dt => { if (edge && (soft || (holding && grabbed)) && !isLocked()) turn(edge[0] * 420 * dt, edge[1] * 420 * dt); };
  const release = () => { holding = false; look = edge = null; if (isLocked() && !aim) document.exitPointerLock(); };
  stage.addEventListener('pointerdown', e => {
    if (e.target !== canvas) return;
    if (e.pointerType === 'touch') leaveFly(); else canvas.focus({ preventScroll: true });
    if (e.pointerType !== 'mouse' || e.button !== 0 || intro) return;
    if (aim) { grabbed = true; return; }                                   // travado, clicar não seleciona
    holding = true; look = [e.clientX, e.clientY]; setSpin(false);
  }, { capture: true });
  addEventListener('pointermove', e => {
    if (!holding || e.pointerType !== 'mouse') return;
    if (!(e.buttons & 1)) return release();
    if (!grabbed) {                                                        // até 5 px ainda é clique
      if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) <= 5) return;
      grabbed = true; tween = null; mark(null); hint.classList.add('hide');
      try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* segue sem a trava */ }
    }
    if (isLocked()) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else turn(e.clientX - look[0], e.clientY - look[1]);
    look = [e.clientX, e.clientY];
    const side = (v, max) => v <= 1 ? -1 : v >= max - 2 ? 1 : 0, ex = side(e.clientX, innerWidth), ey = side(e.clientY, innerHeight);
    edge = ex || ey ? [ex, ey] : null;
  });
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, release);
  document.addEventListener('selectstart', e => { if (holding) e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => { 
    if (isLocked()) { if (aim) { soft = false; stage.classList.remove('soft'); } else if (!holding) document.exitPointerLock(); }   // soltou antes de a trava chegar
    else { freed = performance.now(); if (aim && !soft) setAim(false); }                                                          // Esc ou troca de janela
  });

  // ---------- mouse travado ao andar: fica preso no meio e vira a câmera sem arrastar; Esc solta, um clique volta a travar ----------
  const lockTip = document.getElementById('lock-tip'); let freed = -1e4;
  function askLock() {
    const fail = () => {
      if (!aim || isLocked()) return;
      if (performance.now() - freed < 1600) { freed = -1e4; setTimeout(() => aim && askLock(), 1400); return; }   // logo depois do Esc o navegador pede um intervalo
      soft = true; look = null; edge = null; stage.classList.add('soft');  // sem trava: o mouse gira sem segurar, e a margem da maquete continua girando
    };
    if (!canvas.requestPointerLock) return fail();
    try { const p = canvas.requestPointerLock(); if (p?.catch) p.catch(fail); else setTimeout(fail, 500); } catch { fail(); }
  }
  function setAim(on) {
    if (on === aim || (on && (!open || section.classList.contains('touch')))) return;
    aim = on; soft = false; look = edge = null; holding = false;
    stage.classList.toggle('aiming', on); stage.classList.remove('soft'); stage.classList.toggle('loose', !on && !!fly); lockTip.textContent = on ? 'Mova o mouse para olhar · Esc solta' : 'Clique para olhar com o mouse';
    if (on) { if (selected) select(null); endIntro(); tween = null; setSpin(false); mark(null); setHover(null); hint.classList.add('hide'); canvas.focus({ preventScroll: true }); askLock(); } else if (isLocked()) document.exitPointerLock();
    light();
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && aim) { setAim(false); e.stopImmediatePropagation(); }
    else if (aim && soft && !e.repeat) askLock();                          // a reserva tenta de novo a trava de verdade a cada tecla
  }, { capture: true });
  addEventListener('pointerdown', () => { if (aim && soft) askLock(); }, { capture: true });
  canvas.addEventListener('click', () => { if (fly && !aim && !grabbed) setAim(true); });   // depois do Esc, um clique volta a travar
  addEventListener('blur', () => setAim(false));
  addEventListener('pointermove', e => {
    if (!aim || e.pointerType !== 'mouse') return;
    if (isLocked()) return turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200));
    if (!soft) return;
    const r = stage.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height, push = t => t < .14 ? (t - .14) / .14 : t > .86 ? (t - .86) / .14 : 0;
    if (u < 0 || u > 1 || v < 0 || v > 1) { look = edge = null; return; }
    if (look) turn(e.clientX - look[0], e.clientY - look[1]); look = [e.clientX, e.clientY]; edge = [push(u), push(v) * .5];
  });
  document.addEventListener('pointerleave', () => { if (soft) look = edge = null; });
  stage.addEventListener('wheel', e => { if (!aim) return; e.preventDefault(); e.stopPropagation(); if (fly) fly.push = clamp(fly.push - Math.sign(e.deltaY) * .8, -2, 2); }, { passive: false, capture: true });

  // ---------- loop: só desenha com a maquete aberta e na tela ----------
  let lastFit = 0;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const f = fitRadius();                                               // mudou de formato: mantém o enquadramento
    if (lastFit && f !== lastFit && !intro && !fly) {
      if (view) { const [p, t, v = FOV] = VIEWS[view](); tween = null; camera.position.copy(p); controls.target.copy(t); camera.fov = v; camera.updateProjectionMatrix(); }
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
      camera.fov = THREE.MathUtils.lerp(tween.fromF, tween.toF, k); camera.updateProjectionMatrix();
      const L = THREE.MathUtils.lerp, turn = Math.atan2(Math.sin(sB.theta - sA.theta), Math.cos(sB.theta - sA.theta));
      controls.target.lerpVectors(tween.fromT, tween.toT, k);
      camera.position.setFromSphericalCoords(L(sA.radius, sB.radius, k), L(sA.phi, sB.phi, k), sA.theta + turn * k).add(controls.target);
      if (tween.t === 1) tween = null;
    }
    for (const e of entries.values()) {
      const dy = e.targetY - e.group.position.y;
      if (Math.abs(dy) > .002) { e.group.position.y += dy * Math.min(1, dt * 8); renderer.shadowMap.needsUpdate = true; }
    }
    people.update(dt); green.see(camera, view === 'render');
    edgeStep(dt);
    if (intro) driveIntro(dt); else if (fly) flyStep(dt); else controls.update(dt);
    renderer.render(scene, camera); placeLabels();
  }
  let visible = false, open = false, seen = false;
  const run = () => { clock.getDelta(); renderer.setAnimationLoop(open && visible && !document.hidden ? frame : null); };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);
  new ResizeObserver(resize).observe(stage);

  function goTo(name) {
    endIntro(); leaveFly(); if (selected) select(null);
    const [p, t, f = FOV] = VIEWS[name](); tween = null; setSpin(false); mark(name);
    camera.position.copy(p); controls.target.copy(t); camera.fov = f; camera.updateProjectionMatrix();
  }
  function openModel(at) {
    if (open) { if (at) goTo(at); return; }
    open = true; stage.classList.add('open'); resize();
    // no celular: deslizar na vertical rola a página; na horizontal gira; pinça aproxima
    renderer.domElement.style.touchAction = 'pan-y';
    if (!seen) {
      const [p, t] = VIEWS.perspectiva(); camera.position.copy(p); controls.target.copy(t); mark('perspectiva');
      if (!reduce) { intro = { t: 0 }; stage.classList.add('intro'); controls.enabled = false; controls.autoRotate = false; plan.style.opacity = 1; }
      else setSpin(false);
      seen = true;
    }
    if (at) goTo(at);
    frame(); run();
  }
  function closeModel() {
    if (!open) return;
    endIntro(); leaveFly(); select(null); open = false; stage.classList.remove('open'); run();
  }
  return { openModel, closeModel };
}
