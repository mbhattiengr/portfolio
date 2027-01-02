// One canvas, seven scenes, one dial. Each scene is a file-local function that
// returns {scene, bg, ink, word, dial(e), update(state)}. Scroll picks the scene.
import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import PARTS from './parts.js';

const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// repeatable random numbers, so every visitor sees the same pile
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- renderer ---------- */
const canvas = $('#stage');
let R;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (err) { flat(); throw err; }
function flat() {
  const c = { sheet: ['#0B0D10', '#fff'], spacers: ['#F0313B', '#0B0D10'], bracket: ['#E6E9EE', '#0B0D10'], stand: ['#FFB81C', '#0B0D10'], bins: ['#0A2472', '#fff'], creep: ['#BFE0EE', '#0B0D10'], real: ['#0B0D10', '#fff'] };
  document.body.classList.add('flat');
  document.querySelectorAll('section').forEach(s => { s.style.setProperty('--bg', c[s.dataset.scene][0]); s.style.setProperty('--fg', c[s.dataset.scene][1]); });
}
const small = Math.min(innerWidth, innerHeight) < 620;
let dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
R.toneMapping = THREE.NoToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.autoClear = false;
const pm = new THREE.PMREMGenerator(R);
const ENV = pm.fromScene(new RoomEnvironment(), .04).texture;

/* ---------- shared pieces ---------- */
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const cache = {};
function part(name) { // geometry in mm, y up
  if (cache[name]) return cache[name];
  const d = PARTS[name], q = b64(d.p, Int16Array), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) p[i] = q[i] * d.s;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(new THREE.BufferAttribute(b64(d.i, Uint16Array), 1));
  g.computeVertexNormals();
  return cache[name] = g;
}
const plastic = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .48, metalness: 0, envMapIntensity: .3, ...o });
const steel = (color = 0xb9c1cc, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .28, metalness: 1, envMapIntensity: 1.25, ...o });
function mesh(g, m, cast = true) { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x; }
function world(bg, size, { shadow = .3, dir = [.55, 1, .6], sun = 2, sky = .55 } = {}) {
  const s = new THREE.Scene(); s.environment = ENV;
  s.add(new THREE.HemisphereLight(0xffffff, bg, sky));
  const d = new THREE.DirectionalLight(0xffffff, sun);
  d.position.set(...dir).multiplyScalar(size * 1.6); d.castShadow = true;
  const c = d.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = size * .05; c.far = size * 4;
  d.shadow.mapSize.setScalar(small ? 1024 : 2048); d.shadow.bias = -.0006; d.shadow.normalBias = size * .0016;
  s.add(d, d.target);
  // rim light from behind, so edges separate from the backdrop
  const rim = new THREE.DirectionalLight(0xffffff, 1.5); rim.position.set(-size, size * .7, -size * 1.3); s.add(rim);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size * 14, size * 14), new THREE.ShadowMaterial({ opacity: shadow }));
  f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  return s;
}
// a 1.75-unit tall person, for scale
function person(shirt = 0xF0313B) {
  const g = new THREE.Group(), dark = plastic(0x14181f), skin = plastic(0xb98560), top = plastic(shirt);
  const cap = (r, l, m, x, y, z, rz = 0) => { const k = mesh(new THREE.CapsuleGeometry(r, l, 4, 12), m); k.position.set(x, y, z); k.rotation.z = rz; g.add(k); };
  cap(.085, .68, dark, -.1, .46, 0, -.03); cap(.085, .68, dark, .1, .46, 0, .03);
  cap(.17, .36, top, 0, 1.13, 0);
  cap(.055, .48, top, -.25, 1.08, 0, -.16); cap(.055, .48, top, .25, 1.08, 0, .16);
  const h = mesh(new THREE.SphereGeometry(.125, 20, 16), skin); h.position.y = 1.55; g.add(h);
  const hat = mesh(new THREE.SphereGeometry(.142, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), plastic(0xFFB81C)); hat.position.y = 1.575; g.add(hat);
  const brim = mesh(new THREE.CylinderGeometry(.19, .19, .018, 24), plastic(0xFFB81C)); brim.position.set(0, 1.58, .03); g.add(brim);
  return g;
}

/* ---------- giant word behind each scene ---------- */
const flatCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
class Word {
  constructor(color) {
    this.c = document.createElement('canvas'); this.c.width = 2048; this.c.height = 512;
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.color = color; this.scene = new THREE.Scene();
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false }));
    this.scene.add(this.m); this.text = null;
  }
  set(text) {
    if (text === this.text) return; this.text = text;
    const x = this.c.getContext('2d'); x.clearRect(0, 0, 2048, 512);
    x.font = '900 400px Anybody, Archivo, sans-serif'; x.textBaseline = 'alphabetic'; x.fillStyle = this.color;
    const m = x.measureText(text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.save(); x.scale(2040 / w, 504 / h); x.fillText(text, m.actualBoundingBoxLeft + 2, m.actualBoundingBoxAscent + 2); x.restore();
    this.t.needsUpdate = true;
  }
  // the dial stretches the lettering too
  draw(e) {
    const a = W / H, pad = a > 1 ? .04 : .045, top = 64 / H, h = Math.min(mix(.15, .47, e) * (a > 1 ? 1 : .6), this.max || 1);
    this.m.scale.set(1 - pad * 2, h, 1); this.m.position.set(.5, 1 - top - h / 2, 0);
    R.render(this.scene, flatCam);
  }
}

/* ---------- studio backdrop: a soft light on the wall behind the part ---------- */
const wall = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { bg: { value: new THREE.Color() }, c: { value: new THREE.Vector2() }, a: { value: 1 }, lit: { value: 0 }, dark: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 bg;uniform vec2 c;uniform float a,lit,dark;varying vec2 v;
    void main(){float d=length((v-c)*vec2(a,1.))/max(.75,a*.52);float g=smoothstep(1.,0.,d);
      vec3 k=mix(bg,mix(bg*1.9+.02,vec3(1.),dark>0.?.08:.3),g*g*lit)*(1.-dark*smoothstep(.5,1.5,d));
      k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006;
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }`
});
const wallScene = new THREE.Scene(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wall); m.position.set(.5, .5, 0); wallScene.add(m); }
function backdrop(s) {
  const u = wall.uniforms, wide = W > H, night = s.ink === '#ffffff'; u.bg.value.setHex(s.bg); u.a.value = W / H;
  u.c.value.set(wide ? .67 : .5, wide ? .5 : 1 - FREE * .55); u.lit.value = night ? .75 : .6; u.dark.value = night ? .55 : 0; R.render(wallScene, flatCam);
}

/* ---------- camera ---------- */
let W = 1, H = 1, FREE = 1; // FREE: share of the screen above the copy, used on phones
const cams = {};
// put the subject right of the copy on wide screens, above it on phones
function aim(cam, pos, target, dist = 1, off = 1) {
  const a = W / H, wide = a > 1;
  const k = (wide ? Math.max(1, 1.55 / a) : Math.max(1.02 / FREE, .84 / a)) * dist;
  cam.position.copy(pos).sub(target).multiplyScalar(k).add(target); cam.lookAt(target);
  cam.aspect = a; cam.setViewOffset(W, H, wide ? -W * .15 * off : 0, wide ? 0 : H * (.97 - FREE) / 2 * off, W, H);
}
const spin = (v, a) => v.applyAxisAngle(V3(0, 1, 0), a);

/* ================= 1. The sheet: a small material-removal simulation ================= */
function sheetScene() {
  const scene = new THREE.Scene(); scene.environment = ENV;
  const SX = 20, SY = 12, TX = 1000, TY = 600, px = TX / SX;
  const depth = new Float32Array(TX * TY), half = new Uint16Array(TX * TY);
  const tex = new THREE.DataTexture(half, TX, TY, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const u = { h: { value: tex }, d: { value: 1 }, tool: { value: V3(0, 0, 9) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `uniform sampler2D h;uniform float d;varying vec2 v;varying vec3 w;
      void main(){v=uv;vec3 p=position;p.z-=texture2D(h,uv).r*d;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform sampler2D h;uniform float d;uniform vec3 tool;varying vec2 v;varying vec3 w;
      const vec2 e=vec2(1./${TX}.,1./${TY}.);
      void main(){
        float c=texture2D(h,v).r;
        float l=texture2D(h,v-vec2(e.x,0.)).r,r=texture2D(h,v+vec2(e.x,0.)).r,b=texture2D(h,v-vec2(0.,e.y)).r,t=texture2D(h,v+vec2(0.,e.y)).r;
        vec3 n=normalize(vec3((r-l)*d,.0,(-(t-b))*d)*${(px / 2).toFixed(1)}+vec3(0.,1.,0.));
        vec3 L=normalize(vec3(-.55,.9,.35)),E=normalize(cameraPosition-w);
        float df=max(dot(n,L),0.),sp=pow(max(dot(n,normalize(L+E)),0.),42.);
        // two-color engraving stock: black cap over a red core
        float core=smoothstep(.10,.17,c);
        vec3 cap=vec3(.115,.13,.155),red=vec3(.94,.19,.23);
        vec3 col=mix(cap,red,core)*(.38+.78*df);
        // faint cutter marks on the cut floor
        col*=1.-core*.05*(.5+.5*sin((v.x*${SX}.+v.y*${SY}.)*34.));
        // light falling into the slot
        float s=0.;for(int i=1;i<=9;i++){vec2 o=vec2(-.55,.35)*float(i)*.07*d;float hh=texture2D(h,v+vec2(o.x/${SX}.,o.y/${SY}.)).r;s=max(s,(c-hh)*1.-float(i)*.085);}
        col*=1.-clamp(s*2.2,0.,.5);
        vec2 q=(v-.5)*vec2(${SX}.,${SY}.);float td=length((q-tool.xy)*vec2(1.,1.));
        col*=1.-.55*smoothstep(1.3,.3,td)*smoothstep(2.5,0.,tool.z);
        col+=sp*mix(.16,.34,core);
        gl_FragColor=vec4(pow(col,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  });
  const grid = new THREE.PlaneGeometry(SX, SY, small ? 360 : 760, small ? 216 : 456);
  const top = new THREE.Mesh(grid, mat); top.rotation.x = -Math.PI / 2; top.frustumCulled = false; scene.add(top);
  const edge = (w, h, d, y, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.y = y; scene.add(m); };
  edge(SX - .01, .16, SY - .01, -2.25, 0x15181d); // bottom cap
  for (const [x, z, w, d] of [[0, SY / 2, SX, .02], [0, -SY / 2, SX, .02], [SX / 2, 0, .02, SY], [-SX / 2, 0, .02, SY]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, d), new THREE.MeshBasicMaterial({ color: 0xb4212a })); m.position.set(x, -1.17, z); scene.add(m);
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, .17, d), new THREE.MeshBasicMaterial({ color: 0x1a1e24 })); k.position.set(x, -.085, z); scene.add(k);
  }
  // single-stroke letters, x 0..1, y 0..1
  const arc = (cx, cy, rx, ry, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const P = Math.PI;
  const G = {
    M: [[[0, 0], [0, 1], [.5, .38], [1, 1], [1, 0]]], A: [[[0, 0], [.5, 1], [1, 0]], [[.2, .32], [.8, .32]]],
    N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], D: [[[0, 0], [0, 1], [.35, 1], ...arc(.35, .5, .65, .5, P / 2, -P / 2, 18), [0, 0]]],
    E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .52], [.8, .52]]], P: [[[0, 0], [0, 1], [.5, 1], ...arc(.5, .72, .5, .28, P / 2, -P / 2), [0, .44]]],
    B: [[[0, 0], [0, 1], [.45, 1], ...arc(.45, .76, .45, .24, P / 2, -P / 2), [0, .52]], [[.45, .52], ...arc(.5, .26, .5, .26, P / 2, -P / 2), [0, 0]]],
    H: [[[0, 0], [0, 1]], [[0, .5], [1, .5]], [[1, 1], [1, 0]]], T: [[[0, 1], [1, 1]], [[.5, 1], [.5, 0]]], I: [[[.5, 1], [.5, 0]]]
  };
  const path = []; // [x, y, cutting]
  const line = (word, y, w, h, gap) => {
    const ws = [...word].map(c => c === 'I' ? .25 : w), tot = ws.reduce((a, b) => a + b + gap, -gap); let x = -tot / 2;
    [...word].forEach((c, i) => {
      for (const s of G[c]) {
        const pts = s.map(([a, b]) => [x + (c === 'I' ? .5 : a) * ws[i], y + b * h]);
        pts.forEach(([a, b], k) => {
          const [pa, pb] = k ? pts[k - 1] : path.length ? path[path.length - 1] : [a, b], L = Math.hypot(a - pa, b - pb), n = Math.max(1, Math.ceil(L / (k ? .05 : .22)));
          for (let j = 1; j <= n; j++) path.push([mix(pa, a, j / n), mix(pb, b, j / n), k ? 1 : 0]);
        });
      }
      x += ws[i] + gap;
    });
  };
  line('MANDEEP', .55, 1.35, 2.5, .78); line('BHATTI', -3.15, 1.75, 2.5, .95);
  const rad = .42;
  function stamp(x, y, r = rad) {
    const cx = (x + SX / 2) * px, cy = (y + SY / 2) * px, rp = r * px, i0 = Math.max(1, cx - rp | 0), i1 = Math.min(TX - 2, cx + rp + 1 | 0), j0 = Math.max(1, cy - rp | 0), j1 = Math.min(TY - 2, cy + rp + 1 | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i - cx, j - cy) / rp; if (d >= 1) continue;
      const z = d < .62 ? 1 : ease((1 - d) / .38), k = j * TX + i;
      if (z > depth[k]) { depth[k] = z; half[k] = THREE.DataUtils.toHalfFloat(z); }
    }
    tex.needsUpdate = true;
  }
  // end mill: two flutes wound up a cylinder
  const tool = new THREE.Group();
  { const nA = 84, nZ = 170, L = 4.2, p = [], ix = [];
    for (let k = 0; k <= nZ; k++) for (let a = 0; a <= nA; a++) {
      const t = a / nA * P * 2, tw = k / nZ * 7.5, c = (((t - tw) / P) % 1 + 1) % 1, r = rad * (.5 + .5 * Math.pow(c, .7)) * (k ? 1 : .25);
      p.push(r * Math.cos(t), k / nZ * L, r * Math.sin(t));
      if (k < nZ && a < nA) { const q = k * (nA + 1) + a; ix.push(q, q + nA + 1, q + 1, q + 1, q + nA + 1, q + nA + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const s = steel(0x9aa4b2, { roughness: .24, side: THREE.DoubleSide }); tool.add(new THREE.Mesh(g, s));
    const add = (r0, r1, h, y, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 40), m); c.position.y = y; tool.add(c); };
    add(rad, rad, 1.6, 5, s); add(.62, .95, .9, 6.1, steel(0x8c96a5)); add(.95, 1.25, 3, 8, plastic(0x0d0f13, { roughness: .35 })); add(1.3, 1.3, .25, 7.2, plastic(0xF0313B));
  }
  scene.add(tool); scene.add(new THREE.HemisphereLight(0xffffff, 0x661015, .8)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-4, 8, 5); scene.add(key);
  // chips
  const nC = small ? 120 : 260, chipG = new THREE.TorusGeometry(.11, .035, 4, 7, 4.2);
  const chips = new THREE.InstancedMesh(chipG, plastic(0xffffff, { roughness: .6 }), nC); chips.frustumCulled = false;
  const cs = Array.from({ length: nC }, () => ({ p: V3(0, -99, 0), v: V3(0, 0, 0), r: V3(rnd() * 6, rnd() * 6, 0), life: 0 })); let ci = 0;
  const cR = new THREE.Color(0xF0313B), cK = new THREE.Color(0x262b33); for (let i = 0; i < nC; i++) chips.setColorAt(i, rnd() < .68 ? cR : cK);
  scene.add(chips);
  const spray = (x, y, n) => { for (let i = 0; i < n; i++) { const c = cs[ci = (ci + 1) % nC], a = rnd() * P * 2, s = 1.5 + rnd() * 4; c.p.set(x, .15, -y); c.v.set(Math.cos(a) * s, 2.5 + rnd() * 5.5, Math.sin(a) * s); c.life = 1.6; } };
  const O = new THREE.Object3D();
  let at = 0, pos = V3(0, 0, 3), goal = null, mode = 'run', last = null;
  const START = path.length * .46 | 0; // the first letters are already cut when the page opens
  function fresh(pre) { depth.fill(0); half.fill(0); tex.needsUpdate = true; at = 0; mode = 'run'; last = null; const n = calm ? path.length : pre; for (; at < n; at++) if (path[at][2]) stamp(path[at][0], path[at][1]); if (at) pos.set(path[at - 1][0], path[at - 1][1], 0); if (at >= path.length) { mode = 'done'; pos.set(9.3, -3.4, 1.5); } }
  fresh(START);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(V3(0, 1, 0), 0), hit = V3(0, 0, 0);
  const cam = cams.sheet = new THREE.PerspectiveCamera(32, 1, .1, 200);
  return {
    scene, cam, bg: 0x0B0D10, ink: '#ffffff', on: '#0B0D10', word: null, cuts: true, fresh: () => fresh(0),
    note: e => [`${(1 + e * 11).toFixed(0)}x`, 'Depth of cut'],
    pointer(nx, ny, down) {
      ray.setFromCamera({ x: nx, y: ny }, cam); if (!ray.ray.intersectPlane(plane, hit)) return;
      if (down) { mode = 'hand'; goal = [clamp(hit.x, -SX / 2 + .4, SX / 2 - .4), clamp(-hit.z, -SY / 2 + .4, SY / 2 - .4)]; }
    },
    release() { last = null; goal = null; },
    update({ p, out, e, dt, t, yaw }) {
      u.d.value = mix(.12, 1.15, e);
      let cutting = false;
      if (mode === 'run' && at < path.length) {
        let n = Math.max(1, Math.round(dt * 300));
        while (n-- > 0 && at < path.length) { const q = path[at++]; if (q[2]) { stamp(q[0], q[1]); cutting = true; } pos.x = q[0]; pos.y = q[1]; }
        pos.z = mix(pos.z, cutting ? 0 : .7, .5);
        if (at >= path.length) mode = 'done';
      } else if (mode === 'hand' && goal) {
        const s = last || [pos.x, pos.y]; if (!last) last = goal.slice();
        const from = last, L = Math.hypot(goal[0] - from[0], goal[1] - from[1]), n = Math.ceil(L / .07);
        for (let i = 0; i <= n; i++) stamp(mix(from[0], goal[0], n ? i / n : 1), mix(from[1], goal[1], n ? i / n : 1));
        cutting = L > .02; last = goal.slice(); pos.x = goal[0]; pos.y = goal[1]; pos.z = mix(pos.z, 0, .5);
      } else { // park clear of the lettering
        const tx = mode === 'done' ? 9.3 : pos.x, ty = mode === 'done' ? -3.4 : pos.y; const k = 1 - Math.exp(-dt * 2.4);
        pos.x = mix(pos.x, tx, k); pos.y = mix(pos.y, ty, k); pos.z = mix(pos.z, 1.5, k);
      }
      if (cutting && !calm) spray(pos.x, pos.y, 3);
      u.tool.value.copy(pos); tool.position.set(pos.x, pos.z - u.d.value + .02, -pos.y); tool.rotation.y = calm ? 0 : -t * 22;
      cs.forEach((c, i) => { if (c.life > 0) { c.life -= dt; c.v.y -= 15 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .06) { c.p.y = .06; c.v.multiplyScalar(.3); } } O.position.copy(c.p); O.rotation.set(c.r.x + c.p.x * 2, c.r.y + c.p.y, 0); O.scale.setScalar(clamp(c.life * 3)); O.updateMatrix(); chips.setMatrixAt(i, O.matrix); });
      chips.instanceMatrix.needsUpdate = true;
      const a = W / H, wide = a > 1, d = (wide ? Math.max(18.5, 33 / a) : 30 / a), sw = Math.sin(t * .25) * (calm ? 0 : .03) + yaw * .25;
      // scroll dives the camera into the crossbar of the A
      const z = ease(clamp(p * .55 + out * .9)), tgt = V3(mix(0, -3.55, z), 0, mix(wide ? .2 : .4, -1.8, z));
      const el = mix(wide ? .86 : 1.02, 1.5, z), dist = mix(d, 3.2, Math.pow(z, .7));
      cam.position.set(Math.sin(sw) * Math.cos(el), Math.sin(el), Math.cos(el) * Math.cos(sw)).multiplyScalar(dist).add(tgt); cam.lookAt(tgt);
      cam.aspect = a; cam.setViewOffset(W, H, 0, wide ? H * .17 * (1 - z) : H * (1 - FREE) / 2 * (1 - z), W, H);
    }
  };
}

/* ================= 2. Ten thousand spacers ================= */
function spacerScene() { // units: feet
  const bg = 0xF0313B, scene = world(bg, 42, { shadow: .34 }), w = 35 / 12, h = 59 / 12;
  // one 4 x 7 spacer, 5 in holes with a 3 in web
  const sh = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(a => new THREE.Vector2(...a)));
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const q = new THREE.Path(); q.absarc(-w / 2 + (5.5 + c * 8) / 12, (5.5 + r * 8) / 12, 2.5 / 12, 0, Math.PI * 2, true); sh.holes.push(q); }
  const near = mesh(new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 28 }), plastic(0x0c0e11, { roughness: .4, envMapIntensity: .2 }));
  scene.add(near);
  const pipes = new THREE.Group(), pg = new THREE.CylinderGeometry(.187, .187, 7, 28, 1, true), pmz = plastic(0xdfe3e8, { side: THREE.DoubleSide });
  for (const [c, r] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1], [0, 6], [3, 5]]) { const m = mesh(pg, pmz); m.rotation.x = Math.PI / 2; m.position.set(-w / 2 + (5.5 + c * 8) / 12, (5.5 + r * 8) / 12, -2.2); pipes.add(m); }
  scene.add(pipes);
  // the order: 10 x 10 stacks, 100 high. Flat boxes with the holes painted on.
  const c = document.createElement('canvas'); c.width = 280; c.height = 472; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 280, 472); x.fillStyle = '#F0313B';
  for (let r = 0; r < 7; r++) for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(44 + k * 64, 44 + r * 64, 20, 0, 7); x.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const side = plastic(0xffffff, { envMapIntensity: .04, roughness: .9 }), face = plastic(0xffffff, { map, envMapIntensity: .04, roughness: .9 }), N = 10000;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, .045, h), [side, side, face, face, side, side], N); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
  const order = []; for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) order.push([(i - 4.5) * 3.9, -8 - j * 6.1]);
  order.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  const O = new THREE.Object3D(), col = new THREE.Color();
  for (let n = 0; n < N; n++) { const s = order[n / 100 | 0], k = n % 100; O.position.set(s[0] + (rnd() - .5) * .07, .025 + k * .05, s[1] + (rnd() - .5) * .07); O.rotation.y = (rnd() - .5) * .02; O.updateMatrix(); im.setMatrixAt(n, O.matrix); const v = .006 + rnd() * .012 + (k % 20 === 0 ? .03 : 0); im.setColorAt(n, col.setRGB(v, v * 1.08, v * 1.25)); }
  scene.add(im);
  const man = person(0xffffff); man.scale.setScalar(3.3); man.position.set(4.6, 0, -4.2); man.rotation.y = -.5; scene.add(man);
  const cam = cams.spacers = new THREE.PerspectiveCamera(38, 1, .02, 400);
  const hx = -w / 2 + (5.5 + 8 * 2) / 12, hy = (5.5 + 8 * 4) / 12; // the hole the camera goes through
  const count = e => Math.max(1, Math.round(Math.pow(N, e)));
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#ffffff'),
    note: e => [count(e).toLocaleString('en-US'), 'Spacers drawn, out of 10,000'],
    update({ p, inn, e, yaw }) {
      const n = count(e); im.count = n; im.instanceMatrix.needsUpdate = false; this.word.set(n === 1 ? 'one' : n.toLocaleString('en-US'));
      const q = calm ? 1 : p, a = ease(clamp(q / .42)), b = ease(clamp((q - .42) / .5));
      const z = mix(mix(9.5, 6.6, inn), .6, a) - ease(clamp((q - .36) / .1)) * 1.2, wide = W > H;
      const P0 = V3(mix(2.6, hx, a), mix(3.4, hy, a), z), T0 = V3(mix(0, hx, a), mix(2.5, hy, a), mix(0, -6, a));
      const T1 = V3(0, 0, wide ? -27 : -30), P1 = V3(Math.sin(yaw * .6) * 30, wide ? 21 : 44, wide ? 19 : 30); if (!wide) P1.sub(T1).multiplyScalar(.62 / FREE + .75).add(T1);
      cam.position.copy(P0).lerp(P1, b); const T = T0.lerp(T1, b); cam.lookAt(T); cam.aspect = W / H;
      const o = Math.max(1 - a, 0); cam.setViewOffset(W, H, wide ? -W * mix(.16 * o, .17, b) : 0, wide ? -H * .07 * b : H * mix(.13 * o, (1 - FREE) / 2, b), W, H);
      near.visible = pipes.visible = b < .5; 
    }
  };
}

/* ================= 3. The bracket, bent like a beam ================= */
function bracketScene() { // units: 1 = 1 mm of part
  const bg = 0xE6E9EE, scene = world(bg, 190, { shadow: .2, sun: 1.7, sky: .8 });
  const src = part('frother'), g = src.clone(), P0 = src.attributes.position.array, N0 = src.attributes.normal.array, n = P0.length / 3;
  // centerline: down the web, round the corner, along the tray, up the lip
  const C = [[2.5, -5]], add = (x, y) => C.push([x, y]), M = 14;
  for (let i = 1; i <= M; i++) add(2.5, mix(-5, -44.5, i / M));
  for (let i = 1; i <= 10; i++) { const a = mix(Math.PI, Math.PI * 1.5, i / 10); add(12 + 9.5 * Math.cos(a), -44 + 9.2 * Math.sin(a)); }
  for (let i = 1; i <= 8; i++) add(mix(12, 35, i / 8), -53.2);
  for (let i = 1; i <= 8; i++) { const a = mix(-Math.PI / 2, 0, i / 8); add(35 + 8.5 * Math.cos(a), -44.7 + 8.5 * Math.sin(a)); }
  add(43.5, -41);
  // bending moment: constant down the web, falling to zero at the load (x = 24)
  const mom = C.map(([x]) => clamp((24 - x) / 21.5)), sl = new Float32Array(C.length);
  for (let i = 1; i < C.length; i++) sl[i] = sl[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]) * (mom[i] + mom[i - 1]) / 2;
  const seg = new Uint8Array(n), frac = new Float32Array(n), fixed = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    const x = P0[v * 3], y = P0[v * 3 + 1]; if (y > -5.2) { fixed[v] = 1; continue; }
    let best = 1e9; for (let i = 0; i < C.length - 1; i++) { const dx = C[i + 1][0] - C[i][0], dy = C[i + 1][1] - C[i][1], f = clamp(((x - C[i][0]) * dx + (y - C[i][1]) * dy) / (dx * dx + dy * dy)), d = Math.hypot(C[i][0] + f * dx - x, C[i][1] + f * dy - y); if (d < best) { best = d; seg[v] = i; frac[v] = f; } }
  }
  const D = C.map(c => c.slice()), th = new Float32Array(C.length);
  function shape(k) { // k = rotation per unit of moment-length
    for (let i = 0; i < C.length; i++) { th[i] = -k * sl[i]; if (i) { const a = (th[i] + th[i - 1]) / 2, dx = C[i][0] - C[i - 1][0], dy = C[i][1] - C[i - 1][1]; D[i][0] = D[i - 1][0] + dx * Math.cos(a) - dy * Math.sin(a); D[i][1] = D[i - 1][1] + dx * Math.sin(a) + dy * Math.cos(a); } }
    let m = 0; for (let i = 0; i < C.length; i++) m = Math.max(m, Math.hypot(D[i][0] - C[i][0], D[i][1] - C[i][1])); return m;
  }
  const k1 = 1.7 / (shape(1e-5) / 1e-5); // gives 1.70 mm at the most-moved point, as in the Fusion study
  const pos = new THREE.BufferAttribute(new Float32Array(P0), 3), nor = new THREE.BufferAttribute(new Float32Array(N0), 3), col = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('color', col);
  const ramp = [[.02, .09, .75], [0, .55, .9], [.08, .72, .25], [1, .78, 0], [.9, .07, .05]];
  const RAMP = new Float32Array(257 * 3); for (let i = 0; i <= 256; i++) { const t = i / 256 * 4, a = Math.min(3, t | 0); for (let c = 0; c < 3; c++) RAMP[i * 3 + c] = mix(ramp[a][c], ramp[a + 1][c], t - a); }
  let was = -1;
  function bend(mult) {
    if (Math.abs(mult - was) < .002) return; was = mult; const mx = shape(k1 * mult) || 1, A = pos.array, B = nor.array, K = col.array;
    for (let v = 0; v < n; v++) {
      const j = v * 3; let d = 0;
      if (!fixed[v]) {
        const i = seg[v], f = frac[v], a = mix(th[i], th[i + 1], f), cs = Math.cos(a), sn = Math.sin(a), cx = mix(C[i][0], C[i + 1][0], f), cy = mix(C[i][1], C[i + 1][1], f), dx = P0[j] - cx, dy = P0[j + 1] - cy;
        A[j] = mix(D[i][0], D[i + 1][0], f) + dx * cs - dy * sn; A[j + 1] = mix(D[i][1], D[i + 1][1], f) + dx * sn + dy * cs;
        B[j] = N0[j] * cs - N0[j + 1] * sn; B[j + 1] = N0[j] * sn + N0[j + 1] * cs; d = Math.hypot(A[j] - P0[j], A[j + 1] - P0[j + 1]);
      }
      const r = Math.min(256, d / mx * 256 | 0) * 3; K[j] = RAMP[r]; K[j + 1] = RAMP[r + 1]; K[j + 2] = RAMP[r + 2];
    }
    pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true;
  }
  const root = new THREE.Group(); root.position.y = 82; scene.add(root);
  const br = mesh(g, plastic(0xffffff, { vertexColors: true, roughness: .42 })); br.frustumCulled = false; root.add(br);
  const shelf = mesh(new THREE.BoxGeometry(150, 7, 62), plastic(0x14171c)); shelf.position.set(22.5, 3.55, 0); root.add(shelf);
  const man = person(0xF0313B); man.scale.setScalar(13); root.add(man);
  const cam = cams.bracket = new THREE.PerspectiveCamera(30, 1, 1, 2000), mult = e => mix(1, 14, e);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#0B0D10'),
    note: e => [`${mult(e).toFixed(e > .7 ? 0 : 1)}x`, `Hook drawn ${(1.7 * mult(e)).toFixed(1)} mm off. Really 1.70 mm.`],
    update({ p, inn, out, e, t, yaw }) {
      this.word.set('1.70 mm');
      const settle = calm ? 1 : clamp(inn * 1.2 + p * 2);
      bend(mult(e) * ease(settle) * (1 + (calm ? 0 : .035 * Math.sin(t * 2.6))));
      const i = C.length - 15, a = (th[i] + th[i + 1]) / 2; man.position.set(D[i][0] - Math.sin(a) * 2.3, D[i][1] + Math.cos(a) * 2.3, 0); man.rotation.z = a * .55;
      root.rotation.y = -.5 + yaw + mix(-.25, .5, p);
      const c = V3(22, 62, 0), w = W > H; aim(cam, V3(0, mix(40, 78, p), 255 * mix(1.15, .92, p) * (1 - out * .55)).add(V3(22, 0, 0)), c, 1);
      root.position.x = 22 - 22 * Math.cos(root.rotation.y); root.position.z = 22 * Math.sin(root.rotation.y);
    }
  };
}

/* ================= 4. The weight stand as a tower ================= */
function standScene() { // units: mm
  const bg = 0xFFB81C, scene = world(bg, 620, { shadow: .3, sun: 2, dir: [.7, 1, .8] });
  const src = part('weight'), g = src.clone(), P0 = src.attributes.position.array, A = new THREE.BufferAttribute(new Float32Array(P0), 3); g.setAttribute('position', A);
  const root = new THREE.Group(); scene.add(root); root.add(mesh(g, plastic(0x1a1d22, { roughness: .42 })));
  const prof = [[17, 0], [72, 0], [78, 3], [78, 19], [72, 22], [66, 22], [63, 17], [34, 17], [30, 22], [17, 22], [17, 0]].map(a => new THREE.Vector2(...a));
  const plateG = new THREE.LatheGeometry(prof, 72), N = 28, O = new THREE.Object3D(), plates = new THREE.InstancedMesh(plateG, steel(0x59616d, { metalness: .55, roughness: .5, side: THREE.DoubleSide }), N), pc = new THREE.Color();
  for (let i = 0; i < N; i++) plates.setColorAt(i, pc.setHex(i % 7 === 3 ? 0xd9252f : i % 5 === 1 ? 0xaab2bd : 0x4a515c));
  plates.castShadow = plates.receiveShadow = true; plates.frustumCulled = false; root.add(plates);
  const man = person(0xffffff); man.scale.setScalar(26); man.position.set(-122, 0, 95); man.rotation.y = .5; root.add(man);
  let was = 0; const cam = cams.stand = new THREE.PerspectiveCamera(32, 1, 5, 9000), k = e => mix(1, 3.6, e);
  const drop = new Float32Array(N).fill(1);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#0B0D10'),
    note: e => [`${k(e).toFixed(1)}x`, `Post drawn ${Math.round(9 * k(e))} in tall. Really 9 in overall.`],
    update({ p, inn, out, e, dt, t, yaw }) {
      this.word.set('9 inches'); const s = k(e), base = 26;
      if (Math.abs(s - was) > .001) { was = s; const a = A.array; for (let i = 1; i < a.length; i += 3) a[i] = P0[i] > base ? base + (P0[i] - base) * s : P0[i]; A.needsUpdate = true; g.computeVertexNormals(); }
      const tall = base + 202 * s, fit = Math.floor((tall - base - 34) / 23), want = Math.min(N, Math.ceil(fit * (calm ? .8 : clamp(.25 + p * .75))));
      for (let i = 0; i < N; i++) {
        const go = i < want && inn > .3; drop[i] = calm ? (go ? 0 : 1) : clamp(drop[i] + (go ? -dt * 1.5 : dt * 2.5)); const d = drop[i];
        O.position.set(0, base + i * 23 + d * d * (tall + 260 - i * 15), 0); O.rotation.set(0, i * 1.7, Math.sin(d * 9) * .05 * d); O.scale.setScalar(d > .97 ? 0 : 1); O.updateMatrix(); plates.setMatrixAt(i, O.matrix);
      }
      plates.instanceMatrix.needsUpdate = true; root.rotation.y = yaw + mix(-.3, .5, p);
      const w = W > H, mid = tall * mix(.42, .5, p), D = Math.max(620, tall * 2.25);
      aim(cam, V3(0, mid + mix(-.02, .42, p) * D, D * (1 - out * .5)), V3(0, mid, 0), 1);
    }
  };
}

/* ================= 5. Bins and hardware ================= */
function binScene() { // units: mm
  const bg = 0x0A2472, scene = world(bg, 260, { shadow: .45, sun: 2.2 });
  const root = new THREE.Group(); scene.add(root); const blue = plastic(0x1f6bff, { roughness: .4 });
  const spots = [['bin1', 0, 34, 0], ['bin2', -52, -66, 0], ['bin0', 42, -66, 0]], cells = [];
  for (const [n, x, z] of spots) { const m = mesh(part(n), blue); m.position.set(x, 0, z); root.add(m); for (const c of PARTS[n].cells) cells.push([c[0] + x, c[1] + z, c[2] + x, c[3] + z]); }
  const hex = (r, hole) => { const s = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)))); if (hole) { const q = new THREE.Path(); q.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(q); } return s; };
  const ex = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 });
  const nutG = ex(hex(5.4, 2.9), 4, .5); nutG.translate(0, 0, -2);
  const headG = ex(hex(4.6), 3, .5), shank = new THREE.CylinderGeometry(2.5, 2.5, 17, 12); headG.translate(0, 0, 8); shank.rotateX(Math.PI / 2);
  const N = small ? 420 : 760, mk = (g, c) => { const m = new THREE.InstancedMesh(g, steel(c, { roughness: .38, metalness: .75 }), N); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; };
  const nuts = mk(nutG, 0x2a2d33), heads = mk(headG, 0x24272c), shafts = mk(shank, 0x24272c);
  const area = cells.map(c => (c[2] - c[0]) * (c[3] - c[1])), sum = area.reduce((a, b) => a + b), fill = cells.map(() => 0), it = [];
  for (let i = 0; i < N; i++) {
    let r = rnd() * sum, c = 0; while (r > area[c] && c < cells.length - 1) r -= area[c++];
    const bolt = c % 3 !== 1, pad = bolt ? 11 : 6.5, q = cells[c]; fill[c]++;
    const y = 4.5 + fill[c] * 950 / area[c] * (bolt ? 2.2 : 1.6) * .42; if (y > 30) { it.push(null); continue; }
    it.push({ bolt, x: mix(q[0] + pad, q[2] - pad, rnd()), z: mix(q[1] + pad, q[3] - pad, rnd()), y, rx: bolt ? (rnd() - .5) * .5 : Math.PI / 2 + (rnd() - .5) * .7, ry: rnd() * 6.3, h: 130 + rnd() * 190, t: 1 });
  }
  const live = it.filter(Boolean), O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const m of [nuts, heads, shafts]) m.count = live.length;
  const cam = cams.bins = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  return {
    scene, cam, bg, ink: '#ffffff', on: '#0A2472', word: new Word('#F0313B'),
    note: e => [String(Math.round(mix(1, live.length, e * e))), 'Nuts and bolts in the drawer'],
    update({ p, inn, out, e, dt, t, yaw }) {
      this.word.set('3 sizes'); const want = Math.round(mix(1, live.length, e * e) * (calm ? 1 : clamp(inn * .15 + p * 1.5)));
      live.forEach((o, i) => {
        o.t = calm ? (i < want ? 0 : 1) : clamp(o.t + (i < want ? -dt * 1.25 : dt * 1.25)); const d = o.t;
        if (d >= 1) { nuts.setMatrixAt(i, zero); heads.setMatrixAt(i, zero); shafts.setMatrixAt(i, zero); return; }
        const b = d < .12 ? Math.sin(d / .12 * Math.PI) * 4 : 0, f = Math.max(0, (d - .12) / .88);
        O.position.set(o.x, o.y + f * (2 - f) * o.h * .2 + f * f * o.h * .8 + b, o.z); O.rotation.set(o.rx + f * 9, o.ry + f * 5, 0, 'YXZ'); O.updateMatrix();
        nuts.setMatrixAt(i, o.bolt ? zero : O.matrix); heads.setMatrixAt(i, o.bolt ? O.matrix : zero); shafts.setMatrixAt(i, o.bolt ? O.matrix : zero);
      });
      for (const m of [nuts, heads, shafts]) m.instanceMatrix.needsUpdate = true;
      root.rotation.y = yaw + mix(-.55, .25, p);
      aim(cam, V3(0, mix(190, 330, p), mix(430, 300, p)).multiplyScalar(1 - out * .5), V3(0, 18, 0), W > H ? 1.1 : 1.3);
    }
  };
}

/* ================= 6. Creep: two strips, one clock ================= */
function creepScene() { // units: about 10 mm
  const bg = 0xBFE0EE, scene = world(bg, 15, { shadow: .22, sun: 1.5, sky: .8 });
  const warm = [.0039, .0590, .0617, .0678, .0735, .0794, .0861, .0941, .1059, .1314], cold = [.0121, .0134, .0139, .0145, .0147, .0147, .0150, .0153, .0153, .0155, .0155, .0158, .0158, .0161, .0161, .0161, .0164, .0164, .0164, .0164, .0166];
  const read = (a, m) => { const i = clamp(m * 2, 0, a.length - 1), k = Math.min(a.length - 2, i | 0); return mix(a[k], a[k + 1], i - k); };
  const root = new THREE.Group(); scene.add(root);
  const beam = mesh(new THREE.BoxGeometry(11.5, .7, 1.6), plastic(0x14171c)); beam.position.y = 15.3; root.add(beam);
  for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(.5, 15, 1.1), plastic(0x14171c)); l.position.set(s * 5.5, 7.5, 0); root.add(l); }
  const txt = (s, c) => { const k = document.createElement('canvas'); k.width = 512; k.height = 256; const x = k.getContext('2d'); x.fillStyle = c; x.font = '900 170px Anybody, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 136, 480); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  function rig(x, color, label, tcol) {
    const G = new THREE.Group(); G.position.x = x; root.add(G);
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: .35, transparent: true, opacity: .93, envMapIntensity: .7, side: THREE.DoubleSide });
    const halfS = () => { const g = new THREE.BoxGeometry(1, 1, .22, 6, 40, 1), q = mesh(g, m); q.userData.b = g.attributes.position.array.slice(); q.frustumCulled = false; return q; };
    const up = halfS(), lo = halfS(), clamp1 = mesh(new THREE.BoxGeometry(2.1, 1, .9), steel(0x8791a0)); clamp1.position.y = 14.6; G.add(clamp1, up);
    const fall = new THREE.Group(); G.add(fall); fall.add(lo);
    const hang = new THREE.Group(); fall.add(hang);
    const c2 = mesh(new THREE.BoxGeometry(2.1, .9, .9), steel(0x8791a0)); c2.position.y = -.1; hang.add(c2);
    const rod = mesh(new THREE.CylinderGeometry(.13, .13, 1.1, 14), steel()); rod.position.y = -1; hang.add(rod);
    const wt = mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.9, 56), plastic(0x14171c)); wt.position.y = -2.3; hang.add(wt);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(1.512, 1.512, 1.5, 40, 1, true, -.72, 1.44), new THREE.MeshBasicMaterial({ map: txt(label, tcol), transparent: true })); lab.position.y = -2.3; hang.add(lab);
    // u: 0 at the grip, 1 at mid-gauge
    const wid = u => mix(1.75, .62, ease(clamp((u - .28) / .2)));
    function form(q, dir, y0, gauge, neck) {
      const a = q.geometry.attributes.position, b = q.userData.b;
      for (let i = 0; i < a.count; i++) { const u = .5 - b[i * 3 + 1] * dir, L = u < .48 ? u / .48 * 2 : 2 + (u - .48) / .52 * gauge, n = u > .48 ? mix(1, neck, ease(clamp((u - .48) / .5))) : 1; a.array[i * 3] = b[i * 3] * wid(u) * n; a.array[i * 3 + 1] = y0 - dir * L; a.array[i * 3 + 2] = b[i * 3 + 2] * mix(1, n, .6); }
      a.needsUpdate = true; q.geometry.computeVertexNormals();
    }
    let f = 0;
    return (stretch, broke, dt) => {
      const gauge = 1.15 * (1 + stretch), y = 14.3, bottom = y - 4 - gauge * 2, neck = 1 / Math.sqrt(1 + stretch);
      const g2 = broke ? gauge * .68 : gauge, nk = broke ? neck * .5 : neck; form(up, 1, y, g2, nk); form(lo, -1, bottom, g2, nk); hang.position.y = bottom;
      const floor = -(bottom - 3.25); f = calm ? (broke ? 1 : 0) : clamp(f + (broke ? dt * 1.9 : -dt * 2.5));
      const k = f * f, b = f > .8 ? Math.sin((f - .8) / .2 * Math.PI) * .35 : 0; fall.position.y = Math.min(0, floor) * k + b; 
      lo.rotation.z = 0;
    };
  }
  const A = rig(-2.55, 0xff6a5e, '23 °C', '#ffffff'), B = rig(2.55, 0x9cc9e4, '8 °C', '#9fe3ff');
  const cam = cams.creep = new THREE.PerspectiveCamera(30, 1, .1, 300), mult = e => mix(1, 14, e);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#F0313B'),
    note: e => [`${mult(e).toFixed(e > .5 ? 0 : 1)}x`, 'Stretch of both strips'],
    update({ p, inn, out, e, dt, yaw }) {
      const m = calm ? 10 : clamp((p - .06) / .8) * 10; this.word.set((Math.floor(m * 2) / 2).toFixed(1) + ' min');
      const broke = m > 4.5; A(read(warm, Math.min(m, 4.5)) * mult(e), broke, dt); B(read(cold, m) * mult(e), false, dt);
      root.rotation.y = yaw + mix(-.45, .3, p);
      aim(cam, V3(0, 7, 42 * (1 - out * .45)), V3(0, 7.2, 0), 1);
    }
  };
}

/* ================= 7. Real size ================= */
function realScene() { // units: metres
  const bg = 0x0B0D10, scene = world(bg, 13, { shadow: .5, sun: 2.1, sky: .6 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshLambertMaterial({ color: 0x14181e })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.005; fl.receiveShadow = true; scene.add(fl);
  const root = new THREE.Group(); scene.add(root); const man = person(0xF0313B); man.rotation.y = .25; root.add(man);
  const g = new THREE.Group(); root.add(g); const mm = .001;
  const put = (n, c, x, z, ry = 0, rz = 0, y = 0) => { const m = mesh(part(n), plastic(c)); m.scale.setScalar(mm); m.position.set(x, y, z); m.rotation.set(0, ry, rz); g.add(m); };
  put('weight', 0xFFB81C, .02, -.15); put('bin1', 0x1f6bff, -.19, -.17, .35); put('bin2', 0x1f6bff, -.1, -.055, .5); put('bin0', 0x1f6bff, .15, -.085, -.5);
  put('cologne', 0xF0313B, .2, -.2, -.35); put('airbody', 0xffffff, .088, -.02, .5); put('airlid', 0xffffff, .125, .02, -.3);
  put('frother', 0xffffff, -.012, -.055, .25, Math.PI);
  const cam = cams.real = new THREE.PerspectiveCamera(32, 1, .05, 300), k = e => Math.pow(32, e);
  return {
    scene, cam, bg, ink: '#ffffff', on: '#0B0D10', word: null,
    note: e => [`${k(e).toFixed(e > .7 ? 0 : 1)}x`, e < .01 ? 'Real size, next to a 5 ft 9 in person' : 'Every part, next to a 5 ft 9 in person'],
    update({ p, e, yaw, t }) {
      const s = k(e), q = ease(e); g.scale.setScalar(s); man.position.set(mix(.1, 0, q), 0, mix(-.42, 0, q)); root.rotation.y = yaw + (calm ? 0 : Math.sin(t * .15) * .12);
      const d = mix(3.9, 24, q) * mix(1.1, .95, p), y = mix(.66, 2.6, q);
      aim(cam, V3(0, y + d * .3, d), V3(mix(.02, W > H ? -1.1 : -.2, q), y, mix(-.1, -2, q)), W > H ? 1 : 1.25);
    }
  };
}

/* ---------- wiring ---------- */
const make = { sheet: sheetScene, spacers: spacerScene, bracket: bracketScene, stand: standScene, bins: binScene, creep: creepScene, real: realScene };
const secs = [...document.querySelectorAll('section')].map(el => ({ el, panel: el.firstElementChild, key: el.dataset.scene, s: null }));
const get = i => { if (!secs[i].s) { secs[i].s = make[secs[i].key](); roomy(); } return secs[i].s; };
const ex = $('#ex'), exv = $('#exv'), exn = $('#exn'), dialEl = $('#dial');
let eT = 1, e = 1, yaw = 0, yawV = 0, cur = -1, vh = 1;
ex.addEventListener('input', () => { eT = +ex.value; });
$('#recut').addEventListener('click', () => get(0).fresh());

const ptr = { down: false, x: 0, y: 0 };
const nd = ev => [ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2];
canvas.addEventListener('pointerdown', ev => { ptr.down = true; ptr.x = ev.clientX; canvas.setPointerCapture(ev.pointerId); if (secs[cur]?.s?.cuts) secs[cur].s.pointer(...nd(ev), true); });
canvas.addEventListener('pointermove', ev => { if (!ptr.down) return; if (secs[cur]?.s?.cuts) secs[cur].s.pointer(...nd(ev), true); else { yawV = (ev.clientX - ptr.x) * .006; yaw += yawV; } ptr.x = ev.clientX; });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { ptr.down = false; secs[0].s?.release(); });

// transitions: the next scene shows through a hole drilled in this one
const mkRT = () => new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
const rtA = mkRT(), rtB = mkRT();
const cut = new THREE.ShaderMaterial({
  depthTest: false, uniforms: { a: { value: rtA.texture }, b: { value: rtB.texture }, r: { value: 0 }, s: { value: new THREE.Vector2() }, c: { value: new THREE.Vector2(.5, .5) } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D a,b;uniform float r;uniform vec2 s,c;varying vec2 v;
    void main(){vec2 q=(v-c)*s;float d=length(q),w=.035*min(1.,r*6.)+r*.05,px=1./s.y/900.;
      vec3 A=texture2D(a,v).rgb,B=texture2D(b,v).rgb;float l=dot(normalize(q+1e-5),normalize(vec2(.5,-.8)));
      vec3 rim=mix(vec3(.16,.18,.2),vec3(.86,.89,.92),pow(.5+.5*l,2.));
      float sh=smoothstep(r,r-.12*(.3+r),d-max(0.,-l)*.03);
      vec3 col=mix(A,rim,smoothstep(r+w+.0015,r+w-.0015,d));col=mix(col,B*mix(.55,1.,sh),smoothstep(r+.0015,r-.0015,d));
      gl_FragColor=vec4(r<=0.?A:col,1.);
      #include <colorspace_fragment>
    }`
});
const cutScene = new THREE.Scene(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cut); m.position.set(.5, .5, 0); cutScene.add(m); }
const bgc = new THREE.Color();
function draw(s, state, target) {
  FREE = s.free || 1; s.update(state);
  R.setRenderTarget(target); R.setClearColor(bgc.setHex(s.bg), 1); R.clear();
  if (s.word) { backdrop(s); s.word.max = s.room; s.word.draw(e); R.clearDepth(); }
  s.cam.updateProjectionMatrix(); R.render(s.scene, s.cam);
}
function size() {
  W = innerWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); const w = W * dpr | 0, h = H * dpr | 0; rtA.setSize(w, h); rtB.setSize(w, h); roomy();
  vh = H; secs.forEach(s => { s.top = s.el.offsetTop; s.h = s.el.offsetHeight; }); cut.uniforms.s.value.set(W / H, 1);
}
addEventListener('resize', size);
// how tall the giant word may get before it reaches the copy
function roomy() { for (const s of secs) if (s.s) { const c = s.panel.firstElementChild; const top = s.panel.offsetHeight - parseFloat(getComputedStyle(s.panel).paddingBottom) - c.offsetHeight; s.s.free = clamp(top / innerHeight, .3, 1); s.s.room = Math.max(.1, (top - 90) / innerHeight); } }

let prev = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return;
  const dt = Math.min(.05, (now - prev) / 1000 || .016), raw = now - prev; prev = now; const t = now / 1000;
  // drop resolution if the machine can't keep up
  if (++frames > 40 && raw < 400) { slow = raw > 34 ? slow + 1 : Math.max(0, slow - .5); if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr * .75); slow = 0; size(); } }
  e = calm ? eT : mix(e, eT, 1 - Math.exp(-dt * 9)); if (Math.abs(e - eT) < .0005) e = eT;
  if (!ptr.down) { yaw += yawV; yawV *= .93; yaw *= 1 - dt * .25; }
  const y = scrollY; let i = 0; while (i < secs.length - 1 && y >= secs[i + 1].top) i++;
  const S = secs[i], nx = secs[i + 1], q = nx ? clamp((y - (nx.top - vh)) / vh) : 0, p = clamp((y - S.top) / Math.max(1, S.h - vh));
  const A = get(i), go = q > .04 && q < .9, k = clamp((q - .04) / .86);
  if (!nx || q <= .04) { draw(A, { p, inn: 1, out: 0, e, dt, t, yaw }, null); if (nx && p > .5) get(i + 1); }
  else if (!go) draw(get(i + 1), { p: 0, inn: 1, out: 0, e, dt, t, yaw: 0 }, null);
  else {
    draw(A, { p: 1, inn: 1, out: ease(k), e, dt, t, yaw }, rtA); draw(get(i + 1), { p: 0, inn: k, out: 0, e, dt, t, yaw: 0 }, rtB);
    R.setRenderTarget(null); cut.uniforms.r.value = Math.pow(k, 1.9) * Math.hypot(W / H, 1) * .62; R.render(cutScene, flatCam);
  }
  const show = q > .45 && nx ? i + 1 : i, D = secs[show].s;
  if (show !== cur) { cur = show; yaw = yawV = 0; document.body.style.setProperty('--ink', D.ink); document.body.style.setProperty('--on', D.on); canvas.style.cursor = D.cuts ? 'crosshair' : ''; }
  secs.forEach((s, n) => { const o = n === i ? clamp(1 - q * 3) : n === i + 1 ? clamp(q * 3 - 2) : 0; if (s.o !== o) { s.o = o; s.panel.style.opacity = o; s.panel.style.visibility = o ? 'visible' : 'hidden'; } });
  const [v, n] = D.note(e); if (exv.textContent !== v) exv.textContent = v; if (exn.textContent !== n) { exn.textContent = n; ex.setAttribute('aria-valuetext', v + ', ' + n); }
}
// build upcoming scenes while the page is idle so scrolling doesn't hitch
const idle = window.requestIdleCallback || (f => setTimeout(f, 120));
function warm(i) { if (i < secs.length) idle(() => { get(i); warm(i + 1); }); }
size();
// wait for the lettering face, since the giant words are drawn to a canvas
Promise.race([document.fonts.load('900 40px Anybody', '0'), new Promise(r => setTimeout(r, 2500))]).then(() => { size(); requestAnimationFrame(frame); setTimeout(() => warm(1), 600); });
