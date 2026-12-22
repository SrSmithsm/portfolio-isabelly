import './moldura.js?v=1';

// Galeria em tela cheia
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
const lbCap = lb.querySelector('p');
document.querySelectorAll('.g-item').forEach(btn => {
  btn.addEventListener('click', () => {
    const img = btn.querySelector('img');
    const cap = btn.querySelector('.cap').textContent;
    lbImg.src = img.src; lbImg.alt = cap; lbCap.textContent = cap;
    lb.showModal();
  });
});
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('close')) lb.close(); });

// Elementos que surgem ao rolar
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.card, .project-head, .project-text, .gallery, .about-text, .about blockquote, .section-head')
  .forEach(el => { el.classList.add('reveal'); io.observe(el); });

// Visualizador: imagem, maquete 3D ou os dois. O 3D só é baixado quando a pessoa escolhe vê-lo.
const stage = document.getElementById('stage');
const section = document.getElementById('modelo');
const viewer = document.getElementById('viewer');
const statusEl = document.getElementById('status');
let scene3d = null, loading = null;
// O guia mostra teclas no computador e gestos no celular
if (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints && innerWidth < 900)) section.classList.add('touch');
async function setMode(mode) {
  viewer.dataset.mode = mode;
  document.querySelectorAll('[data-mode][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  if (mode === 'image') { scene3d?.closeModel(); section.classList.remove('is-open'); return; }
  try {
    loading ??= import('./scene3d.js?v=49').then(m => m.initScene(stage));
    scene3d = await loading;
    if (viewer.dataset.mode === 'image') return; // mudou de ideia enquanto carregava
    section.classList.add('is-open');
    scene3d.openModel(mode === 'both' ? 'render' : null); // lado a lado: a maquete abre no mesmo ângulo da imagem
  } catch (err) {
    console.error(err); loading = null;
    statusEl.textContent = 'A maquete 3D não abriu neste navegador. A imagem continua disponível.';
  }
}
document.querySelectorAll('.switch [data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.getElementById('open3d').addEventListener('click', () => {
  setMode('model');
  document.querySelector('.switch [data-mode=model]').focus({ preventScroll: true });
});

// Folhas e luz só se mexem com a seção na tela
const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)));
document.querySelectorAll('[data-live]').forEach(el => live.observe(el));

// A vista atrás da janela se desloca de leve com o mouse, como quem muda de lugar na sala
const win = document.querySelector('.nv-window');
if (win && matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  let raf = 0;
  addEventListener('pointermove', e => {
    if (raf || scrollY > innerHeight) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      win.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * 2).toFixed(3));
      win.style.setProperty('--my', ((e.clientY / innerHeight - .5) * 2).toFixed(3));
    });
  });
}
