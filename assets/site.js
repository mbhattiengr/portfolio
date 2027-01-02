/* Interactive pieces: comparison sliders, bike walk-around, SAE chart, image zoom. */
(() => {
function sliders(root) {
  root.querySelectorAll('.ba').forEach(ba => {
    const r = ba.querySelector('input'), set = () => ba.style.setProperty('--p', r.value + '%');
    set();
    // sweeps from clean to chewed by itself, until someone takes the handle
    let held = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false, t = 0, w = 0;
    const hold = () => { held = true; set(); };
    ['input', 'pointerdown', 'keydown'].forEach(e => r.addEventListener(e, hold));
    const go = n => { if (held || !seen) return; t += Math.min(.05, (n - w) / 1000); w = n; const v = 50 + 42 * Math.sin(t * .9); r.value = v; ba.style.setProperty('--p', v.toFixed(2) + '%'); requestAnimationFrame(go); };
    new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; if (seen && !was) { w = performance.now(); requestAnimationFrame(go); } }, {threshold:.05}).observe(ba);
  });
}

function walk(root) {
  const w = root.querySelector('.walk'); if (!w) return;
  const ims = [...w.querySelectorAll('img')], fig = w.closest('figure'), rg = fig.querySelector('.wkc input'), lb = fig.querySelector('.wklb');
  let i = 0;
  const set = n => { i = (n + ims.length) % ims.length; ims.forEach((m, j) => m.classList.toggle('on', j === i)); rg.value = i; lb.textContent = `${ims[i].dataset.l}, ${i + 1} of ${ims.length}.`; };
  rg.addEventListener('input', () => set(+rg.value));
  fig.querySelectorAll('[data-wk]').forEach(b => b.addEventListener('click', () => set(i + +b.dataset.wk)));
  w.addEventListener('keydown', e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(i + d); } });
  let x0 = null, i0 = 0;
  w.addEventListener('pointerdown', e => { x0 = e.clientX; i0 = i; w.setPointerCapture(e.pointerId); });
  w.addEventListener('pointermove', e => { if (x0 !== null) set(i0 + Math.round((x0 - e.clientX) / Math.max(40, w.clientWidth / 8))); });
  ['pointerup', 'pointercancel'].forEach(t => w.addEventListener(t, () => { x0 = null; }));
}

function sae(root) {
  const svg = root.querySelector('#saechart'); if (!svg) return;
  const xs = root.querySelector('#xsec'), ro = root.querySelector('#saero');
  const parts = [['Rib', 15.63], ['Body spar', 6.51], ['Engine mount', 8.68], ['Payload box', 7.8], ['Wing spar', 2.17]];
  const ST = {flat:{sf:2.17, s:'18,432', S:'0.001302', w:160, h:40, b:'0.500', t:'0.125'}, edge:{sf:8.68, s:'4,608', S:'0.005208', w:40, h:160, b:'0.125', t:'0.500'}};
  const T = 26, rh = 40, mx = 10, R = 44, L = 112; let W = 0, now = 'flat';
  const x = v => L + Math.min(v, mx) / mx * (W - L - R);
  const build = () => {
    const bot = T + parts.length * rh; let g = '';
    for (let v = 0; v <= mx; v += 2) g += `<path d="M${x(v)} ${T}V${bot}" stroke="#222832"/><text x="${x(v)}" y="${bot + 20}" fill="#8A94A3" font-size="12" text-anchor="middle">${v}</text>`;
    parts.forEach((p, i) => { const y = T + i * rh + 11, off = p[1] > mx;
      g += `<text x="0" y="${y + 14}" fill="#E6E9EE" font-size="13">${p[0]}</text>`;
      g += i === 4 ? `<rect class="sbar" id="spbar" x="${L}" y="${y}" width="${x(mx) - L}" height="18"/><text id="spval" y="${y + 14}" fill="#E6E9EE" font-size="13"></text>`
        : `<rect x="${L}" y="${y}" width="${x(p[1]) - L}" height="18" fill="#4C8DFF"/>${off ? `<path d="M${x(mx) - 16} ${y + 21}l6-24m3 24l6-24" stroke="#0E1218" stroke-width="3"/>` : ''}<text x="${x(p[1]) + 8}" y="${y + 14}" fill="#E6E9EE" font-size="13">${p[1].toFixed(2)}</text>`; });
    g += `<path d="M${x(2.5)} ${T - 8}V${bot}" stroke="#E6E9EE" stroke-dasharray="5 4"/><text x="${x(2.5)}" y="${T - 14}" fill="#E6E9EE" font-size="12" text-anchor="middle">Target 2.5</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${bot + 28}`); svg.innerHTML = g; set(now);
  };
  const set = o => { now = o; const d = ST[o], ok = d.sf >= 2.5, bar = svg.querySelector('#spbar'), val = svg.querySelector('#spval');
    bar.style.transform = `scaleX(${d.sf / mx})`; bar.setAttribute('fill', ok ? '#4C8DFF' : '#F0313B');
    val.setAttribute('x', Math.max(x(d.sf), x(2.5)) + 8); val.textContent = d.sf.toFixed(2) + (ok ? '' : ', below target');
    root.querySelectorAll('[data-or]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.or === o)));
    const k = .56, w = d.w * k, h = d.h * k, cy = 84;
    xs.innerHTML = `<g font-size="13" fill="#8A94A3"><path d="M130 4V${cy - h / 2 - 5}" stroke="#F0313B" stroke-width="1.5"/><path d="M126 ${cy - h / 2 - 10}l4 7 4-7z" fill="#F0313B"/><text x="140" y="14">3 lb</text><rect x="${130 - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="#222832" stroke="#B9C1CC"/><text x="130" y="${cy + h / 2 + 18}" text-anchor="middle">b = ${d.b} in</text><text x="${130 + w / 2 + 9}" y="${cy + 4}">t = ${d.t} in</text></g>`;
    ro.innerHTML = [['Section modulus', d.S + ' in³'], ['Bending stress', d.s + ' psi'], ['Yield, 6061', '40,000 psi'], ['Safety factor', d.sf.toFixed(2), 1]].map(r => `<div${r[2] ? ' class="hot"' : ''}><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); };
  root.querySelectorAll('[data-or]').forEach(b => b.addEventListener('click', () => set(b.dataset.or)));
  const size = () => { const w = Math.max(320, Math.round(svg.clientWidth || 640)); if (Math.abs(w - W) > 2) { W = w; build(); } };
  size(); new ResizeObserver(size).observe(svg);
}

window.initPieces = root => { sliders(root); walk(root); sae(root); if (window.initCharts) initCharts(root); };
initPieces(document);

/* Enlarge drawings and plots */
const zd = document.getElementById('zoomd');
if (zd) document.addEventListener('click', e => {
  const im = e.target.closest('.entry figure img, .paper figure img');
  if (im && !im.closest('.ba, .walk')) { const z = zd.querySelector('img'); z.src = im.currentSrc || im.src; z.alt = im.alt; zd.showModal(); }
  else if (zd.open && (e.target === zd || e.target.closest('#zoomd button'))) zd.close();
});

})();
