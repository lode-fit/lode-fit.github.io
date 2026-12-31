/* LODE · página de presentación: enciende la escena, reparte el desplazamiento entre capítulos y cambia los textos.
   Si algo falla (sin WebGL, «reducir movimiento»), se queda la versión plana de estilo.css, con los videos en la página. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const videos = $$('video');

function plana() { // los videos corren solo mientras se ven
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { videos.forEach((v) => { v.controls = true; }); return; }
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: si }) => { if (si) v.play().catch(() => { v.controls = true; }); else v.pause(); }), { threshold: .25 });
  videos.forEach((v) => io.observe(v));
}

async function viva() {
  const fuentes = Promise.all(['900 60px Titulos', '600 18px Mont'].map((f) => document.fonts.load(f).catch(() => {})));
  const [{ crearEscena }, { parte, ajusta, mueve }] = await Promise.all([import('./escena.js?v=2'), import('./letras.js'), Promise.race([fuentes, new Promise((ok) => setTimeout(ok, 2500))])]);
  if (window.lodeTarde) throw new Error('la escena llegó tarde'); // la persona ya está leyendo la versión plana
  const raiz = document.documentElement, lienzo = $('#lienzo'), CAPS = ['inicio', 'historia', 'telefono', 'barra', 'entrenadores', 'final'];
  const fotos = $$('#entrenadores img');
  const E = crearEscena(lienzo, { videos, fotos, logo: 'logo-letras-o.webp' }); // lanza un error si no hay WebGL
  raiz.classList.add('vivo'); window.lodeLista?.();
  const sec = CAPS.map((id) => ({ id, n: $('#' + id), arriba: 0, alto: 0 }));
  let H = 0, y = scrollY, real = scrollY, antes = performance.now(), visto = true, raf = 0, nacio = 0;

  function mide() {
    H = $('.fijo').offsetHeight;
    sec.forEach((s) => { s.arriba = s.n.offsetTop; s.alto = s.n.offsetHeight; });
    // los títulos crecen hasta tocar los dos lados
    const caja = (n) => n.parentNode.clientWidth;
    ['telefono', 'barra'].forEach((id) => turnos[id].forEach(([h]) => ajusta(h, caja(h), Math.min(innerWidth * .2, H * (h.children.length > 1 ? .092 : .125), 170))));
    const f = $('#final .fijo'), cf = getComputedStyle(f); ajusta(h2, f.clientWidth - parseFloat(cf.paddingLeft) * 2, Math.min(innerWidth * .2, H * .15, 210));
    cuenta._y = cuenta.getBoundingClientRect().top + scrollY; detalles.forEach((n) => { n._y = n.getBoundingClientRect().top + scrollY; });
    const libre = (id) => { const f = $('#' + id + ' .fijo'), pie = parseFloat(getComputedStyle(f).paddingBottom); return H - pie - Math.max(...$$('.turno, .tema', f).map((n) => n.offsetHeight)); };
    E.mide(innerWidth, lienzo.clientHeight || innerHeight, { tel: libre('telefono'), ent: libre('entrenadores') });
  }
  // paso de cada capítulo: 0 cuando su pantalla queda fija, 1 cuando la suelta; antes y después sigue contando
  const paso = (i) => (y - sec[i].arriba) / Math.max(1, sec[i].alto - H);

  /* textos: cada turno vive en un tramo u (0 a 1): sube antes de llegar, se enciende mientras se desliza y se va por arriba */
  const turnos = {}; ['historia', 'telefono', 'barra', 'entrenadores'].forEach((id) => { turnos[id] = $$('#' + id + ' .turno').map((n) => $$('h3,p', n).map(parte)); });
  const temas = { telefono: parte($('#telefono .tema')), entrenadores: parte($('#entrenadores .tema')) }, marca = $('.marca');
  const cuenta = $('#cuenta'), h1 = parte($('h1')), h2 = parte($('#final h2')), fecha = parte($('.fecha')), detalles = $$('#detalles p').map(parte);
  function reparte(id, c, seVa) {
    const l = turnos[id], fin = l.length - 1;
    l.forEach((piezas, j) => { const u = c - j, sale = j === fin && !seVa ? 0 : (u - .77) / .14; piezas.forEach((n, i) => mueve(n, (u + .08 - i * .05) / .28, (u - .07 - i * .1) / (.5 - i * .04), sale)); });
  }

  function cuadro(t) {
    raf = visto ? requestAnimationFrame(cuadro) : 0;
    const dt = cl((t - antes) / 1000, .001, .05); antes = t;
    real = scrollY; y += (real - y) * (1 - Math.exp(-dt * 11)); if (Math.abs(real - y) < .3) y = real;
    const p = {}; CAPS.forEach((id, i) => { p[id] = paso(i); });
    // cada capítulo se mide en tramos: el teléfono y los entrenadores empiezan con su título (tramo negativo)
    const tel = cl(p.telefono, 0, 1) * 4.75 - .75, disco = cl(p.barra, 0, 1) * 6.3 - .3, ent = cl(p.entrenadores, 0, 1) * 2.7 - .7;
    reparte('historia', p.historia * 3.2 + .1, true);   // el tercer tramo queda sin texto: ahí nace el teléfono
    reparte('telefono', tel); reparte('barra', p.barra < 0 ? p.barra * 6 - .3 : disco); reparte('entrenadores', ent);
    mueve(temas.telefono, (p.telefono + .08) / .1, (tel + .74) / .32, (tel + .36) / .2);
    mueve(temas.entrenadores, (p.entrenadores + .12) / .14, (ent + .68) / .3, (ent + .34) / .18);
    nacio += dt; mueve(h1, nacio / .95, (nacio - .5) / 1.1);
    mueve(h2, (p.final + .3) / .34, (p.final - .02) / .36); mueve(fecha, (p.final + .1) / .2, (p.final - .16) / .3);
    const resta = (document.documentElement.scrollHeight - innerHeight - y) / H;
    detalles.forEach((n, i) => { const u = 1 - (n._y - y) / H; mueve(n, (u + .02) / .2, Math.max((u - .16) / .4, 1.05 - resta / .3)); });
    marca.classList.toggle('sale', p.historia > -.09 && p.final < 1.1);
    // cuántas pantallas ha subido cada capítulo desde que soltó: sus piezas suben con su texto
    const sube = {}; sec.forEach((s) => { sube[s.id] = Math.max(0, (y - s.arriba - s.alto + H) / H); });
    E.pinta(t / 1000, dt, { p, sube, cierre: cl((y + H - cuenta._y) / H), tel, disco, ent, vel: (real - y) / Math.max(1, H) });
  }
  const anda = () => { if (!raf && visto) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
  document.addEventListener('visibilitychange', () => { visto = !document.hidden; if (visto) anda(); else { cancelAnimationFrame(raf); raf = 0; E.calla(); } });
  // al girar la pantalla cambia todo de tamaño: se regresa al mismo punto del mismo capítulo
  let ancho = innerWidth; addEventListener('resize', () => {
    if (innerWidth === ancho && innerWidth <= 900) return; ancho = innerWidth;
    const i = Math.max(0, sec.findLastIndex ? sec.findLastIndex((s) => y >= s.arriba - 1) : 0), k = paso(i); mide();
    y = real = sec[i].arriba + k * Math.max(1, sec[i].alto - H); scrollTo({ top: y, behavior: 'instant' });
  });
  // si el teléfono le quita la memoria a la escena y no la devuelve, la página se abre en su versión plana
  let perdida = 0;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdida = setTimeout(() => { try { sessionStorage.setItem('lode.plana', '1'); } catch (err) { return; } location.reload(); }, 2500); });
  lienzo.addEventListener('webglcontextrestored', () => { clearTimeout(perdida); E.ambiente(); });
  fuentes.then(() => mide());
  new ResizeObserver(mide).observe($('main'));
  // el dedo o el puntero dispersan las partículas y ladean las piezas
  addEventListener('pointermove', (e) => E.toca(e.clientX, e.clientY, e.pointerType === 'mouse' ? .5 : 1), { passive: true });
  addEventListener('touchmove', (e) => E.toca(e.touches[0].clientX, e.touches[0].clientY, 1), { passive: true });
  // con ahorro de batería, iPhone solo deja correr los videos después de un toque
  addEventListener('touchend', () => E.despierta(), { passive: true });
  // «Instalar» y el logo llevan de un extremo al otro: un parpadeo, cae cerca del destino y lo que falta lo recorre suave
  let saltando = false;
  const lleva = (e) => {
    const a = e.currentTarget, id = a.getAttribute('href'); if (id[0] !== '#' || e.metaKey || e.ctrlKey) return; // ya abierto, es un enlace normal
    e.preventDefault(); if (saltando) return; const zona = $(id), meta = () => zona.getBoundingClientRect().top + scrollY, falta = meta() - scrollY;
    const llega = () => { scrollTo({ top: meta(), behavior: 'smooth' }); if (id === '#cuenta') { zona.focus({ preventScroll: true }); $$('.reloj b').forEach((b) => { b.classList.remove('gira'); void b.offsetWidth; b.classList.add('gira'); }); } };
    if (Math.abs(falta) < H * 1.5) return llega();
    saltando = true; raiz.classList.add('salto');
    setTimeout(() => { y = real = cl(meta() - Math.sign(falta) * H * .9, 0, 1e7); scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => { raiz.classList.remove('salto'); saltando = false; llega(); }); }, 210);
  };
  $('#atajo')?.addEventListener('click', lleva); marca.addEventListener('click', lleva);
  mide(); y = scrollY; anda();
}

let pedidaPlana = false; try { pedidaPlana = sessionStorage.getItem('lode.plana') === '1'; sessionStorage.removeItem('lode.plana'); } catch (e) { /* sin almacenamiento */ }
if (pedidaPlana || matchMedia('(prefers-reduced-motion:reduce)').matches) { window.lodeLista?.(); plana(); }
else viva().catch((e) => { console.warn('Versión plana:', e); document.documentElement.classList.remove('vivo'); window.lodeLista?.(); plana(); });
