// Carros estacionados: hatch e sedã desenhados por perfil lateral. A pintura recebe a cor de cada carro; vidro, rodas e luzes têm cor própria.
import * as THREE from 'three';

const DARK = 0x26343A, TIRE = 0x23211F, RIM = 0xC9CCCB, LAMP = 0xFFF6DC, TAIL = 0xB3392C, TRIM = 0x3A3F40;
// frente em z negativo; medidas em metros [z, y]
const TYPES = {
  hatch: { body: [[-1.96, .3], [-2.02, .5], [-1.93, .68], [-1.02, .9], [1.72, .95], [1.9, .82], [1.95, .5], [1.88, .3]], cabin: [[-1.02, .88], [-.3, 1.42], [.1, 1.49], [1.2, 1.45], [1.76, .93]], win: [[[-.72, .95], [-.2, 1.36], [.3, 1.4], [.3, .95]], [[.4, .95], [.4, 1.4], [1.12, 1.36], [1.4, .97]]], axle: [-1.24, 1.24] },
  seda: { body: [[-2.14, .3], [-2.2, .5], [-2.1, .67], [-1.12, .87], [1.3, .95], [2.08, .92], [2.2, .72], [2.14, .3]], cabin: [[-1.12, .85], [-.38, 1.38], [0, 1.44], [.86, 1.42], [1.55, .93]], win: [[[-.8, .93], [-.28, 1.32], [.22, 1.36], [.22, .93]], [[.32, .93], [.32, 1.36], [.8, 1.33], [1.2, .95]]], axle: [-1.34, 1.36] },
};
const shape = p => new THREE.Shape(p.map(v => new THREE.Vector2(...v)));
function bake(parts) {                                                     // junta tudo numa malha só, com a cor em cada vértice
  const P = [], N = [], C = [], c = new THREE.Color();
  for (const [geo, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); c.set(color);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
// perfil lateral (z, y) puxado na largura; a parte de cima fecha um pouco, como cabine de carro
function side(sh, width, { bevel = 0, taper = 0 } = {}) {
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 7 });
  g.translate(0, 0, -(width - 2 * bevel) / 2); g.rotateY(-Math.PI / 2);     // z do carro = x do perfil
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - .9) * taper));
  return g;
}
const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function slab(a, b, w0, w1, off) {                                          // vidro inclinado entre dois pontos do perfil
  const n = new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize().multiplyScalar(off); if (n.y > 0) n.negate();   // sempre para fora da cabine
  const q = (p, w) => [w / 2, p[1] - n.y, p[0] - n.x], A = q(a, w0), B = q(b, w1), m = v => [-v[0], v[1], v[2]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...m(A), ...B, ...m(A), ...m(B), ...B], 3)); return g;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function model({ body, cabin, win, axle }) {
  const lower = new THREE.Shape(); lower.moveTo(...body[0]); body.slice(1).forEach(p => lower.lineTo(...p));
  for (const z of [...axle].reverse()) { lower.lineTo(z + .37, .3); lower.absarc(z, .33, .37, 0, Math.PI, false); lower.lineTo(z - .37, .3); }
  const top = shape(cabin); win.forEach(w => top.holes.push(new THREE.Path(w.map(v => new THREE.Vector2(...v)))));
  const n = cabin.length, half = 1.66, tw = y => half * (1 - Math.max(0, y - .9) * .34);
  const paint = [[side(lower, 1.72, { bevel: .06 }), 0xffffff], [side(top, half, { taper: .34 }), 0xffffff]];
  for (const s of [-1, 1]) paint.push([block(.16, .12, .1, s * .92, 1, cabin[0][0] + .38), 0xffffff]);
  const inner = cabin.map(([z, y]) => [z * .985 + .003, y - .025]), det = [[side(shape(inner), half - .04, { taper: .34 }), DARK]];
  const f0 = mix(cabin[0], cabin[1], .1), f1 = mix(cabin[0], cabin[1], .92), r0 = mix(cabin[n - 1], cabin[n - 2], .16), r1 = mix(cabin[n - 1], cabin[n - 2], .88);
  det.push([slab(f1, f0, tw(f1[1]) - .16, tw(f0[1]) - .12, .012), DARK], [slab(r0, r1, tw(r0[1]) - .2, tw(r1[1]) - .2, .012), DARK]);
  const zf = body[1][0] - .05, zr = body[body.length - 2][0] + .05;
  for (const s of [-1, 1]) {
    det.push([block(.4, .13, .12, s * .6, .63, zf + .05), LAMP], [block(.32, .16, .08, s * .64, .74, zr - .03), TAIL]);
    for (const z of axle) det.push([new THREE.CylinderGeometry(.32, .32, .2, 16).rotateZ(Math.PI / 2).translate(s * .77, .32, z), TIRE], [new THREE.CylinderGeometry(.19, .19, .02, 10).rotateZ(Math.PI / 2).translate(s * .875, .32, z), RIM]);
  }
  det.push([block(1.1, .14, .06, 0, .43, zf), TRIM], [block(.42, .12, .05, 0, .5, zr), 0xE9E7E0], [block(1.5, .1, body[body.length - 1][0] - body[0][0] - .2, 0, .25, 0), TRIM]);
  return [bake(paint), bake(det)];
}
export function parkCars(scene, spots) {                                    // spots: [x, y, z, giro, cor, tipo]
  const M = new THREE.Matrix4(), c = new THREE.Color();
  const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .1, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, side: THREE.DoubleSide })];
  for (const [name, def] of Object.entries(TYPES)) {
    const list = spots.filter(s => s[5] === name); if (!list.length) continue;
    model(def).forEach((geo, k) => {
      const o = new THREE.InstancedMesh(geo, mats[k], list.length); o.castShadow = o.receiveShadow = true; o.raycast = () => {};
      list.forEach(([x, y, z, a, color], i) => { o.setMatrixAt(i, M.makeRotationY(a).setPosition(x, y, z)); if (!k) o.setColorAt(i, c.set(color)); }); scene.add(o);
    });
  }
}
