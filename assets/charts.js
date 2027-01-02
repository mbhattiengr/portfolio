/* Lab charts. Each draws into an element marked data-chart="..." and redraws when its width changes. */
(() => {
const COL = {sig:'#F0313B', steel:'#4C8DFF', dim:'#8A94A3', mid:'#B9C1CC', ink:'#E6E9EE', ln:'#222832', ln2:'#3A4453'};
const LEAD = 21.5, PP = 37.3; // original lengths, mm
const CREEP = {
  'creep-lead': [
    {n:'13.08 MPa', c:COL.sig, broke:true, d:[0.97,1.17,1.39,1.6,1.87,2.25,2.82,3.75,5.54].map(v => v / LEAD)},
    {n:'8.27 MPa', c:COL.steel, d:[0.14,0.18,0.2,0.21,0.22,0.23,0.24,0.25,0.25,0.27,0.28,0.28,0.29,0.29,0.3,0.3,0.31,0.31,0.31,0.32,0.32].map(v => v / LEAD)}
  ],
  'creep-pp': [
    {n:'31.06 MPa, 23 °C', c:COL.sig, broke:true, d:[0.145,2.2,2.3,2.53,2.74,2.96,3.21,3.51,3.95,4.9].map(v => v / PP)},
    {n:'31.06 MPa, 8 °C', c:COL.steel, d:[0.45,0.5,0.52,0.54,0.55,0.55,0.56,0.57,0.57,0.58,0.58,0.59,0.59,0.6,0.6,0.6,0.61,0.61,0.61,0.61,0.62].map(v => v / PP)},
    {n:'14.36 MPa, 23 °C', c:COL.dim, dash:true, d:[0.29,0.32,0.34,0.35,0.36,0.37,0.38,0.38,0.39,0.39,0.39,0.4,0.4,0.4,0.41,0.41,0.41,0.42,0.42,0.42,0.42].map(v => v / PP)}
  ]
};
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" fill="${o.c || COL.dim}" font-size="${o.s || 12}" text-anchor="${o.a || 'start'}"${o.w ? ` font-weight="${o.w}"` : ''}>${s}</text>`;

function creep(el, W) {
  const ser = CREEP[el.dataset.chart], H = Math.round(Math.min(380, Math.max(270, W * .62)));
  const L = 40, R = 14, T = 30, B = 44, ym = +el.dataset.max || .28;
  const x = t => L + t / 10 * (W - L - R), y = v => T + (1 - v / ym) * (H - T - B);
  let g = '';
  [0, .05, .1, .15, .2, .25].filter(v => v <= ym).forEach(v => { g += `<path d="M${L} ${y(v)}H${W - R}" stroke="${v ? COL.ln : COL.ln2}"/>` + text(L - 8, y(v) + 4, v.toFixed(2), {a:'end'}); });
  [0, 2, 4, 6, 8, 10].forEach(t => { g += text(x(t), H - B + 20, t, {a:'middle'}); });
  g += text(W - R, H - 4, 'Time, minutes', {a:'end'}) + text(0, 12, 'Strain');
  g += `<path class="cross" d="M0 ${T}V${H - B}" stroke="${COL.ln2}" style="opacity:0"/>`;
  ser.forEach(s => {
    const p = s.d.map((v, i) => [x(i * .5), y(v)]);
    g += `<path d="M${p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round"${s.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    if (s.broke) { const q = p[p.length - 1]; g += `<path d="M${q[0] - 5} ${q[1] - 5}l10 10m0-10l-10 10" stroke="${COL.ink}" stroke-width="2"/>` + text(q[0] + 12, q[1] + 4, `Broke at ${(s.d.length - 1) * .5} min`, {c:COL.ink}); }
  });
  el.innerHTML = `<div class="lg">${ser.map(s => `<span><i style="border-color:${s.c}${s.dash ? ';border-top-style:dashed' : ''}"></i>${s.n}</span>`).join('')}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Strain against time under constant load">${g}</svg><div class="tip"></div>`;
  const svg = el.querySelector('svg'), cross = el.querySelector('.cross'), tip = el.querySelector('.tip');
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), t = ((e.clientX - r.left) * W / r.width - L) / (W - L - R) * 10, i = Math.max(0, Math.min(20, Math.round(t * 2)));
    cross.setAttribute('transform', `translate(${x(i * .5)} 0)`); cross.style.opacity = 1;
    tip.innerHTML = `${(i * .5).toFixed(1)} min<br>` + ser.map(s => `<i style="border-color:${s.c}"></i>${i < s.d.length ? s.d[i].toFixed(4) : 'broken'}`).join('<br>');
    tip.classList.add('on');
    const px = x(i * .5) / W * r.width; tip.style.top = r.top - el.getBoundingClientRect().top + 30 + 'px';
    tip.style.left = (px + 14 + tip.offsetWidth > r.width ? px - tip.offsetWidth - 14 : px + 14) + 'px';
  });
  svg.addEventListener('pointerleave', () => { cross.style.opacity = 0; tip.classList.remove('on'); });
}

function impact(el, W) {
  const rows = [['Mild steel', [1.67, 1.71, 1.74], 1.71], ['Copper', [1.20, 1.87], 1.54], ['Brass', [.89, .45], .67], ['Aluminum', [.37, .57], .47]];
  const L = W < 480 ? 84 : 110, R = 62, T = 30, rh = 54, H = T + rows.length * rh + 44, x = v => L + v / 2 * (W - L - R);
  let g = '';
  [0, .5, 1, 1.5, 2].forEach(v => { g += `<path d="M${x(v)} ${T}V${T + rows.length * rh}" stroke="${COL.ln}"/>` + text(x(v), T + rows.length * rh + 20, v.toFixed(1), {a:'middle'}); });
  g += text(x(2), T + rows.length * rh + 40, 'Absorbed energy, J', {a:'end'});
  rows.forEach((r, i) => {
    const y = T + i * rh + rh / 2, ok = r[2] >= 1.2;
    g += text(0, y + 4, r[0], {c:COL.ink, s:13}) + `<path d="M${x(Math.min(...r[1]))} ${y}H${x(Math.max(...r[1]))}" stroke="${COL.ln2}" stroke-width="2"/><path d="M${x(r[2])} ${y - 14}V${y + 14}" stroke="${COL.ink}" stroke-width="2"/>`;
    r[1].forEach(v => { g += `<circle cx="${x(v)}" cy="${y}" r="5.5" fill="${ok ? COL.steel : '#0E1218'}" stroke="${ok ? '#0E1218' : COL.dim}" stroke-width="2"><title>${r[0]}: ${v.toFixed(2)} J</title></circle>`; });
    g += text(W, y + 4, r[2].toFixed(2) + ' J', {a:'end', c:COL.ink, s:13});
  });
  g += `<path d="M${x(1.2)} ${T - 8}V${T + rows.length * rh}" stroke="${COL.sig}" stroke-width="2"/>` + text(x(1.2), T - 14, '1.2 J required', {a:'middle', c:COL.ink}) + text(W, T - 14, 'Mean', {a:'end'});
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Absorbed impact energy by metal. Means: mild steel 1.71 J, copper 1.54 J, brass 0.67 J, aluminum 0.47 J, against a 1.2 J requirement.">${g}</svg><div class="lg" style="min-height:0;margin:10px 0 0"><span><svg width="13" height="13" style="width:13px"><circle cx="6.5" cy="6.5" r="5" fill="${COL.steel}"/></svg>Mean meets 1.2 J</span><span><svg width="13" height="13" style="width:13px"><circle cx="6.5" cy="6.5" r="5" fill="none" stroke="${COL.dim}" stroke-width="2"/></svg>Mean falls short</span></div>`;
}

function bend(el, W) {
  const rows = [['Plain plaster', 3.4, 4.4], ['Sand-filled', 1.5, 1.9]], L = W < 480 ? 100 : 120, R = 20, T = 6, rh = 58, H = T + rows.length * rh + 44, x = v => L + v / 5 * (W - L - R);
  let g = '';
  [0, 1, 2, 3, 4, 5].forEach(v => { g += `<path d="M${x(v)} ${T}V${T + 2 * rh}" stroke="${COL.ln}"/>` + text(x(v), T + 2 * rh + 20, v, {a:'middle'}); });
  g += text(x(5), T + 2 * rh + 40, 'Apparent modulus, GPa', {a:'end'});
  rows.forEach((r, i) => { const y = T + i * rh + rh / 2;
    g += text(0, y + 4, r[0], {c:COL.ink, s:13}) + `<path d="M${x(r[1])} ${y}H${x(r[2])}" stroke="${COL.steel}" stroke-width="3"/>` + [r[1], r[2]].map(v => `<circle cx="${x(v)}" cy="${y}" r="6" fill="${COL.steel}"><title>${r[0]}: ${v} GPa</title></circle>`).join('') + text(x(r[1]) , y - 14, r[1], {a:'middle', c:COL.ink, s:13}) + text(x(r[2]), y - 14, r[2], {a:'middle', c:COL.ink, s:13}); });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Apparent modulus: plain plaster 3.4 to 4.4 GPa, sand-filled 1.5 to 1.9 GPa">${g}</svg>`;
}

const DRAW = {'creep-lead':creep, 'creep-pp':creep, impact, bend};
window.initCharts = root => root.querySelectorAll('[data-chart]').forEach(el => {
  let last = 0;
  const run = () => { const w = Math.round(el.clientWidth); if (w && Math.abs(w - last) > 2) { last = w; DRAW[el.dataset.chart](el, Math.max(300, w)); } };
  run(); new ResizeObserver(run).observe(el);
});
})();
