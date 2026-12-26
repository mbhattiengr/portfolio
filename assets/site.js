/* Interactive pieces: comparison sliders, bike walk-around, RFQ layout, SAE chart, image zoom, deep links. */
(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function sliders(root) {
  root.querySelectorAll('.ba').forEach(ba => {
    const r = ba.querySelector('input'), set = () => ba.style.setProperty('--p', r.value + '%');
    r.addEventListener('input', set); set();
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

function rfq(root) {
  const svg = root.querySelector('#rfqsvg'); if (!svg) return;
  const $ = id => root.querySelector('#' + id), clamp = v => Math.max(1, Math.min(12, Math.round(+v || 1)));
  const draw = () => {
    const c = +$('rq-c').value, cl = +$('rq-h').value, web = +$('rq-w').value, r = clamp($('rq-r').value), k = clamp($('rq-k').value);
    $('rq-r').value = r; $('rq-k').value = k;
    $('rq-ho').textContent = `+${cl.toFixed(2)} in`; $('rq-wo').textContent = `${web.toFixed(2)} in`;
    const hole = c + cl, W = k * hole + (k + 1) * web, H = r * hole + (r + 1) * web, lo = Math.max(W, H), sh = Math.min(W, H), fits = sh <= 60 && lo <= 120, rot = H > W;
    const SW = Math.max(320, Math.round(svg.clientWidth || 860)), top = 24, foot = 26, s = SW / Math.max(120, lo) * .998, eh = Math.max(60, sh) * s, col = fits ? '#B9C1CC' : '#F0313B';
    let g = `<rect x=".5" y="${top}" width="${120 * s}" height="${60 * s}" fill="#12161D" stroke="#3A4453"/><text x="0" y="14" fill="#8A94A3" font-size="13">Sheet, 60 × 120 in</text>`;
    g += `<rect x="1" y="${top + .5}" width="${lo * s}" height="${sh * s}" fill="${fits ? '#1F2732' : '#F0313B1F'}" stroke="${col}" stroke-width="1.5"/>`;
    const nx = rot ? r : k, ny = rot ? k : r;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g += `<circle cx="${1 + (web + hole / 2 + i * (hole + web)) * s}" cy="${top + (web + hole / 2 + j * (hole + web)) * s}" r="${hole / 2 * s}" fill="#0B0D10" stroke="${col}"/>`;
    g += `<text x="${lo * s}" y="${top + eh + 18}" fill="${fits ? '#E6E9EE' : '#FF4B55'}" font-size="13" text-anchor="end">${lo.toFixed(2)} in</text>`;
    svg.setAttribute('viewBox', `0 0 ${SW} ${top + eh + foot}`); svg.innerHTML = `${g}`;
    $('rfqstat').innerHTML = [['Hole', `${hole.toFixed(2)} in`], ['Layout', `${r} × ${k}`], ['Spacer', `${W.toFixed(2)} × ${H.toFixed(2)} in`]].map(a => `<span>${a[0]}<b>${a[1]}</b></span>`).join('');
    const wn = $('rfqwarn'); wn.classList.toggle('bad', !fits);
    wn.textContent = fits ? 'Fits on one 60 × 120 in sheet.' : 'Too big for one 60 × 120 in sheet. It has to be cut in pieces and joined, which adds fabrication work and cost to the quote.';
  };
  root.querySelectorAll('#rq-c,#rq-h,#rq-w').forEach(e => e.addEventListener('input', draw));
  root.querySelectorAll('#rq-r,#rq-k').forEach(e => e.addEventListener('change', draw));
  root.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => { const i = $(b.dataset.st); i.value = +i.value + +b.dataset.d; draw(); }));
  root.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => { const p = b.dataset.pre.split(','); $('rq-c').value = p[0]; $('rq-r').value = p[1]; $('rq-k').value = p[2]; $('rq-h').value = 1; $('rq-w').value = 3; draw(); }));
  let lw = 0; new ResizeObserver(() => { const w = svg.clientWidth; if (w && Math.abs(w - lw) > 4) { lw = w; draw(); } }).observe(svg);
  draw();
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

window.initPieces = root => { sliders(root); walk(root); rfq(root); sae(root); if (window.initCharts) initCharts(root); };
initPieces(document);

/* Enlarge drawings and plots */
const zd = document.getElementById('zoomd');
if (zd) document.addEventListener('click', e => {
  const im = e.target.closest('.dwg img, .zoom img');
  if (im) { const z = zd.querySelector('img'); z.src = im.currentSrc || im.src; z.alt = im.alt; zd.showModal(); }
  else if (zd.open && (e.target === zd || e.target.closest('#zoomd button'))) zd.close();
});

/* A link straight to a set of notes opens them */
const openTarget = () => { const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView({behavior: still ? 'auto' : 'smooth'}); } };
addEventListener('hashchange', openTarget); openTarget();

/* Labs contents: mark the study being read */
const toc = [...document.querySelectorAll('.toc a')];
if (toc.length) {
  const papers = toc.map(a => document.querySelector(a.getAttribute('href')));
  const mark = () => { let k = 0; papers.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) k = i; }); toc.forEach((a, i) => { a.classList.toggle('on', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
  addEventListener('scroll', mark, {passive:true}); mark();
}
})();
