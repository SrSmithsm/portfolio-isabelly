// Gente e cachorros da maquete: figuras simples em escala real, para mostrar o tamanho e o uso dos espaços.
// Todas as peças saem de duas malhas instanciadas (um cilindro facetado e uma esfera), então o custo é pequeno.
import * as THREE from 'three';

const SKIN = [0xF0C8A4, 0xC98E64, 0x8D5B3C, 0xE2AE84], HAIR = [0x2E211B, 0x5A3A26, 0x8A5A34, 0xB9B2A8];
const angle = d => Math.atan2(Math.sin(d), Math.cos(d));

export function createPeople({ scene, G, px, pz, K, reduce, pet, wheel }) {
  const MAXC = 230, MAXB = 40, MAXS = 14;
  const m = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, metalness: 0 });
  const limb = new THREE.LatheGeometry([[0, -.5], [1, -.43], [1, .43], [0, .5]].map(p => new THREE.Vector2(...p)), 7);
  const caps = new THREE.InstancedMesh(limb, m(), MAXC), balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), m(), MAXB);
  const sc = document.createElement('canvas'); sc.width = sc.height = 64;
  { const g = sc.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(40,30,20,.55)'); r.addColorStop(.55, 'rgba(40,30,20,.32)'); r.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const disc = new THREE.PlaneGeometry(2, 2); disc.rotateX(-Math.PI / 2);   // sombra de contato: a sombra da maquete é fixa, a de quem anda não pode ser
  const blobs = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAXS);
  for (const o of [caps, balls, blobs]) { o.frustumCulled = false; o.raycast = () => {}; scene.add(o); }
  caps.receiveShadow = balls.receiveShadow = true;

  // ---------- peças ----------
  const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(), M = new THREE.Matrix4(), col = new THREE.Color();
  let nc = 0, nb = 0, ns = 0, first = true;
  const O = { x: 0, y: 0, z: 0, s: 0, c: 1, p: 0 };                         // origem, direção e inclinação de quem está sendo desenhado
  const at = (out, side, y, fwd) => { if (O.p) { const cp = Math.cos(O.p), sp = Math.sin(O.p), f = fwd * cp - y * sp; y = y * cp + fwd * sp; fwd = f; } return out.set(O.x + side * O.c + fwd * O.s, O.y + y, O.z - side * O.s + fwd * O.c); };
  function seg(p, r, c) {                                                  // peça entre dois pontos [lado, altura, frente]
    at(a, p[0], p[1], p[2]); at(b, p[3], p[4], p[5]); d.subVectors(b, a); const L = d.length() || .001;
    M.compose(a.add(b).multiplyScalar(.5), q.setFromUnitVectors(UP, d.divideScalar(L)), s3.set(r, L + r * .5, r));
    if (first) caps.setColorAt(nc, col.set(c)); caps.setMatrixAt(nc++, M);
  }
  function ball(side, y, fwd, r, c, ry = r) { M.compose(at(a, side, y, fwd), q0, s3.set(r, ry, r)); if (first) balls.setColorAt(nb, col.set(c)); balls.setMatrixAt(nb++, M); }
  function place(x, y, z, yaw, r, pitch = 0) {
    O.x = x; O.y = y; O.z = z; O.s = Math.sin(yaw); O.c = Math.cos(yaw); O.p = pitch;
    M.compose(a.set(x, y + .05, z), q0, s3.set(r, 1, r)); blobs.setMatrixAt(ns++, M);
  }

  const hand = new THREE.Vector3();
  function person(w, x, y, z, yaw, ph, amp, seat = -1) {
    const s = w.h / 1.7, T = .43 * s, sit = seat >= 0; place(x, y, z, yaw, (sit ? .42 : .36) * s);
    const legs = [0, 1].map(i => {
      const p = ph + i * Math.PI, th = sit ? 1.45 : amp * .46 * Math.sin(p), kn = sit ? 1.4 : amp * (.12 + .78 * Math.max(0, Math.cos(p))), sh = th - kn;
      return [T * Math.sin(th), -T * Math.cos(th), T * (Math.sin(th) + Math.sin(sh)), -T * (Math.cos(th) + Math.cos(sh))];
    });
    const hip = sit ? seat + .09 * s : Math.max(-legs[0][3], -legs[1][3]) + .06 * s, lean = sit ? -.04 : amp * .05, top = hip + .5 * s;
    legs.forEach(([kf, ky, af, ay], i) => {
      const e = (i ? 1 : -1) * .085 * s;
      seg([e, hip, 0, e, hip + ky, kf], .075 * s, w.pants); seg([e, hip + ky, kf, e, hip + ay, af], .058 * s, w.short ? w.skin : w.pants);
      seg([e, hip + ay - .03 * s, af - .04 * s, e, hip + ay - .03 * s, af + .15 * s], .045 * s, 0x4A3A30);
    });
    seg([0, hip - .05 * s, 0, 0, top, lean], .155 * s, w.top);
    [0, 1].forEach(i => {
      const e = i ? 1 : -1, hold = i && w.hold, sw = hold ? .55 : sit ? .5 : -amp * .42 * Math.sin(ph + i * Math.PI), el = hold ? .75 : sit ? .9 : .18 + amp * .35;
      const U = .27 * s, ex = e * .23 * s, ey = top - .03 * s - U * Math.cos(sw), ef = lean + U * Math.sin(sw), hy = ey - .25 * s * Math.cos(sw + el), hf = ef + .25 * s * Math.sin(sw + el);
      seg([e * .18 * s, top - .03 * s, lean, ex, ey, ef], .05 * s, w.top); seg([ex, ey, ef, ex, hy, hf], .04 * s, w.skin);
      if (hold) at(hand, ex, hy, hf);
    });
    const r = .125 * Math.pow(s, .6), hy = top + .09 * s + r;
    ball(0, hy, lean + .01, r, w.skin, r * 1.12); ball(0, hy + r * .22, lean - r * .2, r * 1.06, w.hair, r * 1.06);
    if (w.long) seg([0, hy, lean - r * .7, 0, hy - r * 2.3, lean - r * .95], r * .62, w.hair);
  }

  const neck = new THREE.Vector3();
  function dog(w, x, y, z, yaw, ph, amp, pitch, t) {
    const s = w.s; place(x, y, z, yaw, .42 * s, pitch);
    for (const [e, f, o] of [[-1, .2, 0], [1, .2, Math.PI], [-1, -.22, Math.PI], [1, -.22, 0]]) { const k = amp * .6 * Math.sin(ph + o); seg([e * .075 * s, .34 * s, f * s, e * .075 * s, .02 * s, (f + Math.sin(k) * .3) * s], .035 * s, w.sock); }
    seg([0, .38 * s, -.27 * s, 0, .4 * s, .27 * s], .125 * s, w.coat); seg([0, .42 * s, .2 * s, 0, .6 * s, .36 * s], .075 * s, w.coat);
    seg([0, .6 * s, .4 * s, 0, .575 * s, .56 * s], .05 * s, w.sock); ball(0, .63 * s, .38 * s, .1 * s, w.coat);
    for (const e of [-1, 1]) seg([e * .07 * s, .7 * s, .35 * s, e * .1 * s, .6 * s, .33 * s], .032 * s, w.ear);
    const wag = Math.sin(t * 11) * .13; seg([0, .44 * s, -.27 * s, wag * s, .62 * s, -.44 * s], .026 * s, w.coat);
    seg([0, .47 * s, .24 * s, 0, .53 * s, .3 * s], .083 * s, w.collar); at(neck, 0, .5 * s, .27 * s);
  }

  // ---------- caminhos, em pixels da implantação ----------
  const route = (pts, closed) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(px(x), 0, pz(y))), closed, 'centripetal'); c.arcLengthDivisions = 300; c.L = c.getLength(); return c; };
  const gy = (x, z) => G(x / K + 820, z / K + 780), P = new THREE.Vector3(), P2 = new THREE.Vector3();
  // vai e volta, parando um instante em cada ponta
  function pace(r, t, v) {
    const T = r.L / v, W = 2.2, C = 2 * (T + W), k = ((t % C) + C) % C;
    if (k < T) return [k / T, 1, 1]; if (k < T + W) return [1, -1, 0]; if (k < 2 * T + W) return [1 - (k - T - W) / T, -1, 1]; return [0, 1, 0];
  }
  const W = (h, skin, hair, top, pants, extra = {}) => ({ h, skin: SKIN[skin], hair: HAIR[hair], top, pants, yaw: null, amp: 0, ph: 0, ...extra });

  const walkers = [
    { w: W(1.66, 1, 0, 0xE0B04F, 0x4B625C, { long: true }), r: route([[721, 235], [721, 420], [664, 456], [650, 520], [650, 640], [660, 725], [686, 775], [686, 905]]), v: 1.2, t: 12 },
    { w: W(1.76, 2, 0, 0xF4EBDA, 0x3A666B, { short: true }), r: route([[120, 1161], [500, 1158], [900, 1163], [1310, 1160]]), v: 1.45, t: 42 },
    { w: W(1.7, 0, 1, 0x6E9BA0, 0x5A4636, { hold: true }), r: route([[470, 798], [452, 785], [427, 778], [413, 792], [413, 920], [413, 1058]]), v: 1.05, t: 3, dog: true },
  ];
  const kids = [W(1.2, 1, 0, 0xD9694F, 0x3F78AE, { short: true }), W(1.12, 0, 2, 0xE5B94E, 0x7C5337, { long: true, short: true })];
  const ring = route([[587, 836], [580, 855], [562, 862], [544, 855], [537, 835], [544, 815], [562, 808], [580, 815]], true);
  const rider = W(1.05, 2, 0, 0x5E9E86, 0xE8DDC4, { short: true });
  const still = [                                                          // parados e sentados [pessoa, x, y, direção, assento, altura do piso]
    [W(1.68, 3, 1, 0xBF7B62, 0x3B2718, { long: true }), 647, 812, -1.75],
    [W(1.78, 2, 0, 0x93AEB6, 0x4A3A30), 475, 822, -1.45],
    [W(1.64, 0, 3, 0x8FB277, 0x6A5A4C), 742, 622, 0, .5],
    [W(1.72, 1, 1, 0xF4EBDA, 0x3F5E78), 728.8, 1019.7, Math.PI / 2, .46, .7],
    [W(1.62, 2, 0, 0xD98E6C, 0x4B625C, { long: true }), 745.2, 1019.7, -Math.PI / 2, .46, .7],
  ];
  const caramel = { s: 1.02, coat: 0xC98A4B, sock: 0xE3B77E, ear: 0x8E5B30, collar: 0x3A666B, yaw: 0, amp: 0, ph: 0, pos: null };
  const spot = { s: .86, coat: 0xF1ECE2, sock: 0xF1ECE2, ear: 0x3A302A, collar: 0xC0473C, yaw: 0, amp: 0, ph: 0, y: null };
  const course = route([[461, 818], [450, 803], [436, 803], [431, 816], [431, 864], [431, 908], [437, 919], [452, 914], [461, 890], [462, 850]], true);

  const lead = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: 0x7C5337 }));
  lead.frustumCulled = false; lead.raycast = () => {}; scene.add(lead);

  const turn = (w, to, dt, k = 5) => { w.yaw = w.yaw === null ? to : w.yaw + angle(to - w.yaw) * (1 - Math.exp(-dt * k)); };
  let t = 0;
  function update(dt) {
    if (reduce) { if (!first) return; dt = 0; }                            // quem pediu menos movimento vê todos parados
    t += dt; nc = nb = ns = 0;
    const ease = 1 - Math.exp(-dt * 6);
    for (const o of walkers) {
      const { w, r, v } = o, [u, dir, go] = pace(r, t + o.t, v); r.getPointAt(u, P); r.getTangentAt(u, P2);
      turn(w, Math.atan2(P2.x * dir, P2.z * dir), dt); w.amp += ((reduce ? 0 : go) - w.amp) * (dt ? ease : 1); w.ph += dt * v * 7.4 / w.h * go;
      person(w, P.x, gy(P.x, P.z), P.z, w.yaw, w.ph, w.amp);
      if (!o.dog) continue;
      const f = Math.sin(w.yaw), c = Math.cos(w.yaw), tx = P.x + f * 1.15 + c * .3, tz = P.z + c * 1.15 - f * .3, D = caramel;
      D.pos ??= new THREE.Vector2(tx, tz); const ox = D.pos.x, oz = D.pos.y, e = 1 - Math.exp(-dt * 4); D.pos.set(ox + (tx - ox) * e, oz + (tz - oz) * e);
      const mv = dt ? Math.hypot(D.pos.x - ox, D.pos.y - oz) / dt : 0; turn(D, mv > .25 ? Math.atan2(D.pos.x - ox, D.pos.y - oz) : w.yaw, dt, 7);
      D.amp += (Math.min(1, mv / .8) - D.amp) * ease; D.ph += dt * mv * 9; dog(D, D.pos.x, gy(D.pos.x, D.pos.y), D.pos.y, D.yaw, D.ph, D.amp, 0, t * .7);
      const lp = lead.geometry.attributes.position; for (let i = 0; i < 9; i++) { const k = i / 8; lp.setXYZ(i, hand.x + (neck.x - hand.x) * k, hand.y + (neck.y - hand.y) * k - Math.sin(k * Math.PI) * .16, hand.z + (neck.z - hand.z) * k); } lp.needsUpdate = true;
    }
    kids.forEach((w, i) => {                                               // pega-pega em volta do gira-gira
      const u = ((t * 1.75 - i * 3.6) / ring.L % 1 + 1) % 1; ring.getPointAt(u, P); ring.getTangentAt(u, P2); turn(w, Math.atan2(P2.x, P2.z), dt, 9);
      w.ph += dt * 11.5; person(w, P.x, gy(P.x, P.z), P.z, w.yaw, w.ph + i, reduce ? 0 : 1.35);
    });
    wheel.rotation.y = t * .7;
    { const g = wheel.rotation.y + .5, x = wheel.position.x + Math.sin(g) * 1.28, z = wheel.position.z + Math.cos(g) * 1.28; person(rider, x, wheel.position.y, z, g, 0, 0, .42); }
    still.forEach(([w, x, y, yaw, seat = -1, floor], i) => { const X = px(x), Z = pz(y); person(w, X, floor ?? G(x, y), Z, yaw + (seat < 0 ? Math.sin(t * .35 + i) * .22 : 0), t * .8, 0, seat); });
    { // o outro cachorro corre pela passarela de obstáculos e para perto do dono
      const V = 2.3, T = course.L / V, REST = 4, k = t % (T + REST), go = k < T, u = go ? k / T : 0, D = spot; course.getPointAt(u, P); course.getTangentAt(u, P2);
      const y = pet(P.x, P.z), ahead = pet(P.x + P2.x * .35, P.z + P2.z * .35), pitch = go && !reduce ? Math.atan2(ahead - y, .35) : 0;
      turn(D, go ? Math.atan2(P2.x, P2.z) : 1.45, dt, 8); D.amp += ((go && !reduce ? 1.25 : 0) - D.amp) * (dt ? ease : 1); D.ph += dt * (go ? 15 : 0); D.y = D.y === null ? y : D.y + (y - D.y) * (1 - Math.exp(-dt * 16));
      D.pitch = (D.pitch || 0) + (clampPitch(pitch) - (D.pitch || 0)) * (1 - Math.exp(-dt * 10)); dog(D, P.x, D.y, P.z, D.yaw, D.ph, D.amp, D.pitch, t);
    }
    if (first) { caps.count = nc; balls.count = nb; blobs.count = ns; caps.instanceColor.needsUpdate = balls.instanceColor.needsUpdate = true; first = false; }
    caps.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = blobs.instanceMatrix.needsUpdate = true;
  }
  const clampPitch = p => Math.max(-.5, Math.min(.5, p));
  return { update };
}
