// Trepadeira da moldura: nasce nos cantos e segue a linha dourada.
// É desenhada no tamanho real do quadro, então as folhas nunca esticam.
const f = n => n.toFixed(1);
const smooth = P => P.slice(1).map((c, i) => {
  const b = P[i], a = P[i - 1] || b, d = P[i + 2] || c;
  return `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
}).join('');

// folha deitada: cabinho em 0,0 e ponta em 100,0
const PROF = [[0, 0], [.05, .42], [.14, .78], [.25, .96], [.36, 1], [.5, .91], [.64, .72], [.78, .46], [.89, .22], [.96, .09], [1, 0]];
const half = t => { for (let i = 1; i < PROF.length; i++) if (t <= PROF[i][0]) { const [a, x] = PROF[i - 1], [b, y] = PROF[i]; return x + (y - x) * (t - a) / (b - a); } return 0; };
function leaf(id, w, bend, veins) {
  const st = 14, L = 86, mid = t => [st + L * t, bend * L * (t * t - .35 * t)];
  const wave = i => 1 + (i > 2 && i < 9 ? (i % 2 ? .045 : -.03) : 0);
  const at = (t, s, k = 1) => { const m = mid(t); return [m[0], m[1] + s * w * half(t) * k]; };
  const up = PROF.map(([t], i) => at(t, -1, wave(i))), dn = PROF.map(([t], i) => at(t, 1, wave(i + 1))), m = PROF.map(([t]) => mid(t));
  let v = '';
  for (let i = 0; i < veins; i++) for (const s of [-1, 1]) {
    const t = .13 + (.63 / veins) * i, a = mid(t), q = at(t + .09, s, .5), e = at(Math.min(t + .23, .93), s, .84);
    v += `M${f(a[0])} ${f(a[1])}Q${f(q[0])} ${f(q[1])} ${f(e[0])} ${f(e[1])}`;
  }
  const o = `M${f(up[0][0])} ${f(up[0][1])}`, rib = `M0 0Q8 -2 ${f(m[0][0])} ${f(m[0][1])}`;
  return `<g id="${id}"><path d="${rib}" stroke="#5A3A22" stroke-width="7" fill="none" stroke-linecap="round"/>`
    + `<path d="${o}${smooth(up)}${smooth(dn.slice().reverse())}Z" fill="url(#${id}e)" stroke="#5A3A22" stroke-width="3.4" stroke-linejoin="round"/>`
    + `<path d="${o}${smooth(up)}${smooth(m.slice().reverse())}Z" fill="url(#${id}l)"/>`
    + `<path d="${v}" stroke="#46552A" stroke-opacity=".7" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    + `<path d="${rib}${smooth(m.slice(0, -2))}" stroke="#E6DDA6" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}
const grad = (id, a, b) => `<linearGradient id="${id}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

function draw(svg, W, H, key) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const small = W < 600, inset = small ? 6.5 : 10, big = small ? 19 : 28, amp = small ? 1.6 : 2.6, wl = small ? 44 : 64;
  // ramo ao longo de um lado: p(u) dá o ponto a u px do canto; dentro = para o meio do quadro
  const branch = (len, dir) => {
    const reach = len / 4, end = .36;   // o ramo para na metade do caminho até o meio; end = tamanho da última folha
    const p = u => [u, Math.sin(u / wl * Math.PI * 2) * amp * Math.min(1, u / 20) * (1 - .5 * u / reach)];
    const pts = []; for (let u = 0; u < reach; u += wl / 8) pts.push(p(u)); pts.push(p(reach));
    let leaves = '', side = 1;
    for (let u = big * .55; u < reach;) {
      const t = u / reach, s = big * (1 - (1 - end) * t) * (.88 + rnd() * .24), q = p(u);
      const ang = side > 0 ? 26 + rnd() * 20 : -(6 + rnd() * 9);        // para dentro abre mais; para fora fica rente
      leaves += `<use href="#${key}${rnd() < .5 ? 'a' : 'b'}${s < big * .62 ? 's' : ''}" transform="translate(${f(q[0])} ${f(q[1])}) rotate(${f(ang)}) scale(${(s / 100).toFixed(3)} ${((rnd() < .5 ? -1 : 1) * s / 100).toFixed(3)})"/>`;
      side = -side; u += big * (.46 + .5 * t + rnd() * .12);
    }
    const d = `M${pts[0].map(f).join(' ')}${smooth(pts)}`;
    return `<g transform="${dir}"><path d="${d}" stroke="#5A3A22" stroke-width="${small ? 2.2 : 3.2}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#8A8A48" stroke-width="${small ? 1.1 : 1.7}" fill="none" stroke-linecap="round"/>${leaves}</g>`;
  };
  let out = `<defs>${['a', 'b'].map((n, i) => ['', 's'].map(z => leaf(key + n + z, i ? 29 : 33, i ? .2 : .08, z ? 2 : 3)
    + grad(key + n + z + 'l', i ? '#98A24E' : '#8A9A46', i ? '#C4C67E' : '#B6BE72') + grad(key + n + z + 'e', i ? '#5C6A30' : '#52662E', i ? '#84904A' : '#768843')).join('')).join('')}</defs>`
    + `<rect x="${inset}" y="${inset}" width="${W - inset * 2}" height="${H - inset * 2}" rx="${small ? 6 : 9}" fill="none" stroke="#C9A57F" stroke-width="${small ? 1.2 : 1.7}"/>`;
  for (const [x, y, sx, sy] of [[inset, inset, 1, 1], [W - inset, inset, -1, 1], [inset, H - inset, 1, -1], [W - inset, H - inset, -1, -1]]) {
    out += `<g transform="translate(${f(x)} ${f(y)}) scale(${sx} ${sy})">${branch(W - inset * 2, '')}${branch(H - inset * 2, 'matrix(0 1 1 0 0 0)')}`
      + `<use href="#${key}a" transform="translate(1 1) rotate(45) scale(${big * 1.18 / 100})"/></g>`;
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = out;
}

document.querySelectorAll('.pane').forEach((pane, i) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'vine'); svg.setAttribute('aria-hidden', 'true'); pane.append(svg);
  let last = '';
  new ResizeObserver(() => {
    const W = pane.clientWidth, H = pane.clientHeight, k = W + 'x' + H;
    if (W && H && k !== last) { last = k; draw(svg, W, H, 'v' + i); }
  }).observe(pane);
});
