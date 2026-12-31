/* LODE · letras que suben y se encienden al ritmo del desplazamiento.
   parte(nodo)              divide un título en letras y un párrafo en palabras (el lector de pantalla sigue leyendo el texto completo)
   ajusta(titulo, ancho, tope)  agranda el título hasta tocar los dos lados
   mueve(nodo, entra, luz, sale)  0–1 cada uno: sube con bisagra, se enciende letra por letra y se va por arriba */
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (k) => 1 - (1 - k) ** 3, r2 = (x) => Math.round(x * 50) / 50;
const span = (clase, t) => { const s = document.createElement('span'); s.className = clase; if (t) s.textContent = t; return s; };

export function parte(n) {
  const titulo = /^H\d$/.test(n.tagName), piezas = [];
  const renglones = n.innerHTML.split(/<br\s*\/?>/i).map((h) => { const d = document.createElement('i'); d.innerHTML = h; return d.textContent.trim(); });
  if (titulo) { n.setAttribute('aria-label', renglones.join(' ')); n.setAttribute('role', 'heading'); n.setAttribute('aria-level', n.tagName[1]); }
  n.replaceChildren(...renglones.map((t) => {
    const fila = span(renglones.length > 1 ? 'renglon' : 'corrido'); if (titulo) fila.ariaHidden = 'true';
    t.split(/\s+/).forEach((p, i) => {
      if (i) fila.append(' ');
      if (!titulo) { const s = span('palabra', p); piezas.push(s); fila.append(s); return; }
      const v = span('voz'); [...p].forEach((c) => { const l = span('letra', c); piezas.push(l); v.append(l); }); fila.append(v);
    });
    return fila;
  }));
  n._l = { titulo, piezas, antes: '', visto: null }; n.classList.add('partido');
  return n;
}

export function ajusta(n, ancho, tope) {
  n.style.fontSize = '100px'; n.style.fontWeight = 900;
  const largo = Math.max(...[...n.children].map((f) => { f.style.display = 'inline-block'; f.style.whiteSpace = 'nowrap'; const w = f.offsetWidth; f.style.display = f.style.whiteSpace = ''; return w; }));
  n.style.fontSize = Math.min(tope, 98 * ancho / largo).toFixed(1) + 'px'; n._l.antes = '';
}

export function mueve(n, entra, luz, sale = 0) {
  const L = n._l, N = L.piezas.length; entra = cl(entra); luz = cl(luz); sale = cl(sale);
  const ver = entra > 0 && sale < 1;
  if (L.visto !== ver) { L.visto = ver; n.style.opacity = ver ? 1 : 0; n.classList.toggle('activo', ver); }
  const firma = entra.toFixed(3) + luz.toFixed(3) + sale.toFixed(3); if (!ver || firma === L.antes) return; L.antes = firma;
  if (L.titulo) n.style.fontWeight = Math.round((340 + 560 * suave(luz)) / 10) * 10; // toma peso conforme se enciende
  const reparto = L.titulo ? .9 : 1.6, cola = L.titulo ? 5 : 7;
  for (let i = 0; i < N; i++) {
    const s = L.piezas[i], f = N > 1 ? i / (N - 1) : 0;
    const e = suave(cl(entra * (1 + reparto) - f * reparto)), x = cl(sale * 1.7 - f * .7) ** 2, c = cl((luz * (N + cola) - i) / cola), chispa = Math.sin(c * Math.PI);
    const o = e * (1 - x) * (L.titulo ? .30 + .70 * c : .17 + .83 * c);
    if (L.titulo) s.style.transform = e === 1 && x === 0 ? 'none' : `perspective(700px) translateY(${((1 - e) * 1.15 - x * .9).toFixed(3)}em) rotateX(${((1 - e) * -82 + x * 78).toFixed(1)}deg)`;
    else s.style.transform = e === 1 && x === 0 && c === 1 ? 'none' : `translateY(${((1 - e) * 1.5 + (1 - c) * .14 - x * 1.1).toFixed(3)}em)`;
    s.style.opacity = o.toFixed(3);
    const g = r2(chispa); if (s._g !== g) { s._g = g; s.style.textShadow = g ? `0 0 ${(.28 + .3 * g).toFixed(2)}em rgb(var(--brillo)/${g})` : 'none'; }
  }
}
