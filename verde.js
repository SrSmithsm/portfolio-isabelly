// Vegetação da maquete: cada planta fica onde a implantação a desenha, com o tamanho da copa medido na prancha.
// As folhas são cartões recortados em malhas instanciadas: parecem folhagem e pesam menos que copas maciças.
import * as THREE from 'three';

const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const SALMON = 0xE8A58A, GOLD = 0xEBBE6A, OLIVE = 0xBDAE5C, TEAL = 0x74B9A2, LIME = 0x9CC67C, PALE = 0xC4CF86, PINK = 0xDDA3A2, TAN = 0xCDBB8B, AMBER = 0xE0AE66;

// árvores [x, y, raio da copa em px da implantação, cor]
const TREES = [
  [641, 331, 46, SALMON], [793, 338, 46, GOLD], [621, 881, 46, SALMON], [773, 860, 46, GOLD],                          // entrada e área central
  [1390, 357, 50, OLIVE], [1385, 440, 34, TEAL], [1384, 498, 33, PALE],                                                // faixa a leste do Açaí
  [129, 793, 33, LIME], [133, 880, 33, LIME], [123, 958, 33, LIME], [121, 1053, 33, LIME], [121, 1125, 33, LIME],       // ao lado do campo
];
const PLAZA = [[714, 742, 31, OLIVE], [741, 746, 28, OLIVE], [780, 725, 24, OLIVE]];                                    // ao sul da praça
// a mata ao sul: posições da prancha técnica; a humanizada só colore a primeira faixa
for (const [x, y] of [[112, 1197], [220, 1217], [360, 1206], [473, 1187], [658, 1210], [788, 1210], [1038, 1210], [1176, 1209], [1301, 1190]]) TREES.push([x, y, 33, TEAL]);
[[157, 1280], [300, 1254], [422, 1275], [508, 1282], [562, 1237], [706, 1279], [848, 1264], [933, 1252], [1129, 1264], [1255, 1256], [92, 1338], [200, 1353], [275, 1328], [364, 1324], [437, 1350], [608, 1316], [691, 1351], [810, 1365], [921, 1351], [997, 1344], [1093, 1328], [1255, 1345], [134, 1410], [267, 1433], [382, 1437], [526, 1385], [591, 1406], [848, 1427], [1130, 1416], [1243, 1415], [76, 1457], [473, 1454], [556, 1462], [667, 1460], [760, 1450], [951, 1438], [1033, 1455]]
  .forEach(([x, y], i) => TREES.push([x, y, 31 + (i * 7) % 5, i % 3 ? TEAL : LIME]));
// arvoretas coloridas que a prancha humanizada põe entre as árvores da borda da mata
const SMALL = [[168, 1195, 22, PINK], [264, 1199, 18, TAN], [291, 1197, 18, TAN], [404, 1194, 17, OLIVE], [431, 1197, 18, OLIVE], [604, 1200, 24, LIME], [728, 1213, 16, AMBER], [835, 1202, 20, PINK], [876, 1207, 18, TAN], [912, 1207, 20, TAN], [966, 1213, 20, AMBER], [1086, 1203, 21, PINK], [1120, 1206, 19, PINK]];

// palmeirinhas dos canteiros da entrada, da praça e do canto do espaço pet, uma a uma
const PALMS = [
  ...[[675, 303], [685, 300], [690, 304], [676, 312], [685, 314], [693, 312], [686, 322], [689, 328], [693, 338], [678, 354], [688, 349], [671, 344], [620, 303], [618, 352], [640, 356], [745, 300], [759, 300], [743, 310], [751, 312], [743, 321], [756, 321], [743, 334], [749, 336], [744, 350], [754, 352], [822, 302], [829, 309], [835, 302], [835, 320], [834, 330], [835, 354], [825, 345]].map(p => [...p, .72]),
  ...[[680, 632], [687, 617], [698, 604], [713, 599], [732, 600], [749, 605], [762, 614], [773, 629], [680, 665], [688, 680], [703, 693], [719, 699], [735, 696], [751, 691], [764, 680], [771, 666]].map(p => [...p, .7]),
  ...[[489, 778], [499, 778], [507, 779], [517, 776], [489, 788], [497, 788], [505, 790], [488, 799], [497, 799], [489, 813]].map(p => [...p, .7]),
  ...[[767, 999], [763, 1047], [767, 1092]].map(p => [...p, 1.25, 1.25]),                                            // jardineira do pergolado
];
// folhas largas: jardineira do pergolado e canteiro da academia, como nos renders
const BROAD = [[767, 964, 1, 1.25], [767, 979, 1, 1.25], [767, 1021, 1, 1.25], [767, 1034, 1, 1.25], [767, 1068, 1, 1.25], [767, 1111, 1, 1.25]];
const HEDGE = [];
for (let i = 0; i < 21; i++) { const x = 206 + i * 12.6; HEDGE.push([x, x < 330 ? 766 : 766 - (x - 330) * .115, .42]); }  // fileira ao sul do Tucunaré
for (let i = 0; i <= 9; i++) { const t = i / 9; HEDGE.push([488, 912 + 82 * t, .4], [489 + 45 * t, 912 + 82 * Math.pow(t, .85), .42], [490 + 44 * t, 995, .4]); }
for (let i = 0; i < 13; i++) HEDGE.push([424 + i * 8.6, 1056 + (i % 2) * 8, .62]);
for (let i = 0; i < 8; i++) HEDGE.push([524 + (i % 2) * 7, 1000 + i * 8, .52]);
for (const p of [[498, 942], [506, 958], [500, 976], [514, 978], [521, 986], [497, 962], [508, 988]]) BROAD.push([...p, .85, 0]);

// ---------- peças ----------
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const leafTex = () => tex(256, 256, g => {                                  // um punhado de folhas saindo do centro
  const r = rng(31);
  for (let ring = 0; ring < 5; ring++) for (let i = 0, n = 24 - ring * 4; i < n; i++) {
    const a = (i + r() * .8) / n * 6.283, d = 104 - ring * 22 + r() * 12 - (i % 3) * 7, l = 18 + r() * 7, v = 196 + ring * 8 + r() * 26 | 0;
    g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + (r() - .5) * 1.1);
    g.fillStyle = `rgb(${v},${v},${v - 10})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .8, l, 0); g.quadraticCurveTo(0, l * .8, -l, 0); g.fill(); g.restore();
  }
});
const frondTex = () => tex(256, 128, g => {                                 // folha de palmeira: nervura e folíolos largos, que não somem de longe
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) {
    const x = 10 + i * 17, l = 60 * Math.sin(.55 + i / 13 * 2.2), tx = Math.min(252, x + 30), ty = 64 + s * l;
    g.fillStyle = i % 2 ? '#fff' : '#dfe0cf'; g.beginPath(); g.moveTo(x - 7, 64); g.quadraticCurveTo(x + 2, 64 + s * l * .6, tx, ty); g.quadraticCurveTo(x + 21, 64 + s * l * .45, x + 9, 64); g.fill();
  }
  g.strokeStyle = '#eef0dc'; g.lineCap = 'round'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 64); g.lineTo(240, 64); g.stroke();
});

class Mesh3 {                                                              // junta triângulos com normal, uv e tom
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(pts, nor, uv, shade) { pts.forEach((v, i) => { this.p.push(...v); this.n.push(...(nor[i] || nor[0])); this.u.push(...(uv ? uv[i] : [.5, .5])); const s = Array.isArray(shade) ? shade[i] : shade; this.c.push(s, s, s); }); }
  quad(a, b, c, d, nor, sh, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { const N = nor.length === 4 ? nor : [nor[0], nor[0], nor[0], nor[0]], S = Array.isArray(sh) ? sh : [sh, sh, sh, sh]; this.tri([a, b, c], [N[0], N[1], N[2]], [uv[0], uv[1], uv[2]], [S[0], S[1], S[2]]); this.tri([a, c, d], [N[0], N[2], N[3]], [uv[0], uv[2], uv[3]], [S[0], S[2], S[3]]); }
  build() { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// copa de raio 1, com a base em y = 0: miolo escuro e cartões de folhas voltados para fora
function crown(seed, lobes, cards, size, coreDetail) {
  const r = rng(seed), m = new Mesh3(), mid = V(0, .5, 0), core = new THREE.IcosahedronGeometry(1, coreDetail).attributes.position, top = Math.max(...lobes.map(l => l[1] + l[3]));
  for (const [x, y, z, k] of lobes) for (let i = 0; i < core.count; i += 3) {
    const t = [0, 1, 2].map(j => V().fromBufferAttribute(core, i + j)); m.tri(t.map(v => [x + v.x * k * .68, y + v.y * k * .66, z + v.z * k * .68]), t.map(v => v.toArray()), null, t.map(v => .8 + .2 * v.y));
  }
  const N = Math.ceil(cards / lobes.length * 1.5);
  for (const L of lobes) for (let i = 0; i < N; i++) {                     // espalha por igual em cada lóbulo (espiral), sem buracos
    const u = 1 - (i + .5) / N * 1.8, a = i * 2.39996 + r() * .5, s = Math.sqrt(Math.max(0, 1 - u * u)), dir = V(Math.cos(a) * s, u, Math.sin(a) * s), p = dir.clone().multiplyScalar(L[3] * .93).add(V(L[0], L[1], L[2]));
    if (lobes.some(o => o !== L && p.distanceTo(V(o[0], o[1], o[2])) < o[3] * .7)) continue;
    const nor = p.clone().sub(mid).normalize().lerp(dir, .5).normalize(), face = dir.clone().add(V(r() - .5, r() - .3, r() - .5).multiplyScalar(.9)).normalize(), tx = V(0, 1, 0).cross(face).normalize(), ty = face.clone().cross(tx), w = size * (.8 + r() * .5), q = r() * 6.283;
    const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([h, v]) => { const c = Math.cos(q), n = Math.sin(q); return p.clone().addScaledVector(tx, (h * c - v * n) * w / 2).addScaledVector(ty, (h * n + v * c) * w / 2).toArray(); });
    m.quad(...e, [nor.toArray()], 1.02 + .42 * p.y / top + (r() - .5) * .22);
  }
  return m.build();
}
function trunk() {                                                         // tronco de altura 1 com galhos que entram na copa
  const m = new Mesh3(), tube = (a, b, ra, rb) => { const d = b.clone().sub(a).normalize(), x = (Math.abs(d.y) > .99 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), z = d.clone().cross(x); for (let i = 0; i < 6; i++) { const [p, q] = [i, i + 1].map(k => { const t = k / 6 * 6.283; return x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z, Math.sin(t)); }); m.quad(a.clone().addScaledVector(q, ra).toArray(), a.clone().addScaledVector(p, ra).toArray(), b.clone().addScaledVector(p, rb).toArray(), b.clone().addScaledVector(q, rb).toArray(), [q, p, p, q].map(v => v.toArray()), 1); } };
  tube(V(0, 0, 0), V(0, .9, 0), .105, .07); tube(V(0, .85, 0), V(.04, 1.5, .03), .07, .035);
  for (const [a, k] of [[.4, .8], [2.6, .7], [4.6, .76]]) tube(V(0, k, 0), V(Math.cos(a) * .5, k + .62, Math.sin(a) * .5), .05, .022);
  return m.build();
}
function palm() {
  const m = new Mesh3();
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.283 + (i % 2) * .2, c = Math.cos(a), s = Math.sin(a), lift = i % 2 ? 1 : .72, P = [[0, .08], [.42, .62 * lift], [.82, .74 * lift], [1.16, .5 * lift]], w = .23;
    for (let k = 0; k < 3; k++) { const [r0, y0] = P[k], [r1, y1] = P[k + 1], at = (r, y, o) => [c * r - s * o, y - Math.abs(o) * .25, s * r + c * o], n = V(-c * .35, 1, -s * .35).normalize().toArray(); m.quad(at(r0, y0, -w), at(r1, y1, -w), at(r1, y1, w), at(r0, y0, w), [n], .95 + k * .16, [[k / 3, 0], [(k + 1) / 3, 0], [(k + 1) / 3, 1], [k / 3, 1]]); }
  }
  return m.build();
}
// folha larga com nervuras, dobrada no meio e caída na ponta
const bladeTex = () => tex(128, 128, g => {
  const half = s => { g.beginPath(); g.moveTo(6, 64); g.bezierCurveTo(4, 64 + s * 40, 46, 64 + s * 66, 82, 64 + s * 40); g.quadraticCurveTo(108, 64 + s * 20, 126, 64); g.closePath(); g.fill(); };
  g.fillStyle = '#e9ead8'; half(-1); g.fillStyle = '#cfd4bb'; half(1);
  g.strokeStyle = '#fbffe6'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(4, 64); g.lineTo(124, 64); g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = '#a9b592'; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = 14 + i * 16; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 12, 64 + s * 20, x + 24, 64 + s * (42 - i * 5)); g.stroke(); }
});
function broad(n = 10, seed = 9) {
  const m = new Mesh3(), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * .4, c = Math.cos(a), s = Math.sin(a), t = i / n, h = 1.12 - t * .75 + r() * .12, d = .1 + t * .3, L = .5 + r() * .16, w = .23 + r() * .05, sh = 1.25 - t * .45;
    const at = (f, o, y) => [c * (d + f) - s * o, h + y, s * (d + f) + c * o], nor = [[c * .25, 1, s * .25], [c * .7, .75, s * .7]].map(v => new THREE.Vector3(...v).normalize().toArray());
    m.tri([[-s * .014, 0, c * .014], [s * .014, 0, -c * .014], at(.02, 0, 0)], [nor[0]], [[.5, .47], [.5, .53], [.5, .5]], .75);
    const R = [[0, 0], [L * .5, .04 - t * .04], [L, -.2 - t * .1]];
    for (let k = 0; k < 2; k++) for (const o of [-1, 1]) { const [f0, y0] = R[k], [f1, y1] = R[k + 1]; m.quad(at(f0, 0, y0), at(f1, 0, y1), at(f1, o * w, y1 + .07), at(f0, o * w, y0 + .07), [nor[k], nor[1], nor[1], nor[k]], sh * (o > 0 ? 1 : .93), [[k / 2, .5], [(k + 1) / 2, .5], [(k + 1) / 2, .5 + o * .5], [k / 2, .5 + o * .5]]); }
  }
  return m.build();
}
function cover() {                                                         // forração: tufos de folhas miúdas, baixos e largos
  const m = new Mesh3(), r = rng(12);
  for (let i = 0; i < 8; i++) {
    const a = i * .785 + r() * .3, d = i % 2 ? .24 : .1, x = Math.cos(a) * d, z = Math.sin(a) * d, w = .27, tilt = i % 2 ? .75 : .35, c = Math.cos(a), s = Math.sin(a), y = i % 2 ? .15 : .25;
    const p = (u, v) => [x + (c * u * Math.cos(tilt) - s * v) * w, y - u * Math.sin(tilt) * w, z + (s * u * Math.cos(tilt) + c * v) * w];
    m.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [new THREE.Vector3(c * .5, 1, s * .5).normalize().toArray()], i % 2 ? .95 : 1.2);
  }
  return m.build();
}
function tuft() { const m = new Mesh3(), r = rng(4); for (let i = 0; i < 6; i++) { const a = i * 1.1, x = (r() - .5) * .3, z = (r() - .5) * .3, h = .16 + r() * .16; m.tri([[x - Math.cos(a) * .025, 0, z - Math.sin(a) * .025], [x + Math.cos(a) * .025, 0, z + Math.sin(a) * .025], [x + (r() - .5) * .16, h, z + (r() - .5) * .16]], [[0, 1, 0]], null, [.95, .95, 1.35]); } return m.build(); }

export function plant({ scene, G, px, pz, K, small, beds, ochre }) {
  const oneSide = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/normal \*= faceDirection;/, ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\ndiffuseColor.rgb /= max(sampledDiffuseColor.a, .05);\n#endif'); }; return m; };   // o verso da folha recebe a mesma luz da frente
  const std = extra => oneSide(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide, ...extra }));
  // o centro do cartão é opaco: o miolo da copa usa esse ponto da textura
  const soft = { alphaTest: .36 }, leafM = std({ map: leafTex(), ...soft }), frondM = std({ map: frondTex(), ...soft }), bladeM = std({ map: bladeTex(), ...soft }), plainM = std({}), barkM = new THREE.MeshStandardMaterial({ color: 0x8A705A, roughness: 1 });
  // nos canteiros internos, vistos de perto, a borda da folha é suavizada; a mistura preserva a opacidade do fundo já desenhado
  const near = m => { const c = std({ map: m.map, alphaTest: .36, alphaToCoverage: true }); Object.assign(c, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); return c; };
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), col = new THREE.Color(), r = rng(77), all = [];
  function many(geo, m, list, { cast = true, receive = true } = {}) {      // list: [x, y, z, sx, sy, giro, cor, variação]
    const o = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach(([x, y, z, sx, sy, a, c, dl = 0], i) => { o.setMatrixAt(i, M.compose(V(x, y, z), q.setFromAxisAngle(up, a), V(sx, sy, sx))); o.setColorAt(i, col.set(c).offsetHSL(0, 0, dl)); });
    o.castShadow = cast; o.receiveShadow = receive; o.raycast = () => {}; scene.add(o); all.push(o); return o;
  }
  const crowns = [
    crown(3, [[0, .72, 0, .56], [.46, .42, .14, .5], [-.42, .44, -.2, .52], [.04, .38, -.48, .48], [-.1, .36, .48, .5]], 150, .4, 0),
    crown(8, [[.1, .78, -.05, .52], [.44, .4, -.24, .5], [-.46, .46, .1, .5], [.12, .38, .47, .5], [-.16, .36, -.46, .48]], 150, .4, 0),
    crown(19, [[-.06, .7, .06, .58], [.42, .48, .24, .48], [-.4, .4, -.3, .52], [.22, .38, -.46, .48], [-.28, .4, .44, .48]], 150, .4, 0)];
  const tr = trunk();
  function trees(list) {
    const by = [[], [], []], t = [];
    list.forEach(([x, y, rad, c], i) => { const R = rad * K, g = G(x, y), h = .66 * R + .5, a = r() * 6.283; t.push([px(x), g - .05, pz(y), Math.max(h, 1.6), h, a, 0xffffff]); by[i % 3].push([px(x), g + h * .86, pz(y), R, R * (.92 + r() * .16), a, c, (r() - .5) * .05]); });
    return [many(tr, barkM, t), ...by.map((b, i) => b.length && many(crowns[i], leafM, b, { receive: false })).filter(Boolean)];
  }
  trees(TREES); trees(SMALL);
  const plaza = trees(PLAZA), pc = V(px(735), 5, pz(740));

  const bush = crown(5, [[0, .5, 0, .62], [.4, .36, .1, .46], [-.36, .36, -.22, .46]], 30, .62, 0), GR = [0x86B56C, 0x78A968, 0x98C27A];
  many(bush, leafM, HEDGE.map(([x, y, s], i) => [px(x), G(x, y) - .04, pz(y), s, s * 1.1, i * 1.7, GR[i % 3]]));
  many(palm(), frondM, [...PALMS.map(([x, y, s, lift = 0], i) => [px(x), G(x, y) + lift, pz(y), s * (.9 + r() * .2), s * (.9 + r() * .25), i * 1.9, i % 3 ? 0x9CCB62 : 0x86BC5C])]);
  many(broad(), bladeM, BROAD.map(([x, y, s, lift], i) => [px(x), G(x, y) + lift, pz(y), s, s, i * 2.1, i % 2 ? 0x6DB05C : 0x579F55]));
  // canteiros dentro dos prédios: ficam sob a laje, então só são desenhados com a câmera por perto
  const of = k => beds.filter(b => b[5] === k), LOW = [0x9CC76B, 0x84B765, 0xB2CC74], MID = [0x67AE5B, 0x529A57, 0x7DB862], fit = (k, R) => Math.min(k, R), indoor = [               // fit: a planta não passa da parede nem da mureta
    many(cover(), near(leafM), of(0).map(([x, y, z, s, a, , R], i) => [x, y, z, fit(s * .86, R / .5), s * .8, a, LOW[i % 3]]), { cast: false }),
    many(broad(9, 23), near(bladeM), of(1).map(([x, y, z, s, a, , R], i) => [x, y, z, fit(s * .78, R / .95), s * .72, a, MID[i % 3]]), { cast: false }),
    many(palm(), near(frondM), of(2).map(([x, y, z, s, a, , R], i) => [x, y, z, fit(s * .8, R / 1.16), s * 1.35, a, i % 2 ? 0x8FC463 : 0x79B45A]), { cast: false })];

  for (const o of indoor) o.renderOrder = 1;

  // capim nos gramados: áreas [x0, y0, x1, y1, quantidade, inclinação da divisa]
  const blades = [], N = small ? .4 : 1;
  for (const [x0, y0, x1, y1, n, sl = 0] of [[74, 1180, 1330, 1474, 1250, 1], [176, 240, 196, 670, 90, 1], [212, 754, 470, 762, 60], [712, 806, 820, 912, 110], [606, 850, 662, 942, 60], [1352, 312, 1392, 748, 110, 1], [1338, 806, 1356, 1120, 50, 1], [840, 1134, 1310, 1144, 60], [384, 802, 402, 1106, 50]])
    for (let i = 0; i < n * N; i++) { const y = y0 + r() * (y1 - y0), x = x0 + r() * (x1 - x0) - (sl ? (y - y0) * .111 : 0), s = .9 + r() * .9; blades.push([px(x), G(x, y) - .02, pz(y), s, s, r() * 6.283, r() < .3 ? 0xC2D98F : 0x93BC70]); }
  many(tuft(), plainM, blades, { cast: false });

  // bancos redondos em volta das duas árvores da área central, como no render
  const wood = new THREE.MeshStandardMaterial({ color: ochre, roughness: .85, side: THREE.DoubleSide });
  for (const [x, y] of [[621, 881], [773, 860]]) for (const [a, b, h, yy, open] of [[1.35, 1.35, .09, .46, false], [1.2, 1.2, .42, .21, true], [.62, .8, .5, .74, true]]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 20, 1, open), wood); o.position.set(px(x), G(x, y) + yy, pz(y)); o.castShadow = o.receiveShadow = true; o.raycast = () => {}; scene.add(o);
  }
  return { meshes: all, see(camera, hide) { const v = !hide && camera.position.distanceTo(pc) > 6.5; for (const o of plaza) o.visible = v; const near = camera.position.y < 34; for (const o of indoor) o.visible = near; } };   // sai da frente quando a câmera está debaixo da copa
}
