// Galeria em tela cheia
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
const lbCap = lb.querySelector('p');
document.querySelectorAll('.g-item').forEach(btn => {
  btn.addEventListener('click', () => {
    const img = btn.querySelector('img');
    lbImg.src = img.src; lbImg.alt = img.alt; lbCap.textContent = img.alt;
    lb.showModal();
  });
});
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('close')) lb.close(); });

// Elementos que surgem ao rolar
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: .12 });
document.querySelectorAll('.card, .project-head, .project-text, .gallery, .about-text, .about blockquote, .section-head')
  .forEach(el => { el.classList.add('reveal'); io.observe(el); });

// O 3D só é baixado quando a pessoa chega perto da seção
const stage = document.getElementById('stage');
let loaded = false;
const io3d = new IntersectionObserver(async entries => {
  if (loaded || !entries.some(e => e.isIntersecting)) return;
  loaded = true; io3d.disconnect();
  try {
    const { initScene } = await import('./scene3d.js');
    initScene(stage);
  } catch (err) {
    console.error(err);
    document.querySelector('#poster span').textContent = 'Não foi possível carregar o 3D neste navegador.';
  }
}, { rootMargin: '400px' });
io3d.observe(stage);
