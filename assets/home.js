// One canvas, thirteen scenes, one dial. Each scene is a file-local function that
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
  const c = { rfq: ['#14B87A', '#0B0D10'], sheet: ['#0B0D10', '#fff'], spacers: ['#F0313B', '#0B0D10'], bracket: ['#E6E9EE', '#0B0D10'], stand: ['#FFB81C', '#0B0D10'], lid: ['#FF8A3D', '#0B0D10'], lathe: ['#0A2472', '#fff'], mill: ['#0E6B78', '#fff'], impact: ['#F0313B', '#0B0D10'], bend: ['#3A1D6E', '#fff'], spar: ['#4C9BFF', '#0B0D10'], rocket: ['#1B1036', '#fff'], creep: ['#BFE0EE', '#0B0D10'], real: ['#0B0D10', '#fff'] };
  document.body.classList.add('flat'); document.querySelectorAll('.pics video').forEach(v => { v.controls = true; });
  document.querySelectorAll('section').forEach(s => { const k = s.dataset.bg ? [s.dataset.bg, s.dataset.ink] : c[s.dataset.scene]; s.style.setProperty('--bg', k[0]); s.style.setProperty('--fg', k[1]); });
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
// a 1.75-unit tall person, for scale. SIX makes that person 6 ft (1.829 m)
const SIX = 1.829 / 1.75;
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

/* ================= The sheet: a small material-removal simulation ================= */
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
  { const s = steel(0x9aa4b2, { roughness: .24 }); tool.add(endMill(rad, 4.2));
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

/* ================= Ten thousand spacers ================= */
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
  const man = person(0xffffff); man.scale.setScalar(6 / 1.75); man.position.set(4.6, 0, -4.2); man.rotation.y = -.5; scene.add(man);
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

/* ================= The bracket, bent like a beam ================= */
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

/* ================= The weight stand as a tower ================= */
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

/* ================= Creep: four strips, one clock ================= */
function creepScene() { // units: about 10 mm
  const bg = 0xBFE0EE, scene = world(bg, 17, { shadow: .22, sun: 1.5, sky: .8 });
  const warm = [.0039, .0590, .0617, .0678, .0735, .0794, .0861, .0941, .1059, .1314], cold = [.0121, .0134, .0139, .0145, .0147, .0147, .0150, .0153, .0153, .0155, .0155, .0158, .0158, .0161, .0161, .0161, .0164, .0164, .0164, .0164, .0166];
  const leadHot = [.97, 1.17, 1.39, 1.6, 1.87, 2.25, 2.82, 3.75, 5.54].map(v => v / 21.5), leadLow = [.14, .18, .2, .21, .22, .23, .24, .25, .25, .27, .28, .28, .29, .29, .3, .3, .31, .31, .31, .32, .32].map(v => v / 21.5);
  const read = (a, m) => { const i = clamp(m * 2, 0, a.length - 1), k = Math.min(a.length - 2, i | 0); return mix(a[k], a[k + 1], i - k); };
  const root = new THREE.Group(); scene.add(root);
  const beam = mesh(new THREE.BoxGeometry(18.6, .7, 1.6), plastic(0x14171c)); beam.position.y = 15.3; root.add(beam);
  for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(.5, 15, 1.1), plastic(0x14171c)); l.position.set(s * 9.05, 7.5, 0); root.add(l); }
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
  const A = rig(2.2, 0xff6a5e, '23 °C', '#ffffff'), B = rig(6.5, 0x9cc9e4, '8 °C', '#9fe3ff'), Pb = rig(-6.5, 0x5d646e, 'lead', '#ffffff'), Pb2 = rig(-2.2, 0x8a929d, 'lead', '#ffffff');
  const cam = cams.creep = new THREE.PerspectiveCamera(30, 1, .1, 300), mult = e => mix(1, 9, e);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#F0313B'),
    note: e => [`${mult(e).toFixed(e > .5 ? 0 : 1)}x`, 'Stretch of all four strips'],
    update({ p, inn, out, e, dt, yaw }) {
      const m = calm ? 10 : clamp((p - .06) / .8) * 10; this.word.set((Math.floor(m * 2) / 2).toFixed(1) + ' min');
      const broke = m > 4.5; A(read(warm, Math.min(m, 4.5)) * mult(e), broke, dt); B(read(cold, m) * mult(e), false, dt); Pb(read(leadHot, Math.min(m, 4)) * mult(e), m > 4, dt); Pb2(read(leadLow, m) * mult(e), false, dt);
      root.rotation.y = yaw + mix(-.45, .3, p);
      aim(cam, V3(0, 7, 46 * (1 - out * .45)), V3(0, 7.2, 0), W > H ? 1 : 1.3);
    }
  };
}

/* ================= Real size ================= */
function realScene() { // units: metres
  const bg = 0x0B0D10, scene = world(bg, 13, { shadow: .5, sun: 2.1, sky: .6 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshLambertMaterial({ color: 0x14181e })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.005; fl.receiveShadow = true; scene.add(fl);
  const root = new THREE.Group(); scene.add(root); const man = person(0xF0313B); man.rotation.y = .25; man.scale.setScalar(SIX); root.add(man);
  const g = new THREE.Group(); root.add(g); const mm = .001;
  const put = (n, c, x, z, ry = 0, rz = 0, y = 0) => { const m = mesh(part(n), plastic(c)); m.scale.setScalar(mm); m.position.set(x, y, z); m.rotation.set(0, ry, rz); g.add(m); };
  put('weight', 0xFFB81C, .02, -.15); put('bin1', 0x1f6bff, -.19, -.17, .35); put('bin2', 0x1f6bff, -.1, -.055, .5); put('bin0', 0x1f6bff, .15, -.085, -.5);
  put('cologne', 0xF0313B, .2, -.2, -.35); put('airbody', 0xffffff, .088, -.02, .5); put('airlid', 0xffffff, .125, .02, -.3);
  const rk = rocket(); rk.position.set(-.27, 0, -.25); g.add(rk);
  put('frother', 0xffffff, -.012, -.055, .25, Math.PI);
  const cam = cams.real = new THREE.PerspectiveCamera(32, 1, .05, 300), k = e => Math.pow(14, e);
  return {
    scene, cam, bg, ink: '#ffffff', on: '#0B0D10', word: null,
    note: e => [`${k(e).toFixed(e > .7 ? 0 : 1)}x`, e < .01 ? 'Real size, next to a 6 ft person' : 'Every part, next to a 6 ft person'],
    update({ p, e, yaw, t }) {
      const s = k(e), q = ease(e); g.scale.setScalar(s); man.position.set(mix(.1, 0, q), 0, mix(-.42, 0, q)); root.rotation.y = yaw + (calm ? 0 : Math.sin(t * .15) * .12);
      const d = mix(3.9, 25, q) * mix(1.1, .95, p), y = mix(.66, 5.2, q);
      aim(cam, V3(0, y + d * .3, d), V3(mix(.02, W > H ? -1.1 : -.2, q), y, mix(-.1, -2, q)), W > H ? 1 : 1.25, W > H ? .3 : 1);
    }
  };
}

/* ================= Shared shop pieces ================= */
// end mill with two flutes, tip at y = 0
function endMill(rad, L, color = 0x9aa4b2) {
  const nA = 84, nZ = 170, p = [], ix = [], P = Math.PI;
  for (let k = 0; k <= nZ; k++) for (let a = 0; a <= nA; a++) {
    const t = a / nA * P * 2, tw = k / nZ * (L / rad) * .75, c = (((t - tw) / P) % 1 + 1) % 1, r = rad * (.5 + .5 * Math.pow(c, .7)) * (k ? 1 : .25);
    p.push(r * Math.cos(t), k / nZ * L, r * Math.sin(t));
    if (k < nZ && a < nA) { const q = k * (nA + 1) + a; ix.push(q, q + nA + 1, q + 1, q + 1, q + nA + 1, q + nA + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return new THREE.Mesh(g, steel(color, { roughness: .24, side: THREE.DoubleSide }));
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const k = mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); return k; };
const cyl = (r, h, m, x = 0, y = 0, z = 0, r2 = r, n = 40) => { const k = mesh(new THREE.CylinderGeometry(r, r2, h, n), m); k.position.set(x, y, z); return k; };
function label(s, c, size = 150) { const k = document.createElement('canvas'); k.width = 1024; k.height = 256; const x = k.getContext('2d'); x.fillStyle = c; x.font = `900 ${size}px Anybody, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 512, 136, 1000); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function label2(a, b) { const k = document.createElement('canvas'); k.width = 1024; k.height = 500; const x = k.getContext('2d'); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 190px Anybody, sans-serif'; x.fillText(a, 512, 140, 1000); x.font = '900 230px Anybody, sans-serif'; x.fillText(b, 512, 360, 1000); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// flying curls of metal
function swarf(n, color, size) {
  const im = new THREE.InstancedMesh(new THREE.TorusGeometry(size, size * .3, 4, 9, 4.6), steel(color, { roughness: .35 }), n), O = new THREE.Object3D(), q = Array.from({ length: n }, () => ({ p: V3(0, -999, 0), v: V3(0, 0, 0), life: 0, r: rnd() * 6 })); let i = 0; im.frustumCulled = false;
  return { im, spray(pos, dir, k, s) { while (k-- > 0) { const c = q[i = (i + 1) % n]; c.p.copy(pos); c.v.copy(dir).multiplyScalar(s * (.5 + rnd())).add(V3((rnd() - .5) * s * .7, rnd() * s * .5, (rnd() - .5) * s * .7)); c.life = 1.2; } },
    step(dt, g) { q.forEach((c, j) => { if (c.life > 0) { c.life -= dt; c.v.y -= g * dt; c.p.addScaledVector(c.v, dt); } O.position.copy(c.p); O.rotation.set(c.r + c.life * 9, c.r * 2, 0); O.scale.setScalar(c.life > 0 ? 1 : 0); O.updateMatrix(); im.setMatrixAt(j, O.matrix); }); im.instanceMatrix.needsUpdate = true; } };
}

/* ================= LockJaw: an underground box, cut open ================= */
function lidScene() { // units: feet. The lid is a plain stand-in; no lock details are drawn.
  const bg = 0xFF8A3D, scene = world(bg, 9, { shadow: 0, sun: 2, dir: [.5, 1, .9] }), root = new THREE.Group(); scene.add(root);
  const walk = plastic(0x6f757d, { roughness: .95, envMapIntensity: .1 }), dirt = plastic(0x4a2b18, { roughness: 1, envMapIntensity: .05 }), wall = plastic(0x8d9299, { roughness: .9, envMapIntensity: .1 });
  // ground around the box, sliced through the middle so you can see in
  const W2 = 5, bx = 2, bz = 1.25, D = 2.6;
  for (const [w, d, x, z] of [[W2 - bx, 3.2, -(W2 + bx) / 2, -.95], [W2 - bx, 3.2, (W2 + bx) / 2, -.95], [bx * 2, 3.2 - bz * 1.3, 0, -1.75 - .1]]) { root.add(box(w, .35, d, walk, x, -.175, z), box(w - .02, 3.6, d - .02, dirt, x, -2.15, z)); }
  root.add(box(bx * 2, 1.0, 3.2, dirt, 0, -3.45, -.95));
  const th = .16, lo = -D; root.add(box(th, D - .2, 1.7, wall, -bx + th / 2, lo / 2 - .1, -.2), box(th, D - .2, 1.7, wall, bx - th / 2, lo / 2 - .1, -.2), box(bx * 2, th, 1.7, wall, 0, lo - .1, -.2), box(bx * 2, D - .2, th, wall, 0, lo / 2 - .1, -1.0));
  // copper running through on two conduits
  const cu = steel(0xe08a4f, { roughness: .22, envMapIntensity: 1.5 }), pipe = plastic(0x2b2f36);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const y = -1.15 - r * .75, z = -.72 + c * .62;
    for (const s of [-1, 1]) { const q = cyl(.26, .9, pipe, s * (bx - .1), y, z); q.rotation.z = Math.PI / 2; root.add(q); }
    for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI * 2, o = k < 6 ? .13 : 0, dy = o * Math.sin(a), dz = o * Math.cos(a), sag = .28 + rnd() * .3;
      const cv = new THREE.CatmullRomCurve3([V3(-bx - .3, y + dy, z + dz), V3(-bx + .5, y + dy, z + dz), V3(-.5, y + dy * 2 - sag, z + dz * 2.1 + .05), V3(.6, y + dy * 2 - sag * .8, z + dz * 2.2), V3(bx - .5, y + dy, z + dz), V3(bx + .3, y + dy, z + dz)]);
      root.add(mesh(new THREE.TubeGeometry(cv, 50, .062, 10), cu)); }
  }
  // lid with a tread pattern, hinged at the back
  const hinge = new THREE.Group(); hinge.position.set(0, .02, -1.02); root.add(hinge); const lm = steel(0x9aa3ae, { roughness: .5, metalness: .8 });
  hinge.add(box(bx * 2 + .1, .13, 1.75, lm, 0, .065, .875));
  const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .03, .045), steel(0xc8d0da, { roughness: .4 }), 24 * 10), O = new THREE.Object3D(); tread.castShadow = true;
  for (let i = 0; i < 240; i++) { O.position.set(((i % 24) - 11.5) * .165, .14, .1 + (i / 24 | 0) * .17); O.rotation.y = (i + (i / 24 | 0)) % 2 ? .78 : -.78; O.updateMatrix(); tread.setMatrixAt(i, O.matrix); } hinge.add(tread);
  const man = person(0x0B0D10); man.position.set(-3, 0, -1.2); man.rotation.y = .6; root.add(man);
  const k = e => mix(1, 7, e), cam = cams.lid = new THREE.PerspectiveCamera(30, 1, .1, 300);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#0B0D10'),
    note: e => [`${k(e).toFixed(1)}x`, e < .02 ? 'Street box next to a person, real size' : 'Street box drawn oversize'],
    update({ p, out, e, yaw }) {
      this.word.set('LockJaw'); const q = calm ? 1 : clamp((p - .12) / .5), b = q >= 1 ? 1 : q * q; hinge.rotation.x = -mix(1.75, 0, b);
      man.scale.setScalar(6 / 1.75 / k(e)); man.position.x = -3.1; root.rotation.y = yaw + mix(-.32, .3, p);
      aim(cam, V3(0, mix(5.5, 3.2, p), 15.5 * mix(1, .94, p) * (1 - out * .5)), V3(0, mix(.9, -1.4, e), 0), (W > H ? 1.14 : 1.05) * mix(1.3, 1, e));
    }
  };
}

/* ================= Lathe: a bar becomes a part ================= */
function latheScene() { // units: inches. A made-up demo part, not a customer's.
  const bg = 0x0A2472, scene = world(bg, 13, { shadow: .35, sun: 2.3, sky: .8 }), root = new THREE.Group(); scene.add(root); scene.children.find(o => o.material?.isShadowMaterial).position.y = -6;
  const R0 = 1.25, LEN = 5.4, nz = 300, na = 72;
  // finished radius along the part, x = 0 at the chuck, LEN at the free end
  const target = x => { const d = LEN - x; if (d < .08) return .42 + d; if (d < 1.15) return .5; if (d < 1.3) return .41; if (d < 1.42) return .41 + (d - 1.3) * 2.6; if (d < 2.6) return .722; if (d < 3.25) return mix(.722, 1.12, ease((d - 2.6) / .65)); if (d < 3.3) return 1.12 + (d - 3.25); if (d < 3.95) return 1.17; if (d < 4.0) return 1.17 - (d - 3.95) * 4; if (d < 4.2) return .97; return R0; };
  const g = new THREE.BufferGeometry(), P = new Float32Array((nz + 1) * (na + 1) * 3), N = P.slice(), C = P.slice(), ix = [];
  for (let k = 0; k < nz; k++) for (let a = 0; a < na; a++) { const q = k * (na + 1) + a; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
  for (const [n, A] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.BufferAttribute(A, 3)); g.setIndex(ix);
  const spin = new THREE.Group(); root.add(spin); const bar = mesh(g, steel(0xffffff, { vertexColors: true, roughness: .3, side: THREE.DoubleSide })); bar.frustumCulled = false; spin.add(bar);
  const capE = cyl(1, .004, steel(0xdfe5ec), LEN); capE.rotation.z = Math.PI / 2; spin.add(capE);
  const cs = Array.from({ length: na + 1 }, (_, a) => [Math.cos(a / na * Math.PI * 2), Math.sin(a / na * Math.PI * 2)]), rad = new Float32Array(nz + 1);
  const PASS = 5, roughR = i => mix(R0, .46, i / PASS);
  function cut(t) { // t: 0..PASS roughing, PASS..PASS+1 finishing. Returns tool x and radius
    const i = Math.min(PASS, t | 0), f = t >= PASS + 1 ? 1 : t - i, tx = LEN + .1 - f * 4.35; let tr = R0;
    for (let k = 0; k <= nz; k++) {
      const x = k / nz * LEN, T = target(x), leave = .03, done = x > tx; let r;
      if (i < PASS) { const now = Math.max(T + leave, roughR(done ? i + 1 : i)); r = Math.min(R0, now); } else r = done ? T : Math.min(R0, T + leave);
      rad[k] = r;
    }
    const q = clamp(tx / LEN) * nz | 0; tr = i < PASS ? Math.max(target(clamp(tx, 0, LEN)) + .03, roughR(i + 1)) : target(clamp(tx, 0, LEN)); 
    for (let k = 0; k <= nz; k++) {
      const s = (rad[Math.min(nz, k + 1)] - rad[Math.max(0, k - 1)]) / (LEN / nz * 2), l = 1 / Math.hypot(1, s), raw = rad[k] > R0 - .001, fin = i >= PASS && k / nz * LEN > tx, v = raw ? .09 : fin ? .8 : .42 + .1 * Math.sin(k * 2.1);
      for (let a = 0; a <= na; a++) { const j = (k * (na + 1) + a) * 3; P[j] = k / nz * LEN; P[j + 1] = rad[k] * cs[a][0]; P[j + 2] = rad[k] * cs[a][1]; N[j] = -s * l; N[j + 1] = cs[a][0] * l; N[j + 2] = cs[a][1] * l; C[j] = v; C[j + 1] = v * 1.03; C[j + 2] = v * 1.08; }
    }
    for (const n of ['position', 'normal', 'color']) g.attributes[n].needsUpdate = true; capE.scale.set(rad[nz], 1, rad[nz]); return [clamp(tx, 0, LEN + .1), tr];
  }
  // chuck
  const chuckOf = flip => { const c = new THREE.Group(), s = steel(0x77818f, { roughness: .4 }), d = flip ? -1 : 1; const b = cyl(3, 1.6, s, -1.3 * d); b.rotation.z = Math.PI / 2; const b2 = cyl(3.25, .5, steel(0x4b535f, { roughness: .5 }), -2.2 * d); b2.rotation.z = Math.PI / 2; c.add(b, b2); const jaws = [];
    for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.x = i * Math.PI * 2 / 3; const j = new THREE.Group(); j.add(box(1.0, 1.5, .85, steel(0xaab3c0), 0, .75, 0), box(.5, .7, .86, steel(0x8891a0), -.25 * d, 1.75, 0)); a.add(j); c.add(a); jaws.push(j); } c.grip = r => jaws.forEach(j => { j.position.y = r; }); return c; };
  const main = chuckOf(false); main.grip(R0); spin.add(main); const sub = chuckOf(true); root.add(sub);
  // 12-station turret
  const tur = new THREE.Group(), turR = 4.4, reach = 6.6; root.add(tur); const face = mesh(new THREE.CylinderGeometry(turR, turR, 1.8, 12), plastic(0x37445c, { roughness: .35 })); face.rotation.z = Math.PI / 2; tur.add(face); const hub = cyl(1.5, 2.2, steel(0x59616d)); hub.rotation.z = Math.PI / 2; tur.add(hub);
  for (let i = 0; i < 12; i++) { const a = new THREE.Group(); a.rotation.x = i / 12 * Math.PI * 2; tur.add(a); a.add(box(1.3, .7, 1.15, steel(0x59616d), 0, turR + .1, 0));
    if (i % 3 === 2) { a.add(cyl(.28, 1.5, steel(0xbcc5d0), 0, turR + 1, 0), cyl(.01, .35, steel(0xbcc5d0), 0, turR + 1.9, 0, .28)); }
    else { a.add(box(.5, 1.55, .5, plastic(0x15181d, { roughness: .35 }), .1, turR + 1.05, 0)); const ins = mesh(new THREE.CylinderGeometry(.3, .3, .16, 4), plastic(0xFFB81C, { roughness: .3 })); ins.scale.set(.8, 1, 1.1); ins.rotation.set(Math.PI / 2, 0, 0); ins.position.set(-.12, reach - .31, .28); a.add(ins); } }
  const dir = V3(0, .86, -.5).normalize(), base = Math.atan2(-dir.z, -dir.y); // swings station 0 down onto the bar
  // the tolerance, drawn as a red shell over one finished diameter
  const shell = mesh(new THREE.CylinderGeometry(1, 1, 1.02, 72, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xFF2D3A, transparent: true, opacity: .5, side: THREE.DoubleSide, roughness: .2, depthWrite: false }), false); shell.rotation.z = Math.PI / 2; shell.position.x = LEN - 2.02; spin.add(shell);
  const chips = swarf(small ? 50 : 110, 0xcfd6df, .1); root.add(chips.im); const k = e => Math.max(1, Math.pow(450, e));
  const cam = cams.lathe = new THREE.PerspectiveCamera(30, 1, .1, 300); let last = -1;
  return {
    scene, cam, bg, ink: '#ffffff', on: '#0A2472', word: new Word('#F0313B'),
    note: e => [`${Math.round(k(e))}x`, `0.001 in, drawn as ${(k(e) / 1000).toFixed(3)} in of red`],
    update({ p, out, e, dt, t, yaw }) {
      this.word.set('±0.001 in'); const q = calm ? PASS + 1 : clamp((p - .03) / .68) * (PASS + 1), done = clamp((p - .74) / .1), [tx, tr] = cut(q), moving = Math.abs(q - last) > .0005; last = q;
      spin.rotation.x = calm ? 0 : t * 9 * (1 - ease(done)); const away = calm ? 1 : ease(done), fin = q >= PASS ? 1 : 0;
      tur.rotation.x = base - fin * Math.PI / 6 * (1) ; const d = reach + tr + away * 3.2; tur.position.set(tx + .12 + away * 1.5, dir.y * d, dir.z * d);
      if (moving && q > 0 && q < PASS + 1 && !calm) chips.spray(V3(tx, tr * .7, tr * .5), V3(.3, .5, 1), 2, 7); chips.step(dt, 26);
      const s = calm ? 0 : ease(clamp((p - .86) / .14)); sub.position.x = mix(15, LEN + .35, s); sub.grip(mix(1.1, .5, s)); sub.visible = s > 0;
      const a = calm ? 1 : ease(clamp((p - .76) / .08)), th = k(e) / 1000; shell.visible = a > 0; shell.material.opacity = .55 * clamp(th / .03); shell.scale.set(.722 + th * a + .0005, 1, .722 + th * a + .0005);
      root.rotation.y = yaw * .7 + mix(-.5, -.12, p); const c = V3(2, -.3, 0);
      aim(cam, V3(2.3, mix(4, 3, p), mix(18, 15.5, p) * (1 - out * .5)), c, W > H ? 1.2 : 1.08);
    }
  };
}

/* ================= Mill: a plate full of parts ================= */
function millScene() { // units: inches. Plain demo blocks on a made-up fixture.
  const bg = 0x0E6B78, scene = world(bg, 17, { shadow: .35, sun: 2.2, sky: .7 }), root = new THREE.Group(); scene.add(root);
  const COL = 6, ROW = 4, sx = 3.1, sz = 3.0, N = COL * ROW, table = plastic(0x2a3038, { roughness: .6 });
  root.add(box(26, 1, 15, table, 0, -1.6, 0)); for (let i = -2; i <= 2; i++) root.add(box(26.02, .12, .5, plastic(0x0b0d10), 0, -1.15, i * 2.9));
  root.add(box(COL * sx + 1.2, 1.05, ROW * sz + 1.2, steel(0xaeb7c3, { roughness: .45 }), 0, -.53, 0));
  const B = 2.3, Hh = 1.25, pr = .82, sq = new THREE.Shape([[-B / 2, -B / 2], [B / 2, -B / 2], [B / 2, B / 2], [-B / 2, B / 2]].map(a => new THREE.Vector2(...a))), hole = new THREE.Path(); hole.absarc(0, 0, pr, 0, Math.PI * 2, true); sq.holes.push(hole);
  const ring = new THREE.ExtrudeGeometry(sq, { depth: Hh, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1, curveSegments: 40 }); ring.rotateX(-Math.PI / 2);
  const al = steel(0xdde3ea, { roughness: .34 }), rings = new THREE.InstancedMesh(ring, al, N), plug = new THREE.InstancedMesh(new THREE.CylinderGeometry(pr + .004, pr + .004, 1, 40), steel(0xf2f5f8, { roughness: .2 }), N), boss = new THREE.InstancedMesh(new THREE.CylinderGeometry(.26, .26, Hh, 6), al, N), clampI = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .5, 1.5), plastic(0xF0313B), N * 2), bolt = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .17, .7, 16), steel(0x30353d), N * 2);
  for (const m of [rings, plug, boss, clampI, bolt]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  const at = Array.from({ length: N }, (_, i) => { const r = i / COL | 0, c = r % 2 ? COL - 1 - i % COL : i % COL; return [(c - (COL - 1) / 2) * sx, (r - (ROW - 1) / 2) * -sz]; });
  const O = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0), put = (m, i, x, y, z, s = 1) => { O.position.set(x, y, z); O.scale.set(1, s, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  const tool = new THREE.Group(), cutr = new THREE.Group(); cutr.add(endMill(.25, 1.7)); tool.add(cutr); cutr.add(cyl(.25, .8, steel(), 0, 2.05, 0), cyl(.95, 1.5, steel(0x59616d), 0, 3.1, 0, .62), cyl(1.25, .35, steel(0xc3ccd7), 0, 4.0, 0)); tool.add(cyl(1.9, 1.6, steel(0x8c96a5), 0, 5, 0, 1.45), cyl(2.5, 5, plastic(0x263238, { roughness: .35 }), 0, 8.2, 0), cyl(2.53, .5, plastic(0xF0313B), 0, 6.6, 0)); root.add(tool);
  const chips = swarf(small ? 60 : 140, 0xe6ebf0, .09); root.add(chips.im);
  const cnt = e => Math.max(1, Math.round(mix(1, N, e))), cam = cams.mill = new THREE.PerspectiveCamera(30, 1, .1, 400); let last = 0;
  return {
    scene, cam, bg, ink: '#ffffff', on: '#0E6B78', word: new Word('#ffffff'),
    note: e => [String(cnt(e)), 'Blocks on the fixture. For show, not a real job.'],
    update({ p, out, e, dt, t, yaw }) {
      this.word.set('25% off'); const n = cnt(e), w = calm ? n : clamp((p - .04) / .9) * n, i = Math.min(n - 1, w | 0), f = w - i;
      for (let j = 0; j < N; j++) { const [x, z] = at[j];
        if (j >= n) { for (const m of [rings, plug, boss]) m.setMatrixAt(j, zero); for (let c = 0; c < 2; c++) { clampI.setMatrixAt(j * 2 + c, zero); bolt.setMatrixAt(j * 2 + c, zero); } continue; }
        const d = j < i ? 1 : j > i ? 0 : clamp((f - .12) / .74), h = mix(Hh + .03, .4, d); put(rings, j, x, 0, z); put(plug, j, x, h / 2, z, h); put(boss, j, x, Hh / 2, z);
        for (let c = 0; c < 2; c++) { const q = x + (c ? 1 : -1) * 1.37; put(clampI, j * 2 + c, q, .35, z); put(bolt, j * 2 + c, q, .45, z); } }
      for (const m of [rings, plug, boss, clampI, bolt]) m.instanceMatrix.needsUpdate = true;
      const [x, z] = at[i], nx = at[Math.min(n - 1, i + 1)], go = ease(clamp((f - .9) / .1)), d = clamp((f - .12) / .74), a = d * Math.PI * 10, r = .55, inn2 = f > .1 && f < .88;
      tool.position.set(mix(x, nx[0], go) + Math.cos(a) * r * (1 - go), mix(inn2 ? mix(Hh, .4, d) : 2.1, 2.1, go), mix(z, nx[1], go) + Math.sin(a) * r * (1 - go)); if (calm || w >= n) tool.position.set(x + 1, 4.5, z - 1);
      cutr.rotation.y = calm ? 0 : -t * 26; if (Math.abs(w - last) > .002 && inn2 && !calm) chips.spray(tool.position, V3(0, 1, 0), 3, 8); last = w; chips.step(dt, 30);
      const near = mix(.42, 1, ease(e)), c = V3(mix(at[0][0], 0, ease(e)), .4, mix(at[0][1], 0, ease(e))); root.rotation.y = yaw + mix(-.55, .2, p);
      const cc = c.clone().applyAxisAngle(V3(0, 1, 0), root.rotation.y); aim(cam, V3(0, mix(17, 21, p) * near, mix(29, 25, p) * near * (1 - out * .5)).add(cc), cc, W > H ? 1.22 : 1.2);
    }
  };
}

/* ================= Impact: four metals, four swings ================= */
function impactScene() { // units: about 50 mm
  const bg = 0xF0313B, scene = world(bg, 15, { shadow: .32, sun: 2 }), root = new THREE.Group(); scene.add(root);
  const L = 5, piv = 6.2, back = 100 * Math.PI / 180;
  // rebound angle from my lab formula: E = 2.34 (cos b - cos 100) - 0.04
  const swing = E => Math.acos((E + .04) / 2.34 + Math.cos(back));
  const M = [['Steel', 1.71, 0x8b949f, 72, .3], ['Copper', 1.54, 0xe0793c, 62, .15], ['Brass', .67, 0xe2b13c, 90, 0], ['Aluminum', .47, 0xe8edf2, 98, .2]].map(([n, E, c, bend], i) => {
    const G = new THREE.Group(); G.position.z = (1.5 - i) * 3.1 * -1; root.add(G); const ivory = plastic(0x1b1f26, { roughness: .5 }), blk = plastic(0x14171c), mt = steel(c, { roughness: .3 });
    G.add(box(9, .5, 2.2, ivory, -2, .25, 0)); for (const s of [-1, 1]) { const a = box(.28, 6.2, .28, ivory, s * .95, 3.3, -.85); a.rotation.z = s * .17; G.add(a); } const ax = cyl(.3, 1.4, steel(), 0, piv, -.45); ax.rotation.x = Math.PI / 2; G.add(ax);
    const arm = new THREE.Group(); arm.position.set(0, piv, 0); G.add(arm); arm.add(box(.3, L - .3, .18, blk, 0, -L / 2, 0)); const ham = cyl(.95, .55, blk, 0, -L + .25, 0); ham.rotation.x = Math.PI / 2; const rim = cyl(.55, .57, mt, 0, -L + .25, 0); rim.rotation.x = Math.PI / 2; arm.add(ham, rim);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.9), new THREE.MeshBasicMaterial({ map: label2(n, E.toFixed(2) + ' J'), transparent: true })); plate.position.set(-4.4, .52, 0); plate.rotation.x = -Math.PI / 2; G.add(plate);
    const sp = new THREE.Group(); sp.position.y = .5; G.add(sp); sp.add(cyl(.085, .42, mt, 0, .21, 0, .085, 20)); const top = new THREE.Group(); top.position.y = .42; sp.add(top); top.add(cyl(.085, .5, mt, 0, .25, 0, .085, 20)); top.add(mesh(new THREE.SphereGeometry(.086, 16, 12), mt));
    return { n, arm, top, sp, b: swing(E), bend: bend * Math.PI / 180, snap: n === 'Brass' };
  });
  const k = e => mix(1, 4, e), cam = cams.impact = new THREE.PerspectiveCamera(30, 1, .1, 400);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#ffffff'),
    note: e => [`${k(e).toFixed(1)}x`, 'Size of the test pins. Swing heights are true.'],
    update({ p, out, e, yaw }) {
      this.word.set('1.71 J'); const q = calm ? 1 : clamp((p - .08) / .62);
      for (const m of M) { // a falls from 100 deg, hits at .45, then rises to its rebound angle
        const a = q < .45 ? -back * Math.cos(q / .45 * Math.PI / 2) : m.b * Math.sin(clamp((q - .45) / .4) * Math.PI / 2); m.arm.rotation.z = a; const h = clamp((q - .44) / .06); m.sp.scale.setScalar(k(e));
        if (m.snap) { const f = clamp((q - .44) / .4); m.top.position.set(f * 2.2 / k(e) * 2, .42 + (Math.sin(f * Math.PI) * 1.6 - f * .34) , f * .5); m.top.rotation.z = -f * 7.85; } else m.top.rotation.z = -m.bend * ease(h); }
      root.rotation.y = yaw + mix(-.6, -.3, p); aim(cam, V3(-.8, mix(11, 15, p), 28 * (1 - out * .5)), V3(-.8, 2.2, 0), W > H ? 1.14 : 1.25);
    }
  };
}

/* ================= Three-point bend: plaster against sand ================= */
function bendScene() { // units: about 10 mm
  const bg = 0x3A1D6E, scene = world(bg, 13, { shadow: .4, sun: 2, sky: .7 }), root = new THREE.Group(); scene.add(root);
  const half = 6, S = 4.6, blk = plastic(0x14171c), met = steel(0xaab3c0), rigs = [['Plain plaster', 0xf6f4ef, 1, -2.1], ['With sand', 0xd9a860, 2.3, 2.1]].map(([n, c, soft, z]) => {
    const G = new THREE.Group(); G.position.z = z; root.add(G); G.add(box(13, .7, 2.5, blk, 0, .35, 0)); const t = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.5), new THREE.MeshBasicMaterial({ map: label(n, '#ffffff', 130), transparent: true })); t.position.set(-3, .35, 1.27); t.scale.set(.9, .62, 1); G.add(t);
    for (const s of [-1, 1]) { G.add(box(.7, 2.1, 1.9, met, s * S, 1.7, 0)); const r = cyl(.3, 2, met, s * S, 2.85, 0); r.rotation.x = Math.PI / 2; G.add(r); }
    const mat = plastic(c, { roughness: .95, envMapIntensity: .15 }), bars = [-1, 1].map(s => { const g = new THREE.BoxGeometry(half, 1.05, 1.5, 30, 3, 3), a = g.attributes.position; g.translate(s * half / 2, 0, 0); for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) < .01) a.setX(i, s * (.02 + .09 * Math.abs(Math.sin(a.getY(i) * 7 + a.getZ(i) * 5)))); const m = mesh(g, mat), h = new THREE.Group(); h.add(m); m.userData.b = a.array.slice(); m.frustumCulled = false; G.add(h); return { h, m, s }; });
    const w = new THREE.Group(), v = mesh(new THREE.CylinderGeometry(1, .12, 1.5, 4), met); v.scale.z = 1.1; v.rotation.y = Math.PI / 4; v.position.y = .75; w.add(v, box(2.1, 3.5, 2, blk, 0, 3.2, 0)); G.add(w);
    return { soft, bars, w };
  });
  const bits = swarf(small ? 40 : 90, 0xf3efe6, .09); bits.im.material = plastic(0xe9e2d3, { roughness: 1 }); root.add(bits.im); const k = e => mix(.04, 1, e), cam = cams.bend = new THREE.PerspectiveCamera(30, 1, .1, 300); let was = false;
  return {
    scene, cam, bg, ink: '#ffffff', on: '#3A1D6E', word: new Word('#FFB81C'),
    note: e => [`${Math.round(k(e) * 25)}x`, 'How far both bars bend. Sand gives about 2.3 times as much.'],
    update({ p, out, e, dt, yaw }) {
      this.word.set('half'); const q = calm ? .7 : clamp((p - .08) / .6), broke = !calm && p > .72, f = clamp((p - .72) / .12);
      for (const r of rigs) { const d = .62 * r.soft * k(e) * q; for (const { h, m, s } of r.bars) { const a = m.geometry.attributes.position, b = m.userData.b, D = broke ? 0 : d; for (let i = 0; i < a.count; i++) { const x = b[i * 3], u = Math.abs(x) / S, y = -D * (1 - 1.5 * u * u + .5 * Math.min(u, 1) ** 3) * (u < 1 ? 1 : 1), sl = -D * (-3 * u + 1.5 * Math.min(u, 1) ** 2) / S * Math.sign(x), yy = u > 1 ? D * (u - 1) * 1.5 : y; a.array[i * 3] = x - b[i * 3 + 1] * (u > 1 ? D * 1.5 / S * Math.sign(x) : sl); a.array[i * 3 + 1] = b[i * 3 + 1] + yy; } a.needsUpdate = true; m.geometry.computeVertexNormals();
          const ang = broke ? mix(Math.atan(d / S), .44, ease(f)) * s : 0; h.position.set(s * S - s * S * Math.cos(ang) + 0, 3.68 - S * Math.sin(Math.abs(ang)), 0); h.rotation.z = ang; }
        r.w.position.y = broke ? mix(4.2 - d, 5.4, ease(f)) : mix(5.2, 4.2, clamp(p / .08)) - d; }
      if (broke && !was) for (const z of [-2.1, 2.1]) bits.spray(V3(0, 3.6, z), V3(0, .6, .4), small ? 18 : 42, 5); was = broke; bits.step(dt, 20);
      root.rotation.y = yaw + mix(-.5, .32, p); aim(cam, V3(0, 11, 25 * (1 - out * .5)), V3(0, W > H ? 1.9 : 3.1, 0), W > H ? 1.18 : 1.2);
    }
  };
}

/* ================= Wing spar: turn it on edge ================= */
function sparScene() { // units: inches. The spar is 1/8 x 1/2 x 8, 6061, 3 lb at the tip.
  const bg = 0x4C9BFF, scene = world(bg, 15, { shadow: .25, sun: 1.9, sky: .8 }), root = new THREE.Group(); root.position.y = 5; scene.add(root);
  const wh = plastic(0xffffff), dark = plastic(0x14171c), glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .34, roughness: .15, side: THREE.DoubleSide, depthWrite: false });
  const fus = mesh(new THREE.LatheGeometry([[0, -5.2], [.28, -5], [.5, -3], [.95, 0], [1, 2], [.8, 3.4], [.45, 4], [0, 4.05]].map(a => new THREE.Vector2(...a)), 48), wh); fus.rotation.x = Math.PI / 2; root.add(fus); const can = mesh(new THREE.SphereGeometry(.72, 32, 20), dark); can.scale.set(.85, .75, 1.7); can.position.set(0, .68, 1.3); root.add(can);
  root.add(box(5.4, .12, 1.3, plastic(0xF0313B), 0, .25, -4.5), box(.12, 1.8, 1.4, plastic(0xF0313B), 0, 1.1, -4.6)); const prop = new THREE.Group(); prop.position.z = 4.15; prop.add(box(3.4, .28, .07, dark), cyl(.01, .6, plastic(0xF0313B), 0, 0, .1, .26)); prop.children[1].rotation.x = Math.PI / 2; root.add(prop);
  const SPAN = 8, foil = new THREE.Shape(); foil.moveTo(1.7, 0); foil.bezierCurveTo(1.7, .5, .6, .62, -.2, .5); foil.lineTo(-1.7, 0); foil.bezierCurveTo(-.6, -.12, 1.5, -.3, 1.7, 0);
  const wings = [-1, 1].map(s => { const g = new THREE.ExtrudeGeometry(foil, { depth: SPAN, steps: 30, bevelEnabled: false, curveSegments: 16 }); g.rotateY(Math.PI / 2); if (s < 0) g.scale(-1, 1, 1); g.rotateY(0); const gg = new THREE.BoxGeometry(SPAN, 1, 1, 40, 1, 1); gg.translate(SPAN / 2, 0, 0); if (s < 0) gg.rotateY(Math.PI); const w = mesh(g, glass, false), sp = mesh(gg, steel(0xffffff, { roughness: .35, metalness: .55 })), ar = new THREE.Group(); ar.add(cyl(.11, 1.6, dark, 0, .8, 0), cyl(0.001, .6, dark, 0, 1.9, 0, .34)); for (const m of [w, sp]) { m.userData.b = m.geometry.attributes.position.array.slice(); m.frustumCulled = false; root.add(m); } root.add(ar); return { s, w, sp, ar }; });
  // bending a rectangle turned by a: stress = M cos a / S flat + M sin a / S edge, and S edge is 4 times S flat
  const SF = a => 2.17 / (Math.cos(a) + Math.sin(a) / 4), ang = e => (1 - e) * Math.PI / 2, red = new THREE.Color(0xF0313B), ok = new THREE.Color(0x14b87a);
  const cam = cams.spar = new THREE.PerspectiveCamera(30, 1, .1, 300);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#0B0D10'),
    note: e => [`${Math.round(ang(e) * 180 / Math.PI)}°`, SF(ang(e)) < 2.5 ? 'Spar lying flat: misses the 2.5 I needed' : 'Spar turned up: clears the 2.5 I needed'],
    update({ p, inn, out, e, t, yaw }) {
      const a = ang(e), f = SF(a); this.word.set('SF ' + f.toFixed(2)); const load = calm ? 1 : ease(clamp(p * 2.2)), ca = Math.cos(a), sa = Math.sin(a), tip = 2.5 * load * (ca * ca + sa * sa / 16) * (1 + (calm ? 0 : .05 * Math.sin(t * 3)));
      const y = x => { const u = clamp(Math.abs(x) / SPAN); return tip * (3 * u * u - u * u * u) / 2; };
      for (const { s, w, sp, ar } of wings) { for (const m of [w, sp]) { const P = m.geometry.attributes.position, b = m.userData.b; for (let i = 0; i < P.count; i++) { const x = b[i * 3]; let yy = b[i * 3 + 1], zz = b[i * 3 + 2]; if (m === sp) { const q = yy * .2, r = zz * .8; yy = q * ca - r * sa; zz = q * sa + r * ca; } P.array[i * 3] = x; P.array[i * 3 + 1] = yy + (m === sp ? .18 : 0) + y(x); P.array[i * 3 + 2] = zz + .4; } P.needsUpdate = true; m.geometry.computeVertexNormals(); } sp.material.color.copy(f < 2.5 ? red : ok); ar.position.set(s * SPAN * .97, tip + .45, .4); ar.scale.setScalar(Math.max(.001, load)); }
      prop.rotation.z = calm ? .5 : t * 24; root.rotation.set(calm ? 0 : Math.sin(t * .8) * .02, yaw + mix(.35, -.55, p), calm ? 0 : Math.sin(t * .6) * .025); root.position.y = 5 + (calm ? 0 : Math.sin(t) * .15);
      aim(cam, V3(0, mix(10, 12.5, p), 29 * (1 - out * .5)), V3(0, 5.3, 0), W > H ? 1.05 : 1.35);
    }
  };
}

/* ================= Rocket ================= */
// built from the team's plan: 54 mm body, about 1 m tall, printed in sections. Units: metres
function rocket() {
  const G = new THREE.Group(), r = .027, w = plastic(0xf6f7f8, { roughness: .4 }), red = plastic(0xF0313B, { roughness: .4 }), blk = plastic(0x15181d, { roughness: .4 }), parts = [], add = (o, y, up) => { o.position.y = y; G.add(o); parts.push({ o, y, up }); };
  const fin = new THREE.Group(); fin.add(cyl(r, .2, red, 0, .1, 0)); const s = new THREE.Shape([[0, .005], [.062, -.035], [.062, .035], [0, .125]].map(a => new THREE.Vector2(...a))), fg = new THREE.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1 }); fg.translate(r - .002, 0, -.002);
  for (let i = 0; i < 4; i++) { const f = mesh(fg, blk); f.rotation.y = i * Math.PI / 2 + .4; fin.add(f); } const noz = cyl(.011, .02, blk, 0, -.008, 0, .0145); fin.add(noz); add(fin, 0, 0);
  const coup = (y, o) => o.add(cyl(r * .93, .06, blk, 0, y, 0)), tube = (h, m) => { const o = new THREE.Group(); o.add(cyl(r, h, m, 0, h / 2, 0)); coup(-.02, o); return o; };
  const b1 = tube(.28, w); b1.add(cyl(r * 1.004, .018, red, 0, .25, 0)); add(b1, .2, 1); const bay = tube(.12, blk); bay.add(cyl(r * 1.004, .006, red, 0, .1, 0)); add(bay, .48, 2); const b2 = tube(.22, w); add(b2, .6, 3);
  const nose = new THREE.Group(), pr = Array.from({ length: 31 }, (_, i) => { const x = i / 30, R = (r * r + .18 * .18) / (2 * r); return new THREE.Vector2(Math.max(0, Math.sqrt(Math.max(0, R * R - (x * .18) ** 2)) + r - R), x * .18); }); nose.add(mesh(new THREE.LatheGeometry(pr, 48), red)); coup(-.02, nose); add(nose, .82, 4);
  G.userData.explode = k => parts.forEach(a => { a.o.position.y = a.y + a.up * .11 * k; }); return G;
}
function rocketScene() {
  const bg = 0x1B1036, scene = world(bg, 1.1, { shadow: .5, sun: 2.3, sky: .7 }), root = new THREE.Group(); scene.add(root); const rk = rocket(); root.add(rk);
  const pad = new THREE.Group(), pm = steel(0x6b7482, { roughness: .5 }); pad.add(cyl(.2, .03, pm, 0, .015, 0, .24)); pad.add(cyl(.007, 1.25, steel(), -.045, .63, -.02)); root.add(pad); rk.position.y = .07;
  const n = small ? 130 : 260, puff = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), n), O = new THREE.Object3D(), S = Array.from({ length: n }, () => ({ a: rnd() * 6.3, r: rnd(), s: .5 + rnd(), d: rnd() })), cc = new THREE.Color(); puff.frustumCulled = false; root.add(puff);
  const man = person(0xFFB81C); root.add(man); man.position.set(-.42, 0, -.25); man.rotation.y = .5;
  const k = e => Math.pow(60, e), cam = cams.rocket = new THREE.PerspectiveCamera(30, 1, .01, 100);
  return {
    scene, cam, bg, ink: '#ffffff', on: '#1B1036', word: new Word('#FFB81C'),
    note: e => [`${k(e).toFixed(k(e) < 10 ? 1 : 0)}x`, `Plan is about 1 m tall. Drawn ${k(e) < 10 ? k(e).toFixed(1) : Math.round(k(e))} m.`],
    update({ p, out, e, t, yaw }) {
      this.word.set('1 meter'); rk.userData.explode(calm ? .35 : 1 - ease(clamp(p / .42))); const l = calm ? 0 : clamp((p - .52) / .48), up = l * l * 2.6, sh = l > 0 && l < .5 ? Math.sin(t * 70) * .0016 : 0; rk.position.set(sh, .07 + up, 0); rk.rotation.y = calm ? 0 : t * .25;
      const msz = 1 / k(e); man.scale.setScalar(msz * SIX); man.position.set(mix(-.62, -.17, Math.sqrt(e)), 0, mix(-.3, .16, Math.sqrt(e)));
      S.forEach((q, i) => { let s = 0; if (l > 0) { const flame = i < n * .22; if (flame) { const d = (q.d + t * 5) % 1; O.position.set(Math.cos(q.a) * q.r * .012 * (1 + d), .055 + up - d * .2, Math.sin(q.a) * q.r * .012 * (1 + d)); s = .017 * (1 - d * .7) * clamp(l * 30); cc.setHex(d < .35 ? 0xfff1b0 : d < .7 ? 0xFFB81C : 0xF0313B); } else { const g = clamp(l * 2.6 - q.d * .55), R = g * (.15 + q.r * .6); O.position.set(Math.cos(q.a) * R, .03 + g * q.s * .09 + (q.d > .62 ? up * (q.d - .62) * 2.2 * g : 0), Math.sin(q.a) * R * .8); if (q.d > .62) { O.position.x *= .22; O.position.z *= .22; } s = g * .075 * q.s; cc.setHex(0xf1eef8); } } O.scale.setScalar(s); O.updateMatrix(); puff.setMatrixAt(i, O.matrix); puff.setColorAt(i, cc); }); puff.instanceMatrix.needsUpdate = true; puff.instanceColor.needsUpdate = true;
      root.rotation.y = yaw + mix(-.3, .3, p); const ex2 = calm ? .35 : 1 - clamp(p / .42); aim(cam, V3(0, mix(.9, .35, p) + up * .35, mix(2.75, 2.35, ease(clamp(p / .42)))), V3(0, mix(.56, .78, ex2) + up * .55 + .25 * clamp(1 - e * 5), 0), 1 + .75 * clamp(1 - e * 5));
    }
  };
}

/* ================= Quote script: a spacer lays itself out ================= */
function rfqScene() { // units: one hole pitch
  const bg = 0x14B87A, scene = world(bg, 14, { shadow: .3, sun: 2.1 }), root = new THREE.Group(); scene.add(root);
  const MR = 8, MC = 12, N = MR * MC, sh = new THREE.Shape([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(a => new THREE.Vector2(...a))), ho = new THREE.Path(); ho.absarc(0, 0, .33, 0, Math.PI * 2, true); sh.holes.push(ho);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false, curveSegments: 28 }), tiles = new THREE.InstancedMesh(tg, plastic(0x15181d, { roughness: .45 }), N);
  const ps = new THREE.Shape(); ps.absarc(0, 0, .29, 0, Math.PI * 2, false); const pi = new THREE.Path(); pi.absarc(0, 0, .25, 0, Math.PI * 2, true); ps.holes.push(pi);
  const pipes = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(ps, { depth: 5, bevelEnabled: false, curveSegments: 24 }), plastic(0xe9edf1, { roughness: .4 }), N), O = new THREE.Object3D();
  for (const m of [tiles, pipes]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  const rows = e => Math.round(mix(4, MR, e)), cols = e => Math.round(mix(7, MC, e)), cam = cams.rfq = new THREE.PerspectiveCamera(30, 1, .1, 300);
  return {
    scene, cam, bg, ink: '#0B0D10', on: '#ffffff', word: new Word('#ffffff'),
    note: e => [`${rows(e)} × ${cols(e)}`, e < .02 ? 'Rows by columns, a typical request' : 'Rows by columns. Bigger than most requests.'],
    update({ p, out, e, yaw }) {
      this.word.set('15 min'); const r = rows(e), c = cols(e), q = calm ? 1 : clamp((p - .03) / .45), s = calm ? 1 : clamp((p - .45) / .35);
      for (let i = 0; i < N; i++) { const y = i / MC | 0, x = i % MC, on = y < r && x < c, k = on ? ease(clamp(q * (r * c + 10) / 10 - (y * c + x) / 10)) : 0, X = x - (c - 1) / 2, Y = y + .5;
        O.rotation.set(0, 0, (1 - k) * 1.2); O.position.set(X, Y, (1 - k) * 3); O.scale.setScalar(k); O.updateMatrix(); tiles.setMatrixAt(i, O.matrix);
        const l = on ? ease(clamp(s * 2 - (x + y) / (r + c))) : 0; O.rotation.set(0, 0, 0); O.scale.set(l ? 1 : 0, l ? 1 : 0, 1); O.position.set(X, Y, mix(-12, -2.4, l)); O.updateMatrix(); pipes.setMatrixAt(i, O.matrix); }
      tiles.instanceMatrix.needsUpdate = pipes.instanceMatrix.needsUpdate = true; root.rotation.y = yaw + mix(-.7, .45, p);
      const S = mix(.74, 1.12, e); aim(cam, V3(0, r / 2 + 3.5 * S, 21 * S * (1 - out * .5)), V3(0, r / 2 - .9, 0), W > H ? 1.06 : 1.2);
    }
  };
}

/* ================= Real photos: the page shows them, this only paints the wall behind ================= */
const nothing = new THREE.Scene(), eye = new THREE.PerspectiveCamera(), hex = c => parseInt(c.slice(1), 16);
function photoScene(el) { const d = el.dataset; return { still: true, scene: nothing, cam: eye, bg: hex(d.bg), ink: d.ink, on: d.on, word: null, note: () => ['', ''], update() {} }; }

/* ---------- wiring ---------- */
const make = { sheet: sheetScene, spacers: spacerScene, bracket: bracketScene, stand: standScene, creep: creepScene, lid: lidScene, lathe: latheScene, mill: millScene, impact: impactScene, bend: bendScene, spar: sparScene, rocket: rocketScene, rfq: rfqScene, photo: photoScene, real: realScene };
const secs = [...document.querySelectorAll('main > section')].map(el => ({ el, panel: el.firstElementChild, key: el.dataset.scene, auto: el.classList.contains('auto'), real: el.classList.contains('real'), vids: [...el.querySelectorAll('video')], s: null }));
const get = i => { if (!secs[i].s) { secs[i].s = make[secs[i].key](secs[i].el); roomy(); } return secs[i].s; };
const ex = $('#ex'), exv = $('#exv'), exn = $('#exn'), dialEl = $('#dial');
let eT = 1, e = 1, yaw = 0, yawV = 0, cur = -1, vh = 1;
ex.addEventListener('input', () => { eT = +ex.value; });
$('#recut').addEventListener('click', () => get(0).fresh());

/* ---------- tour: Back, Next and Play just move the page ---------- */
const playB = $('#play'), stopN = $('#stopn'); let playing = false, glide = null;
const spot = i => { const s = secs[i]; return i === 0 ? 0 : s.auto ? s.top : s.top + (s.h - vh) * (i === secs.length - 1 ? .5 : .62); };
// stops: a 3D scene and the real photos after it count as one
const stops = [], jump = $('#stops'); { let g = null; secs.forEach((s, i) => { const d = s.el.dataset; if (d.stop) { if (g?.label !== d.ch) { g = document.createElement('optgroup'); g.label = d.ch; jump.append(g); } g.append(new Option(`${stops.length + 1}. ${d.stop}`, i)); stops.push(i); } }); jump.prepend(new Option('Start', 0)); jump.append(new Option('Contact', secs.length - 1)); }
jump.addEventListener('change', () => goTo(+jump.value));
function setPlay(on) { playing = on; playB.textContent = on ? 'Pause' : 'Play tour'; document.body.classList.toggle('playing', on); playB.setAttribute('aria-pressed', on); if (on) glide = null; }
function goTo(i) { setPlay(false); i = clamp(i, 0, secs.length - 1); const a = scrollY, b = spot(i); if (calm || Math.abs(i - cur) > 2) { glide = null; scrollTo({ top: b, behavior: 'instant' }); } else glide = { a, b, i, t0: performance.now() }; }
$('#back').addEventListener('click', () => goTo((glide ? glide.i : cur) - 1)); $('#next').addEventListener('click', () => goTo((glide ? glide.i : cur) + 1));
playB.addEventListener('click', () => { if (calm) return goTo(cur >= secs.length - 1 ? 0 : cur + 1); if (!playing && cur === secs.length - 1) scrollTo({ top: 0, behavior: 'instant' }); pos = scrollY; setPlay(!playing); });
for (const k of ['wheel', 'touchmove']) addEventListener(k, ev => { if (ev.target.closest?.('#dial')) return; glide = null; if (playing) setPlay(false); }, { passive: true });
addEventListener('keydown', ev => { if (/^(Arrow(Up|Down)|Page|Home|End)/.test(ev.key) || ev.key === ' ' && ev.target === document.body) { glide = null; if (playing) setPlay(false); } });
let pos = 0, was = 0;
function tour() {
  const now = performance.now(), dt = Math.min(.25, (now - was) / 1000); was = now;
  if (playing) { const i = Math.max(0, cur), S = secs[i], q = (scrollY - S.top) / vh, rate = (S.h / (S.real ? 6.5 : 9.5)) * (i === 0 && scrollY < vh * .15 ? .25 : 1); pos += rate * dt; scrollTo({ top: pos, behavior: 'instant' }); if (pos >= spot(secs.length - 1)) setPlay(false); }
  else if (glide) { const q = clamp((now - glide.t0) / 1900); scrollTo({ top: mix(glide.a, glide.b, ease(q)), behavior: 'instant' }); if (q >= 1) glide = null; }
}
if (calm) playB.textContent = 'Next stop';

const D0 = () => secs[cur]?.s?.still;
const ptr = { down: false, x: 0, y: 0 };
const nd = ev => [ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2];
canvas.addEventListener('pointerdown', ev => { if (D0()) return; ptr.down = true; ptr.x = ev.clientX; canvas.setPointerCapture(ev.pointerId); if (secs[cur]?.s?.cuts) secs[cur].s.pointer(...nd(ev), true); });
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
  if (s.still) backdrop(s); else if (s.word) { backdrop(s); s.word.max = s.room; s.word.draw(e); R.clearDepth(); }
  if (s.still) return; s.cam.updateProjectionMatrix(); R.render(s.scene, s.cam);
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
  tour(); const y = scrollY; let i = 0; while (i < secs.length - 1 && y >= secs[i + 1].top) i++;
  const S = secs[i], nx = secs[i + 1], q = nx ? clamp((y - (nx.top - vh)) / vh) : 0, p = clamp((y - S.top) / Math.max(1, S.h - vh));
  const A = get(i), go = q > .04 && q < .9, k = clamp((q - .04) / .86);
  if (!nx || q <= .04) { draw(A, { p, inn: 1, out: 0, e, dt, t, yaw }, null); if (nx && p > .3) get(i + 1); }
  else if (!go) draw(get(i + 1), { p: 0, inn: 1, out: 0, e, dt, t, yaw: 0 }, null);
  else {
    draw(A, { p: 1, inn: 1, out: ease(k), e, dt, t, yaw }, rtA); draw(get(i + 1), { p: 0, inn: k, out: 0, e, dt, t, yaw: 0 }, rtB);
    R.setRenderTarget(null); cut.uniforms.r.value = Math.pow(k, 1.9) * Math.hypot(W / H, 1) * .62; R.render(cutScene, flatCam);
  }
  const show = q > .45 && nx ? i + 1 : i, D = secs[show].s;
  if (show !== cur) {
    cur = show; let n = -1; stops.forEach((x, j) => { if (x <= show) n = j; }); const inTour = n >= 0 && show < secs.length - 2;
    stopN.textContent = inTour ? `${n + 1} / ${stops.length}` : 'Stops'; jump.value = inTour ? stops[n] : show ? secs.length - 1 : 0;
    $('#back').disabled = show === 0; $('#next').disabled = show === secs.length - 1; yaw = yawV = 0;
    const b = document.body; b.style.setProperty('--ink', D.ink); b.style.setProperty('--on', D.on); b.classList.toggle('plain', !!D.still); canvas.style.cursor = D.cuts ? 'crosshair' : D.still ? 'default' : '';
    secs.forEach((s, j) => s.vids.forEach(v => { if (j === show && !calm) v.play().catch(() => { v.controls = true; }); else { v.pause(); if (calm) v.controls = true; } }));
  }
  secs.forEach((s, n) => {
    const drill = s.real && n === i + 1 && q > 0, o = n === i ? clamp(1 - q * 3) : n === i + 1 ? (drill ? +(q > .04) : clamp(q * 3 - 2)) : 0;
    if (s.o !== o) { s.o = o; s.panel.style.opacity = o; s.panel.style.visibility = o ? 'visible' : 'hidden'; }
    // real photos come in through the drilled hole, held still on screen while the page scrolls under them
    if (s.real) { const f = drill ? `translateY(${((q - 1) * vh).toFixed(1)}px)` : '', c = drill && q < .9 ? `circle(${(Math.pow(k, 1.9) * Math.hypot(W / H, 1) * .62 * H).toFixed(1)}px at 50% 50%)` : ''; if (s.f !== f) s.panel.style.transform = s.f = f; if (s.c !== c) s.panel.style.clipPath = s.c = c; }
  });
  const [v, n] = D.note(e); if (exv.textContent !== v) exv.textContent = v; if (exn.textContent !== n) { exn.textContent = n; ex.setAttribute('aria-valuetext', v + ', ' + n); }
}
// build upcoming scenes while the page is idle so scrolling doesn't hitch
const idle = window.requestIdleCallback || (f => setTimeout(f, 120));
function warm() { const i = secs.findIndex((s, n) => !s.s && n > cur && n <= cur + 5); idle(() => { if (i >= 0) get(i); setTimeout(warm, i >= 0 ? 60 : 500); }); }
size();
// wait for the lettering face, since the giant words are drawn to a canvas
Promise.race([document.fonts.load('900 40px Anybody', '0'), new Promise(r => setTimeout(r, 2500))]).then(() => { size(); requestAnimationFrame(frame); setTimeout(() => warm(), 600); });

/* ---------- before and after sliders ---------- */
const sweep = [...document.querySelectorAll('.ba')].map(el => { const o = { el, r: el.querySelector('input'), sec: secs.findIndex(s => s.el.contains(el)), held: calm, t: 0 }; const set = () => el.style.setProperty('--p', o.r.value + '%'); o.r.addEventListener('input', () => { o.held = true; set(); }); el.addEventListener('pointerdown', () => { o.held = true; }); set(); return o; });
{ let w = 0; const go = n => { const dt = Math.min(.05, (n - w) / 1000); w = n; for (const o of sweep) if (!o.held && o.sec === cur) { o.t += dt; const v = 50 + 42 * Math.sin(o.t * .9); o.r.value = v; o.el.style.setProperty('--p', v.toFixed(2) + '%'); } requestAnimationFrame(go); }; if (!calm) requestAnimationFrame(go); }

/* ---------- photos open full size ---------- */
const zd = $('#zoomd');
document.addEventListener('click', ev => { const b = ev.target.closest('.ph'); if (b) { const a = b.querySelector('img'), z = zd.querySelector('img'); z.src = a.src; z.alt = a.alt; setPlay(false); zd.showModal(); } else if (zd.open) zd.close(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPlay(false); });
// keep positions right when the intro text reflows
new ResizeObserver(() => { secs.forEach(s => { s.top = s.el.offsetTop; s.h = s.el.offsetHeight; }); }).observe($('main'));
