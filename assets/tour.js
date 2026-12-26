/* Field tour: eight stops. Pins and points open the matching write-up from the Work or Labs page. */
(() => {
const STOPS = [
  {id:'out', k:'Precision Plastics', t:'Outside the shop', p:'April to November 2026, CNC programmer and intern.', hs:[[50,62,'Go inside','go']], video:'shop-flyin.mp4', poster:'shop-exterior.jpg', alt:'Aerial view of the Precision Plastics building'},
  {id:'rt', k:'The shop floor', t:'The DMS router', p:'Where my programs turned into parts.', hs:[[52,30,'Watch it cut','work.html#router'],[38,58,'Conduit spacers','work.html#conduit-spacers'],[70,72,'ABS part','work.html#abs-part',1]]},
  {id:'cam', k:'Programming', t:'Turning parts into toolpaths', p:'Mastercam, tool choice, feeds and nesting.', hs:[[50,40,'How I program','work.html#programming'],[80,68,'Quoting jobs (RFQs)','work.html#rfq',1]]},
  {id:'fl', k:'Production floor', t:'Fit problems and first articles', p:'Three jobs where measuring came before cutting.', hs:[[24,58,'Prototype part','work.html#prototype-part'],[52,52,'Inspection box','work.html#inspection-box'],[82,36,'Acrylic fabrication box','work.html#fabrication-box',1],[62,80,'Why thickness matters','work.html#sheet-thickness']]},
  {id:'col', k:'Clovis Community College', t:'Mechanical engineering', p:'Coursework, labs and the SAE material study.', hs:[[50,72,'Go to the materials lab','go'],[28,44,'SAE material study','labs.html#airframe']], video:'clovis-tour.mp4', poster:'clovis-sunset.jpg', alt:'Clips of the Clovis Community College campus'},
  {id:'lab', k:'Materials lab', t:'Three machines, three ways to fail', p:'Impact, creep and bending. Pick a machine.', hs:[[20,46,'Pendulum impact','labs.html#impact'],[50,36,'Creep apparatus','labs.html#creep'],[84,24,'Three-point bend','labs.html#bend',1]]},
  {id:'home', k:'Back home', t:'3D printers in the garage', p:'Personal projects, designed and printed at home.', hs:[[30,46,'Frother bracket','work.html#frother-bracket'],[61,70,'Weight plate stand','work.html#weight-stand'],[86,54,'Storage bins','work.html#storage-bins',1]]},
  {id:'zx', k:'Parking lot', t:'My Ninja ZX-6R', p:'2024 636 ABS. Owner maintenance, done to the manual. Pins are approximate: the oil filter and radiator sit behind the fairing, and the front brake reservoir is on the far side in this shot.', hs:[[74,64,'Chain and sprockets','work.html#chain'],[49,72,'Oil and filter','work.html#oil',1],[44,52,'Cooling system','work.html#coolant',1],[48,20,'Brake reservoir','work.html#brake']], photo:true}
];

/* Scene drawings */
const sky=(id,a,b)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const S={
rt:`${sky('g2','#3a4a66','#1e2635')}<rect width="1600" height="900" fill="url(#g2)"/>
<g fill="#fff" opacity=".07">${[0,1,2,3,4].map(i=>`<rect x="${120+i*300}" y="0" width="140" height="40"/>`).join('')}</g>
<path d="M0 620 H1600 V900 H0Z" fill="#1b1f27"/><path d="M230 520 L1370 520 L1500 760 L100 760Z" fill="#2d3441"/><path d="M100 760 L1500 760 L1500 800 L100 800Z" fill="#1a1f28"/>
<path d="M300 540 L1300 540 L1400 740 L200 740Z" fill="#141414"/>
<g fill="none" stroke="#5a6478" stroke-width="3">${[0,1,2,3,4,5,6].map(i=>`<ellipse cx="${380+i*100}" cy="640" rx="40" ry="22"/><ellipse cx="${380+i*100}" cy="640" rx="18" ry="10"/>`).join('')}</g>
<g fill="#2a3242" stroke="#7a86a0" stroke-width="2"><path d="M1060 600 L1260 600 L1300 700 L1040 700Z"/><path d="M1080 650 H1270" stroke-dasharray="10 8"/></g>
<path d="M180 300 L1420 300 L1420 350 L180 350Z" fill="#d7dde8"/><path d="M180 350 L1420 350 L1420 365 L180 365Z" fill="#8c96a8"/>
<path d="M170 300 L230 300 L250 770 L150 770Z" fill="#c9d0dc"/><path d="M1370 300 L1430 300 L1450 770 L1350 770Z" fill="#a9b2c2"/>
<rect x="720" y="230" width="170" height="160" rx="8" fill="#e8ecf2"/><rect x="720" y="230" width="20" height="160" fill="#fff" opacity=".5"/>
<rect x="770" y="390" width="70" height="80" fill="#5d6678"/><rect x="785" y="470" width="40" height="40" fill="#9aa3b2"/><path d="M800 510 L810 510 L808 548 L802 548Z" fill="#dfe4ec"/>
<rect x="745" y="255" width="120" height="30" rx="4" fill="#0f1420"/><text x="805" y="277" fill="#e8edf6" font-family="Barlow Semi Condensed" font-size="22" font-weight="700" text-anchor="middle">DMS</text>
<g stroke="#f0313b" stroke-width="2" opacity=".55"><path d="M805 548 L790 560M805 548 L822 562M805 548 L805 566"/></g>
<path d="M150 770 L1450 770 L1470 790 L130 790Z" fill="#000" opacity=".35"/>`,
cam:`${sky('g3','#34425e','#1b2232')}<rect width="1600" height="900" fill="url(#g3)"/>
<path d="M0 660 H1600 V900 H0Z" fill="#3b2c22"/><path d="M0 660 H1600 V680 H0Z" fill="#4c392c"/>
<path d="M470 140 L1130 140 Q1150 140 1150 160 L1150 600 L450 600 L450 160 Q450 140 470 140Z" fill="#8d96a8"/><rect x="475" y="165" width="650" height="410" fill="#163a6b"/>
<g stroke="#2f5c99" stroke-width="1">${Array.from({length:12},(_,i)=>`<path d="M${475+i*54} 165V575"/>`).join('')}${Array.from({length:8},(_,i)=>`<path d="M475 ${165+i*54}H1125"/>`).join('')}</g>
<g fill="none" stroke-width="3"><path d="M560 250 H760 V330 H860 V500 H560Z" stroke="#4d7cff"/><path d="M548 238 H772 V318 H872 V512 H548Z" stroke="#f0313b" stroke-dasharray="12 6"/><circle cx="980" cy="300" r="60" stroke="#4d7cff"/><circle cx="980" cy="300" r="72" stroke="#f0313b" stroke-dasharray="12 6"/><circle cx="980" cy="460" r="50" stroke="#4d7cff"/><circle cx="980" cy="460" r="62" stroke="#f0313b" stroke-dasharray="12 6"/><path d="M600 290 L820 460" stroke="#9fb6ff" stroke-dasharray="4 6"/></g>
<rect x="475" y="165" width="650" height="26" fill="#0f2a50"/><circle cx="492" cy="178" r="5" fill="#f0313b"/><circle cx="510" cy="178" r="5" fill="#4d7cff"/>
<path d="M380 600 L1220 600 L1290 650 L310 650Z" fill="#b4bccb"/><path d="M310 650 L1290 650 L1290 662 L310 662Z" fill="#6c7586"/><path d="M700 615 L900 615 L910 640 L690 640Z" fill="#8d96a8"/>
<path d="M300 662 L1300 662 L1360 690 L240 690Z" fill="#000" opacity=".3"/>
<g transform="translate(1220 540) rotate(-8)"><rect width="190" height="120" fill="#f2f0ea"/><rect x="14" y="16" width="90" height="8" fill="#9aa3b2"/>${[0,1,2,3,4].map(i=>`<rect x="14" y="${38+i*14}" width="${150-i*16}" height="5" fill="#c7c9cf"/>`).join('')}<text x="130" y="27" font-size="17" font-family="Barlow Semi Condensed" font-weight="700" fill="#f0313b">RFQ</text></g>
<ellipse cx="300" cy="640" rx="56" ry="14" fill="#1c1c1c"/><path d="M250 560 L350 560 L344 640 L256 640Z" fill="#e8e4dc"/><path d="M350 580 Q385 590 348 620" fill="none" stroke="#e8e4dc" stroke-width="10"/>`,
fl:`${sky('g4','#3d4a60','#252d3b')}<rect width="1600" height="900" fill="url(#g4)"/>
<g fill="#fff" opacity=".06">${[0,1,2,3].map(i=>`<rect x="${160+i*380}" y="20" width="200" height="30"/>`).join('')}</g>
<path d="M0 520 H1600 V900 H0Z" fill="#4a505c"/><g stroke="#5a616e" stroke-width="2">${[0,1,2,3,4].map(i=>`<path d="M0 ${560+i*70}H1600"/>`).join('')}</g>
<rect x="0" y="300" width="1600" height="12" fill="#3a4250"/><g fill="#2b3341">${[0,1,2,3,4,5].map(i=>`<rect x="${60+i*260}" y="200" width="200" height="100"/>`).join('')}</g>
<path d="M100 560 L700 560 L740 640 L60 640Z" fill="#dde2ea"/><rect x="80" y="640" width="12" height="160" fill="#8a93a3"/><rect x="700" y="640" width="12" height="160" fill="#8a93a3"/>
<path d="M200 600 L330 560 L470 600 L460 615 L330 578 L210 615Z" fill="#1b1b1b"/><path d="M500 590 L620 555 L640 580 L520 612Z" fill="#a0784f"/>
<path d="M760 520 L1280 520 L1320 600 L720 600Z" fill="#dde2ea"/><rect x="740" y="600" width="12" height="190" fill="#8a93a3"/><rect x="1290" y="600" width="12" height="190" fill="#8a93a3"/>
<g fill="#bfe6ff" opacity=".45" stroke="#e9f6ff" stroke-width="2"><path d="M780 440 L940 440 L940 540 L780 540Z"/><path d="M940 440 L990 410 L990 510 L940 540Z"/><path d="M780 440 L830 410 L990 410 L940 440Z"/></g>
<g fill="#bfe6ff" opacity=".45" stroke="#e9f6ff" stroke-width="2"><path d="M1180 330 L1250 330 L1250 530 L1180 530Z"/><path d="M1250 330 L1275 315 L1275 515 L1250 530Z"/></g>
<rect x="1210" y="380" width="16" height="16" fill="none" stroke="#e9f6ff" stroke-width="2"/>
<path d="M880 690 L1060 690 L1090 735 L860 735Z" fill="#1d222b"/><rect x="920" y="660" width="70" height="30" rx="6" fill="#9aa3b2"/><rect x="985" y="668" width="40" height="10" fill="#c9d0dc"/>
<path d="M60 800 L1340 800 L1380 820 L20 820Z" fill="#000" opacity=".3"/>`,
col:`${sky('g7','#2b4f86','#f2a65e')}<rect width="1600" height="900" fill="url(#g7)"/>
<circle cx="1280" cy="250" r="70" fill="#ffd79a" opacity=".85"/>
<path d="M0 560 Q400 520 800 540 T1600 520 V900 H0Z" fill="#3c5a3a"/>
<rect x="0" y="640" width="1600" height="260" fill="#6f6a62"/><path d="M640 640 L960 640 L1180 900 L420 900Z" fill="#8c867c"/>
<rect x="220" y="300" width="1160" height="340" fill="#b5674a"/><rect x="220" y="300" width="1160" height="22" fill="#d9d2c4"/>
<g fill="#2a3a55">${[0,1,2,3,4,5,6,7,8,9].map(i=>`<rect x="${260+i*112}" y="350" width="70" height="90"/><rect x="${260+i*112}" y="470" width="70" height="90"/>`).join('')}</g>
<g fill="#9fc4ff" opacity=".25">${[0,1,2,3,4,5,6,7,8,9].map(i=>`<rect x="${260+i*112}" y="350" width="30" height="90"/>`).join('')}</g>
<rect x="650" y="250" width="300" height="390" fill="#d9d2c4"/><rect x="690" y="430" width="220" height="210" fill="#2a3a55"/><path d="M800 430V640" stroke="#d9d2c4" stroke-width="6"/>
<rect x="670" y="280" width="260" height="110" fill="#2a3a55"/><rect x="690" y="440" width="100" height="190" fill="#9fc4ff" opacity=".3"/>
<rect x="540" y="196" width="520" height="54" rx="4" fill="#163a5f"/><text x="800" y="233" fill="#fff" font-family="Barlow Semi Condensed" font-size="26" font-weight="600" text-anchor="middle">CLOVIS COMMUNITY COLLEGE</text>
${[120,1480].map(x=>`<rect x="${x-8}" y="470" width="16" height="180" fill="#4a3424"/><circle cx="${x}" cy="440" r="80" fill="#2f5a34"/><circle cx="${x-30}" cy="420" r="50" fill="#3f7344"/>`).join('')}
<path d="M220 640 H1380 V652 H220Z" fill="#000" opacity=".25"/>`,
lab:`${sky('g8','#d9dde3','#b9bfc8')}<rect width="1600" height="900" fill="url(#g8)"/>
<rect width="1600" height="90" fill="#eef0f3"/><g fill="#fff">${[0,1,2,3].map(i=>`<rect x="${120+i*380}" y="20" width="220" height="40" rx="4"/>`).join('')}</g>
<path d="M0 600 H1600 V900 H0Z" fill="#8e949d"/><path d="M40 600 L1560 600 L1600 650 L0 650Z" fill="#3a3f47"/><path d="M0 650 H1600 V672 H0Z" fill="#23272d"/>
<g><rect x="150" y="300" width="360" height="300" rx="10" fill="#e6e8ec" stroke="#9aa3b2" stroke-width="3"/><rect x="170" y="320" width="320" height="260" fill="#cfe2ff" opacity=".35"/><circle cx="330" cy="340" r="18" fill="#5d6678"/><path d="M330 340 L250 520" stroke="#c0c6d2" stroke-width="14" stroke-linecap="round"/><circle cx="250" cy="520" r="30" fill="#9aa3b2"/><rect x="310" y="540" width="40" height="40" fill="#5d6678"/><rect x="140" y="585" width="380" height="18" fill="#2a2f38"/><rect x="460" y="330" width="22" height="22" fill="#f0313b"/></g>
<g><rect x="620" y="560" width="360" height="40" rx="6" fill="#f4f5f7" stroke="#9aa3b2" stroke-width="3"/><rect x="690" y="250" width="16" height="310" fill="#5d6678"/><rect x="660" y="270" width="300" height="22" fill="#e6e8ec" stroke="#9aa3b2" stroke-width="2"/><rect x="930" y="290" width="6" height="160" fill="#5d6678"/>${[0,1,2,3].map(i=>`<ellipse cx="933" cy="${420+i*12}" rx="40" ry="8" fill="#2a2f38"/>`).join('')}<rect x="740" y="380" width="70" height="60" fill="#2a2f38"/><rect x="770" y="440" width="10" height="120" fill="#9aa3b2"/></g>
<g><rect x="1110" y="180" width="26" height="420" fill="#2a2f38"/><rect x="1384" y="180" width="26" height="420" fill="#2a2f38"/><rect x="1100" y="170" width="320" height="30" fill="#c0c6d2"/><rect x="1120" y="330" width="280" height="40" fill="#c0c6d2"/><path d="M1245 370 L1275 370 L1260 420Z" fill="#9aa3b2"/><rect x="1170" y="432" width="180" height="14" fill="#e6e8ec"/><path d="M1180 446 L1195 446 L1188 470Z M1325 446 L1340 446 L1333 470Z" fill="#9aa3b2"/><rect x="1150" y="470" width="220" height="30" fill="#5d6678"/><rect x="1080" y="580" width="360" height="24" fill="#1d2127"/></g>
<path d="M0 672 H1600 V690 H0Z" fill="#000" opacity=".15"/>`,
home:`${sky('g5','#3e3550','#231e2c')}<rect width="1600" height="900" fill="url(#g5)"/>
<path d="M0 600 H1600 V900 H0Z" fill="#4a3d33"/><path d="M80 560 L1520 560 L1560 600 L40 600Z" fill="#6a4e36"/><path d="M40 600 H1560 V622 H40Z" fill="#4a3626"/>
<g><path d="M260 180 L640 180 L640 560 L260 560Z" fill="#1a1c22"/><path d="M260 180 L640 180 L640 200 L260 200Z" fill="#2e323b"/><rect x="285" y="215" width="330" height="320" fill="#2c3340" opacity=".55"/><rect x="300" y="500" width="300" height="14" fill="#5d6678"/>
<rect x="420" y="300" width="70" height="40" fill="#c9d0dc"/><path d="M450 340 L460 340 L456 360 L454 360Z" fill="#f0313b"/>
<path d="M400 440 L500 440 L500 456 L415 456 L415 492 L470 492 L470 500 L400 500Z" fill="#4d7cff"/><rect x="290" y="290" width="320" height="6" fill="#8a93a3"/></g>
<g><path d="M820 230 L1120 230 L1120 560 L820 560Z" fill="none" stroke="#8a93a3" stroke-width="10"/><rect x="840" y="510" width="260" height="14" fill="#5d6678"/><rect x="900" y="330" width="80" height="40" fill="#c9d0dc"/><rect x="815" y="340" width="310" height="8" fill="#8a93a3"/><path d="M930 460 L1000 460 L990 510 L940 510Z" fill="#e8edf6"/></g>
<g><circle cx="1240" cy="490" r="62" fill="#2a3242"/><circle cx="1240" cy="490" r="50" fill="#f0313b"/><circle cx="1240" cy="490" r="18" fill="#2a3242"/></g>
<g fill="#4d7cff"><rect x="1310" y="520" width="60" height="40" rx="4"/><rect x="1380" y="530" width="44" height="30" rx="4" fill="#3866e6"/><rect x="1430" y="526" width="52" height="34" rx="4"/></g>
<g transform="translate(-40 -90)"><ellipse cx="1010" cy="800" rx="150" ry="34" fill="#000" opacity=".4"/><ellipse cx="1010" cy="780" rx="130" ry="30" fill="#1c1d21" stroke="#3a3d44" stroke-width="6"/><rect x="996" y="560" width="28" height="220" rx="8" fill="#1c1d21"/>${[0,1,2,3,4].map(i=>`<circle cx="1010" cy="${590+i*36}" r="6" fill="#3a3d44"/>`).join('')}${[0,1,2,3].map(i=>`<ellipse cx="1010" cy="${760-i*26}" rx="${120-i*8}" ry="24" fill="#2a2c31" stroke="#45484f" stroke-width="3"/>`).join('')}</g>`
};

const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('stage'), insp = $('insp'), rail = $('rail'), drop = $('drop'), play = $('play');
const point = (h, cls) => h[3] === 'go' ? `<button type="button" class="${cls}" data-go>` : `<a class="${cls}" href="${h[3]}">`;
const end = h => h[3] === 'go' ? '</button>' : '</a>';
stage.innerHTML = STOPS.map(s => {
  const pins = s.hs.map(h => point(h, 'pin' + (h[4] ? ' l' : '')).replace('>', ` style="left:${h[0]}%;top:${h[1]}%" tabindex="-1" aria-hidden="true">`) + `<i class="plus"></i><span>${h[2]}</span>` + end(h)).join('');
  if (s.video) return `<div class="scene"><video muted playsinline loop preload="none" poster="media/${s.poster}" src="media/${s.video}" aria-label="${s.alt}"></video>${pins}</div>`;
  if (s.photo) return `<div class="scene"><div class="pinbox"><img src="media/zx6r.jpg" alt="My white and grey 2024 Kawasaki Ninja ZX-6R" loading="lazy">${pins}</div></div>`;
  return `<div class="scene"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing: ${s.t}">${S[s.id]}</svg>${pins}</div>`;
}).join('');
rail.innerHTML = STOPS.map((s, i) => `<li><button type="button" data-i="${i}"><span>${i + 1}</span>${s.t}</button></li>`).join('');
const scenes = [...stage.children]; let cur = -1, timer = null, want = '';

function go(i) {
  i = (i + STOPS.length) % STOPS.length; if (i === cur) return;
  const s = STOPS[i]; close();
  scenes.forEach((el, j) => { el.classList.toggle('on', j === i); const v = el.querySelector('video'); if (v) { if (j === i && !still) v.play().catch(() => {}); else v.pause(); } });
  insp.innerHTML = `<p class="where">Stop ${i + 1} of ${STOPS.length}, ${s.k}</p><h2>${s.t}</h2><p>${s.p}</p><div class="pts">${s.hs.map(h => point(h, 'pt') + `<i class="plus"></i>${h[2]}` + end(h)).join('')}</div>`;
  rail.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', j === i ? 'step' : 'false'));
  cur = i; try { localStorage.setItem('tourStop', i); } catch (e) {}
}
function mark(h) { document.querySelectorAll('.pin,.pt').forEach(a => a.classList.toggle('sel', !!h && a.getAttribute('href') === h)); }
function close() { want = ''; drop.innerHTML = ''; mark(''); }
const pages = {};
const load = f => pages[f] || (pages[f] = fetch(f).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')));
async function open(href) {
  if (want === href) { close(); return; }
  want = href; mark(href); const [file, id] = href.split('#');
  try {
    const doc = await load(file); if (want !== href) return;
    const src = doc.getElementById(id), el = document.importNode(src, true);
    el.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', file + a.getAttribute('href')));
    el.querySelectorAll('details.notes').forEach(d => { d.open = true; }); if (el.tagName === 'DETAILS') el.open = true;
    if (id === 'router') el.className = 'solo';
    drop.innerHTML = '<div class="dbar"><button type="button" class="btn line" data-close>Close write-up</button></div>'; drop.append(el); initPieces(drop);
    drop.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'start'});
  } catch (e) { location.href = href; }
}
function stop() { clearInterval(timer); timer = null; play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play tour'; }
document.addEventListener('click', e => {
  const a = e.target.closest('.pin,.pt');
  if (a) { if (a.dataset.go !== undefined) { stop(); go(cur + 1); } else if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); stop(); open(a.getAttribute('href')); } return; }
  const r = e.target.closest('#rail button'); if (r) { stop(); go(+r.dataset.i); }
  if (e.target.closest('[data-close]')) { close(); $('fi').scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'center'}); }
});
$('next').onclick = () => { stop(); go(cur + 1); };
$('prev').onclick = () => { stop(); go(cur - 1); };
play.onclick = () => { if (timer) { stop(); return; } play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause tour'; go(cur + 1); timer = setInterval(() => go(cur + 1), 6500); };
document.addEventListener('keydown', e => {
  if (e.target.closest('input,select,video,.walk') || document.querySelector('dialog[open]')) return;
  const b = stage.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
  if (e.key === 'ArrowRight') { stop(); go(cur + 1); } else if (e.key === 'ArrowLeft') { stop(); go(cur - 1); } else if (e.key === 'Escape') close();
});
let first = 0; try { first = +localStorage.getItem('tourStop') || 0; } catch (e) {}
go(first >= 0 && first < STOPS.length ? first : 0);
})();
