/* 가람슬기 3D 마을: 걸어 다니는 마을 (WebGL) */
(function () {
  'use strict';
  const V3 = (window.V3 = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), u), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), u), v); };

  /* ───── 행렬 (열 우선) ───── */
  const F = Float32Array;
  const I = () => { const m = new F(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
  const mul = (a, b) => { const o = new F(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const S = (x, y = x, z = x) => { const m = I(); m[0] = x; m[5] = y; m[10] = z; return m; };
  const RX = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const RY = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const RZ = a => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const C = (...ms) => ms.reduce(mul);
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2), m = new F(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; };
  const look = (e, t) => {
    let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]]; let l = Math.hypot(...z); z = z.map(v => v / l);
    let x = [z[2], 0, -z[0]]; l = Math.hypot(...x); x = x.map(v => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const m = new F(16); m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]); m[13] = -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]); m[14] = -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]); m[15] = 1; return m;
  };
  const nmat = m => {
    const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g, det = a * A + b * B + c * Cc || 1e-6;
    // 역행렬의 전치 = 여인수 / det
    return new F([A / det, B / det, Cc / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det, (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det]);
  };

  /* ───── 기본 도형 ───── */
  const tri = (P, N, a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
  const fn = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  function sphere(ws, hs, half) {
    const P = [], N = [], pm = half ? Math.PI / 2 : Math.PI;
    const v = (i, j) => { const th = i / ws * 2 * Math.PI, ph = j / hs * pm; return [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]; };
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); tri(P, N, a, c, b, a, c, b); tri(P, N, a, d, c, a, d, c); }
    if (half) for (let i = 0; i < ws; i++) { const a = v(i, hs), b = v(i + 1, hs); tri(P, N, [0, 0, 0], a, b, [0, -1, 0], [0, -1, 0], [0, -1, 0]); }
    return { p: P, n: N };
  }
  function cyl(seg, rt, rb) {
    const P = [], N = [], sl = rb - rt;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const n0 = [c0, sl, s0], n1 = [c1, sl, s1], l0 = Math.hypot(...n0), l1 = Math.hypot(...n1), N0 = n0.map(x => x / l0), N1 = n1.map(x => x / l1);
      const b0 = [c0 * rb, 0, s0 * rb], b1 = [c1 * rb, 0, s1 * rb], t0 = [c0 * rt, 1, s0 * rt], t1 = [c1 * rt, 1, s1 * rt];
      tri(P, N, b0, t0, b1, N0, N0, N1); tri(P, N, b1, t0, t1, N1, N0, N1);
      if (rt > 0) tri(P, N, [0, 1, 0], t1, t0, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
      tri(P, N, [0, 0, 0], b0, b1, [0, -1, 0], [0, -1, 0], [0, -1, 0]);
    }
    return { p: P, n: N };
  }
  function box() {
    const P = [], N = [], h = .5, f = (n, a, b, c, d) => { tri(P, N, a, b, c, n, n, n); tri(P, N, a, c, d, n, n, n); };
    f([0, 0, 1], [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]); f([0, 0, -1], [h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]);
    f([1, 0, 0], [h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]); f([-1, 0, 0], [-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]);
    f([0, 1, 0], [-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]); f([0, -1, 0], [-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]);
    return { p: P, n: N };
  }
  function disc(seg) { const P = [], N = []; for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2; tri(P, N, [0, 0, 0], [Math.cos(a1), 0, Math.sin(a1)], [Math.cos(a0), 0, Math.sin(a0)], [0, 1, 0], [0, 1, 0], [0, 1, 0]); } return { p: P, n: N }; }
  function prism() {
    const P = [], N = [], A = [-.5, 0, -.5], B = [-.5, 0, .5], Cc = [-.5, 1, 0], D = [.5, 0, -.5], E = [.5, 0, .5], Fp = [.5, 1, 0];
    const t = (a, b, c) => { let n = fn(a, b, c); const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 - 1 / 3, (a[2] + b[2] + c[2]) / 3]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(v => -v); tri(P, N, a, b, c, n, n, n); };
    t(A, B, Cc); t(D, Fp, E); t(B, E, Fp); t(B, Fp, Cc); t(A, Cc, Fp); t(A, Fp, D); t(A, D, E); t(A, E, B);
    return { p: P, n: N };
  }
  const PR = { sph: sphere(14, 10), sphL: sphere(8, 6), hemi: sphere(14, 6, true), cyl: cyl(14, 1, 1), cylT: cyl(14, .8, 1), cone: cyl(12, 0, 1), box: box(), disc: disc(28), prism: prism() };

  class Geo {
    constructor() { this.a = []; }
    add(pr, m, col) {
      const nm = nmat(m), p = pr.p, n = pr.n, a = this.a;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        a.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
        const nx = n[i], ny = n[i + 1], nz = n[i + 2]; let ox = nm[0] * nx + nm[3] * ny + nm[6] * nz, oy = nm[1] * nx + nm[4] * ny + nm[7] * nz, oz = nm[2] * nx + nm[5] * ny + nm[8] * nz; const l = Math.hypot(ox, oy, oz) || 1;
        a.push(ox / l, oy / l, oz / l, col[0], col[1], col[2]);
      }
      return this;
    }
    quad(a, b, c, d, ca, cb, cc, cd) { const n = fn(a, b, c); this.a.push(...a, ...n, ...ca, ...b, ...n, ...cb, ...c, ...n, ...cc, ...a, ...n, ...ca, ...c, ...n, ...cc, ...d, ...n, ...cd); }
  }

  /* ───── 셰이더 ───── */
  const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;uniform mat4 uM;uniform mat3 uNM;uniform mat4 uVP;uniform float uBend;uniform float uBZ;
varying vec3 vN;varying vec3 vC;varying vec3 vW;
void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;float dz=w.z-uBZ;w.y-=dz*dz*uBend;vN=normalize(uNM*aN);vC=aC;gl_Position=uVP*w;}`;
  const FS = `precision mediump float;varying vec3 vN;varying vec3 vC;varying vec3 vW;
uniform vec3 uTint;uniform vec3 uEmis;uniform vec3 uL;uniform vec3 uCam;uniform float uAlpha;
void main(){vec3 n=normalize(vN);vec3 base=vC*uTint;float d=dot(n,uL);float l=smoothstep(-0.1,0.55,d);
vec3 col=base*(mix(vec3(0.50,0.46,0.40),vec3(0.70,0.74,0.80),n.y*0.5+0.5)*0.72+vec3(0.55,0.5,0.42)*l*0.75)+uEmis;
float f=smoothstep(34.0,70.0,distance(vW,uCam));col=mix(col,vec3(0.72,0.88,0.98),f);gl_FragColor=vec4(col,uAlpha);}`;

  // 그림 카드: 카메라를 보도록 비스듬히 세우거나(uFlat=0), 땅에 눕혀요(uFlat=1).
  const VST = `attribute vec2 aQ;uniform mat4 uVP;uniform float uBend;uniform float uBZ;uniform vec3 uB;uniform vec2 uSz;uniform vec2 uTl;uniform float uFl;uniform float uFlat;varying vec2 vU;varying vec3 vW;
void main(){float lx=(aQ.x-0.5)*uSz.x;float ly=aQ.y*uSz.y;vec3 w=uFlat>0.5?uB+vec3(lx,0.03,-ly):uB+vec3(lx,ly*uTl.x,-ly*uTl.y);vW=w;float dz=w.z-uBZ;w.y-=dz*dz*uBend;vU=vec2(uFl>0.5?1.0-aQ.x:aQ.x,1.0-aQ.y);gl_Position=uVP*vec4(w,1.0);}`;
  const FST = `precision mediump float;varying vec2 vU;varying vec3 vW;uniform sampler2D uT;uniform vec3 uCam;uniform float uA;
void main(){vec4 c=texture2D(uT,vU);if(c.a<0.03)discard;float f=smoothstep(34.0,70.0,distance(vW,uCam));c.rgb=mix(c.rgb,vec3(0.72,0.88,0.98)*c.a,f);gl_FragColor=c*uA;}`;

  /* ───── 마을 배치 ───── */
  // 2D 지도와 같은 자리에 놓아요. 2D (x, y) → 3D (x - 600) / 12.5, 앞면 z = (y - 410) / 12.5 - 5
  const M2 = (x2, y2, d) => ({ x: (x2 - 600) / 12.5, z: (y2 - 410) / 12.5 - 5 - d / 2 });
  const PLACES = [
    { id: 'hall', name: '마을 관청', go: 'hall', ...M2(600, 238, 6), w: 9, d: 6, h: 4.4, wall: '#f4e4c1', roof: '#6b7d2f', kind: 'hall' },
    { id: 'clothes', name: '옷가게', go: 'shop', ...M2(290, 272, 5), w: 7, d: 5, h: 3.4, wall: '#fde0e8', roof: '#e0607e', kind: 'shop' },
    { id: 'furniture', name: '가구점', go: 'furniture', ...M2(910, 272, 5), w: 7, d: 5, h: 3.4, wall: '#f3dcc0', roof: '#a3683c', kind: 'house' },
    { id: 'store', name: '문구점·슈퍼', go: 'store', ...M2(165, 478, 5), w: 7, d: 5, h: 3.4, wall: '#fff3c8', roof: '#f08a32', kind: 'shop' },
    { id: 'bank', name: '꿈 은행', go: 'bank', ...M2(1035, 478, 5), w: 7, d: 5, h: 3.8, wall: '#e3eef7', roof: '#4f7fb0', kind: 'bank' },
    { id: 'post', name: '우체국', go: 'counsel', ...M2(365, 596, 4.5), w: 6, d: 4.5, h: 3.2, wall: '#fde7d2', roof: '#d8453b', kind: 'house' },
    { id: 'radio', name: '방송국', go: 'radio', ...M2(835, 596, 4.5), w: 6, d: 4.5, h: 3.4, wall: '#e8e2f6', roof: '#6a5fb5', kind: 'radio' },
    { id: 'board', name: '마을 게시판', go: 'board', ...M2(600, 410, .6), w: 4, d: .6, h: 2.4, kind: 'board' },
    { id: 'tree', name: '과일나무', go: 'play', tab: 'tree', ...M2(120, 700, 3), w: 3, d: 3, h: 6, kind: 'tree' },
    { id: 'pond', name: '낚시 연못', go: 'play', tab: 'fish', ...M2(1065, 740, 9), w: 12, d: 9, h: 0, kind: 'pond' },
    { id: 'lotto', name: '복권방', go: 'lotto', ...M2(108, 266, 5), w: 6, d: 5, h: 3.4, wall: '#fff3c8', roof: '#e8463d', kind: 'shop' },
    { id: 'stock', name: '증권거래소', go: 'stock', ...M2(1105, 266, 5), w: 7, d: 5, h: 3.8, wall: '#eef2f7', roof: '#2f4a7a', kind: 'bank' },
    // 보드카페·학교는 주택가 울타리(z=24) 바로 위라서, 앞에 설 자리가 있게 조금 위로 올려요
    { id: 'cafe', name: '보드카페', go: 'cafe', ...M2(842, 768, 4.5), z: 19.6, w: 6, d: 4.5, h: 3.4, wall: '#f3e3cc', roof: '#5fbfa8', kind: 'house' },
    { id: 'school', name: '가람슬기 학교', go: 'school', ...M2(358, 768, 4.5), z: 19.4, w: 6.2, d: 4.5, h: 3.6, wall: '#eef5e4', roof: '#c4553f', kind: 'bank' }
  ];
  const HOUSE_COLS = ['#e0607e', '#4f7fb0', '#6b7d2f', '#f08a32', '#3f8f9a', '#a3683c', '#6a5fb5', '#d8453b', '#5fa04a'];
  const COL_X = [-34, -26, -18, -10, 10, 18, 26, 34];
  const houseSpot = i => ({ x: COL_X[i % 8], z: 29 + Math.floor(i / 8) * 9 });
  let BOUND = { x0: -48, x1: 48, z0: -34, z1: 64 };

  /* 길: 광장에서 각 건물, 주택가로 */
  const PATHS = [...PLACES.filter(p => p.kind !== 'pond' && p.kind !== 'tree').map(p => [[0, 1], [p.x * .55, (p.z + p.d / 2) * .55 + 1], [p.x, p.z + p.d / 2 + 1]]),
    [[0, 1], [0, 64]], [[-38, 33.5], [38, 33.5]], [[-38, 42.5], [38, 42.5]], [[-38, 51.5], [38, 51.5]], [[-38, 60.5], [38, 60.5]],
    [[0, 1], [-20, 12], [-36, 19]], [[0, 1], [20, 12], [31, 20]]];
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l; t = clamp(t, 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const pathD = (x, z) => { let d = 1e9; PATHS.forEach(p => { for (let i = 1; i < p.length; i++) d = Math.min(d, segD(x, z, p[i - 1], p[i])); }); return d; };
  const pondP = PLACES.find(p => p.id === 'pond');
  const pondD = (x, z) => Math.hypot((x - pondP.x) / (pondP.w / 2), (z - pondP.z) / (pondP.d / 2));

  /* 나무 장식 위치 */
  const TREES = (() => { const r = rnd(7), out = []; const ok = (x, z) => pathD(x, z) > 3 && Math.hypot(x, z) > 10 && pondD(x, z) > 1.5 && !PLACES.some(p => Math.abs(x - p.x) < p.w * .75 + 3 && Math.abs(z - p.z) < p.d / 2 + 7) && !(z > 23 && z < 64 && x > -39 && x < 39);
    for (let i = 0; i < 400 && out.length < 46; i++) { const x = -46 + r() * 92, z = -32 + r() * 86; if (ok(x, z) && out.every(t => Math.hypot(t.x - x, t.z - z) > 4)) out.push({ x, z, s: .8 + r() * .5, k: r() < .3 ? 1 : 0 }); }
    for (let x = -50; x <= 50; x += 4.5) { out.push({ x, z: -37 + r() * 1.5, s: 1.1 + r() * .4, k: 1 }); out.push({ x: x + 2, z: 68 + r() * 2, s: 1.2, k: 0 }); }
    for (let z = -30; z <= 66; z += 5) { out.push({ x: -50 - r() * 2, z, s: 1.2, k: 0 }); out.push({ x: 50 + r() * 2, z, s: 1.2, k: 1 }); }
    return out; })();

  /* ───── 상태 ───── */
  let gl, cv, ov, o2, prog, L = {}, MS = {}, ready = false, host = null, running = false, raf = 0, opts = {};
  let progT, LT = {}, quadB, quadN, tilt = [Math.cos(.71), Math.sin(.71)];
  const hasArt = id => !!(window.G && G.hasArt && G.hasArt(id));
  let DPR = 1, VW = 1, VH = 1;
  const P = { x: 0, z: 6, a: Math.PI, moving: false, walkT: 0, fx: 1 };
  const cam = { x: 0, z: 6 };
  const keys = {}, joy = { x: 0, z: 0, id: null };
  let friends = {}, pet = { x: 1, z: 7, a: 0, walkT: 0 }, near = null, lastT = 0, time = 0;
  let VP = null, BZ = 0;
  const BEND = .0042;

  // 확인은 한 번만 해요. 매번 새로 만들면 브라우저가 쓰던 3D 화면을 꺼 버릴 수 있어요.
  let can = false;
  V3.why = '';
  V3.supported = () => {
    if (can || gl) return true;
    try {
      const c = document.createElement('canvas');
      c.addEventListener('webglcontextcreationerror', e => { V3.why = e.statusMessage || ''; });
      const g = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (g) { can = true; V3.why = ''; const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    } catch (e) { V3.why = String(e.message || e); }
    return can;
  };
  // 그래픽이 잠깐 끊기면 처음부터 다시 그려요
  function onLost(e) {
    e.preventDefault(); const el = host, o = opts, again = running;
    V3.unmount(); cv.remove(); ov.remove(); gl = null; builtFor = '';
    [TEX, PT, MS].forEach(m => { for (const k in m) delete m[k]; });
    if (el && again) setTimeout(() => { if (!host && el.isConnected && !V3.mount(el, o)) { can = false; V3.why = '3D 그래픽이 끊겼어요'; if (o.onFail) o.onFail(); } }, 400);
  }

  function initGL() {
    cv = document.createElement('canvas'); cv.className = 'v3canvas';
    cv.addEventListener('webglcontextcreationerror', e => { V3.why = e.statusMessage || ''; });
    ov = document.createElement('canvas'); ov.className = 'v3overlay';
    gl = cv.getContext('webgl', { antialias: true, alpha: false }) || cv.getContext('experimental-webgl');
    if (!gl) { can = false; return false; }
    cv.addEventListener('webglcontextlost', onLost);
    o2 = ov.getContext('2d');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    ['aP', 'aN', 'aC'].forEach(a => L[a] = gl.getAttribLocation(prog, a));
    ['uM', 'uNM', 'uVP', 'uBend', 'uBZ', 'uTint', 'uEmis', 'uL', 'uCam', 'uAlpha'].forEach(u => L[u] = gl.getUniformLocation(prog, u));
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const k in PR) MS[k] = mesh(new Geo().add(PR[k], I(), [1, 1, 1]));
    progT = gl.createProgram(); gl.attachShader(progT, sh(gl.VERTEX_SHADER, VST)); gl.attachShader(progT, sh(gl.FRAGMENT_SHADER, FST)); gl.linkProgram(progT);
    LT.aQ = gl.getAttribLocation(progT, 'aQ');
    ['uVP', 'uBend', 'uBZ', 'uB', 'uSz', 'uTl', 'uFl', 'uFlat', 'uT', 'uCam', 'uA'].forEach(u => LT[u] = gl.getUniformLocation(progT, u));
    quadB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.bufferData(gl.ARRAY_BUFFER, new F([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
    // 땅에 눕히는 그림은 둥근 땅을 따라가도록 잘게 나눠요.
    const qn = []; for (let i = 0; i < 24; i++) { const a = i / 24, b = (i + 1) / 24; qn.push(0, a, 1, a, 1, b, 0, a, 1, b, 0, b); }
    quadN = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadN); gl.bufferData(gl.ARRAY_BUFFER, new F(qn), gl.STATIC_DRAW);
    gl.useProgram(prog);
    return true;
  }
  /* ───── 그림(텍스처) ───── */
  const TEX = {}, PT = {}, DATA = {};
  function texFrom(img, size = 512) {
    const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(img, 0, 0, size, size);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function artTex(id) {
    let e = TEX[id]; if (e) return e;
    e = TEX[id] = { t: null, asp: 1 };
    const im = new Image(); im.onload = () => { e.asp = im.naturalHeight / im.naturalWidth; e.t = texFrom(im); }; im.src = G.IMG + '/art/' + id + '.png';
    return e;
  }
  const toData = url => DATA[url] || (DATA[url] = fetch(url).then(r => r.blob()).then(b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); })).catch(() => ''));
  // 2D 캐릭터 그림을 그대로 3D 카드로 써요 (단짝은 따로 걸어요).
  // 앞·옆·뒷모습과 걷는 모습(발을 바꿔 디딘 두 장)을 필요할 때 한 장씩 만들어요.
  let queue = Promise.resolve();
  function makeFrame(lk, dir, step, slot, size) {
    queue = queue.then(async () => {
      let svg = G.person(lk, { nobg: true, dir, step });
      const urls = [...new Set([...svg.matchAll(/href="([^"]+\.png(?:\?[^"]*)?)"/g)].map(m => m[1]))];
      for (const u of urls) { const dd = await toData(u); svg = svg.split(`href="${u}"`).join(`href="${dd}"`); }
      svg = svg.replace('<svg ', '<svg width="400" height="460" ');
      await new Promise(res => { const im = new Image(); im.onload = () => { slot.t = texFrom(im, size); res(); }; im.onerror = res; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    }).catch(() => {});
  }
  function lookTex(look, dir = 'front', step = 0, big = false) {
    if (!window.G || !G.person) return null;
    const lk = { ...(look || {}) }; delete lk.pet;
    const key = JSON.stringify(lk); const e = PT[key] || (PT[key] = {});
    const want = (d, st) => { const id = d + st; if (!e[id]) { e[id] = { t: null }; makeFrame(lk, d, st, e[id], big || !st ? 512 : 256); } return e[id]; };
    const f = want(dir, step);
    if (f.t) return f.t;
    const f0 = want(dir, 0); if (f0.t) return f0.t;
    return (e.front0 && e.front0.t) || want('front', 0).t || null;
  }
  const mesh = g => { const d = new F(g.a), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return { b, n: d.length / 9 }; };
  let curB = null;
  const W1 = [1, 1, 1], Z0 = [0, 0, 0];
  function draw(m, M, tint = W1, alpha = 1, emis = Z0) {
    if (curB !== m.b) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.enableVertexAttribArray(L.aP); gl.vertexAttribPointer(L.aP, 3, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(L.aN); gl.vertexAttribPointer(L.aN, 3, gl.FLOAT, false, 36, 12); gl.enableVertexAttribArray(L.aC); gl.vertexAttribPointer(L.aC, 3, gl.FLOAT, false, 36, 24); curB = m.b; }
    gl.uniformMatrix4fv(L.uM, false, M); gl.uniformMatrix3fv(L.uNM, false, nmat(M)); gl.uniform3fv(L.uTint, tint); gl.uniform1f(L.uAlpha, alpha); gl.uniform3fv(L.uEmis, emis);
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }

  /* ───── 정적 장면 ───── */
  const K = { grass: hex('#8fcf63'), grass2: hex('#78bd52'), sand: hex('#ead7a2'), sandE: hex('#d9c088'), wood: hex('#c98f52'), woodD: hex('#8b5e34'), leaf: hex('#4ea53f'), leaf2: hex('#62b950'), white: [1, 1, 1], glass: hex('#bfe8f8'), door: hex('#8a5a34'), stone: hex('#b9b3a6') };
  function groundCol(x, z) {
    const n = noise(x / 6, z / 6), n2 = noise(x / 1.7 + 9, z / 1.7);
    let c = mix(K.grass, K.grass2, n * .7 + n2 * .2);
    const pd = pondD(x, z);
    if (pd < 1.2) c = K.sand;
    const pl = Math.hypot(x, z + 1) / 8.5;
    if (pl < 1) c = pl > .93 ? K.sandE : mix(K.sand, hex('#e2cd94'), n2 * .5);
    else { const d = pathD(x, z); if (d < 1.5) c = mix(K.sand, hex('#e2cd94'), n2 * .5); else if (d < 1.8) c = K.sandE; }
    if (z < -38.5) c = mix(c, hex('#6fb6cf'), .0);
    return c;
  }
  function addHouseShape(g, x, z, w, d, h, wall, roof, o = {}) {
    const W = hex(wall), R = hex(roof);
    g.add(PR.box, C(T(x, .12, z), S(w + .6, .24, d + .6)), hex('#cfc0a0'));
    g.add(PR.box, C(T(x, h / 2 + .2, z), S(w, h, d)), W);
    if (o.flat) { g.add(PR.box, C(T(x, h + .35, z), S(w + .5, .3, d + .5)), R); }
    else { g.add(PR.prism, C(T(x, h + .2, z), RY(Math.PI / 2), S(d + 1.1, h * .55, w + .8)), R); g.add(PR.box, C(T(x, h + .22, z), S(w + .85, .12, d + 1.15)), mix(R, K.white, .3)); }
    g.add(PR.box, C(T(x, 1.05, z + d / 2 + .03), S(1.1, 1.75, .1)), K.door);
    g.add(PR.sph, C(T(x + .35, 1.05, z + d / 2 + .1), S(.08)), hex('#f2c14e'));
    [-1, 1].forEach(s => { const wx = x + s * (w / 2 - 1.1); if (w > 4.5) { g.add(PR.box, C(T(wx, 1.7, z + d / 2 + .03), S(1.0, .85, .08)), K.glass); g.add(PR.box, C(T(wx, 1.7, z + d / 2 + .07), S(1.06, .08, .05)), K.white); g.add(PR.box, C(T(wx, 1.7, z + d / 2 + .07), S(.08, .9, .05)), K.white); } });
  }
  function building(g, p) {
    const { x, z, w, d, h } = p;
    if (p.kind === 'board') {
      [-1, 1].forEach(s => g.add(PR.box, C(T(x + s * 1.6, 1.1, z), S(.2, 2.2, .2)), K.woodD));
      g.add(PR.box, C(T(x, 1.7, z), S(3.8, 1.5, .18)), K.wood);
      g.add(PR.prism, C(T(x, 2.45, z), RY(Math.PI / 2), S(.8, .45, 4.3)), hex('#6b7d2f'));
      [['#ffffff', -1.2, 1.9], ['#fde7a6', -.3, 1.6], ['#d9f0f5', .7, 1.95], ['#fde0e8', 1.35, 1.5], ['#ffffff', .2, 1.35]].forEach(([c, dx, dy], i) => g.add(PR.box, C(T(x + dx, dy, z + .11), RZ((i % 2 ? 1 : -1) * .08), S(.7, .55, .02)), hex(c)));
      return;
    }
    if (p.kind === 'tree') { bigTree(g, x, z, 1.7, true); return; }
    if (p.kind === 'pond') {
      const r = rnd(5);
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.add(PR.sphL, C(T(x + Math.cos(a) * (w / 2 + .6), .05, z + Math.sin(a) * (d / 2 + .5)), S(.45 + r() * .2, .3, .4)), mix(K.stone, K.white, r() * .2)); }
      [[-2.5, 1], [2, -1.2], [.5, 1.8]].forEach(([a, b]) => g.add(PR.cyl, C(T(x + a, .09, z + b), S(.6, .03, .5)), hex('#5cb85c')));
      for (let i = 0; i < 7; i++) g.add(PR.cyl, C(T(x + w / 2 - .2 + r() * .6, 0, z - d / 2 + r()), RZ(-.15 + r() * .3), S(.05, 1.4 + r(), .05)), hex('#5d8f2e'));
      return;
    }
    addHouseShape(g, x, z, w, d, h, p.wall, p.roof, { flat: p.kind === 'shop' });
    const R = hex(p.roof);
    if (p.kind === 'shop') for (let i = 0; i < 7; i++) g.add(PR.box, C(T(x - w / 2 + .5 + i * (w - 1) / 6, h - .2, z + d / 2 + .5), RX(.45), S(w / 7 * .98, .08, 1.2)), i % 2 ? K.white : R);
    if (p.kind === 'hall' || p.kind === 'bank') [-1, 1].forEach(s => g.add(PR.cyl, C(T(x + s * 1.2, .24, z + d / 2 + .7), S(.22, h - .2, .22)), K.white));
    if (p.kind === 'hall') { g.add(PR.box, C(T(x, h - .1, z + d / 2 + .7), S(3.4, .3, 1.6)), mix(R, K.white, .5)); g.add(PR.cyl, C(T(x, h + 2.3, z), S(.06, 1.4, .06)), K.woodD); g.add(PR.box, C(T(x + .45, h + 3.4, z), S(.8, .5, .04)), hex('#e8463d')); }
    if (p.kind === 'radio') { g.add(PR.cyl, C(T(x + 1.6, h + 1.4, z - .5), S(.08, 2.6, .08)), hex('#8d959d')); g.add(PR.sph, C(T(x + 1.6, h + 4.1, z - .5), S(.22)), hex('#e8463d')); }
    if (p.id === 'post') { g.add(PR.cyl, C(T(x + 2.4, 0, z + d / 2 + 1.2), S(.12, 1, .12)), K.woodD); g.add(PR.box, C(T(x + 2.4, 1.25, z + d / 2 + 1.2), S(.55, .7, .45)), hex('#d8333e')); }
    if (p.id === 'furniture') { g.add(PR.box, C(T(x - 2.6, .5, z + d / 2 + 1), S(.6, .1, .6)), K.wood); [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]].forEach(([a, b]) => g.add(PR.box, C(T(x - 2.6 + a, .25, z + d / 2 + 1 + b), S(.08, .5, .08)), K.woodD)); g.add(PR.box, C(T(x - 2.6, .85, z + d / 2 + .75), S(.6, .7, .08)), K.wood); }
    if (p.id === 'store') [[-2.4, '#f6c445'], [-1.9, '#e8463d'], [2.2, '#5fb85a']].forEach(([dx, c]) => { g.add(PR.box, C(T(x + dx, .45, z + d / 2 + .9), S(.42, .5, .42)), hex('#c98f52')); g.add(PR.sphL, C(T(x + dx, .85, z + d / 2 + .9), S(.2)), hex(c)); });
    // 간판 동그라미
    g.add(PR.cyl, C(T(x, h - (p.kind === 'shop' ? .9 : .6), z + d / 2 + .02), RX(Math.PI / 2), S(.55, .08, .55)), hex('#fffdf6'));
  }
  function bigTree(g, x, z, s, fruit) {
    g.add(PR.cylT, C(T(x, 0, z), S(.32 * s, 1.6 * s, .32 * s)), hex('#9c6b3f'));
    const a = K.leaf, b = K.leaf2;
    g.add(PR.sph, C(T(x, 2.3 * s, z), S(1.3 * s, 1.1 * s, 1.3 * s)), a); g.add(PR.sph, C(T(x - .7 * s, 1.95 * s, z + .2 * s), S(.85 * s)), a); g.add(PR.sph, C(T(x + .7 * s, 2 * s, z), S(.85 * s)), a);
    g.add(PR.sph, C(T(x, 2.6 * s, z + .25 * s), S(1.0 * s, .85 * s, 1.0 * s)), b);
    if (fruit) { const r = rnd(3); for (let i = 0; i < 12; i++) { const an = r() * Math.PI * 2, y = 1.7 + r() * 1.3; g.add(PR.sphL, C(T(x + Math.cos(an) * 1.2 * s, y * s, z + Math.sin(an) * 1.1 * s + .3), S(.16 * s)), hex('#e8463d')); } }
  }
  function smallTree(g, t) {
    if (t.k) { g.add(PR.cylT, C(T(t.x, 0, t.z), S(.25 * t.s, 1.1 * t.s, .25 * t.s)), hex('#8b5e34')); g.add(PR.cone, C(T(t.x, .9 * t.s, t.z), S(1.2 * t.s, 2.2 * t.s, 1.2 * t.s)), hex('#3f8f46')); g.add(PR.cone, C(T(t.x, 1.8 * t.s, t.z), S(.9 * t.s, 1.7 * t.s, .9 * t.s)), hex('#4ea553')); }
    else bigTree(g, t.x, t.z, t.s * .9, false);
  }
  function buildStatic(houseList) {
    const g = new Geo(), st = 1.5;
    for (let x = -66; x < 66; x += st) for (let z = -60; z < 84; z += st) {
      const c = [[x, z], [x + st, z], [x + st, z + st], [x, z + st]].map(([a, b]) => groundCol(a + st / 2 * 0, b));
      g.quad([x, 0, z + st], [x + st, 0, z + st], [x + st, 0, z], [x, 0, z], c[3], c[2], c[1], c[0]);
    }
    // 강 (가람)
    for (let x = -66; x < 66; x += 3) { const z0 = -44 + Math.sin(x / 7) * 1.2, z1 = -44 + Math.sin((x + 3) / 7) * 1.2; g.quad([x, .03, z0 + 4], [x + 3, .03, z1 + 4], [x + 3, .03, z1 - 6], [x, .03, z0 - 6], hex('#6fbfd6'), hex('#6fbfd6'), hex('#5fb0cc'), hex('#5fb0cc')); g.quad([x, .02, z0 + 5], [x + 3, .02, z1 + 5], [x + 3, .02, z1 + 4], [x, .02, z0 + 4], K.sandE, K.sandE, K.sandE, K.sandE); }
    g.add(PR.box, C(T(0, .35, -41), S(4, .25, 9)), K.wood); [-1, 1].forEach(s => g.add(PR.box, C(T(s * 1.9, .8, -41), S(.15, .7, 9)), K.woodD));
    PLACES.forEach(p => { if (!hasArt('b_' + p.id)) building(g, p); });
    // 광장 꽃밭, 분수 대신 화단
    [[-5.5, 3], [5.5, 3]].forEach(([x, z]) => { g.add(PR.cyl, C(T(x, 0, z), S(1.3, .35, 1.3)), K.stone); const fc = ['#ffffff', '#f7c6d6', '#fbe28a', '#ff8f8f']; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(PR.sphL, C(T(x + Math.cos(a) * .75, .45, z + Math.sin(a) * .75), S(.18)), hex(fc[i % 4])); } g.add(PR.sph, C(T(x, .55, z), S(.5, .35, .5)), K.leaf2); });
    // 주택가 울타리
    [[-37, 24, 37, 24]].forEach(([x0, z0, x1]) => { for (let x = x0; x <= x1; x += 1.6) { if (Math.abs(x) < 2.5) continue; g.add(PR.box, C(T(x, .45, z0), S(.14, .9, .14)), hex('#fffaf0')); } g.add(PR.box, C(T(-19.75, .65, z0), S(34.5, .1, .08)), hex('#fffaf0')); g.add(PR.box, C(T(19.75, .65, z0), S(34.5, .1, .08)), hex('#fffaf0')); });
    // 집 27채
    houseList.forEach((h, i) => { const s = houseSpot(i); if (!hasArt('b_house')) addHouseShape(g, s.x, s.z, 4.6, 3.6, 2.4, h.me ? '#fffbea' : '#fff8ee', HOUSE_COLS[i % HOUSE_COLS.length]); if (h.me) { g.add(PR.cyl, C(T(s.x - 1.9, 0, s.z + 2.9), S(.05, 2.4, .05)), K.woodD); g.add(PR.box, C(T(s.x - 1.5, 2.15, s.z + 2.9), S(.8, .5, .04)), hex('#f6c445')); } g.add(PR.cyl, C(T(s.x + 1.9, 0, s.z + 2.9), S(.06, .9, .06)), K.woodD); g.add(PR.box, C(T(s.x + 1.9, 1, s.z + 2.9), S(.35, .28, .45)), hex(HOUSE_COLS[(i + 3) % 9])); });
    TREES.forEach(t => smallTree(g, t));
    // 꽃
    const r = rnd(11), fc = ['#ffffff', '#ffd84d', '#ff9fc0', '#ff7a7a', '#b39ddb'].map(hex);
    for (let i = 0; i < 70; i++) { const x = -44 + r() * 88, z = -30 + r() * 82; if (pathD(x, z) < 2 || Math.hypot(x, z) < 9) continue; for (let k = 0; k < 4; k++) g.add(PR.sphL, C(T(x + (r() - .5), .14, z + (r() - .5)), S(.12, .08, .12)), fc[Math.floor(r() * 5)]); }
    return mesh(g);
  }

  /* ───── 캐릭터 ───── */
  const SKIN = ['#ffe3cf', '#f6caa6', '#d9a073', '#a06b47'].map(hex);
  const HC = { black: '#2e2925', brown: '#5e3e2b', chestnut: '#8a5a36', dye_pink: '#f08ab0', dye_blue: '#5f8fe0', dye_mint: '#4fc2a2', dye_gold: '#f0c24a' };
  const TOPC = { top_white: ['#fbf9f4', '#fbf9f4'], top_garam: ['#F8E27C', '#F8E27C'], top_stripe: ['#fbf9f4', '#34508f'], top_hood: ['#f4d572', '#f4d572'], top_soccer: ['#3f7fd2', '#3f7fd2'], top_chef: ['#fbfaf7', '#fbfaf7'], top_police: ['#9cc0ea', '#9cc0ea'], top_fire: ['#2c3652', '#2c3652'], top_hanbok: ['#bfe4ee', '#f6b7c8'], top_suit: ['#2f3a5c', '#2f3a5c'], top_dress: ['#f6bccb', '#f6bccb'] };
  const BOTC = { bot_jeans: ['#4f78b8', 'pants'], bot_training: ['#28345e', 'pants'], bot_overall: ['#6e97cc', 'pants'], bot_shorts: ['#cbb087', 'shorts'], bot_skirt: ['#f4a9ba', 'skirt'], bot_check: ['#e46a6a', 'skirt'], bot_fire: ['#28324e', 'pants'], bot_hanbok_m: ['#aeb0e2', 'pants'], bot_hanbok_f: ['#f4a3a3', 'skirt'] };
  const SHOEC = { shoe_sneaker: '#6f9ed8', shoe_boot: '#76b366', shoe_red: '#d93b44', shoe_gold: '#e9c24c' };
  const BLK = hex('#2b1d14'), PINK = hex('#ff9aa8');
  function drawPerson(lk, x, z, ang, walkT, moving, sc = 1) {
    lk = lk || {};
    const sk = SKIN[lk.skin | 0] || SKIN[0], hc = hex(HC[lk.hc] || HC.black);
    const [tc, sc2] = (TOPC[lk.top] || TOPC.top_white).map(hex);
    const [bc, bk] = BOTC[lk.bot] || BOTC.bot_jeans, bcol = hex(bc);
    const dress = lk.top === 'top_dress';
    const bob = moving ? Math.abs(Math.sin(walkT * 11)) * .06 : 0, sw = moving ? Math.sin(walkT * 11) * .55 : 0;
    const B = C(T(x, bob, z), RY(ang), S(sc));
    // 다리
    [-1, 1].forEach(s => {
      const Lg = C(B, T(s * .13, .46, 0), RX(s * sw));
      draw(MS.cyl, C(Lg, T(0, -.42, 0), S(.085, .42, .085)), (bk === 'pants' && !dress) ? bcol : sk);
      if (bk === 'shorts' && !dress) draw(MS.cyl, C(Lg, T(0, -.18, 0), S(.1, .18, .1)), bcol);
      draw(MS.sph, C(Lg, T(0, -.42, .05), S(.11, .07, .15)), hex(SHOEC[lk.shoe] || SHOEC.shoe_sneaker));
    });
    if (dress) draw(MS.cylT, C(B, T(0, .3, 0), S(.42, .42, .42)), tc);
    else if (bk === 'skirt') draw(MS.cylT, C(B, T(0, .36, 0), S(.36, .28, .36)), bcol);
    else draw(MS.cyl, C(B, T(0, .4, 0), S(.25, .14, .23)), bcol);
    // 몸통
    draw(MS.cylT, C(B, T(0, .48, 0), S(.27, .48, .24)), tc);
    if (lk.top === 'top_stripe') [.6, .74, .88].forEach(y => draw(MS.cyl, C(B, T(0, y, 0), S(.275, .05, .245)), hex('#2f4c8f')));
    if (lk.top === 'top_fire') draw(MS.cyl, C(B, T(0, .66, 0), S(.28, .07, .25)), hex('#f6dd4a'));
    if (lk.top === 'top_police') draw(MS.sph, C(B, T(.12, .82, .22), S(.06, .06, .02)), hex('#f6c445'));
    if (lk.top === 'top_suit') { draw(MS.box, C(B, T(0, .82, .2), S(.14, .2, .04)), W1); draw(MS.box, C(B, T(0, .78, .23), S(.05, .18, .02)), hex('#d8333e')); }
    if (lk.top === 'top_hanbok') draw(MS.sph, C(B, T(.06, .82, .23), S(.07, .05, .03)), hex('#d8333e'));
    if (lk.top === 'top_hood') draw(MS.hemi, C(B, T(0, .92, -.12), RX(-1.2), S(.2, .14, .16)), tc);
    if (lk.bot === 'bot_overall' && !dress) [-1, 1].forEach(s => draw(MS.box, C(B, T(s * .12, .75, .2), S(.06, .4, .03)), bcol));
    // 팔
    [-1, 1].forEach(s => {
      const A = C(B, T(s * .31, .9, 0), RX(-s * sw * .8), RZ(s * .12));
      draw(MS.cyl, C(A, T(0, -.38, 0), S(.075, .38, .075)), sc2);
      draw(MS.sph, C(A, T(0, -.42, 0), S(.085)), sk);
    });
    // 머리
    const H = C(B, T(0, 1.38, 0));
    draw(MS.sph, C(H, S(.43, .41, .41)), sk); [-1, 1].forEach(s => draw(MS.sph, C(H, T(s * .42, -.06, 0), S(.08, .1, .07)), sk));
    [-1, 1].forEach(s => { draw(MS.sph, C(H, T(s * .15, -.01, .38), S(.05, .075, .03)), BLK); draw(MS.sph, C(H, T(s * .15 + .02, .03, .405), S(.017)), W1); draw(MS.sph, C(H, T(s * .26, -.12, .32), S(.07, .045, .025)), PINK); });
    draw(MS.box, C(H, T(0, -.16, .39), S(.09, .022, .02)), hex('#8a4b33'));
    // 머리카락
    const hs = lk.hair || 'short';
    draw(MS.hemi, C(H, T(0, .02, -.02), RX(-.32), S(.46, .44, .46)), hc);
    if (hs !== 'spiky') draw(MS.sph, C(H, T(0, .24, .26), RX(.45), S(.34, .12, .15)), hc);
    if (hs === 'bob' || hs === 'hair_pig' || hs === 'hair_bun') draw(MS.sph, C(H, T(0, -.08, -.1), S(.47, .36, .38)), hc);
    if (hs === 'long') { draw(MS.box, C(H, T(0, -.36, -.18), S(.78, .8, .22)), hc); draw(MS.sph, C(H, T(0, -.05, -.1), S(.47, .38, .38)), hc); }
    if (hs === 'pony') draw(MS.sph, C(H, T(0, -.05, -.46), RX(.5), S(.14, .32, .14)), hc);
    if (hs === 'spiky') for (let i = 0; i < 6; i++) { const a = (i / 5 - .5) * 1.8; draw(MS.cone, C(H, T(Math.sin(a) * .25, .3, .08 - Math.abs(a) * .05), RZ(-a * .5), RX(.3), S(.1, .26, .1)), hc); }
    if (hs === 'hair_bun') draw(MS.sph, C(H, T(0, .46, -.08), S(.18)), hc);
    if (hs === 'hair_pig') [-1, 1].forEach(s => draw(MS.sph, C(H, T(s * .46, -.12, -.05), S(.14, .24, .14)), hc));
    if (hs === 'hair_curly') for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; draw(MS.sph, C(H, T(Math.cos(a) * .42, Math.sin(a) * .3 + .05, -.05), S(.15)), hc); }
    // 모자
    const hat = lk.hat;
    if (hat === 'hat_cap') { draw(MS.hemi, C(H, T(0, .14, -.02), S(.45, .38, .45)), hex('#5d93d8')); draw(MS.cyl, C(H, T(0, .16, .32), S(.3, .03, .25)), hex('#4f84cb')); }
    if (hat === 'hat_straw') { draw(MS.cyl, C(H, T(0, .2, 0), S(.75, .03, .75)), hex('#f1cf86')); draw(MS.hemi, C(H, T(0, .2, 0), S(.42, .36, .42)), hex('#f1cf86')); draw(MS.cyl, C(H, T(0, .22, 0), S(.43, .08, .43)), hex('#e0604a')); }
    if (hat === 'hat_beanie') { draw(MS.hemi, C(H, T(0, .1, 0), S(.46, .42, .46)), hex('#f1d26a')); draw(MS.cyl, C(H, T(0, .08, 0), S(.47, .12, .47)), hex('#e6c35a')); draw(MS.sph, C(H, T(0, .55, 0), S(.13)), hex('#f4dc8a')); }
    if (hat === 'hat_ribbon') { [-1, 1].forEach(s => draw(MS.sph, C(H, T(.25 + s * .12, .38, .05), S(.12, .09, .05)), hex('#e4484a'))); }
    if (hat === 'hat_cat') [-1, 1].forEach(s => draw(MS.cone, C(H, T(s * .26, .3, 0), RZ(-s * .35), S(.13, .26, .09)), hex('#3a3a3a')));
    if (hat === 'hat_chef') { draw(MS.cyl, C(H, T(0, .2, 0), S(.36, .35, .36)), W1); draw(MS.sph, C(H, T(0, .62, 0), S(.42, .2, .42)), W1); }
    if (hat === 'hat_police') { draw(MS.cyl, C(H, T(0, .18, 0), S(.44, .22, .44)), hex('#2f4a8c')); draw(MS.cyl, C(H, T(0, .4, -.04), S(.5, .08, .52)), hex('#2f4a8c')); draw(MS.cyl, C(H, T(0, .18, .3), S(.3, .03, .2)), hex('#111111')); draw(MS.sph, C(H, T(0, .32, .43), S(.06, .06, .02)), hex('#f6c445')); }
    if (hat === 'hat_fire') { draw(MS.hemi, C(H, T(0, .12, 0), S(.5, .46, .5)), hex('#e04a42')); draw(MS.cyl, C(H, T(0, .1, 0), S(.62, .03, .66)), hex('#d03f39')); draw(MS.box, C(H, T(0, .38, .44), S(.16, .16, .03)), hex('#f6c445')); }
    if (hat === 'hat_grad') { draw(MS.cyl, C(H, T(0, .18, 0), S(.38, .2, .38)), hex('#2a2a33')); draw(MS.box, C(H, T(0, .4, 0), RY(.78), S(.9, .05, .9)), hex('#2a2a33')); draw(MS.cyl, C(H, T(.4, .1, .1), S(.02, .3, .02)), hex('#f6c445')); }
    if (hat === 'hat_crown') { draw(MS.cyl, C(H, T(0, .3, 0), S(.3, .12, .3)), hex('#f6c445')); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; draw(MS.cone, C(H, T(Math.cos(a) * .26, .42, Math.sin(a) * .26), S(.07, .16, .07)), hex('#f6c445')); } draw(MS.sph, C(H, T(0, .34, .3), S(.05)), hex('#e8463d')); }
    // 얼굴 꾸미기
    const fc = lk.face;
    if (fc === 'face_round' || fc === 'face_heart') [-1, 1].forEach(s => draw(MS.cyl, C(H, T(s * .15, -.01, .39), RX(Math.PI / 2), S(.11, .02, .11)), hex(fc === 'face_heart' ? '#f5609a' : '#3a2c22'), fc === 'face_heart' ? 1 : .9));
    if (fc === 'face_sun') { [-1, 1].forEach(s => draw(MS.box, C(H, T(s * .15, 0, .41), S(.2, .13, .03)), hex('#23232b'))); draw(MS.box, C(H, T(0, .02, .41), S(.12, .02, .02)), hex('#23232b')); }
    if (fc === 'face_star') [-1, 1].forEach(s => draw(MS.sph, C(H, T(s * .27, -.1, .34), S(.05)), hex('#f6c445'), 1, [.3, .25, 0]));
    // 손에 든 것
    const hd = lk.hand, RH = C(B, T(.36, .48, .05));
    if (hd === 'hand_balloon') { draw(MS.cyl, C(RH, S(.008, 1.6, .008)), hex('#555555')); draw(MS.sph, C(RH, T(0, 1.9, 0), S(.3, .36, .3)), hex('#e8463d')); }
    if (hd === 'hand_flag') { draw(MS.cyl, C(RH, T(0, -.1, 0), S(.025, 1.5, .025)), K.woodD); draw(MS.box, C(RH, T(.3, 1.2, 0), S(.6, .4, .02)), hex('#86a83f')); }
    if (hd === 'hand_wand') { draw(MS.cyl, C(RH, S(.025, .6, .025)), K.woodD); draw(MS.sph, C(RH, T(0, .68, 0), S(.12)), hex('#f6c445'), 1, [.4, .3, 0]); }
    if (hd === 'hand_ice') { draw(MS.cone, C(RH, T(0, .3, 0), RX(Math.PI), S(.09, .25, .09)), hex('#e3a65a')); draw(MS.sph, C(RH, T(0, .36, 0), S(.11)), hex('#f5a3c4')); }
    if (hd === 'hand_ball') draw(MS.sph, C(B, T(.45, .3, .15), S(.18)), W1);
    if (hd === 'hand_book') draw(MS.box, C(RH, T(0, .1, .05), S(.06, .3, .24)), hex('#4f9fe0'));
    if (hd === 'hand_pencil') draw(MS.cyl, C(RH, RX(.4), S(.03, .45, .03)), hex('#f6c445'));
  }
  function drawPet(id, x, z, ang, walkT, moving) {
    const hop = moving ? Math.abs(Math.sin(walkT * 13)) * .1 : 0, B = C(T(x, hop, z), RY(ang));
    if (id === 'pet_chick') { draw(MS.sph, C(B, T(0, .22, 0), S(.22, .2, .24)), hex('#f8d43a')); draw(MS.sph, C(B, T(0, .48, .08), S(.16)), hex('#f8d43a')); draw(MS.cone, C(B, T(0, .48, .22), RX(Math.PI / 2), S(.05, .1, .04)), hex('#f08a3a')); [-1, 1].forEach(s => draw(MS.sph, C(B, T(s * .07, .53, .2), S(.025)), BLK)); }
    if (id === 'pet_puppy' || id === 'pet_cat') {
      const c = hex(id === 'pet_cat' ? '#9aa3ad' : '#e7c08a');
      draw(MS.sph, C(B, T(0, .28, -.05), S(.22, .2, .32)), c); draw(MS.sph, C(B, T(0, .52, .25), S(.2)), c);
      [-1, 1].forEach(s => { if (id === 'pet_cat') draw(MS.cone, C(B, T(s * .1, .66, .24), S(.06, .14, .05)), c); else draw(MS.sph, C(B, T(s * .17, .5, .22), S(.06, .14, .06)), hex('#a9733f')); draw(MS.sph, C(B, T(s * .07, .55, .43), S(.03)), BLK); });
      [-1, 1].forEach(s => [-1, 1].forEach(t => draw(MS.cyl, C(B, T(s * .12, 0, t * .15), S(.05, .15, .05)), c)));
    }
    if (id === 'pet_snail') { draw(MS.sph, C(B, T(0, .12, .1), S(.16, .12, .36)), hex('#fbe5b8')); draw(MS.sph, C(B, T(0, .32, -.08), S(.24)), hex('#b8874f')); draw(MS.cone, C(B, T(0, .38, -.22), RX(-1.1), S(.17, .4, .17)), hex('#a8a35a')); [-1, 1].forEach(s => { draw(MS.cyl, C(B, T(s * .06, .2, .34), RZ(-s * .2), S(.015, .18, .015)), hex('#fbe5b8')); draw(MS.sph, C(B, T(s * .1, .4, .34), S(.04)), hex('#fbe5b8')); }); }
  }

  /* ───── 충돌 ───── */
  let SOLIDS = [];
  function buildSolids(n) {
    SOLIDS = [];
    PLACES.forEach(p => { if (p.kind === 'pond') return; if (p.kind === 'tree') SOLIDS.push({ c: 1, x: p.x, z: p.z, r: .9 }); else if (p.kind === 'board') SOLIDS.push({ x: p.x, z: p.z, w: 4, d: .8 }); else SOLIDS.push({ x: p.x, z: p.z, w: p.w + .6, d: p.d + .6 }); });
    for (let i = 0; i < n; i++) { const s = houseSpot(i); SOLIDS.push({ x: s.x, z: s.z, w: 5.2, d: 4.2 }); }
    TREES.forEach(t => SOLIDS.push({ c: 1, x: t.x, z: t.z, r: .55 * t.s }));
    [[-5.5, 3], [5.5, 3]].forEach(([x, z]) => SOLIDS.push({ c: 1, x, z, r: 1.4 }));
  }
  function blocked(x, z, r = .35) {
    if (x < BOUND.x0 || x > BOUND.x1 || z < BOUND.z0 || z > BOUND.z1) return true;
    if (pondD(x, z) < 1.05) return true;
    for (const s of SOLIDS) { if (s.c) { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return true; } else if (Math.abs(x - s.x) < s.w / 2 + r && Math.abs(z - s.z) < s.d / 2 + r) return true; }
    if (Math.abs(z - 24) < .3 + r && Math.abs(x) > 2.5 && Math.abs(x) < 37) return true;
    return false;
  }

  /* ───── 들어갈 곳 ───── */
  let TARGETS = [];
  function buildTargets(list) {
    TARGETS = PLACES.map(p => ({ p, x: p.x + (p.kind === 'tree' ? 1.8 : 0), z: p.kind === 'pond' ? p.z - p.d / 2 - 1 : p.z + p.d / 2 + (p.kind === 'board' ? 1 : 1.3), r: p.kind === 'pond' ? 3.2 : 2.4, label: p.kind === 'pond' ? '낚시하기' : p.kind === 'tree' ? '나무 흔들러 가기' : p.kind === 'board' ? '게시판 보기' : `${p.name} 들어가기` }));
    // 보드카페·학교는 앞이 울타리와 가까워서, 뒤쪽(광장 쪽)에서도 들어갈 수 있게 해요
    PLACES.filter(p => p.id === 'school' || p.id === 'cafe').forEach(p => TARGETS.push({ p, x: p.x, z: p.z - p.d / 2 - 1.2, r: 2.6, label: `${p.name} 들어가기` }));
    list.forEach((h, i) => { const s = houseSpot(i); TARGETS.push({ house: h, x: s.x, z: s.z + 3.2, r: 2.6, label: h.me ? '우리 집 들어가기' : `${h.name}네 집 놀러 가기` }); });
  }

  /* ───── 그리기 ───── */
  function resize() {
    if (!host) return;
    const r = host.getBoundingClientRect();
    DPR = Math.min(2.5, Math.max(1.75, window.devicePixelRatio || 1)); VW = Math.max(1, r.width); VH = Math.max(1, r.height);
    [cv, ov].forEach(c => { c.width = Math.round(VW * DPR); c.height = Math.round(VH * DPR); c.style.width = VW + 'px'; c.style.height = VH + 'px'; });
  }
  function proj(x, y, z) { const dz = z - BZ; y -= dz * dz * BEND; const m = VP; const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15]; if (W <= 0) return null; return { x: (X / W * .5 + .5) * VW, y: (1 - (Y / W * .5 + .5)) * VH }; }
  // 건물·집·사람 그림 카드의 크기와 자리
  function placeCard(p) {
    const e = artTex('b_' + p.id);
    if (p.kind === 'pond') { const w = p.w * 1.3, dep = w * e.asp / tilt[1]; return { e, x: p.x, zf: p.z + dep / 2, w, h: dep, flat: 1 }; }
    if (p.kind === 'tree') { const w = 6.6; return { e, x: p.x, zf: p.z + 1.4, w, h: w * e.asp }; }
    if (p.kind === 'board') { const w = 5.6; return { e, x: p.x, zf: p.z + .45, w, h: w * e.asp }; }
    const w = p.w * 1.32; return { e, x: p.x, zf: p.z + p.d / 2, w, h: w * e.asp };
  }
  const PH = 2.7 * 490 / 460, PW = PH * 400 / 460;   // 캐릭터 그림 위쪽 여유(모자)만큼 카드도 키워요
  let LAST = { places: {}, house: null };
  function drawCard(c) {
    gl.bindTexture(gl.TEXTURE_2D, c.e.t);
    gl.uniform3f(LT.uB, c.x, c.y || 0, c.zf); gl.uniform2f(LT.uSz, c.w, c.h);
    gl.uniform1f(LT.uFl, c.flip ? 1 : 0); gl.uniform1f(LT.uFlat, c.flat ? 1 : 0); gl.uniform1f(LT.uA, 1);
    gl.drawArrays(gl.TRIANGLES, 0, c.flat ? 144 : 6);
  }
  function render() {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(.72, .88, .98, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); curB = null;
    gl.useProgram(prog);
    const asp = VW / VH, k = asp < 1.2 ? 1 + (1.2 - asp) * 0.9 : 1;
    const eye = [cam.x, 13.5 * k, cam.z + 14.5 * k], tgt = [cam.x, 1, cam.z];
    const pitch = Math.atan2(eye[1] - tgt[1], eye[2] - tgt[2]); tilt = [Math.cos(pitch), Math.sin(pitch)];
    VP = mul(persp(36 * Math.PI / 180, VW / VH, .5, 140), look(eye, tgt)); BZ = tgt[2];
    gl.uniformMatrix4fv(L.uVP, false, VP); gl.uniform1f(L.uBend, BEND); gl.uniform1f(L.uBZ, BZ); gl.uniform3fv(L.uCam, eye);
    const Lv = [.35, 1, .55], l = Math.hypot(...Lv); gl.uniform3fv(L.uL, Lv.map(v => v / l));
    gl.disable(gl.BLEND); gl.depthMask(true);
    draw(MS.world, I());
    const sh = [], cards = [], flats = [];
    LAST = { places: {}, house: null };
    PLACES.forEach(p => { if (!hasArt('b_' + p.id)) return; const c = placeCard(p); LAST.places[p.id] = c; if (c.e.t) (c.flat ? flats : cards).push(c); });
    if (hasArt('b_house')) { const e0 = artTex('b_house'); LAST.house = { w: 6.4, h: 6.4 * e0.asp }; (opts.houses || []).forEach((h, i) => { const s = houseSpot(i); if (Math.abs(s.z - P.z) > 40) return; let e = artTex(G.roofArt(h.roof)); if (!e.t) e = e0; if (e.t) cards.push({ e, x: s.x, zf: s.z + 2, w: 6.4, h: 6.4 * e.asp }); }); }
    const person = (lk, o) => {
      const paper = G.hasLayers && G.hasLayers() && !(G.hasSide && G.hasSide());
      let st = !paper && o.moving ? [1, 0, 2, 0][Math.floor(o.walkT * 7) % 4] : 0;
      if (o.dir === 'side' && st === 2) st = 1;   // 옆모습은 걷는 그림 한 장과 선 그림을 번갈아
      const t = lookTex(lk, paper ? 'front' : o.dir || 'front', st, o === P);
      if (!t) { drawPerson(lk, o.x, o.z, o.a, o.walkT, o.moving); o.card = false; return; }
      const bob = o.moving ? Math.abs(Math.sin(o.walkT * 11)) * (paper ? .14 : .05) : 0;
      if (paper) {
        // 종이 인형처럼: 왼쪽·오른쪽으로 방향을 바꾸면 카드가 빙글 뒤집혀요
        const now = performance.now(), dt = Math.min(.1, ((now - (o.tT || now)) / 1000)); o.tT = now;
        const goal = (o.fx || 1) < 0 ? -1 : 1; if (o.turn == null) o.turn = goal;
        o.turn += Math.sign(goal - o.turn) * Math.min(Math.abs(goal - o.turn), dt * 6);
        const k = Math.max(.06, Math.abs(Math.sin(o.turn * Math.PI / 2)));
        const sway = o.moving ? Math.sin(o.walkT * 11) * .035 : 0;
        cards.push({ e: { t }, x: o.x + sway, zf: o.z, w: PW * k, h: PH * (1 - (o.moving ? Math.abs(Math.sin(o.walkT * 11)) * .025 : 0)), y: -.16 + bob, flip: o.turn < 0 });
      } else cards.push({ e: { t }, x: o.x, zf: o.z, w: PW, h: PH, y: -.16 + bob, flip: o.dir === 'side' && o.fx < 0 });
      o.card = true;
    };
    // 친구들
    Object.values(friends).forEach(f => { person(f.look, f); sh.push([f.x, f.z, .5]); });
    person(opts.look, P); sh.push([P.x, P.z, .5]);
    if (opts.look && opts.look.pet) {
      if (hasArt(opts.look.pet)) { const e = artTex(opts.look.pet); if (e.t) { const ph = 1.05, hop = pet.moving ? Math.abs(Math.sin(pet.walkT * 13)) * .1 : 0; cards.push({ e, x: pet.x, zf: pet.z, w: ph / e.asp, h: ph, y: -.05 + hop, flip: pet.fx < 0 }); } }
      else drawPet(opts.look.pet, pet.x, pet.z, pet.a, pet.walkT, pet.moving);
      sh.push([pet.x, pet.z, .3]);
    }
    // 물 (연못 그림이 없을 때만)
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (!hasArt('b_pond')) {
      draw(MS.disc, C(T(pondP.x, .06, pondP.z), S(pondP.w / 2, 1, pondP.d / 2)), hex('#4fb8dc'), .85, [.05, .1, .14]);
      for (let i = 0; i < 3; i++) { const ph = (time * .35 + i / 3) % 1; draw(MS.disc, C(T(pondP.x + (i - 1) * 2, .08, pondP.z + (i % 2 ? -1 : 1)), S(.3 + ph * 1.4, 1, .15 + ph * .6)), W1, .3 * (1 - ph), [.4, .4, .4]); }
    }
    sh.forEach(([x, z, r]) => draw(MS.disc, C(T(x, .05, z), S(r, 1, r * .7)), Z0, .18));
    gl.depthMask(true);
    // 그림 카드: 땅에 눕힌 것 먼저, 서 있는 것은 먼 것부터
    gl.useProgram(progT);
    gl.uniformMatrix4fv(LT.uVP, false, VP); gl.uniform1f(LT.uBend, BEND); gl.uniform1f(LT.uBZ, BZ); gl.uniform3fv(LT.uCam, eye);
    gl.uniform2f(LT.uTl, tilt[0], tilt[1]); gl.uniform1i(LT.uT, 0); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.enableVertexAttribArray(LT.aQ); gl.vertexAttribPointer(LT.aQ, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadN); gl.vertexAttribPointer(LT.aQ, 2, gl.FLOAT, false, 0, 0);
    flats.forEach(drawCard);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.vertexAttribPointer(LT.aQ, 2, gl.FLOAT, false, 0, 0);
    cards.sort((a, b) => a.zf - b.zf).forEach(drawCard);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.BLEND);
    gl.useProgram(prog); curB = null;
    overlay();
  }
  const cardTop = c => c.flat ? proj(c.x, .4, c.zf - c.h * .62) : proj(c.x, (c.y || 0) + c.h * tilt[0] + .25, c.zf - c.h * tilt[1]);
  function tag(c, x, y, text, bg, fg, size = 14) {
    c.font = `${size}px Jua, sans-serif`; const w = c.measureText(text).width + 16, h = size + 10;
    c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h, w, h, h / 2) : c.rect(x - w / 2, y - h, w, h); c.fill();
    c.fillStyle = fg; c.textAlign = 'center'; c.fillText(text, x, y - 6);
  }
  function overlay() {
    const c = o2; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, VW, VH);
    PLACES.forEach(p => { const pc = LAST.places[p.id]; const q = pc ? cardTop(pc) : proj(p.x, (p.h || 1) + (p.kind === 'pond' ? 1.4 : p.kind === 'board' ? .6 : 2.6), p.z); if (q) tag(c, q.x, q.y, p.name, 'rgba(255,253,246,.95)', '#3a2c22', 15); });
    (opts.houses || []).forEach((h, i) => { const s = houseSpot(i); if (Math.abs(s.z - P.z) > 30) return; const q = LAST.house ? cardTop({ x: s.x, zf: s.z + 2, h: LAST.house.h }) : proj(s.x, 4.4, s.z); if (q) tag(c, q.x, q.y, h.me ? `${h.name} (우리 집)` : h.name, h.me ? '#f6c445' : 'rgba(255,253,246,.9)', '#3a2c22', 13); });
    const top = o => o.card ? proj(o.x, PH * tilt[0] - .25, o.z - PH * tilt[1]) : proj(o.x, 2.25, o.z);
    Object.values(friends).forEach(f => { const q = top(f); if (q) tag(c, q.x, q.y, f.name, 'rgba(58,44,34,.82)', '#fffdf6', 13); });
    const q = top(P); if (q) tag(c, q.x, q.y, '나', '#f6c445', '#3a2c22', 13);
  }

  /* ───── 움직이기 ───── */
  function update(dt) {
    time += dt;
    let mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + joy.x;
    let mz = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + joy.z;
    const m = Math.hypot(mx, mz);
    P.moving = false;
    if (m > .15) {
      mx /= Math.max(1, m); mz /= Math.max(1, m);
      const sp = 7.5 * Math.min(1, m), nx = P.x + mx * sp * dt, nz = P.z + mz * sp * dt;
      if (!blocked(nx, P.z)) P.x = nx; if (!blocked(P.x, nz)) P.z = nz;
      P.moving = true; P.walkT += dt; if (mx < -.2) P.fx = -1; else if (mx > .2) P.fx = 1;
      P.dir = Math.abs(mz) > Math.abs(mx) * 1.1 ? (mz < 0 ? 'back' : 'front') : 'side';
      const ta = Math.atan2(mx, mz); let da = ta - P.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; P.a += da * Math.min(1, dt * 14);
    }
    cam.x = lerp(cam.x, P.x, Math.min(1, dt * 5)); cam.z = lerp(cam.z, P.z, Math.min(1, dt * 5));
    // 단짝
    const bx = P.x - Math.sin(P.a) * 1.1 + Math.cos(P.a) * .7, bz = P.z - Math.cos(P.a) * 1.1 - Math.sin(P.a) * .7, pd = Math.hypot(bx - pet.x, bz - pet.z);
    pet.moving = pd > .3; if (pet.moving) { pet.fx = bx < pet.x - .02 ? -1 : bx > pet.x + .02 ? 1 : pet.fx; pet.x = lerp(pet.x, bx, Math.min(1, dt * 4)); pet.z = lerp(pet.z, bz, Math.min(1, dt * 4)); pet.a = Math.atan2(bx - pet.x, bz - pet.z); pet.walkT += dt; }
    // 친구들 부드럽게
    Object.values(friends).forEach(f => { const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz); f.moving = d > .15; if (d > 12) { f.x = f.tx; f.z = f.tz; } else if (f.moving) { const s = Math.min(d, 6 * dt); f.x += dx / d * s; f.z += dz / d * s; f.a = Math.atan2(dx, dz); f.walkT += dt; if (dx < -.1) f.fx = -1; else if (dx > .1) f.fx = 1; f.dir = Math.abs(dz) > Math.abs(dx) * 1.1 ? (dz < 0 ? 'back' : 'front') : 'side'; } });
    // 가까운 곳
    let best = null, bd = 1e9; TARGETS.forEach(t => { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < t.r && d < bd) { bd = d; best = t; } });
    if (best !== near) { near = best; opts.onNear && opts.onNear(best ? best.label : null); }
    if (opts.onMove && (P.moving || pet.moving)) opts.onMove(P.x, P.z, P.a);
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now;
    update(dt); render();
    raf = requestAnimationFrame(loop);
  }

  /* ───── 조작 ───── */
  function act() { if (near && opts.onEnter) { const t = near; keys.ArrowUp = keys.ArrowDown = keys.ArrowLeft = keys.ArrowRight = keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; opts.onEnter(t.house ? { house: t.house } : { place: t.p }); } }
  V3.act = act;
  const onKey = e => {
    if (!running) return;
    const tg = e.target; if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return;
    const k = e.code, move = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k);
    if (e.type === 'keydown') {
      if (move) { keys[k] = true; e.preventDefault(); }
      if ((k === 'Space' || k === 'Enter' || k === 'KeyE') && !e.repeat) { if (tg && tg.tagName === 'BUTTON') return; e.preventDefault(); act(); }
    } else if (move) keys[k] = false;
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('resize', () => { if (running) resize(); });

  function bindJoy(zone, base, knob) {
    zone.onpointerdown = e => { joy.id = e.pointerId; joy.bx = e.clientX; joy.by = e.clientY; const r = zone.getBoundingClientRect(); base.style.display = 'block'; base.style.left = (e.clientX - r.left - 60) + 'px'; base.style.top = (e.clientY - r.top - 60) + 'px'; zone.setPointerCapture(e.pointerId); e.preventDefault(); };
    zone.onpointermove = e => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.bx, dy = e.clientY - joy.by; const d = Math.hypot(dx, dy), m = 46; if (d > m) { dx = dx / d * m; dy = dy / d * m; } joy.x = dx / m; joy.z = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
    const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.z = 0; base.style.display = 'none'; knob.style.transform = ''; };
    zone.onpointerup = end; zone.onpointercancel = end;
  }

  /* ───── 밖에서 부르는 것 ───── */
  let builtFor = '';
  V3.mount = (el, o) => {
    if (!gl && !initGL()) return false;
    opts = o;
    const key = JSON.stringify(o.houses.map(h => h.id + (h.me ? '*' : '')));
    if (key !== builtFor) { BOUND.z1 = Math.max(40, houseSpot(Math.max(0, o.houses.length - 1)).z + 6); MS.world = buildStatic(o.houses); buildSolids(o.houses.length); buildTargets(o.houses); builtFor = key; }
    if (o.pos && !V3._placed) { P.x = o.pos.x; P.z = o.pos.z; P.a = o.pos.ang || Math.PI; if (blocked(P.x, P.z)) { P.x = 0; P.z = 6; } cam.x = P.x; cam.z = P.z; pet.x = P.x + 1; pet.z = P.z + 1; V3._placed = true; }
    host = el; el.prepend(ov); el.prepend(cv);
    bindJoy(el.querySelector('.v3joy'), el.querySelector('.v3base'), el.querySelector('.v3knob'));
    resize(); near = null; o.onNear && o.onNear(null);
    if (!running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(loop); }
    return true;
  };
  V3.unmount = () => { running = false; cancelAnimationFrame(raf); host = null; for (const k in keys) keys[k] = false; joy.x = joy.z = 0; };
  V3.setLook = l => { opts.look = l; };
  V3.pos = () => ({ x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, ang: Math.round(P.a * 100) / 100 });
  V3.setFriends = list => {
    const next = {};
    list.forEach(f => { const o = friends[f.id]; next[f.id] = o ? Object.assign(o, { tx: f.x, tz: f.z, look: f.look, name: f.name }) : { x: f.x, z: f.z, tx: f.x, tz: f.z, a: f.a || 0, walkT: 0, moving: false, look: f.look, name: f.name }; });
    friends = next;
  };
  V3.running = () => running;
})();
