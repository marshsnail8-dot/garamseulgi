/* 가람슬기 마을 공용 코드: 서버 연결, 캐릭터 그리기, 아이콘 */
(function () {
  const G = (window.G = {});

  /* ───── 작은 도구 ───── */
  G.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  G.today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  G.month = (d = G.today()) => d.slice(0, 7);
  G.addMonth = (m, k) => { let [y, mo] = m.split('-').map(Number); mo += k; while (mo > 12) { mo -= 12; y++; } while (mo < 1) { mo += 12; y--; } return `${y}-${pad(mo)}`; };
  G.dateLabel = d => { const [y, m, dd] = d.split('-').map(Number); const w = '일월화수목금토'[new Date(y, m - 1, dd).getDay()]; return `${m}월 ${dd}일 ${w}요일`; };
  G.monthLabel = m => `${Number(m.slice(5, 7))}월`;
  G.store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ───── 서버 ───── */
  G.apiReady = () => !!window.GARAM_API_URL && /^https?:\/\//.test(window.GARAM_API_URL) && !/여기에/.test(window.GARAM_API_URL);
  G.call = async (a, p = {}) => {
    if (!G.apiReady()) throw new Error('config.js에 서버 주소(웹 앱 URL)를 먼저 넣어 주세요.');
    let r;
    try { r = await fetch(window.GARAM_API_URL, { method: 'POST', body: JSON.stringify({ a, ...p }) }); }
    catch (e) { throw new Error('서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('서버 대답을 읽지 못했어요. 웹 앱 배포 설정(모든 사용자)을 확인해 주세요.'); }
    if (!j.ok) throw new Error(j.err || '문제가 생겼어요.');
    return j;
  };

  /* ───── 알림 ───── */
  G.toast = (msg, bad) => {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(G._tt); G._tt = setTimeout(() => (t.className = ''), 2600);
  };
  G.modal = html => {
    let m = document.getElementById('modal');
    if (!m) { m = document.createElement('div'); m.id = 'modal'; document.body.appendChild(m); }
    m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    m.className = 'open';
    m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) G.closeModal(); };
    setTimeout(() => m.querySelector('input,textarea,select,button')?.focus(), 30);
  };
  G.closeModal = () => { const m = document.getElementById('modal'); if (m) { m.className = ''; m.innerHTML = ''; } };
  G.confirm = (title, body, yes = '네') => new Promise(res => {
    G.modal(`<h3>${title}</h3><p>${body}</p><div class="row end"><button class="ghost" data-close>아니요</button><button id="cfYes">${yes}</button></div>`);
    document.getElementById('cfYes').onclick = () => { G.closeModal(); res(true); };
    const m = document.getElementById('modal'); const old = m.onclick;
    m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) { G.closeModal(); res(false); } };
  });

  /* ───── 직업 아이콘 ───── */
  const IC = {
    school: '<path d="M3 21h18"/><path d="M5 21V10l7-4 7 4v11"/><path d="M10 21v-5h4v5"/><path d="M12 6V2l4 1.5L12 5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 3h5L16 13h5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
    chart: '<path d="M4 19h16"/><path d="M5 15l4-4 3 3 6-6"/><path d="M14 8h4v4"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.2 1.1 6L12 16.7 6.5 19.6l1.1-6L3.2 9.4l6.1-.8z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.4-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2 0 2.8 5 1.5 5 4 0 1.2-1 2-2.5 2-1.2 0-2.2-.6-2.6-1.6M12 6.5v1.5M12 16v1.5"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    flame: '<path d="M12 21c-3.9 0-6-2.6-6-6 0-4 4-6 4-10 3 2 5 4.2 5 7.2.9-.8 1.4-1.8 1.5-3 1.5 1.6 2.5 3.6 2.5 5.8 0 3.4-3 6-7 6z"/>',
    mail: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5M8 7h8"/>',
    weather: '<circle cx="9" cy="9" r="3.5"/><path d="M9 2.5v1.6M2.5 9h1.6M4.4 4.4l1.1 1.1M13.6 4.4l-1.1 1.1"/><path d="M8.5 20h8.5a3.5 3.5 0 0 0 .2-7 5 5 0 0 0-9.4 1.6A2.8 2.8 0 0 0 8.5 20z"/>',
    wrench: '<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5L15 12l-2.5-.5L12 9z"/>',
    board: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20l4-4 4 4M7 9h6"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    pencil: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>',
    math: '<path d="M5 7h6M8 4v6M14 7h6M5.5 15.5l5 5M10.5 15.5l-5 5M14 16h6M14 20h6"/>',
    talk: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    bowl: '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/>',
    dumbbell: '<path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/>',
    frame: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 16l5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="8.5" r="1.5"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
    scissors: '<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8.2 8.5L20 18M8.2 15.5L20 6"/>',
    box: '<path d="M3 8l9-4 9 4v8l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v8"/>',
    bucket: '<path d="M5 9h14l-2 11H7z"/><path d="M5 9a7 5 0 0 1 14 0"/>',
    broom: '<path d="M15 3l-4 9"/><path d="M6.5 12h9l2 9H4.5z"/><path d="M9 15.5V21M13 15.5V21"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  G.ICON_KEYS = Object.keys(IC);
  G.icPath = k => IC[k] || IC.person;
  G.icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.person}</svg>`;

  /* ───── 캐릭터 (Gemini 기준 그림을 보고 다시 그린 점토 인형 모습) ───── */
  const O = '#3a2c22';
  G.SKIN = ['#ffe3cf', '#f6caa6', '#d9a073', '#a06b47'];
  const HC = { black: '#2e2925', brown: '#5e3e2b', chestnut: '#8a5a36', dye_pink: '#f08ab0', dye_blue: '#5f8fe0', dye_mint: '#4fc2a2', dye_gold: '#f0c24a' };
  G.HC = HC;
  G.CATS = [
    ['top', '상의'], ['bot', '하의'], ['shoe', '신발'], ['hat', '모자'], ['face', '얼굴'],
    ['hand', '손에 들기'], ['pet', '단짝'], ['bg', '배경'], ['hair', '머리 모양'], ['hc', '머리 색']
  ];
  G.OPTIONAL = ['hat', 'face', 'hand', 'pet'];
  G.DEFAULT_LOOK = { skin: 0, hair: 'short', hc: 'black', top: 'top_white', bot: 'bot_jeans', shoe: 'shoe_sneaker', bg: 'bg_stream' };

  const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (c, t, k) => { const a = hx(c), b = hx(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lt = (c, k) => mix(c, '#ffffff', k), dk = (c, k) => mix(c, '#000000', k);
  // 점토 느낌 명암: 색마다 둥근 그라디언트를 하나씩 만들어 씁니다.
  let PG = null, PGN = 0;
  const F = c => {
    if (!PG) return c;
    let id = PG.m.get(c);
    if (!id) { id = PG.id + 'g' + PG.m.size; PG.m.set(c, id); PG.d += `<radialGradient id="${id}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${lt(c, .3)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk(c, .18)}"/></radialGradient>`; }
    return `url(#${id})`;
  };
  const star = (x, y, r, c, st = 'none') => { let p = ''; for (let i = 0; i < 10; i++) { const a = Math.PI * (i / 5 - .5), rr = i % 2 ? r * .48 : r; p += `${i ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`; } return `<path d="${p}Z" fill="${c}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>`; };
  G.star = star;
  const clover = (x, y, s = 1, c = '#5d8f2e') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-7" r="7"/><circle cx="-7" cy="2" r="7"/><circle cx="7" cy="2" r="7"/><path d="M0 3 Q2 12 6 16" stroke="${c}" stroke-width="3" fill="none"/></g>`;
  const hi = (d, o = .22) => `<path d="${d}" fill="#ffffff" opacity="${o}"/>`;

  /* 몸 */
  let SWG = 0;
  const ARM = s => `translate(${200 + s * 57} 258) rotate(${s * -34 + SWG})`;
  const HAND_R = [300, 321], HAND_L = [100, 321];
  const armSkin = k => [-1, 1].map(s => `<g transform="${ARM(s)}"><rect x="-11" y="-6" width="22" height="78" rx="11" fill="${F(k.sk)}"/><ellipse cx="0" cy="76" rx="13" ry="14" fill="${F(k.sk)}"/></g>`).join('');
  const sleeves = (c, len, ex = '') => [-1, 1].map(s => `<g transform="${ARM(s)}"><path d="M-16 2 C-16 -14 16 -14 16 2 V${len - 22} Q16 ${len - 12} 6 ${len - 12} H-6 Q-16 ${len - 12} -16 ${len - 22}Z" fill="${F(c)}"/>${ex}</g>`).join('');
  const LEMON = '#F8E27C';
  const TORSO = 'M152 242 C166 240 176 240 181 241 Q200 260 219 241 C224 240 234 240 248 242 C262 244 270 254 268 272 L260 346 Q200 352 140 346 L132 272 C130 254 138 244 152 242Z';
  const shirt = (c, len, body = '', sc = c, sex = '') => `${sleeves(sc, len, sex)}<path d="${TORSO}" fill="${F(c)}"/>${body}`;
  const neck = (c = '#000000', o = .08) => `<path d="M180 242 Q200 262 220 242" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="5" stroke-linecap="round"/>`;
  const TOP = {
    top_white: k => shirt('#fbf9f4', 32, neck()),
    top_garam: k => shirt(LEMON, 32, neck() + `<image href="${G.IMG}/snail.png" x="166" y="262" width="68" height="68" preserveAspectRatio="xMidYMid meet"/>`),
    top_stripe: k => shirt('#fbf9f4', 32, `<g fill="#34508f">${[262, 286, 310, 334].map(y => `<rect x="138" y="${y}" width="124" height="10" rx="3"/>`).join('')}</g>` + neck(), '#fbf9f4', [2, 18].map(y => `<rect x="-15" y="${y}" width="30" height="7" fill="#34508f"/>`).join('')),
    top_hood: k => `<path d="M150 250 Q200 224 250 250 Q240 236 200 232 Q160 236 150 250Z" fill="${F('#e9c25e')}"/>` + shirt('#f4d572', 70, `<path d="M172 248 Q200 270 228 248" fill="#e2bd58"/><path d="M190 256 v26 M210 256 v26" stroke="#fffdf4" stroke-width="3.5" stroke-linecap="round"/><path d="M168 304 H232 L226 334 H174Z" fill="#e8c560"/><rect x="138" y="334" width="124" height="14" rx="6" fill="#e2bd58"/>`, '#f4d572', '<rect x="-15" y="50" width="30" height="10" rx="5" fill="#e2bd58"/>'),
    top_soccer: k => shirt('#3f7fd2', 32, `<g fill="#f6f8fc"><rect x="168" y="244" width="18" height="104"/><rect x="214" y="244" width="18" height="104"/></g><path d="M180 243 L200 266 L220 243" fill="#ffffff" stroke="#2d63b0" stroke-width="4" stroke-linejoin="round"/>`, '#3f7fd2', '<rect x="-15" y="12" width="30" height="7" fill="#ffffff"/>'),
    top_chef: k => shirt('#fbfaf7', 52, `<path d="M184 242 Q200 252 216 242 L214 252 Q200 260 186 252Z" fill="#ecebe6"/><path d="M200 256 V346" stroke="#e7e5df" stroke-width="3"/><g fill="#d8d4cc">${[272, 296, 320].map(y => `<circle cx="184" cy="${y}" r="4.5"/><circle cx="216" cy="${y}" r="4.5"/>`).join('')}</g>`, '#fbfaf7', '<rect x="-16" y="30" width="32" height="12" rx="6" fill="#ecebe6"/>'),
    top_police: k => shirt('#9cc0ea', 32, `<path d="M182 242 L200 262 L218 242 L212 238 L200 252 L188 238Z" fill="#86acd9"/><path d="M200 262 V332" stroke="#7ea3d1" stroke-width="3"/><g fill="#8bb0dc"><rect x="156" y="276" width="30" height="24" rx="4"/><rect x="214" y="276" width="30" height="24" rx="4"/></g><circle cx="230" cy="266" r="7" fill="#c9ced6"/><rect x="138" y="330" width="124" height="14" rx="5" fill="#2e3340"/><rect x="192" y="331" width="16" height="12" rx="2" fill="#c9ced6"/>`, '#9cc0ea', '<rect x="-15" y="-10" width="30" height="8" rx="3" fill="#2e3f66"/>'),
    top_fire: k => shirt('#2c3652', 68, `<g fill="#f3e06a"><rect x="138" y="290" width="124" height="9"/><rect x="138" y="326" width="124" height="9"/></g><g fill="#c9cfd8"><rect x="138" y="299" width="124" height="4"/><rect x="138" y="335" width="124" height="4"/></g><path d="M200 248 V346" stroke="#1f273d" stroke-width="3"/><path d="M184 242 Q200 252 216 242" fill="none" stroke="#1f273d" stroke-width="6"/>`, '#2c3652', '<rect x="-15" y="22" width="30" height="8" fill="#f3e06a"/><rect x="-15" y="40" width="30" height="8" fill="#f3e06a"/>'),
    top_hanbok: k => shirt('#bfe4ee', 68, `<path d="M176 242 L208 296 L224 242" fill="none" stroke="#f6b7c8" stroke-width="10" stroke-linejoin="round"/><path d="M178 242 L206 290" stroke="#ffffff" stroke-width="4"/><path d="M206 290 q-22 6 -26 44 M206 290 q14 12 12 46" fill="none" stroke="#f3e7c4" stroke-width="9" stroke-linecap="round"/><circle cx="206" cy="290" r="7" fill="#f3e7c4"/>`, '#f7f2df', ['#f6b7c8', '#f7e7a6', '#bfe4ee', '#f6b7c8', '#c8c7ea'].map((c, i) => `<rect x="-15" y="${i * 11 - 8}" width="30" height="11" fill="${c}"/>`).join('')),
    top_suit: k => shirt('#2f3a5c', 68, `<path d="M180 242 L200 300 L220 242Z" fill="#fbfaf7"/><path d="M195 250 H205 L208 290 L200 300 L192 290Z" fill="#d8434a"/><path d="M180 242 L196 300 L170 270Z M220 242 L204 300 L230 270Z" fill="#263050"/><circle cx="200" cy="318" r="4" fill="#1d2540"/><circle cx="200" cy="334" r="4" fill="#1d2540"/>`, '#2f3a5c', '<rect x="-12" y="52" width="24" height="6" rx="3" fill="#fbfaf7"/>'),
    top_dress: k => `<path d="M146 300 H254 L282 382 Q200 396 118 382Z" fill="${F('#f6bccb')}"/><path d="M128 366 Q200 380 272 366 L280 382 Q200 396 120 382Z" fill="#f2a9bc"/>` + shirt('#f6bccb', 24, `<path d="M178 242 Q190 262 200 250 Q210 262 222 242 Q200 236 178 242Z" fill="#ffffff"/><circle cx="200" cy="270" r="3.5" fill="#ffffff"/><circle cx="200" cy="288" r="3.5" fill="#ffffff"/>`, '#f6bccb', '<rect x="-15" y="8" width="30" height="5" rx="2" fill="#ffffff"/>')
  };
  const TOPB = {
    top_white: () => shirt('#fbf9f4', 32),
    top_garam: () => shirt(LEMON, 32),
    top_stripe: () => shirt('#fbf9f4', 32, `<g fill="#34508f">${[262, 286, 310, 334].map(y => `<rect x="138" y="${y}" width="124" height="10" rx="3"/>`).join('')}</g>`, '#fbf9f4', [2, 18].map(y => `<rect x="-15" y="${y}" width="30" height="7" fill="#34508f"/>`).join('')),
    top_hood: () => shirt('#f4d572', 70, `<path d="M158 242 Q200 232 242 242 Q238 284 200 292 Q162 284 158 242Z" fill="${F('#e9c25e')}"/><rect x="138" y="334" width="124" height="14" rx="6" fill="#e2bd58"/>`, '#f4d572', '<rect x="-15" y="50" width="30" height="10" rx="5" fill="#e2bd58"/>'),
    top_soccer: () => shirt('#3f7fd2', 32, '<g fill="#f6f8fc"><rect x="168" y="244" width="18" height="104"/><rect x="214" y="244" width="18" height="104"/></g>', '#3f7fd2', '<rect x="-15" y="12" width="30" height="7" fill="#ffffff"/>'),
    top_chef: () => shirt('#fbfaf7', 52, '', '#fbfaf7', '<rect x="-16" y="30" width="32" height="12" rx="6" fill="#ecebe6"/>'),
    top_police: () => shirt('#9cc0ea', 32, '<rect x="138" y="330" width="124" height="14" rx="5" fill="#2e3340"/>', '#9cc0ea', '<rect x="-15" y="-10" width="30" height="8" rx="3" fill="#2e3f66"/>'),
    top_fire: () => shirt('#2c3652', 68, '<g fill="#f3e06a"><rect x="138" y="290" width="124" height="9"/><rect x="138" y="326" width="124" height="9"/></g>', '#2c3652', '<rect x="-15" y="22" width="30" height="8" fill="#f3e06a"/><rect x="-15" y="40" width="30" height="8" fill="#f3e06a"/>'),
    top_hanbok: () => shirt('#bfe4ee', 68, '', '#f7f2df', ['#f6b7c8', '#f7e7a6', '#bfe4ee', '#f6b7c8', '#c8c7ea'].map((c, i) => `<rect x="-15" y="${i * 11 - 8}" width="30" height="11" fill="${c}"/>`).join('')),
    top_suit: () => shirt('#2f3a5c', 68, '<path d="M200 300 V346" stroke="#263050" stroke-width="3"/>', '#2f3a5c', '<rect x="-12" y="52" width="24" height="6" rx="3" fill="#fbfaf7"/>'),
    top_dress: () => `<path d="M146 300 H254 L282 382 Q200 396 118 382Z" fill="${F('#f6bccb')}"/><path d="M128 366 Q200 380 272 366 L280 382 Q200 396 120 382Z" fill="#f2a9bc"/>` + shirt('#f6bccb', 24, '<path d="M186 300 Q200 292 214 300 L210 310 Q200 304 190 310Z" fill="#f2a9bc"/>', '#f6bccb', '<rect x="-15" y="8" width="30" height="5" rx="2" fill="#ffffff"/>')
  };
  const FULL = { top_dress: 376 };
  const legs = (k, y) => `<rect x="158" y="${y}" width="34" height="${414 - y}" rx="12" fill="${F(k.sk)}"/><rect x="208" y="${y}" width="34" height="${414 - y}" rx="12" fill="${F(k.sk)}"/>`;
  const pants = (c, cuff = lt(c, .2)) => `<rect x="146" y="322" width="108" height="36" rx="14" fill="${F(c)}"/><rect x="149" y="334" width="48" height="70" rx="10" fill="${F(c)}"/><rect x="203" y="334" width="48" height="70" rx="10" fill="${F(c)}"/>` + (cuff ? `<rect x="146" y="386" width="54" height="20" rx="8" fill="${F(cuff)}"/><rect x="200" y="386" width="54" height="20" rx="8" fill="${F(cuff)}"/>` : '');
  const BOT = {
    bot_jeans: k => pants('#4f78b8') + '<path d="M162 344 q10 6 20 0 M218 344 q10 6 20 0" stroke="#3e64a0" stroke-width="3" fill="none"/>',
    bot_shorts: k => legs(k, 360) + `<rect x="146" y="322" width="108" height="36" rx="14" fill="${F('#cbb087')}"/><rect x="148" y="334" width="50" height="40" rx="8" fill="${F('#cbb087')}"/><rect x="202" y="334" width="50" height="40" rx="8" fill="${F('#cbb087')}"/>`,
    bot_skirt: k => legs(k, 366) + `<path d="M150 322 H250 L274 380 Q200 392 126 380Z" fill="${F('#f4a9ba')}"/><g stroke="#e690a4" stroke-width="3">${[160, 180, 200, 220, 240].map(x => `<path d="M${x} 336 L${x + (x - 200) * .25} 384"/>`).join('')}</g>`,
    bot_training: k => pants('#28345e', '#28345e') + '<g stroke="#f4f4f6" stroke-width="5"><path d="M153 338 V404 M247 338 V404"/></g>',
    bot_check: k => legs(k, 366) + `<path d="M150 322 H250 L274 380 Q200 392 126 380Z" fill="${F('#e46a6a')}"/><g stroke="#f7d3d0" stroke-width="3" opacity=".9"><path d="M140 340 H260 M134 358 H266 M130 374 H270"/>${[164, 188, 212, 236].map(x => `<path d="M${x} 324 L${x + (x - 200) * .3} 388"/>`).join('')}</g>`,
    bot_overall: k => pants('#6e97cc'),
    bot_fire: k => pants('#28324e', '#28324e') + '<g fill="#1d2438"><rect x="152" y="358" width="40" height="22" rx="6"/><rect x="208" y="358" width="40" height="22" rx="6"/><rect x="141" y="336" width="12" height="22" rx="3"/><rect x="247" y="336" width="12" height="22" rx="3"/></g><g><rect x="149" y="384" width="48" height="6" fill="#f3d649"/><rect x="149" y="390" width="48" height="4" fill="#c9cfd8"/><rect x="149" y="394" width="48" height="5" fill="#f3d649"/><rect x="203" y="384" width="48" height="6" fill="#f3d649"/><rect x="203" y="390" width="48" height="4" fill="#c9cfd8"/><rect x="203" y="394" width="48" height="5" fill="#f3d649"/></g>',
    bot_hanbok_m: k => `<rect x="144" y="322" width="112" height="36" rx="14" fill="${F('#aeb0e2')}"/><path d="M146 334 H200 L198 394 Q172 402 150 394 Q138 360 146 334Z M200 334 H254 Q262 360 250 394 Q228 402 202 394Z" fill="${F('#aeb0e2')}"/><rect x="152" y="390" width="44" height="12" rx="6" fill="${F('#9a9dd4')}"/><rect x="204" y="390" width="44" height="12" rx="6" fill="${F('#9a9dd4')}"/><path d="M152 396 l-12 -6 v12Z M248 396 l12 -6 v12Z" fill="#9a9dd4"/>`,
    bot_hanbok_f: k => `<path d="M148 318 H252 L290 410 Q200 426 110 410Z" fill="${F('#f4a3a3')}"/><path d="M148 318 H252 L254 334 H146Z" fill="#ee9494"/><g stroke="#e98e8e" stroke-width="3" fill="none" opacity=".7"><path d="M172 336 L156 410 M200 336 V418 M228 336 L244 410"/></g><path d="M220 324 q-22 -12 -24 4 q2 14 24 4 q22 10 24 -4 q-2 -16 -24 -4Z" fill="${F('#f28f8f')}"/><path d="M216 330 L208 392 L218 392 L224 332Z" fill="#f28f8f"/>`
  };
  const SKIRT_OVER = { bot_hanbok_f: 1 };
  const OVERALL = `<g><rect x="160" y="250" width="12" height="70" rx="5" fill="#6e97cc"/><rect x="228" y="250" width="12" height="70" rx="5" fill="#6e97cc"/><rect x="164" y="290" width="72" height="56" rx="10" fill="${'#6e97cc'}"/><rect x="186" y="302" width="28" height="20" rx="5" fill="#5f88bd"/><circle cx="166" cy="292" r="5" fill="#d9dde3"/><circle cx="234" cy="292" r="5" fill="#d9dde3"/></g>`;
  const OVERALL_B = '<g fill="#6e97cc"><path d="M164 250 L232 322 L222 330 L156 258Z"/><path d="M236 250 L168 322 L178 330 L244 258Z"/></g>';
  const shoe = (x, c, sole = '#ffffff', ex = '') => `<path d="M${x - 26} 424 Q${x - 27} 402 ${x} 402 Q${x + 27} 402 ${x + 26} 424Z" fill="${F(c)}"/><rect x="${x - 28}" y="420" width="56" height="16" rx="8" fill="${F(sole)}"/>${ex}`;
  const SHOE = {
    shoe_sneaker: () => [173, 227].map(x => shoe(x, '#6f9ed8', '#ffffff', `<path d="M${x - 10} 410 h20 M${x - 9} 416 h18" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>`)).join(''),
    shoe_boot: () => [173, 227].map(x => `<rect x="${x - 24}" y="378" width="48" height="46" rx="10" fill="${F('#76b366')}"/><rect x="${x - 25}" y="378" width="50" height="10" rx="5" fill="#68a35a"/>` + shoe(x, '#76b366', '#5c8f4f')).join(''),
    shoe_red: () => [173, 227].map(x => `<rect x="${x - 15}" y="392" width="30" height="16" rx="5" fill="#ffffff"/>` + shoe(x, '#d93b44', '#b52f37', `<path d="M${x - 14} 408 h28" stroke="#b52f37" stroke-width="4"/>`)).join(''),
    shoe_gold: () => [173, 227].map(x => shoe(x, '#e9c24c', '#f6f1df', `<path d="M${x - 10} 410 h20" stroke="#fff4c8" stroke-width="3" stroke-linecap="round"/>`)).join('')
  };

  /* 머리 모양: 뒤(몸보다 먼저)와 앞(얼굴 위) */
  const CAP = 'M104 208 C94 118 130 58 200 56 C270 58 306 118 296 208';
  const HAIRS = {
    short: { f: (c, hat) => `<path d="${CAP} C292 186 286 170 278 160 L270 180 C262 158 252 146 240 140 L232 162 C222 144 212 136 198 134 L186 160 C178 144 168 140 156 142 L150 168 C140 158 130 160 124 166 C114 178 108 192 104 208Z" fill="${F(c)}"/>` + (hat ? '' : `<path d="M196 62 C190 42 206 30 218 36 C206 40 204 50 210 60Z M214 62 C214 48 228 42 238 48 C228 50 224 56 226 64Z" fill="${F(c)}"/>`) + hi('M136 96 C160 74 198 68 224 74 C196 80 166 88 140 108Z') },
    bob: { b: c => `<path d="M98 150 C96 88 140 56 200 56 C260 56 304 88 302 150 L304 250 C304 264 290 268 278 262 L274 200 H126 L122 262 C110 268 96 264 96 250Z" fill="${F(c)}"/>`, f: c => `<path d="${CAP} L296 152 C270 158 236 160 200 158 C164 160 130 158 104 152Z" fill="${F(c)}"/><path d="M100 150 L100 252 C110 262 126 260 132 254 L130 172Z M300 150 L300 252 C290 262 274 260 268 254 L270 172Z" fill="${F(c)}"/><path d="M112 156 C140 162 170 164 200 164 C230 164 260 162 288 156 L290 150 H110Z" fill="${dk(c, .12)}" opacity=".5"/>` + hi('M136 92 C164 72 204 68 232 74 C200 80 168 90 142 110Z') },
    long: { b: c => `<path d="M96 150 C94 86 140 54 200 54 C260 54 306 86 304 150 L314 318 C312 334 296 340 280 332 L274 232 H126 L120 332 C104 340 88 334 86 318Z" fill="${F(c)}"/>`, f: c => `<path d="${CAP} C290 178 280 160 262 148 C246 140 226 140 206 142 L198 120 L188 142 C168 142 150 148 136 160 C120 172 108 188 104 208Z" fill="${F(c)}"/><path d="M98 160 C96 220 104 280 112 316 C124 322 136 318 140 310 C130 270 128 220 134 176Z M302 160 C304 220 296 280 288 316 C276 322 264 318 260 310 C270 270 272 220 266 176Z" fill="${F(c)}"/>` + hi('M136 92 C164 72 204 68 232 74 C200 80 168 90 142 110Z') },
    pony: { b: c => `<path d="M262 92 C330 60 352 126 340 176 C334 204 318 226 300 236 C312 198 306 150 272 126Z" fill="${F(c)}"/><circle cx="276" cy="100" r="11" fill="#f4a9ba"/>`, f: c => `<path d="${CAP} C290 182 282 166 270 156 L262 172 C252 154 236 144 216 142 L208 158 C196 146 182 140 166 142 L156 164 C146 156 134 158 124 168 C114 180 108 192 104 208Z" fill="${F(c)}"/>` + hi('M136 96 C160 74 198 68 224 74 C196 80 166 88 140 108Z') },
    spiky: { f: c => `<path d="M104 210 C96 160 104 120 118 100 L94 92 L132 78 L118 52 L160 64 L170 34 L198 58 L222 30 L236 60 L272 46 L268 78 L304 84 L286 104 C300 130 300 170 296 210 C290 186 284 172 276 162 L270 182 C262 160 250 148 238 142 L232 164 C222 146 210 138 198 136 L186 160 C178 146 168 142 156 144 L150 170 C140 160 130 162 124 168 C114 180 108 194 104 210Z" fill="${F(c)}"/>` + hi('M140 98 L170 70 L200 92 L228 66 L224 90 C200 96 166 100 146 112Z') },
    hair_bun: { b: c => `<circle cx="200" cy="50" r="30" fill="${F(c)}"/><path d="M182 74 Q200 64 218 74" stroke="${dk(c, .2)}" stroke-width="5" fill="none"/>`, f: c => `<path d="${CAP} C292 180 284 162 270 152 C250 140 226 138 204 140 L196 124 L186 142 C164 142 146 148 132 160 C118 172 108 188 104 208Z" fill="${F(c)}"/><path d="M106 186 C104 214 108 238 116 250 C122 236 124 214 122 196Z M294 186 C296 214 292 238 284 250 C278 236 276 214 278 196Z" fill="${F(c)}"/>` + hi('M136 94 C164 74 204 70 232 76 C200 82 168 92 142 110Z') },
    hair_pig: { b: c => `<ellipse cx="100" cy="252" rx="24" ry="36" fill="${F(c)}"/><ellipse cx="300" cy="252" rx="24" ry="36" fill="${F(c)}"/><path d="M86 268 L80 294 L96 282 L104 296 L110 276Z M314 268 L320 294 L304 282 L296 296 L290 276Z" fill="${F(c)}"/><circle cx="110" cy="218" r="9" fill="#f4a9ba"/><circle cx="290" cy="218" r="9" fill="#f4a9ba"/>`, f: c => `<path d="${CAP} C292 180 284 162 270 152 C250 140 226 138 204 140 L196 124 L186 142 C164 142 146 148 132 160 C118 172 108 188 104 208Z" fill="${F(c)}"/><path d="M104 180 C102 200 104 214 110 222 L118 212 C114 200 114 190 116 180Z M296 180 C298 200 296 214 290 222 L282 212 C286 200 286 190 284 180Z" fill="${F(c)}"/>` + hi('M136 94 C164 74 204 70 232 76 C200 82 168 92 142 110Z') },
    hair_curly: { b: c => `<ellipse cx="200" cy="168" rx="112" ry="112" fill="${F(c)}"/>` + Array.from({ length: 16 }, (_, i) => { const a = Math.PI * (.62 + i * 1.76 / 15), x = 200 + 110 * Math.cos(a), y = 168 + 108 * Math.sin(a); return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${24 + (i % 3) * 3}" fill="${F(c)}"/>`; }).join(''), f: c => `<path d="${CAP} C290 180 282 164 270 156 L130 156 C118 168 108 188 104 208Z" fill="${F(c)}"/>` + [[124, 156], [146, 146], [170, 140], [194, 138], [218, 138], [242, 142], [264, 148], [284, 160]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${18 + (i % 2) * 3}" fill="${F(c)}"/>`).join('') + [[150, 96], [190, 84], [232, 90], [170, 116], [214, 112], [254, 118], [128, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="${F(c)}"/>`).join('') }
  };

  /* 모자, 얼굴 장식 */
  const HAT = {
    hat_ribbon: () => `<path d="M108 156 C110 96 150 66 200 64 C250 66 290 96 292 156" fill="none" stroke="#e4484a" stroke-width="13" stroke-linecap="round"/><path d="M150 84 C124 60 106 72 112 94 C118 110 140 100 150 90Z M150 84 C170 56 192 64 186 88 C180 104 160 98 150 90Z" fill="${F('#e9504f')}"/><circle cx="150" cy="88" r="9" fill="#cf3b3e"/>`,
    hat_cap: () => `<path d="M104 128 C102 62 146 40 200 40 C254 40 298 62 296 128Z" fill="${F('#5d93d8')}"/><path d="M200 40 V128 M150 50 Q132 80 130 126 M250 50 Q268 80 270 126" stroke="#4f82c6" stroke-width="3" fill="none"/><circle cx="200" cy="40" r="7" fill="#4f82c6"/><path d="M112 124 Q200 104 288 124 Q300 148 200 150 Q100 148 112 124Z" fill="${F('#4f84cb')}"/>`,
    hat_straw: () => `<ellipse cx="200" cy="114" rx="142" ry="32" fill="${F('#e6c988')}"/><path d="M138 116 C136 60 164 42 200 42 C236 42 264 60 262 116Z" fill="${F('#e9cf92')}"/><path d="M138 92 Q200 104 262 92 L262 112 Q200 124 138 112Z" fill="#7aa7d8"/><path d="M250 100 C270 86 284 94 278 108 C272 118 258 110 252 106Z M250 100 C258 118 248 128 238 118 C232 110 242 104 250 104Z" fill="#7aa7d8"/>`,
    hat_beanie: () => `<path d="M104 136 C100 60 146 36 200 36 C254 36 300 60 296 136Z" fill="${F('#f1d26a')}"/><rect x="100" y="110" width="200" height="34" rx="16" fill="${F('#e6c35a')}"/><g stroke="#d7b24c" stroke-width="3">${[120, 140, 160, 180, 200, 220, 240, 260, 280].map(x => `<path d="M${x} 114 v26"/>`).join('')}</g><circle cx="200" cy="34" r="20" fill="${F('#f4dc8a')}"/>`,
    hat_cat: () => `<path d="M108 156 C110 96 150 66 200 64 C250 66 290 96 292 156" fill="none" stroke="#2f2b2a" stroke-width="11" stroke-linecap="round"/><path d="M118 104 L118 40 L170 76Z M282 104 L282 40 L230 76Z" fill="${F('#34302f')}"/><path d="M128 92 L128 56 L158 78Z M272 92 L272 56 L242 78Z" fill="#f2a7b8"/>`,
    hat_chef: () => `<circle cx="150" cy="58" r="36" fill="${F('#ffffff')}"/><circle cx="250" cy="58" r="36" fill="${F('#ffffff')}"/><circle cx="200" cy="42" r="42" fill="${F('#ffffff')}"/><rect x="126" y="62" width="148" height="56" rx="10" fill="${F('#fbfbf9')}"/><path d="M128 100 H272" stroke="#ecebe6" stroke-width="4"/>`,
    hat_police: () => `<path d="M100 102 C108 54 156 36 200 36 C244 36 292 54 300 102Z" fill="${F('#2f4a8c')}"/><rect x="114" y="96" width="172" height="26" rx="8" fill="#22284a"/><path d="M118 120 Q200 108 282 120 Q284 140 200 142 Q116 140 118 120Z" fill="${F('#26262c')}"/><path d="M200 56 L214 62 L214 78 Q214 88 200 94 Q186 88 186 78 L186 62Z" fill="${F('#e9c24c')}"/>`,
    hat_fire: () => `<path d="M112 128 C110 58 152 34 200 34 C248 34 290 58 288 128Z" fill="${F('#e04a42')}"/><ellipse cx="200" cy="128" rx="112" ry="18" fill="${F('#d03f39')}"/><path d="M200 36 V100" stroke="#c43a35" stroke-width="10" stroke-linecap="round"/><path d="M200 66 L222 74 L222 96 Q222 110 200 118 Q178 110 178 96 L178 74Z" fill="${F('#e9c24c')}"/><circle cx="200" cy="92" r="9" fill="#8fb4e0"/>`,
    hat_grad: () => `<path d="M136 104 C136 78 164 68 200 68 C236 68 264 78 264 104 L260 120 H140Z" fill="${F('#2b2b30')}"/><path d="M86 78 L200 42 L314 78 L200 114Z" fill="${F('#26262b')}"/><path d="M200 78 L292 86 L292 132" fill="none" stroke="#e9c24c" stroke-width="5"/><rect x="286" y="126" width="12" height="22" rx="4" fill="#e9c24c"/>`,
    hat_crown: () => `<path d="M144 86 L134 32 L170 58 L200 18 L230 58 L266 32 L256 86Z" fill="${F('#efc94a')}"/><rect x="142" y="76" width="116" height="16" rx="7" fill="${F('#e2b93c')}"/><circle cx="200" cy="66" r="8" fill="#e0484a"/><circle cx="166" cy="72" r="6" fill="#5aa0e0"/><circle cx="234" cy="72" r="6" fill="#62c07a"/><circle cx="134" cy="32" r="6" fill="#efc94a"/><circle cx="200" cy="18" r="6" fill="#efc94a"/><circle cx="266" cy="32" r="6" fill="#efc94a"/>`
  };
  const FACE = {
    face_star: star(132, 220, 10, '#efc94a') + star(268, 220, 10, '#efc94a') + star(280, 202, 5, '#efc94a'),
    face_round: '<g fill="#ffffff" fill-opacity=".18" stroke="#8a5a3a" stroke-width="5"><circle cx="152" cy="196" r="26"/><circle cx="248" cy="196" r="26"/></g><path d="M178 194 Q200 184 222 194 M126 192 L106 186 M274 192 L294 186" fill="none" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/>',
    face_sun: '<g fill="#25252b"><rect x="120" y="176" width="62" height="40" rx="15"/><rect x="218" y="176" width="62" height="40" rx="15"/></g><path d="M182 188 H218 M120 188 L104 182 M280 188 L296 182" stroke="#25252b" stroke-width="6" stroke-linecap="round"/><path d="M132 186 l14 -4 M230 186 l14 -4" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>',
    face_heart: '<g fill="#f7a8c6" fill-opacity=".55" stroke="#ef6fa0" stroke-width="5" stroke-linejoin="round"><path d="M152 222 C118 200 124 170 143 172 C147 173 150 176 152 180 C154 176 157 173 161 172 C180 170 186 200 152 222Z"/><path d="M248 222 C214 200 220 170 239 172 C243 173 246 176 248 180 C250 176 253 173 257 172 C276 170 282 200 248 222Z"/></g><path d="M180 190 H220 M126 190 L106 184 M274 190 L294 184" stroke="#ef6fa0" stroke-width="5" stroke-linecap="round"/>'
  };

  /* 손에 드는 물건, 단짝: Gemini 그림이 있으면 그 그림 [x, y, 너비, 높이] */
  const HAND_ART = { hand_pencil: [282, 262, 36, 100], hand_book: [282, 267, 74, 96], hand_flag: [280, 187, 112, 132], hand_ice: [276, 235, 58, 92], hand_ball: [296, 293, 78, 78], hand_balloon: [270, 145, 84, 148], hand_wand: [276, 207, 56, 112] };
  // [손잡이 x비율, 손잡이 y비율, 높이, 가로/세로]
  const HAND_GRIP = { hand_pencil: [.5, .62, 104, 155 / 429], hand_book: [.12, .6, 92, 320 / 415], hand_flag: [.1, .84, 150, 338 / 396], hand_ice: [.5, .78, 100, 276 / 432],
    hand_ball: [.2, .42, 74, 1], hand_balloon: [.51, .99, 210, 254 / 440], hand_wand: [.5, .8, 118, 226 / 439] };
  G.HAND_GRIP = HAND_GRIP; G.HAND_FRONT = true; G.FINGER_Y = 0;
  const FINGER = { hand_ball: 0 };   // 물건마다 손가락이 물건을 덮기 시작하는 높이 (0이면 손가락을 덮지 않아요)
  const PET_ART = { pet_chick: [8, 340, 98, 116], pet_snail: [0, 342, 126, 116], pet_puppy: [4, 340, 108, 118], pet_cat: [8, 338, 98, 120] };
  const OLDG = s => `<g stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
  const HAND = {
    hand_pencil: '<g transform="translate(304 335) rotate(-20)"><rect x="-9" y="-96" width="18" height="84" fill="#f6c445"/><rect x="-9" y="-16" width="18" height="12" fill="#f5a3c4"/><path d="M-9 -96 L0 -118 L9 -96Z" fill="#f3d9b1"/></g>',
    hand_book: '<rect x="270" y="280" width="52" height="64" rx="5" fill="#4f9fe0"/><path d="M278 280 V344" stroke-width="3"/>',
    hand_flag: '<path d="M288 330 L296 170" stroke-width="7"/><path d="M296 172 Q330 160 366 176 L364 230 Q330 216 294 228Z" fill="#f5d94e"/>',
    hand_ice: '<path d="M272 312 L288 360 L304 312Z" fill="#e3a65a"/><circle cx="288" cy="296" r="22" fill="#f5a3c4"/>',
    hand_ball: '<circle cx="314" cy="318" r="30" fill="#ffffff"/><path d="M314 304 l12 9 -5 14 h-14 l-5 -14z" fill="' + O + '"/>',
    hand_balloon: '<path d="M288 322 Q310 240 320 170" fill="none" stroke-width="2.5"/><ellipse cx="322" cy="128" rx="38" ry="46" fill="#e8463d"/>',
    hand_wand: '<path d="M288 326 L314 236" stroke-width="7"/>' + star(318, 226, 26, '#f6c445', O)
  };
  const PET = {
    pet_chick: '<g transform="translate(60 392)"><ellipse cx="0" cy="18" rx="34" ry="28" fill="#f8d43a"/><circle cx="0" cy="-20" r="24" fill="#f8d43a"/><path d="M-4 -16 L-18 -10 L-4 -6Z" fill="#f08a3a"/></g>',
    pet_snail: '<image href="IMG/snail.png" x="0" y="330" width="120" height="120"/>',
    pet_puppy: '<g transform="translate(60 390)"><ellipse cx="0" cy="26" rx="40" ry="24" fill="#e7c08a"/><circle cx="0" cy="-12" r="30" fill="#e7c08a"/><ellipse cx="-28" cy="-12" rx="11" ry="22" fill="#a9733f"/><ellipse cx="28" cy="-12" rx="11" ry="22" fill="#a9733f"/></g>',
    pet_cat: '<g transform="translate(60 392)"><ellipse cx="0" cy="24" rx="36" ry="24" fill="#9aa3ad"/><circle cx="0" cy="-12" r="28" fill="#9aa3ad"/><path d="M-24 -26 L-26 -52 L-6 -38Z M24 -26 L26 -52 L6 -38Z" fill="#9aa3ad"/></g>'
  };
  // Gemini 머리 그림(회색)을 머리색으로 칠해서 씌워요. [x, y, 너비, 높이]
  const HAIR_ART = {"short": [69.1, 10.8, 260.3, 191.6], "bob": [60.9, 31.1, 278.5, 243.4], "long": [56.7, 27.2, 286.5, 318.4], "pony": [80.0, 8.2, 293.0, 251.8], "spiky": [59.1, -1.2, 279.0, 202.7], "hair_bun": [82.0, -16.3, 236.0, 268.1], "hair_pig": [63.2, 30.2, 273.5, 264.3], "hair_curly": [44.5, 15.1, 310.3, 253.6]};
  const hairFilter = (id, c) => { const st = [dk(c, .62), dk(c, .28), c, lt(c, .38), lt(c, .72)].map(hx); return `<filter id="${id}" color-interpolation-filters="sRGB"><feComponentTransfer>${['R', 'G', 'B'].map((ch, i) => `<feFunc${ch} type="table" tableValues="${st.map(v => (v[i] / 255).toFixed(3)).join(' ')}"/>`).join('')}</feComponentTransfer></filter>`; };
  const artImg = (n, [x, y, w, h]) => `<image href="${G.IMG}/art/${n}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;

  const snowDots = (() => { let s = ''; for (let i = 0; i < 40; i++) s += `<circle cx="${(i * 97) % 400}" cy="${(i * 53) % 380}" r="${3 + (i % 3)}" fill="#fff"/>`; return s; })();
  const petals = (() => { let s = ''; for (let i = 0; i < 24; i++) s += `<ellipse cx="${(i * 71 + 30) % 400}" cy="${(i * 43 + 20) % 360}" rx="7" ry="4" transform="rotate(${i * 37} ${(i * 71 + 30) % 400} ${(i * 43 + 20) % 360})" fill="#f7a8c0"/>`; return s; })();
  const BG = {
    bg_stream: '<rect width="400" height="460" fill="#d6eee8"/><circle cx="332" cy="72" r="34" fill="#fff1b8"/><path d="M0 362 Q120 330 220 356 T400 350 V460 H0Z" fill="#b2d07a"/><path d="M0 432 Q100 418 200 432 T400 428 V460 H0Z" fill="#7cc0cc"/><path d="M40 446h40M180 450h60M310 446h50" stroke="#e5f6f8" stroke-width="5" stroke-linecap="round"/>',
    bg_room: '<rect width="400" height="460" fill="#f6e7c8"/><rect x="60" y="50" width="280" height="130" rx="6" fill="#3f6b4a" stroke="#a3784a" stroke-width="10"/><path d="M90 90 h80 M90 120 h120" stroke="#e9f1e4" stroke-width="5" stroke-linecap="round" opacity=".7"/><rect y="388" width="400" height="72" fill="#d8b07a"/><path d="M0 410H400M0 436H400" stroke="#c49a63" stroke-width="3"/>',
    bg_night: '<rect width="400" height="460" fill="#25306a"/><circle cx="316" cy="80" r="34" fill="#fff4c2"/><circle cx="332" cy="70" r="30" fill="#25306a"/>' + [[40, 60], [120, 30], [200, 90], [80, 150], [260, 170], [360, 200], [30, 240], [150, 210]].map(([x, y], i) => star(x, y, 4 + (i % 3) * 2, '#fff4c2')).join('') + '<path d="M0 372 Q140 340 260 368 T400 360 V460H0Z" fill="#2f4a3a"/>',
    bg_blossom: '<rect width="400" height="460" fill="#ffe4ea"/><path d="M0 40 Q120 60 210 20 M90 52 Q120 90 160 92" stroke="#8a5a3a" stroke-width="10" fill="none" stroke-linecap="round"/>' + petals + '<path d="M0 370 Q140 344 260 370 T400 362 V460H0Z" fill="#cfe3a0"/>',
    bg_sea: '<defs><linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0e6"/><stop offset="1" stop-color="#2c7aa6"/></linearGradient></defs><rect width="400" height="460" fill="url(#gSea)"/><g fill="none" stroke="#e6f7fb" stroke-width="3"><circle cx="60" cy="120" r="10"/><circle cx="80" cy="80" r="6"/><circle cx="340" cy="150" r="12"/><circle cx="360" cy="100" r="7"/></g><path d="M330 440 q-20 -60 6 -120 q24 -40 -4 -90 M360 440 q14 -50 -8 -100" stroke="#3fa06a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M0 410 Q200 392 400 410 V460H0Z" fill="#efd9a0"/>',
    bg_snow: '<rect width="400" height="460" fill="#cfe1f2"/>' + snowDots + '<path d="M0 366 Q140 336 260 364 T400 356 V460H0Z" fill="#ffffff"/><path d="M320 330 l30 -70 l30 70z" fill="#5a9a6a"/><rect x="344" y="330" width="12" height="20" fill="#8a5a3a"/>',
    bg_rainbow: '<rect width="400" height="460" fill="#e2f2ff"/>' + ['#e8463d', '#f39a3c', '#f6d14a', '#5fb85a', '#4f9fe0', '#7a6ad8'].map((c, i) => `<path d="M${30 + i * 22} 400 A${170 - i * 22} ${170 - i * 22} 0 0 1 ${370 - i * 22} 400" fill="none" stroke="${c}" stroke-width="22"/>`).join('') + '<g fill="#fff"><circle cx="40" cy="390" r="30"/><circle cx="80" cy="398" r="24"/><circle cx="360" cy="390" r="30"/><circle cx="320" cy="398" r="24"/></g><path d="M0 400 H400 V460H0Z" fill="#b8da86"/>',
    bg_stage: '<rect width="400" height="460" fill="#3a1f2a"/><path d="M200 0 L90 420 H310Z" fill="#fff3c4" opacity=".22"/><path d="M0 0 H90 Q70 200 100 420 H0Z" fill="#c22e3a"/><path d="M400 0 H310 Q330 200 300 420 H400Z" fill="#c22e3a"/><path d="M0 0 H400 V40 Q300 60 200 40 Q100 60 0 40Z" fill="#a1232e"/><rect y="410" width="400" height="50" fill="#7a4a2a"/>'
  };



  /* ───── 옆모습 (오른쪽을 봐요. 왼쪽은 그림을 뒤집어요) ───── */
  const faceT = () => '<g>';
  const SIDE_TOP = {
    top_white: { c: '#fbf9f4', len: 32 }, top_garam: { c: LEMON, len: 32 },
    top_stripe: { c: '#fbf9f4', len: 32, st: '#34508f' }, top_hood: { c: '#f4d572', len: 70, hood: '#e9c25e' },
    top_soccer: { c: '#3f7fd2', len: 32, band: '#ffffff' }, top_chef: { c: '#fbfaf7', len: 52, btn: '#d8d4cc' },
    top_police: { c: '#9cc0ea', len: 32, belt: '#2e3340' }, top_fire: { c: '#2c3652', len: 68, rf: '#f3e06a' },
    top_hanbok: { c: '#bfe4ee', sc: '#f6b7c8', len: 68, rib: '#f3e7c4' }, top_suit: { c: '#2f3a5c', len: 68, tie: '#d8434a' },
    top_dress: { c: '#f6bccb', len: 24, dress: 1 }
  };
  const SIDE_BOT = {
    bot_jeans: { c: '#4f78b8', cuff: '#7f9fd0' }, bot_training: { c: '#28345e', line: '#f4f4f6' }, bot_overall: { c: '#6e97cc', cuff: '#8fb0da', bib: 1 },
    bot_shorts: { c: '#cbb087', short: 1 }, bot_skirt: { c: '#f4a9ba', skirt: 1 }, bot_check: { c: '#e46a6a', skirt: 1, check: 1 },
    bot_fire: { c: '#28324e', rf: 1 }, bot_hanbok_m: { c: '#aeb0e2', baggy: 1 }, bot_hanbok_f: { c: '#f4a3a3', long: 1 }
  };
  const SIDE_SHOE = { shoe_sneaker: ['#6f9ed8', '#ffffff'], shoe_boot: ['#76b366', '#5c8f4f', 1], shoe_red: ['#d93b44', '#b52f37'], shoe_gold: ['#e9c24c', '#f6f1df'] };
  const sideArm = (k, t, ang, far) => {
    const sk = far ? dk(k.sk, .1) : k.sk, sc = far ? dk(t.sc || t.c, .1) : (t.sc || t.c);
    return `<g transform="translate(200 260) rotate(${ang})"><rect x="-11" y="-6" width="22" height="78" rx="11" fill="${F(sk)}"/><ellipse cx="0" cy="76" rx="13" ry="14" fill="${F(sk)}"/><path d="M-16 4 C-16 -14 16 -14 16 4 V${t.len - 22} Q16 ${t.len - 12} 6 ${t.len - 12} H-6 Q-16 ${t.len - 12} -16 ${t.len - 22}Z" fill="${F(sc)}"/>${t.rf && t.len > 40 ? `<rect x="-16" y="30" width="32" height="7" fill="${t.rf}"/>` : ''}</g>`;
  };
  const sideLeg = (k, b, sh, ang, far) => {
    const d = c => far ? dk(c, .12) : c, [sc, ss, boot] = sh;
    let g = '';
    const skinLeg = y0 => `<rect x="-14" y="${y0}" width="28" height="${74 - y0}" rx="12" fill="${F(d(k.sk))}"/>`;
    if (b.short) g += skinLeg(20) + `<rect x="-21" y="-2" width="42" height="38" rx="10" fill="${F(d(b.c))}"/>`;
    else if (b.skirt || b.long || b.dress) g += skinLeg(10);
    else if (b.baggy) g += `<path d="M-24 -2 H24 Q30 34 22 60 H-22 Q-30 34 -24 -2Z" fill="${F(d(b.c))}"/><rect x="-20" y="54" width="40" height="12" rx="6" fill="${F(d(dk(b.c, .1)))}"/>`;
    else g += `<rect x="-21" y="-2" width="42" height="72" rx="12" fill="${F(d(b.c))}"/>` + (b.cuff ? `<rect x="-23" y="52" width="46" height="18" rx="8" fill="${F(d(b.cuff))}"/>` : '') + (b.line ? `<rect x="10" y="2" width="5" height="64" fill="${b.line}"/>` : '') + (b.rf ? `<rect x="-21" y="48" width="42" height="6" fill="#f3d649"/><rect x="-21" y="54" width="42" height="4" fill="#c9cfd8"/><rect x="-21" y="58" width="42" height="5" fill="#f3d649"/>` : '');
    // 신발 (앞쪽이 오른쪽)
    g += boot ? `<rect x="-20" y="40" width="40" height="38" rx="10" fill="${F(d(sc))}"/><path d="M-20 70 Q-20 62 -10 62 H18 Q36 64 36 78 Q36 88 22 88 H-14 Q-20 88 -20 80Z" fill="${F(d(sc))}"/><rect x="-22" y="82" width="60" height="9" rx="4" fill="${F(d(ss))}"/>`
      : `${b.short || b.skirt || b.dress ? `<rect x="-14" y="58" width="28" height="14" rx="5" fill="#ffffff"/>` : ''}<path d="M-20 76 Q-20 62 -6 62 H12 Q34 64 36 78 Q36 86 26 86 H-14 Q-20 86 -20 80Z" fill="${F(d(sc))}"/><rect x="-22" y="80" width="60" height="10" rx="5" fill="${F(d(ss))}"/>`;
    return `<g transform="translate(200 340) rotate(${ang})">${g}</g>`;
  };
  const TORSO_S = 'M168 244 Q200 236 230 244 Q250 252 252 276 L248 346 Q206 352 160 346 L154 276 Q154 252 168 244Z';
  function sideBody(L, k, step, uid) {
    const t = SIDE_TOP[L.top] || SIDE_TOP.top_white, b = SIDE_BOT[L.bot] || SIDE_BOT.bot_jeans, sh = SIDE_SHOE[L.shoe] || SIDE_SHOE.shoe_sneaker;
    const full = !!t.dress;
    const bb = full ? { c: t.c, dress: 1 } : b;
    const legA = step === 1 ? -24 : step === 2 ? 22 : -4, armA = step === 1 ? 24 : step === 2 ? -24 : -6;
    let s = '';
    s += sideArm(k, t, -armA, 1);                         // 먼 팔
    s += sideLeg(k, bb, sh, -legA, 1);                    // 먼 다리
    s += sideLeg(k, bb, sh, legA, 0);                     // 가까운 다리
    if (bb.long) s += `<path d="M160 318 H246 L272 414 Q206 426 140 414Z" fill="${F(bb.c)}"/><path d="M234 326 L240 396" stroke="${dk(bb.c, .1)}" stroke-width="8" stroke-linecap="round"/>`;
    if (bb.skirt) s += `<path d="M160 320 H246 L264 384 Q206 394 146 384Z" fill="${F(bb.c)}"/>` + (bb.check ? `<g stroke="#f7d3d0" stroke-width="3" opacity=".9"><path d="M152 344 H256 M148 364 H260 M180 324 L176 388 M222 324 L228 388"/></g>` : `<g stroke="${dk(bb.c, .1)}" stroke-width="3"><path d="M182 330 L176 386 M214 330 L222 386"/></g>`);
    if (bb.dress) s += `<path d="M160 300 H246 L268 382 Q206 394 142 382Z" fill="${F(bb.c)}"/><path d="M146 368 Q206 380 266 368 L268 382 Q206 394 142 382Z" fill="#f2a9bc"/>`;
    if (!bb.long && !bb.skirt && !bb.dress) s += `<rect x="158" y="320" width="90" height="34" rx="14" fill="${F(bb.c)}"/>`;
    // 몸통
    s += `<rect x="186" y="222" width="28" height="34" rx="10" fill="${F(dk(k.sk, .04))}"/>`;
    if (t.hood) s += `<path d="M150 252 Q148 226 176 228 Q190 244 184 270 Q164 274 150 252Z" fill="${F(t.hood)}"/>`;
    s += `<path d="${TORSO_S}" fill="${F(t.c)}"/>`;
    PG.d += `<clipPath id="${uid}ts"><path d="${TORSO_S}"/></clipPath>`;
    let det = '';
    if (L.top === 'top_garam') det += `<image href="${G.IMG}/snail.png" x="202" y="268" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`;
    if (t.st) det += [262, 286, 310, 334].map(y => `<rect x="150" y="${y}" width="110" height="10" fill="${t.st}"/>`).join('');
    if (t.band) det += `<rect x="196" y="240" width="16" height="110" fill="${t.band}"/>`;
    if (t.btn) det += [272, 296, 320].map(y => `<circle cx="236" cy="${y}" r="4.5" fill="${t.btn}"/>`).join('');
    if (t.belt) det += `<rect x="150" y="330" width="110" height="14" fill="${t.belt}"/>`;
    if (t.rf) det += `<rect x="150" y="290" width="110" height="9" fill="${t.rf}"/><rect x="150" y="326" width="110" height="9" fill="${t.rf}"/>`;
    if (t.rib) det += `<path d="M236 252 L250 290" stroke="#f6b7c8" stroke-width="10"/><path d="M244 286 q-8 20 -4 44" stroke="${t.rib}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    if (t.tie) det += `<path d="M236 244 L252 250 L250 300 L232 296Z" fill="#fbfaf7"/><path d="M244 252 L250 254 L249 288 L242 296 L238 288Z" fill="${t.tie}"/>`;
    if (bb.bib) det += `<rect x="208" y="286" width="44" height="64" rx="8" fill="${F('#6e97cc')}"/><rect x="214" y="246" width="12" height="44" rx="5" fill="#6e97cc"/>`;
    if (det) s += `<g clip-path="url(#${uid}ts)">${det}</g>`;
    s += sideArm(k, t, armA, 0);                          // 가까운 팔
    return { s, hand: handAt(200, 260, armA) };
  }
  // 어깨(px,py)에서 각도 a로 뻗은 팔 끝(손) 자리
  const handAt = (px, py, a) => { const r = a * Math.PI / 180; return [px - Math.sin(r) * 76, py + Math.cos(r) * 76]; };

  G.IMG = './img';
  /**
   * 캐릭터 SVG. look: {skin,hair,hc,top,bot,shoe,hat,face,hand,pet,bg}
   * opt.view: viewBox (기본 전신), opt.cls: class, opt.nobg
   */
  /* ───── Gemini 조각 그림을 겹쳐서 그리는 캐릭터 ─────
     몸(피부) → 얼굴 → 바지 → 신발 → 상의 → 멜빵 → 안경 → 머리카락 → 모자 → 손에 든 물건 → 손 */
  const LAY = () => window.GARAM_LAY || {};
  G.hasLayers = () => !!((LAY().gb_skin && G.hasArt('gb_skin')) || (G.hasSide && G.hasSide()));
  const FEET_IN = { bot_fire: 1, bot_hanbok_m: 1, bot_hanbok_f: 1 };   // 신발까지 그려진 하의
  const OVER_TOP = { bot_overall: 1, bot_hanbok_f: 1 };                 // 상의 위에 그리는 하의
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const SBM = () => window.GARAM_SB || {};
  G.hasSide = () => !!(SBM().body && G.hasArt('sb_body'));
  const personLayers = (L, opt) => {
    const P = LAY(), uid = 'pl' + (++PGN), step = opt.step | 0;
    let dir = opt.dir || 'front'; if (dir !== 'front' && !G.hasSide()) dir = 'front';
    const li = (n, extra = '') => P[n] && G.hasArt(n) ? `<image href="${G.IMG}/art/${n}.png" x="${P[n][0]}" y="${P[n][1]}" width="${P[n][2]}" height="${P[n][3]}" preserveAspectRatio="none"${extra}/>` : '';
    // 옆·뒷모습 조각: sb_<물건>.png 한 장에서 필요한 부분만 잘라 보여요
    const sb = (item, part, extra = '') => {
      const m = SBM()[item]; if (!m || !m.p[part] || !G.hasArt('sb_' + item)) return '';
      const [x, y, w, h, ax] = m.p[part];
      return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${ax} 0 ${w} ${h}" overflow="hidden"><image href="${G.IMG}/art/sb_${item}.png${m.v ? '?v=' + m.v : ''}" width="${m.W}" height="${m.H}"${extra}/></svg>`;
    };
    const s0 = rgb(G.SKIN[0]), s1 = rgb(G.SKIN[L.skin | 0] || G.SKIN[0]), r = s1.map((v, i) => (v / s0[i]).toFixed(3));
    let defs = `<filter id="${uid}sk" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r[0]} 0 0 0 0 0 ${r[1]} 0 0 0 0 0 ${r[2]} 0 0 0 0 0 1 0"/></filter>`;
    defs += hairFilter(uid + 'hf', HC[L.hc] || HC.black);
    const SK = ` filter="url(#${uid}sk)"`, HF = ` filter="url(#${uid}hf)"`;
    const top = P['gt_' + String(L.top).slice(4)] ? L.top : 'top_white';
    const bot = P['gp_' + String(L.bot).slice(4)] ? L.bot : 'bot_jeans';
    const shoe = P['gs_' + String(L.shoe).slice(5)] ? L.shoe : 'shoe_sneaker';
    const hn = P['hair_' + L.hair] ? L.hair : 'short';
    // 걸을 때 한쪽 다리를 살짝 들어요 (앞·뒷모습)
    const lift = (lower, sy) => {
      if (!step) return lower;
      defs += `<clipPath id="${uid}c0"><rect x="-50" y="-100" width="500" height="${sy + 100}"/></clipPath><clipPath id="${uid}c1"><rect x="-50" y="${sy}" width="250" height="300"/></clipPath><clipPath id="${uid}c2"><rect x="200" y="${sy}" width="250" height="300"/></clipPath>`;
      return `<g clip-path="url(#${uid}c0)">${lower}</g><g transform="translate(0 ${step === 1 ? -8 : 0})"><g clip-path="url(#${uid}c1)">${lower}</g></g><g transform="translate(0 ${step === 2 ? -8 : 0})"><g clip-path="url(#${uid}c2)">${lower}</g></g>`;
    };
    // 손에 든 물건: 그림마다 손잡이 자리(gx, gy: 그림 안 비율)와 높이(h)를 정해 손 위치에 맞춰요
    const handItem = (hx, hy, view) => {
      if (!L.hand || !HAND[L.hand]) return '';
      let g = HAND_GRIP[L.hand];
      // 풍선: 줄 끝을 손에 두고, 얼굴을 가리지 않게 바깥쪽으로 기울여요
      const tilt = L.hand === 'hand_balloon' ? (view === 's' ? -34 : 30) : 0;
      if (!g || !G.hasArt(L.hand)) return `<g transform="translate(${hx} ${hy}) scale(.88) translate(${-HAND_R[0]} ${-HAND_R[1]})">${OLDG(HAND[L.hand])}</g>`;
      const [gx, gy, h, asp] = g, w = h * asp;
      return `<image href="${G.IMG}/art/${L.hand}.png" x="${(hx - gx * w).toFixed(1)}" y="${(hy - gy * h).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" preserveAspectRatio="none"${tilt ? ` transform="rotate(${tilt} ${hx} ${hy})"` : ''}/>`;
    };
    let s = '';
    if (!opt.nobg) s += G.hasArt(L.bg) ? `<image href="${G.IMG}/art/${L.bg}.png" x="-13" y="-30" width="426" height="490" preserveAspectRatio="xMidYMid slice"/>` : `<g transform="translate(-13 -30) scale(1.065)">${BG[L.bg] || BG.bg_stream}</g>`;
    if (L.pet && PET[L.pet] && G.hasArt(L.pet)) s += artImg(L.pet, PET_ART[L.pet]);
    s += '<ellipse cx="200" cy="441" rx="66" ry="8" fill="#000" opacity=".08"/>';
    const sv = dir === 'back' ? 'b' : dir === 'side' ? 's' : 'f';
    const useSB = G.hasSide() && (sv !== 'f' || !!((SBM().body || {}).p || {}).sk_f);
    if (!useSB) {
      // (예전) 앞모습 조각
      const B = li('gp_' + bot.slice(4)), T = li('gt_' + top.slice(4));
      s += li('gb_skin', SK) + li('gb_feat');
      let low = '';
      if (!FEET_IN[bot] && !OVER_TOP[bot]) low += B;
      if (!FEET_IN[bot]) low += li('gs_' + shoe.slice(5));
      else if (!OVER_TOP[bot]) low += B;
      if (OVER_TOP[bot] && top === 'top_dress') low += B;
      s += lift(low, 380) + T;
      if (OVER_TOP[bot] && top !== 'top_dress') s += B;
      if (L.face && P['g' + L.face.replace('face_', 'f_')]) s += li('g' + L.face.replace('face_', 'f_'));
      s += li('hair_' + hn, HF);
      if (L.hat && P['g' + L.hat.replace('hat_', 'h_')]) s += li('g' + L.hat.replace('hat_', 'h_'));
      if (L.hand && HAND[L.hand]) { const [hx, hy] = (window.GARAM_LAYINFO || {}).hand || [279, 324]; s += handItem(hx, hy) + li('gb_hand', SK); }
    } else {
      // Gemini 앞·옆·뒷모습 조각 (sb_*.png)
      const v = sv, lv = v === 's' && step ? 'w' : v;
      const over = bot === 'bot_overall' || (v === 'f' && bot === 'bot_hanbok_f'), feet = !!FEET_IN[bot];
      const H0 = (SBM()._hand || {})[v] || [200, 340], HO = { f: [4, -7], s: [0, -8], b: [2, -7] }[v], H = [H0[0] + HO[0], H0[1] + HO[1]];
      if (v === 'b') s += handItem(H[0], H[1]);
      s += sb('body', 'sk_' + v, SK) + sb('hair_' + hn, 'k_' + v, SK) + (v !== 'b' ? sb('body', 'ft_' + v) : '');
      let low = sb(bot, 'sk_' + lv, SK);
      if (!over && !feet) low += sb(bot, lv);
      if (!feet) low += sb(shoe, lv); else if (!over) low += sb(bot, lv);
      if (over && v === 'f' && top === 'top_dress') low += sb(bot, lv);
      s += v === 's' ? low : lift(low, 384);
      s += sb(top, v);
      if (over && !(v === 'f' && top === 'top_dress')) s += sb(bot, lv);
            const HI = v !== 'b' ? handItem(H[0], H[1], v) : '';
      const hm = opt.handMode || (G.HAND_FRONT ? 'C' : 'A');
      if (hm === 'A') s += HI;
      s += sb(top, 'sk_' + v, SK);
      if (hm !== 'A' && HI) {
        s += HI;
        // 물건을 손 앞에 그린 뒤, 손가락 끝만 물건 위에 다시 그려서 감싸 쥔 것처럼 보이게 해요
        if (hm === 'C' && FINGER[L.hand] !== 0) {
          const fy = H[1] + (opt.fy != null ? opt.fy : (FINGER[L.hand] != null ? FINGER[L.hand] : G.FINGER_Y));
          const mw = v === 's' ? 15 : 24;
          defs += `<linearGradient id="${uid}fgg" x1="0" y1="${fy}" x2="0" y2="${fy + 9}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${uid}fg" maskUnits="userSpaceOnUse" x="${H[0] - mw}" y="${fy}" width="${2 * mw}" height="60"><rect x="${H[0] - mw}" y="${fy}" width="${2 * mw}" height="60" fill="url(#${uid}fgg)"/></mask>`;
          s += `<g mask="url(#${uid}fg)">${sb(top, 'sk_' + v, SK)}</g>`;
        }
      }
      s += sb('hair_' + hn, v, HF);
      if (v !== 'b' && L.face) s += sb(L.face, v);
      if (L.hat) s += sb(L.hat, v);
    }
    // 모자 윗부분이 잘리지 않도록 위쪽에 여유를 둬요 (가로세로 비율은 400:460 그대로)
    return `<svg class="person ${opt.cls || ''}" viewBox="${opt.view || '-13 -30 426 490'}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${G.esc(opt.label || '캐릭터')}"><defs>${defs}</defs>${s}</svg>`;
  };

  G.person = (look = {}, opt = {}) => {
    const L = { ...G.DEFAULT_LOOK, ...look };
    if (G.hasLayers()) return personLayers(L, opt);
    const k = { sk: G.SKIN[L.skin | 0] || G.SKIN[0], hc: HC[L.hc] || HC.black };
    const hair = HAIRS[L.hair] || HAIRS.short, hn = HAIRS[L.hair] ? L.hair : 'short';
    const top = TOP[L.top] ? L.top : 'top_white';
    const full = FULL[top];
    const dir = opt.dir || 'front', back = dir === 'back', side = dir === 'side', step = opt.step | 0;
    PG = { id: 'pv' + (++PGN), m: new Map(), d: '' };
    const uid = PG.id;
    SWG = !side && step ? (step === 1 ? 7 : -7) : 0;
    let s = '';
    if (!opt.nobg) s += G.hasArt(L.bg) ? `<image href="${G.IMG}/art/${L.bg}.png" width="400" height="460" preserveAspectRatio="xMidYMid slice"/>` : (BG[L.bg] || BG.bg_stream);
    if (L.pet && PET[L.pet] && G.hasArt(L.pet)) s += artImg(L.pet, PET_ART[L.pet]);
    else if (L.pet && PET[L.pet]) s += OLDG(PET[L.pet].replace('IMG', G.IMG));
    s += '<ellipse cx="200" cy="436" rx="70" ry="9" fill="#000" opacity=".08"/>';
    const hairArt = G.hasArt('hair_' + hn);
    s += hairArt ? '<g transform="translate(200 440) scale(.88) translate(-200 -440)">' : '<g>';
    let hand = HAND_R;
    if (side) { const r = sideBody(L, k, step, uid); s += r.s; hand = r.hand; }
    else {
      if (hair.b && !hairArt) s += hair.b(k.hc);
      s += armSkin(k);
      const shoes = (SHOE[L.shoe] || SHOE.shoe_sneaker)();
      let lower = full ? legs(k, full - 10) : (BOT[L.bot] || BOT.bot_jeans)(k);
      lower = SKIRT_OVER[L.bot] && !full ? shoes + lower : lower + shoes;
      if (!step) s += lower;
      else {
        // 걷기: 한쪽 다리를 살짝 들어요
        const sy = SKIRT_OVER[L.bot] && !full ? 404 : full || /skirt|check/.test(L.bot) ? 388 : 352, up = 9;
        PG.d += `<clipPath id="${uid}c0"><rect x="0" y="0" width="400" height="${sy}"/></clipPath><clipPath id="${uid}c1"><rect x="0" y="${sy}" width="200" height="200"/></clipPath><clipPath id="${uid}c2"><rect x="200" y="${sy}" width="200" height="200"/></clipPath>`;
        s += `<g clip-path="url(#${uid}c0)">${lower}</g><g transform="translate(0 ${step === 1 ? -up : 0})"><g clip-path="url(#${uid}c1)">${lower}</g></g><g transform="translate(0 ${step === 2 ? -up : 0})"><g clip-path="url(#${uid}c2)">${lower}</g></g>`;
      }
      s += `<rect x="185" y="214" width="30" height="42" rx="10" fill="${F(dk(k.sk, .04))}"/><ellipse cx="200" cy="226" rx="15" ry="7" fill="${dk(k.sk, .14)}" opacity=".55"/>`;
      s += back ? TOPB[top](k) : TOP[top](k);
      if (L.bot === 'bot_overall' && !full) s += back ? OVERALL_B : OVERALL;
      if (SWG) { const r = SWG * Math.PI / 180, dx = HAND_R[0] - 257, dy = HAND_R[1] - 258; hand = [257 + dx * Math.cos(r) - dy * Math.sin(r), 258 + dx * Math.sin(r) + dy * Math.cos(r)]; }
    }
    // 얼굴 (목이 보이도록 머리 전체를 조금 위로)
    s += '<g transform="translate(0 -18)">';
    {
      const [ex, ey, rx, ry] = hairArt ? [94, 200, 17, 25] : [108, 196, 15, 19], ear = x => `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${F(k.sk)}"/><ellipse cx="${x + (x < 200 ? 3 : -3)}" cy="${ey}" rx="${rx * .47}" ry="${ry * .52}" fill="${dk(k.sk, .07)}"/>`;
      s += side ? ear(190) : ear(ex) + ear(400 - ex);
    }
    s += `<ellipse cx="200" cy="${hairArt ? 176 : 172}" rx="${hairArt ? 96 : 88}" ry="${hairArt ? 80 : 82}" fill="${F(back && !hairArt ? dk(k.hc, .12) : k.sk)}"/>`;
    if (back && !hairArt) s += `<g fill="none" stroke-linecap="round"><path d="M200 112 Q168 150 146 222 M200 112 Q186 170 180 244 M200 112 Q214 170 220 244 M200 112 Q232 150 254 222" stroke="${dk(k.hc, .4)}" stroke-width="4" opacity=".45"/><path d="M144 136 Q200 100 256 136" stroke="${lt(k.hc, .45)}" stroke-width="8" opacity=".3"/></g>`;
    if (side) s += `<ellipse cx="258" cy="220" rx="14" ry="9" fill="#f59f9a" opacity=".42"/><path d="M246 170 Q258 162 272 168" fill="none" stroke="${dk(k.hc, .05)}" stroke-width="4" stroke-linecap="round" opacity=".85"/><ellipse cx="262" cy="198" rx="12" ry="14" fill="#3a2419"/><circle cx="265.5" cy="192" r="4.3" fill="#fff"/><circle cx="258" cy="205" r="1.8" fill="#fff" opacity=".7"/><ellipse cx="293" cy="211" rx="7" ry="6.5" fill="${F(k.sk)}"/><path d="M286 214 q5 4 10 0" fill="none" stroke="${dk(k.sk, .16)}" stroke-width="2.5" stroke-linecap="round"/><path d="M266 228 Q276 235 285 226" fill="none" stroke="#c9705e" stroke-width="3.6" stroke-linecap="round"/>`;
    else if (!back) s += faceT(false) + `<g><ellipse cx="134" cy="218" rx="16" ry="10" fill="#f59f9a" opacity=".42"/><ellipse cx="266" cy="218" rx="16" ry="10" fill="#f59f9a" opacity=".42"/>`
      + `<path d="M140 170 Q152 162 164 167 M236 167 Q248 162 260 170" fill="none" stroke="${dk(k.hc, .05)}" stroke-width="4" stroke-linecap="round" opacity=".85"/>`
      + `<ellipse cx="152" cy="196" rx="12.5" ry="14" fill="#3a2419"/><ellipse cx="248" cy="196" rx="12.5" ry="14" fill="#3a2419"/><circle cx="147.5" cy="190" r="4.5" fill="#fff"/><circle cx="243.5" cy="190" r="4.5" fill="#fff"/><circle cx="156.5" cy="203" r="2" fill="#fff" opacity=".7"/><circle cx="252.5" cy="203" r="2" fill="#fff" opacity=".7"/>`
      + `<ellipse cx="200" cy="210" rx="4.5" ry="3.5" fill="${dk(k.sk, .12)}"/><path d="M186 222 Q200 232 214 222" fill="none" stroke="#c9705e" stroke-width="3.8" stroke-linecap="round"/></g></g>`;
    if (hairArt) {
      const fid = uid + 'hf', ha = HAIR_ART[hn], bk = G.hasArt('hair_' + hn + '_b') ? `hair_${hn}_b` : `hair_${hn}`;
      PG.d += hairFilter(fid, k.hc);
      const img = n => `<image href="${G.IMG}/art/${n}.png" x="${ha[0]}" y="${ha[1]}" width="${ha[2]}" height="${ha[3]}" filter="url(#${fid})" preserveAspectRatio="none"/>`;
      if (side) {
        // 뒷머리 그림을 좌우로 뒤집어 뒤통수 쪽에 두고, 얼굴 자리만 비워요
        // 얼굴 자리: 이마부터 턱까지 둥글게 비워요
        PG.d += `<filter id="${uid}mb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter><mask id="${uid}hm" maskUnits="userSpaceOnUse" x="-40" y="-80" width="480" height="560"><rect x="-40" y="-80" width="480" height="560" fill="#fff"/><path d="M228 152 Q240 134 300 138 L420 138 L420 420 L234 420 Q218 330 218 250 Q216 182 228 152Z" fill="#000" filter="url(#${uid}mb)"/></mask>`;
        PG.d += `<clipPath id="${uid}hh"><ellipse cx="204" cy="168" rx="104" ry="96"/></clipPath><clipPath id="${uid}hb"><path d="M214 40 H340 V176 Q300 166 262 158 Q238 156 222 174 L214 174Z"/></clipPath>`;
        s += `<g mask="url(#${uid}hm)"><g transform="translate(394 0) scale(-1 1)">${img(bk)}</g></g>`;
        // 앞머리: 앞모습 머리 그림의 오른쪽 앞머리를 머리 모양 안쪽에만 얹어요
        s += `<g clip-path="url(#${uid}hh)"><g clip-path="url(#${uid}hb)"><g transform="translate(14 0)">${img('hair_' + hn)}</g></g></g>`;
      } else s += img(back ? bk : 'hair_' + hn);
    } else s += hair.f(k.hc, !!(L.hat && HAT[L.hat]));
    if (L.face && FACE[L.face] && !back) s += side ? (SIDE_FACE[L.face] || '') : faceT(false) + FACE[L.face] + '</g>';
    if (L.hat && HAT[L.hat]) s += hairArt ? `<g transform="translate(200 150) scale(${side ? '1.2 1.3' : '1.3'}) translate(-200 -150)">${HAT[L.hat]()}</g>` : HAT[L.hat]();
    s += '</g>';
    if (L.hand && HAND[L.hand]) {
      const dx = hand[0] - HAND_R[0], dy = hand[1] - HAND_R[1];
      s += `<g transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})">` + (G.hasArt(L.hand) ? artImg(L.hand, HAND_ART[L.hand]) : OLDG(HAND[L.hand]));
      s += `<ellipse cx="${HAND_R[0]}" cy="${HAND_R[1] + 2}" rx="12" ry="12" fill="${F(side ? k.sk : k.sk)}"/></g>`;
    }
    s += '</g>';
    const defs = PG.d; PG = null; SWG = 0;
    return `<svg class="person ${opt.cls || ''}" viewBox="${opt.view || '0 0 400 460'}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${G.esc(opt.label || '캐릭터')}"><defs>${defs}</defs>${s}</svg>`;
  };
  const SIDE_FACE = {
    face_star: star(256, 224, 10, '#efc94a'),
    face_round: '<circle cx="262" cy="198" r="25" fill="#ffffff" fill-opacity=".18" stroke="#8a5a3a" stroke-width="5"/><path d="M237 196 L196 192" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/>',
    face_sun: '<rect x="236" y="180" width="56" height="38" rx="14" fill="#25252b"/><path d="M236 190 L196 186" stroke="#25252b" stroke-width="6" stroke-linecap="round"/>',
    face_heart: '<path d="M262 224 C230 204 236 174 254 176 C258 177 261 180 262 184 C263 180 266 177 270 176 C288 174 294 204 262 224Z" fill="#f7a8c6" fill-opacity=".55" stroke="#ef6fa0" stroke-width="5" stroke-linejoin="round"/><path d="M236 192 L196 188" stroke="#ef6fa0" stroke-width="5" stroke-linecap="round"/>'
  };
  G.face = (look, cls = '') => G.person(look, { view: G.hasSide && G.hasSide() ? '70 -2 260 260' : G.hasLayers() ? '72 2 256 256' : '80 36 240 240', nobg: true, cls: 'face ' + cls });


  /* ───── Gemini 그림 자리 ─────
     img/art/ 폴더에 그림이 있으면(art.js 목록) 그 그림을, 없으면 아래에 직접 그린 그림을 써요. */
  G.hasArt = n => (window.GARAM_ART || []).includes(n);
  G.art = (n, fallback, alt = '') => G.hasArt(n) ? `<img class="artimg" src="${G.IMG}/art/${n}.png" alt="${G.esc(alt)}" draggable="false">` : fallback;

  /* ───── 마을 지도 ───── */
  G.MAP_W = 1200; G.MAP_H = 780;
  G.PLACES = [
    { id: 'hall', name: '마을 관청', x: 600, y: 238, w: 210, go: 'hall', wall: '#f4e4c1', roof: '#6b7d2f', ic: 'star', tri: 1 },
    { id: 'clothes', name: '옷가게', x: 290, y: 272, w: 175, go: 'shop', wall: '#fde0e8', roof: '#e0607e', ic: 'scissors' },
    { id: 'furniture', name: '가구점', x: 910, y: 272, w: 175, go: 'furniture', wall: '#f3dcc0', roof: '#a3683c', ic: 'box', tri: 1 },
    { id: 'store', name: '문구점·슈퍼', x: 165, y: 478, w: 175, go: 'store', wall: '#fff3c8', roof: '#f08a32', ic: 'pencil' },
    { id: 'bank', name: '꿈 은행', x: 1035, y: 478, w: 175, go: 'bank', wall: '#e3eef7', roof: '#4f7fb0', ic: 'coin', tri: 1 },
    { id: 'post', name: '우체국 (비밀 상담소)', x: 365, y: 596, w: 160, go: 'counsel', wall: '#fde7d2', roof: '#d8453b', ic: 'mail' },
    { id: 'radio', name: '방송국', x: 835, y: 596, w: 160, go: 'radio', wall: '#e8e2f6', roof: '#6a5fb5', ic: 'music', tri: 1 },
    { id: 'house', name: '우리 집', x: 600, y: 700, w: 150, go: 'house', wall: '#fff8e8', roof: '#3f8f9a', ic: 'heart', tri: 1 },
    { id: 'board', name: '마을 게시판', x: 600, y: 410, w: 120, go: 'board' },
    { id: 'tree', name: '과일나무', x: 120, y: 700, w: 150, go: 'play', tab: 'tree' },
    { id: 'pond', name: '낚시 연못', x: 1065, y: 720, w: 200, go: 'play', tab: 'fish' },
    { id: 'lotto', name: '복권방', x: 108, y: 266, w: 145, go: 'lotto', wall: '#fff3c8', roof: '#e8463d', ic: 'ticket' },
    { id: 'stock', name: '증권거래소', x: 1105, y: 266, w: 150, go: 'stock', wall: '#eef2f7', roof: '#2f4a7a', ic: 'chart', tri: 1 },
    { id: 'cafe', name: '보드카페', x: 842, y: 768, w: 128, go: 'cafe', wall: '#f3e3cc', roof: '#5fbfa8', ic: 'cup', tri: 1 },
    { id: 'school', name: '가람슬기 학교', x: 358, y: 768, w: 140, go: 'school', wall: '#eef5e4', roof: '#c4553f', ic: 'school', tri: 1 }
  ];
  const bld = b => `<svg viewBox="0 0 200 190" class="bld"><g stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="100" cy="182" rx="88" ry="8" fill="rgba(0,0,0,.18)" stroke="none"/>
    <rect x="32" y="92" width="136" height="86" rx="6" fill="${b.wall}"/>
    ${b.tri ? `<path d="M16 98 L100 24 L184 98Z" fill="${b.roof}"/>` : `<path d="M18 98 L38 50 H162 L182 98Z" fill="${b.roof}"/><path d="M30 98 Q46 112 62 98 Q78 112 94 98 Q110 112 126 98 Q142 112 158 98 Q172 110 182 98" fill="#fff8e8"/>`}
    <rect x="84" y="126" width="32" height="52" rx="4" fill="#9a6a3f"/><circle cx="108" cy="153" r="3" fill="${O}"/>
    <rect x="44" y="112" width="28" height="26" rx="3" fill="#cfeaf5"/><rect x="128" y="112" width="28" height="26" rx="3" fill="#cfeaf5"/>
    <circle cx="100" cy="${b.tri ? 72 : 74}" r="19" fill="#fffdf6"/>
    <g transform="translate(88 ${b.tri ? 60 : 62})" fill="none" stroke="${b.roof}" stroke-width="2.2">${G.icPath(b.ic)}</g>
  </g></svg>`;
  const boardSvg = `<svg viewBox="0 0 200 170" class="bld"><g stroke="${O}" stroke-width="4" stroke-linejoin="round">
    <ellipse cx="100" cy="162" rx="80" ry="7" fill="rgba(0,0,0,.18)" stroke="none"/>
    <rect x="34" y="70" width="12" height="92" fill="#8a5a34"/><rect x="154" y="70" width="12" height="92" fill="#8a5a34"/>
    <rect x="16" y="20" width="168" height="100" rx="8" fill="#c99a5e"/><path d="M10 26 L100 2 L190 26" fill="#6b7d2f"/>
    <rect x="30" y="36" width="44" height="34" fill="#fff" transform="rotate(-4 52 53)"/><rect x="84" y="40" width="40" height="44" fill="#fde7a6"/><rect x="132" y="34" width="38" height="32" fill="#d9f0f5" transform="rotate(5 151 50)"/><rect x="44" y="80" width="50" height="28" fill="#fde0e8"/><rect x="118" y="76" width="48" height="32" fill="#fff"/>
  </g></svg>`;
  const treeSvg = `<svg viewBox="0 0 200 200" class="bld"><g stroke="${O}" stroke-width="4">
    <ellipse cx="100" cy="192" rx="70" ry="7" fill="rgba(0,0,0,.18)" stroke="none"/>
    <path d="M86 192 Q92 150 84 118 H116 Q108 150 114 192Z" fill="#9a6a3f"/>
    <circle cx="100" cy="80" r="66" fill="#6fae4a"/><circle cx="58" cy="104" r="34" fill="#6fae4a"/><circle cx="144" cy="104" r="34" fill="#6fae4a"/>
    <g fill="#e8463d"><circle cx="76" cy="60" r="9"/><circle cx="124" cy="52" r="9"/><circle cx="104" cy="96" r="9"/><circle cx="150" cy="92" r="9"/><circle cx="52" cy="98" r="9"/></g>
  </g></svg>`;
  const pondSvg = `<svg viewBox="0 0 220 120" class="bld"><g stroke="${O}" stroke-width="4">
    <ellipse cx="110" cy="66" rx="104" ry="50" fill="#e6d3a1"/><ellipse cx="110" cy="64" rx="92" ry="42" fill="#5fb6cc"/>
    <path d="M60 60 q10 -8 20 0 M120 78 q10 -8 20 0 M140 44 q8 -6 16 0" fill="none" stroke="#d9f2f7" stroke-width="3"/>
    <ellipse cx="60" cy="88" rx="16" ry="7" fill="#7cc06a"/><path d="M190 40 q6 -30 2 -36 M198 44 q10 -24 12 -30" fill="none" stroke="#5d8f2e" stroke-width="5"/>
  </g></svg>`;
  G.placeSvg = pl => pl.id === 'board' ? boardSvg : pl.id === 'tree' ? treeSvg : pl.id === 'pond' ? pondSvg : bld(pl);
  G.ROOFS = [['teal', '청록', '#79c3bd'], ['red', '빨강', '#d9453d'], ['pink', '분홍', '#e1739d'], ['orange', '주황', '#ec8a2c'], ['yellow', '노랑', '#ecc93d'], ['green', '초록', '#4fae4a'], ['blue', '파랑', '#3f80d0'], ['purple', '보라', '#8a5cc4'], ['brown', '갈색', '#80583a'], ['gray', '회색', '#8c929b']];
  G.roofArt = roof => roof && roof !== 'teal' && G.hasArt('b_house_' + roof) ? 'b_house_' + roof : 'b_house';
  G.ROOF = '';   // 학생 사이트: 내 지붕 색 (2D 지도의 「우리 집」)
  G.placeArt = pl => G.art(pl.id === 'house' ? G.roofArt(G.ROOF) : 'b_' + pl.id, G.placeSvg(pl), pl.name);
  const PATHS = `<g stroke="#ecd9a6" stroke-width="44" stroke-linecap="round" fill="none">
      <path d="M600 420 V250"/><path d="M600 420 Q440 380 300 285"/><path d="M600 420 Q760 380 900 285"/><path d="M600 420 Q380 450 170 490"/><path d="M600 420 Q820 450 1030 490"/>
      <path d="M600 420 Q470 520 365 605"/><path d="M600 420 Q730 520 835 605"/><path d="M600 420 V705"/><path d="M600 420 Q320 600 140 700"/><path d="M600 420 Q860 600 1030 690"/><path d="M600 420 Q360 330 115 280"/><path d="M600 420 Q840 330 1100 280"/><path d="M835 605 Q838 690 842 770"/><path d="M365 605 Q362 690 358 770"/>
    </g><circle cx="600" cy="430" r="96" fill="#ecd9a6"/><circle cx="600" cy="430" r="96" fill="none" stroke="#dcc58c" stroke-width="5" stroke-dasharray="14 10"/>`;
  G.mapGround = () => G.hasArt('map') ? `<img class="artimg ground" src="${G.IMG}/art/map.png" alt="" draggable="false"><svg class="ground" viewBox="0 0 1200 780" preserveAspectRatio="none" aria-hidden="true" style="opacity:.9">${PATHS}</svg>` : `<svg class="ground" viewBox="0 0 1200 780" preserveAspectRatio="none" aria-hidden="true">
    <rect width="1200" height="780" fill="#a9d27a"/>
    <g fill="#b9dc8c"><ellipse cx="200" cy="300" rx="160" ry="70"/><ellipse cx="980" cy="330" rx="170" ry="70"/><ellipse cx="420" cy="720" rx="150" ry="50"/><ellipse cx="800" cy="440" rx="120" ry="50"/></g>
    <path d="M0 0 H1200 V58 C1050 110 900 60 760 92 S460 120 300 80 S80 70 0 110Z" fill="#7cc4d4"/>
    <path d="M0 110 C80 70 300 80 300 80 S460 120 760 92 S1050 110 1200 58" fill="none" stroke="#e8d7a6" stroke-width="10"/>
    <path d="M80 40 q30 -10 60 0 M420 60 q30 -10 60 0 M840 30 q30 -10 60 0 M1050 50 q30 -10 60 0" stroke="#e6f6f9" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${PATHS}
    <g fill="#5f9e45" stroke="#3a2c22" stroke-width="3">${[[60, 200], [470, 170], [730, 170], [1150, 220], [30, 590], [490, 560], [710, 560], [1160, 600], [260, 400], [940, 400], [430, 330], [780, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26"/><circle cx="${x + 20}" cy="${y + 12}" r="20"/>`).join('')}</g>
    <g>${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 263) % 1200}" cy="${140 + (i * 151) % 620}" r="5" fill="${['#fff', '#f7c6d6', '#fbe28a'][i % 3]}"/>`).join('')}</g>
  </svg>`;

  /* ───── 집 꾸미기 ───── */
  G.HOME_CATS = [['furn', '가구'], ['wall', '벽지'], ['floor', '바닥']];
  const W = (w, h, s, o = {}) => ({ w, h, s, ...o });
  G.FURN = {
    f_bed: W(260, 170, '<rect x="8" y="14" width="244" height="80" rx="16" fill="#b77b4b"/><rect x="8" y="76" width="244" height="62" rx="12" fill="#ffffff"/><rect x="92" y="70" width="160" height="72" rx="12" fill="#7fb0e0"/><ellipse cx="52" cy="80" rx="36" ry="18" fill="#fff6e0"/><rect x="16" y="136" width="18" height="28" fill="#8a5a34"/><rect x="226" y="136" width="18" height="28" fill="#8a5a34"/><path d="M120 100h104M120 118h104" stroke="#5f90c4" stroke-width="3"/>'),
    f_plant: W(80, 130, '<path d="M40 82 C10 70 4 36 22 22 C30 46 38 56 40 82Z" fill="#6fae4a"/><path d="M40 82 C70 70 76 36 58 22 C50 46 42 56 40 82Z" fill="#7fc05a"/><path d="M40 82 C34 50 40 18 40 6 C46 26 48 56 40 82Z" fill="#5d9e3e"/><path d="M14 80 H66 L58 126 H22Z" fill="#d9744a"/>'),
    f_chair: W(90, 130, '<rect x="16" y="6" width="58" height="66" rx="8" fill="#c98d55"/><rect x="8" y="66" width="74" height="18" rx="5" fill="#b77b4b"/><path d="M14 84 V126 M76 84 V126" stroke-width="8"/>'),
    f_lamp: W(70, 170, '<path d="M35 60 V152" stroke-width="7"/><ellipse cx="35" cy="158" rx="26" ry="8" fill="#6b5a4a"/><path d="M16 8 H54 L66 60 H4Z" fill="#f8d65b"/>'),
    f_clock: W(80, 80, '<circle cx="40" cy="40" r="34" fill="#fffdf6"/><circle cx="40" cy="40" r="34" fill="none" stroke-width="7" stroke="#b77b4b"/><path d="M40 40 V20 M40 40 L54 46" fill="none" stroke-width="4"/><circle cx="40" cy="40" r="3" fill="#3a2c22"/>', { wall: 1 }),
    f_frame: W(120, 100, '<rect x="6" y="6" width="108" height="88" rx="4" fill="#c99a5e"/><rect x="18" y="18" width="84" height="64" fill="#d6eee8"/><path d="M18 82 L46 52 L64 68 L80 56 L102 82Z" fill="#7fc05a" stroke-width="3"/><circle cx="84" cy="34" r="8" fill="#f6c445" stroke-width="3"/>', { wall: 1 }),
    f_table: W(150, 100, '<rect x="68" y="30" width="14" height="60" fill="#9a6a3f"/><ellipse cx="75" cy="92" rx="32" ry="6" fill="#9a6a3f"/><ellipse cx="75" cy="24" rx="70" ry="16" fill="#d9a86c"/>'),
    f_rug: W(300, 90, '<ellipse cx="150" cy="45" rx="144" ry="40" fill="#f2b0a0"/><ellipse cx="150" cy="45" rx="110" ry="28" fill="none" stroke="#fff6e8" stroke-width="6"/><ellipse cx="150" cy="45" rx="64" ry="15" fill="#f8d65b" stroke-width="3"/>', { flat: 1 }),
    f_teddy: W(90, 100, '<circle cx="24" cy="18" r="12" fill="#c98d55"/><circle cx="66" cy="18" r="12" fill="#c98d55"/><ellipse cx="45" cy="72" rx="34" ry="26" fill="#c98d55"/><circle cx="45" cy="34" r="26" fill="#c98d55"/><ellipse cx="45" cy="42" rx="11" ry="8" fill="#f3d9b1" stroke-width="3"/><g fill="#3a2c22" stroke="none"><circle cx="36" cy="30" r="3.5"/><circle cx="54" cy="30" r="3.5"/><circle cx="45" cy="39" r="3"/></g><path d="M38 72 h14" stroke="#e8463d" stroke-width="5"/>'),
    f_window: W(160, 140, '<rect x="14" y="8" width="132" height="110" rx="6" fill="#bfe6f3"/><circle cx="104" cy="40" r="14" fill="#fff4c2" stroke="none"/><path d="M80 8 V118 M14 62 H146" stroke-width="6" stroke="#fffdf6"/><rect x="14" y="8" width="132" height="110" rx="6" fill="none" stroke-width="6"/><path d="M4 4 Q24 70 10 132 H36 Q28 70 42 4Z M156 4 Q136 70 150 132 H124 Q132 70 118 4Z" fill="#f5a3c4"/>', { wall: 1 }),
    f_garland: W(240, 60, '<path d="M4 8 Q120 40 236 8" fill="none" stroke-width="3"/>' + [0, 1, 2, 3, 4, 5, 6].map(i => { const x = 22 + i * 32, y = 8 + 28 * Math.sin(Math.PI * (x / 240)) * .9; return `<path d="M${x - 12} ${y.toFixed(0)} L${x + 12} ${y.toFixed(0)} L${x} ${(y + 26).toFixed(0)}Z" fill="${['#e8463d', '#f6c445', '#5fb85a', '#4f9fe0', '#f07aa8'][i % 5]}" stroke-width="3"/>`; }).join(''), { wall: 1 }),
    f_lantern: W(60, 110, '<path d="M20 14 Q30 0 40 14" fill="none" stroke-width="4"/><rect x="8" y="14" width="44" height="84" rx="16" fill="#fbe08a"/><ellipse cx="30" cy="56" rx="12" ry="20" fill="#fff6c8" stroke="none"/><rect x="14" y="96" width="32" height="10" rx="3" fill="#8a5a34"/>'),
    f_snail: W(110, 110, '<ellipse cx="55" cy="100" rx="46" ry="8" fill="rgba(0,0,0,.15)" stroke="none"/><image href="IMG/logo.png" x="6" y="4" width="98" height="104"/>'),
    f_globe: W(80, 120, '<path d="M14 54 A30 30 0 0 0 66 76" fill="none" stroke="#b77b4b" stroke-width="6"/><circle cx="40" cy="46" r="30" fill="#7cc4e4"/><path d="M24 34 q10 -8 18 2 q-2 10 -12 10 z M44 58 q12 -4 16 6 q-8 8 -16 2z" fill="#7fc05a" stroke-width="3"/><path d="M40 80 V104" stroke-width="6"/><ellipse cx="40" cy="108" rx="24" ry="7" fill="#b77b4b"/>'),
    f_desk: W(200, 140, '<rect x="14" y="36" width="14" height="100" fill="#9a6a3f"/><rect x="118" y="40" width="70" height="96" rx="4" fill="#c98d55"/><path d="M118 72 H188 M118 104 H188" stroke-width="3"/><circle cx="153" cy="58" r="3" fill="#3a2c22"/><circle cx="153" cy="90" r="3" fill="#3a2c22"/><rect x="4" y="22" width="192" height="20" rx="4" fill="#d9a86c"/><rect x="30" y="4" width="34" height="20" fill="#4f9fe0"/><rect x="38" y="0" width="30" height="8" fill="#f6c445" stroke-width="3"/>'),
    f_fishbowl: W(90, 100, '<circle cx="45" cy="54" r="40" fill="#bfe6f3" opacity=".9"/><path d="M8 66 Q45 76 82 66 Q76 92 45 94 Q14 92 8 66Z" fill="#7cc4d4" stroke="none"/><path d="M36 52 q12 -10 22 0 q-10 10 -22 0z M58 52 l8 -6 v12z" fill="#f39a3c" stroke-width="3"/><ellipse cx="45" cy="16" rx="24" ry="6" fill="#e6f6fb"/><rect x="14" y="94" width="62" height="6" rx="3" fill="#8a5a34"/>'),
    f_guitar: W(70, 170, '<rect x="30" y="4" width="10" height="90" fill="#8a5a34"/><rect x="26" y="0" width="18" height="16" rx="3" fill="#5a3a26"/><circle cx="35" cy="112" r="24" fill="#e08a3c"/><circle cx="35" cy="140" r="30" fill="#e08a3c"/><circle cx="35" cy="122" r="8" fill="#3a2c22"/><path d="M33 10 V150 M37 10 V150" stroke-width="1.5"/>'),
    f_shelf: W(160, 220, '<rect x="6" y="4" width="148" height="212" rx="4" fill="#b77b4b"/><rect x="16" y="14" width="128" height="192" fill="#8a5a34"/><path d="M16 78 H144 M16 142 H144" stroke-width="6" stroke="#b77b4b"/>' + [[22, '#e8463d'], [36, '#4f9fe0'], [50, '#f6c445'], [70, '#5fb85a'], [86, '#f07aa8'], [104, '#7a6ad8'], [122, '#f39a3c']].map(([x, c], i) => `<rect x="${x}" y="${[30, 94, 158][i % 3]}" width="13" height="${[46, 46, 46][i % 3]}" fill="${c}" stroke-width="3"/><rect x="${x + 50 - (i * 6)}" y="${[30, 94, 158][(i + 1) % 3]}" width="13" height="46" fill="${c}" stroke-width="3"/>`).join('')),
    f_trophy: W(70, 110, '<path d="M14 10 H56 V36 Q56 64 35 66 Q14 64 14 36Z" fill="#f6c445"/><path d="M14 18 Q0 18 2 32 Q6 44 16 44 M56 18 Q70 18 68 32 Q64 44 54 44" fill="none" stroke-width="5"/><rect x="30" y="66" width="10" height="20" fill="#f6c445"/><rect x="16" y="84" width="38" height="22" rx="3" fill="#8a5a34"/>'),
    f_tv: W(180, 150, '<rect x="24" y="108" width="132" height="38" rx="4" fill="#c98d55"/><path d="M60 108 V146 M120 108 V146" stroke-width="3"/><rect x="10" y="6" width="160" height="100" rx="10" fill="#2f3340"/><rect x="22" y="16" width="136" height="80" rx="4" fill="#7cc4e4"/><path d="M22 76 L62 46 L92 70 L118 54 L158 82 V96 H22Z" fill="#7fc05a" stroke-width="3"/>'),
    f_sofa: W(260, 140, '<rect x="26" y="8" width="208" height="76" rx="22" fill="#e66a86"/><rect x="10" y="62" width="240" height="52" rx="14" fill="#f08aa0"/><rect x="4" y="44" width="38" height="72" rx="14" fill="#e66a86"/><rect x="218" y="44" width="38" height="72" rx="14" fill="#e66a86"/><path d="M130 66 V110" stroke-width="3"/><path d="M24 114 V134 M236 114 V134" stroke-width="8"/>'),
    f_piano: W(220, 180, '<rect x="10" y="8" width="200" height="120" rx="8" fill="#2a2a33"/><rect x="18" y="96" width="184" height="30" fill="#fffdf6"/>' + Array.from({ length: 12 }, (_, i) => `<rect x="${28 + i * 15}" y="96" width="8" height="18" fill="#2a2a33" stroke="none"/>`).join('') + '<rect x="18" y="126" width="184" height="12" fill="#2a2a33"/><path d="M28 138 V176 M192 138 V176" stroke-width="9" stroke="#2a2a33"/><rect x="70" y="24" width="80" height="44" rx="4" fill="#fffdf6"/><path d="M80 38 h60 M80 50 h50" stroke-width="2"/>')
  };
  /* Gemini 그림이 들어간 가구의 방 안 크기 [가로, 세로] (방은 1000×600) */
  G.ART_SIZE = {"f_bed": [225, 194], "f_chair": [100, 135], "f_clock": [90, 91], "f_frame": [110, 132], "f_lamp": [85, 136], "f_plant": [95, 149], "f_rug": [280, 95], "f_table": [150, 150], "f_teddy": [100, 127], "f_window": [170, 157], "f_garland": [240, 85], "f_lantern": [70, 127], "f_snail": [120, 103], "f_globe": [85, 118], "f_desk": [190, 141], "f_fishbowl": [95, 96], "f_guitar": [70, 150], "f_shelf": [150, 221], "f_trophy": [75, 92], "f_tv": [150, 176], "f_sofa": [240, 151], "f_piano": [190, 188]};
  G.furnSize = id => (G.hasArt(id) && G.ART_SIZE[id]) || [G.FURN[id].w, G.FURN[id].h];
  G.furnSvg = id => { const f = G.FURN[id]; if (!f) return ''; return `<svg viewBox="0 0 ${f.w} ${f.h}" class="furn-svg"><g stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${f.s.replace('IMG', G.IMG)}</g></svg>`; };
  G.furnArt = id => G.art(id, G.furnSvg(id), '');
  const WALL = {
    w_cream: '<rect width="1000" height="300" fill="#f8ecd2"/>',
    w_mint: '<rect width="1000" height="300" fill="#cdeee2"/>' + Array.from({ length: 60 }, (_, i) => `<circle cx="${(i % 12) * 86 + ((i / 12 | 0) % 2) * 43 + 20}" cy="${(i / 12 | 0) * 60 + 24}" r="6" fill="#fffdf6" opacity=".8"/>`).join(''),
    w_stripe: '<rect width="1000" height="300" fill="#fde3d6"/>' + Array.from({ length: 25 }, (_, i) => `<rect x="${i * 40}" width="20" height="300" fill="#f8cbb6"/>`).join(''),
    w_flower: '<rect width="1000" height="300" fill="#fff1f4"/>' + Array.from({ length: 40 }, (_, i) => { const x = (i % 10) * 100 + ((i / 10 | 0) % 2) * 50 + 25, y = (i / 10 | 0) * 72 + 30; return `<g fill="#f5a3c4"><circle cx="${x - 7}" cy="${y}" r="6"/><circle cx="${x + 7}" cy="${y}" r="6"/><circle cx="${x}" cy="${y - 7}" r="6"/><circle cx="${x}" cy="${y + 7}" r="6"/></g><circle cx="${x}" cy="${y}" r="4" fill="#f6c445"/>`; }).join(''),
    w_star: '<rect width="1000" height="300" fill="#2d3a6e"/>' + Array.from({ length: 34 }, (_, i) => star((i * 211 + (i % 5) * 37) % 1000, 22 + ((i * 7) % 13) * 20, 5 + (i % 3) * 3, '#fff4c2')).join(''),
    w_wood: '<rect width="1000" height="300" fill="#c98d55"/>' + Array.from({ length: 6 }, (_, i) => `<rect y="${i * 50}" width="1000" height="44" rx="20" fill="${i % 2 ? '#d9a06a' : '#c4874f'}"/>`).join('')
  };
  const FLOOR = {
    fl_wood: '<rect y="300" width="1000" height="300" fill="#d9a86c"/>' + Array.from({ length: 6 }, (_, i) => `<path d="M0 ${300 + i * 50} H1000" stroke="#c4904f" stroke-width="4"/>`).join('') + Array.from({ length: 24 }, (_, i) => `<path d="M${(i * 173) % 1000} ${300 + (i % 6) * 50} v50" stroke="#c4904f" stroke-width="4"/>`).join(''),
    fl_tile: '<rect y="300" width="1000" height="300" fill="#f4f7fa"/>' + Array.from({ length: 21 }, (_, i) => `<path d="M${i * 50} 300 V600" stroke="#b9d3e6" stroke-width="3"/>`).join('') + Array.from({ length: 6 }, (_, i) => `<path d="M0 ${300 + i * 50} H1000" stroke="#b9d3e6" stroke-width="3"/>`).join(''),
    fl_grass: '<rect y="300" width="1000" height="300" fill="#a9d27a"/>' + Array.from({ length: 50 }, (_, i) => `<path d="M${(i * 197) % 1000} ${330 + (i * 61) % 260} l6 -14 l6 14" fill="none" stroke="#7fb04f" stroke-width="4"/>`).join(''),
    fl_check: '<rect y="300" width="1000" height="300" fill="#fbe7a4"/>' + Array.from({ length: 120 }, (_, i) => { const c = i % 20, r = i / 20 | 0; return (c + r) % 2 ? `<rect x="${c * 50}" y="${300 + r * 50}" width="50" height="50" fill="#f3c46a"/>` : ''; }).join(''),
    fl_carpet: '<rect y="300" width="1000" height="300" fill="#d0604f"/><rect x="30" y="320" width="940" height="270" fill="none" stroke="#f6c445" stroke-width="8" stroke-dasharray="20 12"/>',
    fl_stone: '<rect y="300" width="1000" height="300" fill="#d9d4c7"/>' + Array.from({ length: 40 }, (_, i) => `<ellipse cx="${(i * 131) % 1000}" cy="${320 + (i * 47) % 270}" rx="${30 + (i % 4) * 6}" ry="${16 + (i % 3) * 4}" fill="#c3bcab"/>`).join('')
  };
  // 벽지·바닥 그림: 세 장을 이어 붙이고 가운데 장은 좌우로 뒤집어서 이음매가 보이지 않게 해요.
  const artBand = (id, y) => {
    const src = `${G.IMG}/art/${id}.png`;
    if (id === 'fl_carpet') return `<image href="${src}" y="${y}" width="1000" height="300" preserveAspectRatio="none"/>`;
    const t = 1000 / 3;
    return `<svg x="0" y="${y}" width="1000" height="300" viewBox="0 0 1000 300" preserveAspectRatio="none"><image href="${src}" x="-1" y="${(300 - t) / 2}" width="${t + 2}" height="${t}" preserveAspectRatio="none"/><image href="${src}" x="${-2 * t - 1}" y="${(300 - t) / 2}" width="${t + 2}" height="${t}" preserveAspectRatio="none" transform="scale(-1 1)"/><image href="${src}" x="${2 * t - 1}" y="${(300 - t) / 2}" width="${t + 2}" height="${t}" preserveAspectRatio="none"/></svg>`;
  };
  G.roomBg = (wall, floor) => `<svg class="roombg" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
    ${G.hasArt(wall) ? artBand(wall, 0) : (WALL[wall] || WALL.w_cream)}
    ${G.hasArt(floor) ? artBand(floor, 300) : (FLOOR[floor] || FLOOR.fl_wood)}
    <rect y="292" width="1000" height="16" fill="#fffdf6" opacity=".85"/><path d="M0 308 H1000" stroke="${O}" stroke-width="3" opacity=".35"/></svg>`;
  G.swatchSvg = (cat, id) => cat === 'wall' ? `<svg viewBox="0 0 300 300" class="sw">${G.hasArt(id) ? `<image href="${G.IMG}/art/${id}.png" width="300" height="300" preserveAspectRatio="xMidYMid slice"/>` : (WALL[id] || '')}</svg>`
    : `<svg viewBox="0 300 300 300" class="sw">${G.hasArt(id) ? `<image href="${G.IMG}/art/${id}.png" y="300" width="300" height="300" preserveAspectRatio="xMidYMid slice"/>` : (FLOOR[id] || '')}</svg>`;

  /* ───── 도감 (물고기·나무 열매·곤충) ───── */
  const fruit = (c, leaf = '#5fb85a') => `<circle cx="32" cy="36" r="20" fill="${c}"/><path d="M32 16 q2 -8 8 -10" fill="none" stroke-width="3"/><path d="M34 14 q10 -8 18 0 q-8 8 -18 0z" fill="${leaf}" stroke-width="3"/><ellipse cx="24" cy="30" rx="5" ry="7" fill="#fff" opacity=".5" stroke="none"/>`;
  const bug = (c, w = '#fff', sp = '') => `<ellipse cx="18" cy="26" rx="14" ry="10" fill="${w}" opacity=".9" transform="rotate(-25 18 26)"/><ellipse cx="46" cy="26" rx="14" ry="10" fill="${w}" opacity=".9" transform="rotate(25 46 26)"/><ellipse cx="32" cy="38" rx="11" ry="18" fill="${c}"/>${sp}<circle cx="32" cy="18" r="7" fill="#3a2c22"/><path d="M28 12 l-6 -8 M36 12 l6 -8" fill="none" stroke-width="3"/>`;
  const fish = (c, s = 1) => `<g transform="translate(32 34) scale(${s}) translate(-32 -34)"><path d="M10 34 Q24 16 44 26 L58 16 V52 L44 42 Q24 52 10 34Z" fill="${c}"/><circle cx="20" cy="31" r="3" fill="#3a2c22" stroke="none"/><path d="M30 28 q4 6 0 12" fill="none" stroke-width="2.5"/></g>`;
  const CDRAW = {
    apple: fruit('#e8463d'), peach: fruit('#f7a8a0'), pear: fruit('#e3d16a'), orange: fruit('#f39a3c'),
    cherry: '<path d="M22 40 Q30 14 40 8 M42 42 Q40 20 40 8" fill="none" stroke-width="3"/><circle cx="22" cy="44" r="12" fill="#d8333e"/><circle cx="42" cy="46" r="12" fill="#d8333e"/><path d="M40 8 q10 -6 16 2 q-8 6 -16 -2z" fill="#5fb85a" stroke-width="3"/>',
    leaf: '<path d="M12 52 Q10 14 52 10 Q54 50 12 52Z" fill="#7fc05a"/><path d="M12 52 L44 20" fill="none" stroke-width="3"/>',
    goldapple: fruit('#f2c230', '#f6e08a') + star(52, 14, 7, '#fff4c2'),
    butterfly: bug('#3a2c22', '#f6c445'), ladybug: bug('#e8463d', '#fff', '<g fill="#3a2c22" stroke="none"><circle cx="27" cy="36" r="3"/><circle cx="37" cy="44" r="3"/><circle cx="36" cy="32" r="2.5"/></g>'),
    cicada: bug('#6b5a3a', '#d9f0f5'), beetle: '<path d="M22 12 q-8 -6 -4 -10 M42 12 q8 -6 4 -10" fill="none" stroke-width="4"/>' + bug('#5a3a26', 'none'), firefly: bug('#3a3a3a', '#d9f0f5', '<circle cx="32" cy="50" r="7" fill="#fbf38a" stroke="none"/>'),
    minnow: fish('#b9c7cf', .7), chub: fish('#9fc0d8', .85), crucian: fish('#c9a25a', .95), carp: fish('#d98a4a', 1.05), catfish: fish('#6b6b5a', 1.1) + '<path d="M10 36 q-6 6 -8 12 M12 32 q-8 0 -10 -4" fill="none" stroke-width="2.5"/>',
    goldfish: fish('#f39a3c', .8), trout: fish('#9fc0d8', 1.05) + '<path d="M18 34 Q32 30 46 34" fill="none" stroke="#f07aa8" stroke-width="5"/>',
    snail: '<image href="IMG/logo.png" x="6" y="4" width="52" height="56"/>',
    crayfish: '<ellipse cx="32" cy="40" rx="10" ry="18" fill="#d8453b"/><path d="M24 26 q-14 -10 -10 -20 q8 2 10 10 M40 26 q14 -10 10 -20 q-8 2 -10 10" fill="#d8453b" stroke-width="3"/><path d="M26 58 h12" stroke-width="4"/>',
    boot: '<path d="M18 8 H40 V40 H56 Q60 54 50 56 H18Z" fill="#6b7d2f"/>',
    can: '<rect x="18" y="12" width="28" height="42" rx="4" fill="#b9c7cf"/><path d="M18 24 H46 M18 42 H46" stroke-width="3"/>'
  };
  G.collectSvg = id => G.art('c_' + id, `<svg viewBox="0 0 64 64" class="col"><g stroke="${O}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${(CDRAW[id] || '').replace('IMG', G.IMG)}</g></svg>`, '');

  /* ───── 문구점·슈퍼 물건 그림 ───── */
  const GDRAW = {
    pencil: '<g transform="rotate(-40 32 32)"><rect x="26" y="6" width="12" height="40" fill="#f6c445"/><rect x="26" y="40" width="12" height="8" fill="#f5a3c4"/><path d="M26 6 L32 -6 L38 6Z" fill="#f3d9b1"/></g>',
    eraser: '<rect x="10" y="20" width="44" height="26" rx="5" fill="#fffdf6" transform="rotate(-10 32 33)"/><rect x="10" y="20" width="22" height="26" rx="5" fill="#4f9fe0" transform="rotate(-10 32 33)"/>',
    sticker: star(32, 32, 24, '#f6c445', O) + '<path d="M26 34 q6 6 12 0" fill="none" stroke-width="3"/>',
    jelly: '<circle cx="22" cy="16" r="7" fill="#f07aa8"/><circle cx="42" cy="16" r="7" fill="#f07aa8"/><ellipse cx="32" cy="38" rx="18" ry="20" fill="#f07aa8"/><circle cx="32" cy="24" r="13" fill="#f07aa8"/>',
    candy: '<path d="M8 22 L18 32 L8 42Z M56 22 L46 32 L56 42Z" fill="#f6c445"/><circle cx="32" cy="32" r="15" fill="#f07aa8"/><path d="M22 26 Q32 34 42 26 M22 36 Q32 44 42 36" fill="none" stroke="#fff" stroke-width="3"/>',
    snack: '<path d="M14 8 H50 L46 58 H18Z" fill="#e8463d"/><path d="M14 8 Q32 16 50 8 M18 58 Q32 50 46 58" fill="none" stroke-width="3"/><circle cx="32" cy="32" r="9" fill="#f6c445"/>',
    juice: '<rect x="16" y="16" width="30" height="42" rx="3" fill="#f39a3c"/><path d="M38 16 L44 4 H50" fill="none" stroke-width="3"/><circle cx="31" cy="38" r="8" fill="#fff4c2"/>',
    notebook: '<rect x="12" y="8" width="40" height="50" rx="3" fill="#4f9fe0"/><path d="M18 8 V58" stroke-width="3"/><rect x="24" y="18" width="22" height="10" fill="#fff" stroke-width="2"/>',
    ticket: '<path d="M6 18 H58 V28 a5 5 0 0 0 0 10 V48 H6 V38 a5 5 0 0 0 0 -10Z" fill="#f6c445"/><path d="M40 18 V48" stroke-dasharray="3 4"/>',
    gift: '<rect x="10" y="26" width="44" height="32" rx="3" fill="#e8463d"/><rect x="6" y="18" width="52" height="12" rx="3" fill="#e8463d"/><path d="M32 18 V58" stroke="#f6c445" stroke-width="6"/><path d="M32 18 q-14 -16 -18 -4 q4 6 18 4 q14 2 18 -4 q-4 -12 -18 4" fill="none" stroke-width="3"/>'
  };
  G.GOODS_ICONS = Object.keys(GDRAW);
  G.goodsSvg = k => G.art('g_' + k, `<svg viewBox="0 0 64 64" class="col"><g stroke="${O}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${GDRAW[k] || GDRAW.gift}</g></svg>`, '');

  /* 다슬기 로고 */
  G.logo = (cls = '') => `<img class="logo ${cls}" src="${G.IMG}/logo.png" alt="가람슬기 다슬기 로고" width="224" height="240">`;

  /* ───── 학급회의 화면 (학생 사이트와 관리실 큰 화면이 같이 써요) ───── */
  G.MT = (() => {
  const { esc, icon, face } = G;
  const ball = (n, hit) => `<span class="ball ${hit ? 'hit' : ''}">${n}</span>`;
const MEET_ST = [['oath', '국민의례', 'flag'], ['anthem', '애국가 제창', 'music'], ['review', '이번 달 돌아보기', 'search'], ['think', '다음 달 생활목표 생각하기', 'talk'], ['decide', '다음 달 생활목표 정하기', 'star'],
  ['method', '생활목표 실천 방법', 'pencil'], ['agenda', '학급 토의 사항', 'talk'], ['dept', '학급 부서 전달사항', 'book'], ['lotto', '복권 추첨', 'ticket'], ['teacher', '선생님의 한마디', 'heart']];
const MEET_TXT = {
  oath: '나는 자랑스러운 태극기 앞에\n자유롭고 정의로운 대한민국의\n무궁한 영광을 위하여\n충성을 다할 것을 굳게 다짐합니다.',
  anthem: '동해물과 백두산이 마르고 닳도록\n하느님이 보우하사 우리나라 만세\n무궁화 삼천리 화려 강산\n대한 사람 대한으로 길이 보전하세',
  review: ['이번 달 생활목표 잘 지켜진 점 발표하기', '생활목표 잘 안 지켜진 점 발표하기', '어떻게 했다면 더 잘 지켜졌을까요?'],
  think: ['이번 달을 되돌아보며 필요한 목표를 생각해요.', '우리 학급에는 어떤 목표가 필요할까요?', '다양한 의견을 손 들고 자유롭게 발표해요.'],
  decide: ['다음 달 우리 학급의 생활목표를 발표해 봅시다.', '친구들의 의견을 살펴본 뒤 다수결로 다음 달 생활목표를 정해요.'],
  method: ['다음 달 생활목표를 실천하기 위한 구체적인 방법을 정해 봅시다.', '어떻게 해야 우리가 잘 지킬 수 있을까요?'],
  agenda: ['학급에 필요한 규칙이 있다면 다 같이 토의해요.', '학급 규칙에 건의할 사항을 자유롭게 발표해요.', '친구들과 같이 해결해야 할 일이 있다면 공유해요.'],
  dept: ['각 부서의 장은 나와 이번 달 부서의 목표를 전달해요.']
};
const KIND_T = { good: '잘 지켜진 점', bad: '잘 안 지켜진 점', better: '더 잘 지키려면', goal: '목표 의견', method: '실천 방법', agenda: '토의할 일', talk: '전달·의견' };
const checks = L => `<ul class="checks">${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const noteCard = (q, extra = '') => `<div class="note ${q.st === '채택' ? 'ok' : ''}">${q.st === '채택' ? '<span class="pill good">채택</span> ' : ''}${esc(q.text)}<div class="who">${esc(q.name)}${q.mine ? ` · <button class="linkbtn" data-act="mDel" data-v="${q.id}">지우기</button>` : ''}</div>${extra}</div>`;
const postBox = (mid, kind, ph, n) => `<div class="row" style="margin:8px 0 10px"><input id="mp_${kind}" maxlength="80" placeholder="${esc(ph)}" aria-label="${esc(KIND_T[kind])}" style="flex:1 1 220px"><button class="sm" data-act="mPost" data-v="${kind}" data-mid="${mid}">붙이기</button></div>${n >= 3 ? '<p class="small mute" style="margin:-4px 0 8px">여기에는 3개까지 붙일 수 있어요.</p>' : ''}`;
function stepper(stage) {
  const i = MEET_ST.findIndex(x => x[0] === stage);
  return `<div class="stepper" aria-label="회의 순서">${MEET_ST.map(([k, n], j) => `<span class="${j === i ? 'on' : j < i ? 'done' : ''}" ${j === i ? 'aria-current="step"' : ''}>${j + 1}. ${esc(n)}</span>`).join('')}</div>`;
}
function stageBody(m, M, who) {
  // who: 'student' | 'screen' (선생님 큰 화면에서도 같은 모양을 써요)
  const st = m.stage, P = m.posts.filter(q => q.stage === st && q.st !== '숨김'), T = m.tally || {}, my = m.my || {}, S_ = who === 'student';
  const mineN = k => P.filter(q => q.kind === k && q.mine).length;
  const col = (k, ph) => `<div class="card"><h4 style="margin:0">${esc(KIND_T[k])}</h4>${S_ ? postBox(m.id, k, ph, mineN(k)) : ''}<div class="notes">${P.filter(q => q.kind === k).map(q => noteCard(q)).join('') || '<p class="mute small">아직 없어요.</p>'}</div></div>`;
  if (st === 'oath' || st === 'anthem') return `<div class="card big-text"><p class="oath">${esc(MEET_TXT[st]).replace(/\n/g, '<br>')}</p>${st === 'oath' ? '<p class="mute" style="text-align:center;margin:0">태극기를 바라보며 오른손을 왼쪽 가슴에 얹어요.</p>' : '<p class="mute" style="text-align:center;margin:0">모두 일어나 1절을 불러요.</p>'}</div>`;
  if (st === 'review') {
    const o = T.ox?.O || 0, x = T.ox?.X || 0;
    return `<div class="card"><p class="jua" style="font-size:24px;text-align:center;margin:0 0 4px">우리가 우리의 목표를 잘 지켰나요?</p>
      <p style="text-align:center;margin:0 0 14px">이번 달 생활목표: <b>${esc(m.res?.before || M.goalNow || '')}</b></p>
      <div class="ox">${S_ ? `<button class="o" data-act="mVote" data-tg="ox" data-v="O" data-mid="${m.id}" aria-pressed="${my.ox === 'O'}" aria-label="잘 지켰어요">O</button><button class="x" data-act="mVote" data-tg="ox" data-v="X" data-mid="${m.id}" aria-pressed="${my.ox === 'X'}" aria-label="잘 못 지켰어요">X</button>` : `<div class="o">O</div><div class="x">X</div>`}</div>
      <p style="text-align:center;font-size:20px;margin:12px 0 0"><b class="plus">O ${o}명</b> · <b class="minus">X ${x}명</b></p></div>
      ${checks(MEET_TXT.review)}<div class="grid3">${col('good', '예: 고운 말을 많이 썼어요')}${col('bad', '예: 복도에서 뛰는 친구가 있었어요')}${col('better', '예: 서로 알려 주면 좋겠어요')}</div>`;
  }
  if (st === 'think') return `${checks(MEET_TXT.think)}${col('goal', '예: 친구에게 먼저 인사하기')}`;
  if (st === 'decide') {
    const ideas = m.posts.filter(q => q.stage === 'think' && q.st !== '숨김'), tot = Math.max(1, ...ideas.map(q => T.goal?.[q.id] || 0));
    return `${checks(MEET_TXT.decide)}${m.res?.goal ? `<div class="card good" style="margin-bottom:12px"><p class="jua" style="font-size:24px;margin:0">다음 달 생활목표: ${esc(m.res.goal)}</p></div>` : ''}
      <div class="card"><h4 style="margin:0 0 10px">${S_ ? '마음에 드는 목표 하나를 골라요' : '투표 결과'}</h4><div class="votes">${ideas.map(q => { const n = T.goal?.[q.id] || 0; return S_
        ? `<button class="vote" data-act="mVote" data-tg="goal" data-v="${q.id}" data-mid="${m.id}" aria-pressed="${my.goal === q.id}"><i style="width:${n / tot * 100}%"></i><span>${esc(q.text)}</span><b>${n}표</b></button>`
        : `<div class="vote"><i style="width:${n / tot * 100}%"></i><span>${esc(q.text)}</span><b>${n}표</b></div>`; }).join('') || '<p class="mute">앞 순서에서 나온 목표 의견이 없어요.</p>'}</div></div>`;
  }
  if (st === 'method') return `${checks(MEET_TXT.method)}${m.res?.goal ? `<p class="jua" style="font-size:22px">다음 달 생활목표: ${esc(m.res.goal)}</p>` : ''}${col('method', '예: 고운 말을 쓴 친구를 칭찬해요')}`;
  if (st === 'agenda') return `${checks(MEET_TXT.agenda)}<div class="card"><h4 style="margin:0">토의할 일</h4>${S_ ? postBox(m.id, 'agenda', '예: 금요일마다 자리를 바꿔요', mineN('agenda')) : ''}
    <div class="notes">${P.map(q => { const t = T[q.id] || {}; return noteCard(q, `<div class="row" style="margin-top:8px">${S_
      ? `<button class="sm ${my[q.id] === '찬' ? '' : 'ghost'}" data-act="mVote" data-tg="${q.id}" data-v="찬" data-mid="${m.id}" aria-pressed="${my[q.id] === '찬'}">찬성 ${t['찬'] || 0}</button><button class="sm ${my[q.id] === '반' ? 'coral' : 'ghost'}" data-act="mVote" data-tg="${q.id}" data-v="반" data-mid="${m.id}" aria-pressed="${my[q.id] === '반'}">반대 ${t['반'] || 0}</button>`
      : `<span class="pill good">찬성 ${t['찬'] || 0}</span><span class="pill bad">반대 ${t['반'] || 0}</span>`}</div>`); }).join('') || '<p class="mute small">아직 없어요.</p>'}</div></div>`;
  if (st === 'dept') return `${checks(MEET_TXT.dept)}<div class="grid">${M.depts.map(d => deptCard(d)).join('')}</div>`;
  if (st === 'lotto') { const L = M.lotto.last; return `<div class="card" style="text-align:center"><p class="jua" style="font-size:26px;margin:0">이번 달 행운의 번호는?!</p>
    ${L ? `<p style="margin:10px 0 4px">제${L.round}회 당첨 번호</p><p class="balls" style="justify-content:center">${L.nums.map(n => ball(n, true)).join('')}</p><p class="mute">당첨된 친구 ${L.wins.length}명${L.wins.length && L.wins.length < 8 ? ` · ${L.wins.map(w => esc(w.name)).join(', ')}` : ''}</p>` : '<p class="mute">선생님이 관리실에서 추첨해요.</p>'}
    <p class="small mute" style="margin:6px 0 0">지금 제${M.lotto.round}회 로또를 팔고 있어요.</p></div>`; }
  if (st === 'teacher') return `<div class="chalk">${esc(m.say || '선생님이 한마디를 준비하고 있어요…')}</div>`;
  return '';
}
function deptCard(d, full, o = {}) {
  return `<article class="card dcard"><div class="head"><div class="badge">${icon(d.icon)}</div><div><h3 style="margin:0">${esc(d.name)}</h3><span class="small mute">부서장 ${esc(d.headName || '아직 없어요')}</span></div></div>
    <p style="margin:8px 0 4px"><b>이번 달 목표</b> ${esc(d.goal || '부서 회의에서 정해요')}</p>${d.note ? `<p style="margin:0" class="small"><b>전달</b> ${esc(d.note)}</p>` : ''}
    ${full ? `<div class="people" style="margin-top:8px">${d.members.map(x => `<span class="chip">${o.look ? face(o.look(x.sid)) : ''}${esc(x.name)} · ${esc(x.role || (o.job ? o.job(x.j) : ''))}${x.sid === d.head ? ' <b>(부서장)</b>' : ''}</span>`).join('') || '<span class="mute small">이번 달 부서원이 아직 없어요.</span>'}</div>` : ''}</article>`;
}
function minutesHtml(x) {
  const r = x.res || {};
  if (x.kind === '부서') return `<p><b>부서 목표</b> ${esc(r.goal || '-')}</p>${r.note ? `<p><b>전달</b> ${esc(r.note)}</p>` : ''}
    ${(r.ideas || []).length ? `<p class="small"><b>목표 의견</b> ${r.ideas.map(i => `${esc(i.text)} (${i.n})`).join(' · ')}</p>` : ''}${(r.talk || []).length ? `<p class="small"><b>부서 의견</b> ${r.talk.map(i => esc(i.text)).join(' · ')}</p>` : ''}<p class="small mute">정리: ${esc(r.by || '')}</p>`;
  const rv = r.review || {}, li = L => L && L.length ? `<ul>${L.map(t => `<li>${esc(typeof t === 'string' ? t : t.text)}</li>`).join('')}</ul>` : '<p class="mute small">없음</p>';
  return `<div class="mins"><h4>이번 달 돌아보기</h4><p>생활목표 「${esc(r.before || '')}」를 잘 지켰나요? <b class="plus">O ${rv.O || 0}명</b> · <b class="minus">X ${rv.X || 0}명</b></p>
    <div class="grid3"><div><b>잘 지켜진 점</b>${li(rv.good)}</div><div><b>잘 안 지켜진 점</b>${li(rv.bad)}</div><div><b>더 잘 지키려면</b>${li(rv.better)}</div></div>
    <h4>다음 달 생활목표</h4><p class="jua" style="font-size:20px;margin:4px 0">${esc(r.goal || '정하지 않았어요')}</p>${(r.ideas || []).length ? `<p class="small">나온 의견: ${r.ideas.map(i => `${esc(i.text)} (${i.n}표)`).join(' · ')}</p>` : ''}
    <h4>실천 방법</h4>${li(r.methods)}
    <h4>학급 토의 사항</h4>${(r.agenda || []).length ? `<ul>${r.agenda.map(a => `<li>${esc(a.text)} — 찬성 ${a.y} · 반대 ${a.n}${a.ok ? ' <span class="pill good">채택</span>' : ''}</li>`).join('')}</ul>` : '<p class="mute small">없음</p>'}
    <h4>부서 전달사항</h4><ul>${(r.depts || []).map(d => `<li><b>${esc(d.name)}</b>${d.head ? ` (${esc(d.head)})` : ''}: ${esc(d.goal || '-')}${d.note ? ` / ${esc(d.note)}` : ''}</li>`).join('')}</ul>
    ${(r.lotto || []).length ? `<h4>복권 추첨</h4><p>${r.lotto.map(l => `제${l.round}회 ${l.nums.join(', ')} (당첨 ${l.wins}명)`).join(' · ')}</p>` : ''}
    ${r.say ? `<h4>선생님의 한마디</h4><p>${esc(r.say)}</p>` : ''}<p class="small mute">참여한 친구 ${r.people || 0}명</p></div>`;
}

  /* 회의록 문서: 새 창에 A4 한 장 모양으로 열어 인쇄하거나 PDF로 저장해요 */
  function minutesDoc(x, o = {}) {
    const r = x.res || {}, V = esc(o.village || '가람슬기'), snail = new URL(`${G.IMG}/logo.png`, location.href).href;
    const tr = (...cells) => `<tr>${cells.join('')}</tr>`, th = (t, w) => `<th${w ? ` style="width:${w}"` : ''}>${t}</th>`, td = (t, cls = '') => `<td class="${cls}">${t === '' || t == null ? '&nbsp;' : t}</td>`;
    const lines = L => (L || []).length ? L.map(t => `<div>· ${esc(typeof t === 'string' ? t : t.text)}</div>`).join('') : '<span class="mute">없음</span>';
    let body = '';
    if (x.kind === '학급') {
      const rv = r.review || {};
      body = `<table class="info">${tr(th('회의', '13%'), td(esc(x.title)), th('날짜', '13%'), td(esc(x.d)))}${tr(th('참여한 친구'), td(`${r.people || 0}명`), th('진행'), td(`대통령 ${esc(o.teacher || '')}`))}</table>
        <h2>1. 국민의례 · 애국가 제창</h2><p>☑ 국기에 대한 맹세　　☑ 애국가 1절 제창</p>
        <h2>2. 이번 달 돌아보기</h2><table class="kv">${tr(th('이번 달 생활목표', '24%'), td(esc(r.before || '')))}${tr(th('목표를 잘 지켰나요?'), td(`O ${rv.O || 0}명　　X ${rv.X || 0}명`))}${tr(th('잘 지켜진 점'), td(lines(rv.good)))}${tr(th('잘 안 지켜진 점'), td(lines(rv.bad)))}${tr(th('더 잘 지키려면'), td(lines(rv.better)))}</table>
        <h2>3. 다음 달 생활목표 정하기</h2><table>${tr(th('번호', '10%'), th('나온 의견'), th('표 수', '14%'))}${(r.ideas || []).map((i, k) => tr(td(k + 1, 'sub'), td(esc(i.text)), td(`${i.n}표`))).join('') || tr(td('', 'sub'), td('<span class="mute">없음</span>'), td(''))}</table>
        <table class="kv" style="margin-top:6px">${tr(th('정한 생활목표', '24%'), td(`<b>${esc(r.goal || '')}</b>`))}</table>
        <h2>4. 생활목표 실천 방법</h2><table>${tr(th('번호', '10%'), th('어떻게 하면 잘 지킬 수 있을까요?'))}${(r.methods || []).map((m, k) => tr(td(k + 1, 'sub'), td(esc(m.text) + (m.ok ? ' <span class="ok">채택</span>' : '')))).join('') || tr(td('', 'sub'), td('<span class="mute">없음</span>'))}</table>
        <h2>5. 학급 토의 사항</h2><table>${tr(th('토의할 일'), th('제안한 사람', '16%'), th('찬성', '10%'), th('반대', '10%'), th('결과', '14%'))}${(r.agenda || []).map(a => tr(td(esc(a.text)), td(esc(a.name || '')), td(a.y), td(a.n), td(a.ok ? '<span class="ok">채택</span>' : '-'))).join('') || tr(td('<span class="mute">없음</span>'), td(''), td(''), td(''), td(''))}</table>
        <h2>6. 학급 부서 전달사항</h2><table>${tr(th('부서', '16%'), th('부서장', '13%'), th('이번 달 부서 목표', '33%'), th('전달할 말'))}${(r.depts || []).map(d => tr(td(esc(d.name), 'sub'), td(esc(d.head || '')), td(esc(d.goal || '')), td(esc(d.note || '')))).join('')}</table>
        <h2>7. 복권 추첨</h2><table>${tr(th('회차', '16%'), th('당첨 번호'), th('당첨된 친구', '20%'))}${(r.lotto || []).map(l => tr(td(`제${l.round}회`), td(l.nums.map(n => `<span class="ball">${n}</span>`).join(' ')), td(`${l.wins}명`))).join('') || tr(td(''), td('<span class="mute">이번 회의에서는 추첨하지 않았어요</span>'), td(''))}</table>
        <h2>8. 선생님의 한마디</h2><div class="say">${esc(r.say || '').replace(/\n/g, '<br>') || '&nbsp;'}</div>
        <p class="sign">기록　${esc(x.d)}　　　　확인 대통령　<u>${'&nbsp;'.repeat(24)}</u> (서명)</p>`;
    } else {
      body = `<table class="info">${tr(th('부서', '18%'), td(`<b>${esc(o.dept || r.dept || '')}</b>`), th('날짜', '13%'), td(esc(x.d)))}${tr(th('회의'), td(esc(x.title)), th('정리'), td(esc(r.by || '')))}</table>
        <h2>1. 이번 달 부서 목표 의견</h2><table>${tr(th('번호', '9%'), th('목표 의견'), th('낸 사람', '18%'), th('찬성 ♥', '13%'))}${(r.ideas || []).map((i, k) => tr(td(k + 1, 'sub'), td(esc(i.text)), td(esc(i.name || '')), td(i.n))).join('') || tr(td('', 'sub'), td('<span class="mute">없음</span>'), td(''), td(''))}</table>
        <table class="kv" style="margin-top:6px">${tr(th('정한 부서 목표', '20%'), td(`<b>${esc(r.goal || '')}</b>`))}</table>
        <h2>2. 부서 의견</h2><table>${tr(th('번호', '9%'), th('의견'), th('낸 사람', '18%'), th('찬성 ♥', '13%'))}${(r.talk || []).map((i, k) => tr(td(k + 1, 'sub'), td(esc(i.text)), td(esc(i.name || '')), td(i.n))).join('') || tr(td('', 'sub'), td('<span class="mute">없음</span>'), td(''), td(''))}</table>
        <h2>3. 학급회의에서 전할 말</h2><div class="say">${esc(r.note || '').replace(/\n/g, '<br>') || '&nbsp;'}</div>
        <p class="sign">부서장　<u>${'&nbsp;'.repeat(20)}</u> (서명)　　　　확인 선생님　<u>${'&nbsp;'.repeat(20)}</u> (서명)</p>`;
    }
    const title = `${V} ${x.kind === '학급' ? '학급회의록' : '부서회의록'}`;
    return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${title} - ${esc(x.title)}</title>
<style>
@page{size:A4;margin:14mm 16mm}
*{box-sizing:border-box}body{margin:0;background:#eee;font:14px/1.55 "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#2d291e}
.page{width:210mm;min-height:297mm;margin:16px auto;background:#fff;padding:14mm 16mm;box-shadow:0 2px 10px rgba(0,0,0,.15)}
header{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:8px}
h1{font-size:26px;margin:0;color:#4a3b12}header p{margin:2px 0 0;color:#6b634c;font-size:13px}header img{width:78px;height:auto}
h2{font-size:15px;color:#8a5a00;margin:14px 0 5px;break-after:avoid}
table{width:100%;border-collapse:collapse;break-inside:avoid}th,td{border:1px solid #b89b5e;padding:5px 8px;text-align:left;vertical-align:middle}
th{background:#fff1a8;font-weight:600;white-space:nowrap}td.sub{background:#fff9dd;width:10%}
td{min-height:26px}.kv td{height:30px}.mute{color:#9b927a}.ok{display:inline-block;background:#dcf1d3;color:#2f6b39;border-radius:10px;padding:0 8px;font-size:12px}
.ball{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;border:2px solid #e8655a;font-weight:700;font-size:13px}
.say{border:1px solid #b89b5e;border-radius:4px;padding:10px 12px;min-height:56px;background:#fffdf6}
.sign{margin-top:16px;text-align:right}
.bar{position:sticky;top:0;background:#3f3210;color:#fff;padding:10px;text-align:center}.bar button{font-size:16px;padding:8px 18px;border:0;border-radius:10px;background:#f5d33f;color:#3f3210;cursor:pointer;margin:0 4px}
@media print{body{background:#fff}.page{margin:0;width:auto;min-height:0;padding:0;box-shadow:none}.bar{display:none}}
</style></head><body><div class="bar"><button onclick="print()">인쇄하기 · PDF로 저장</button><button onclick="close()">닫기</button></div>
<div class="page"><header><div><h1>${title}</h1><p>마을 관청 · ${x.kind === '학급' ? '학급회의' : '부서 회의'} 기록</p></div><img src="${snail}" alt="다슬기"></header>${body}</div></body></html>`;
  }
  function openDoc(x, o) {
    const w = window.open('', '_blank');
    if (!w) { G.toast('새 창이 막혔어요. 브라우저에서 팝업을 허용해 주세요.', true); return; }
    w.document.open(); w.document.write(minutesDoc(x, o)); w.document.close();
  }

  return { MEET_ST, MEET_TXT, KIND_T, checks, noteCard, postBox, stepper, stageBody, deptCard, minutesHtml, minutesDoc, openDoc };
  })();

  /* ───── 학교 (학생 사이트와 관리실이 같이 써요) ───── */
  G.SC = (() => {
    const { esc, icon } = G;
    const st = { tab: 'mine', round: '', date: '', item: '' };
    const TABS = [['lib', '도서관', 'book', '사서교사'], ['kor', '받아쓰기', 'pencil', '국어교사'], ['math', '수학익힘', 'math', '수학교사'], ['nut', '급식', 'bowl', '영양교사'], ['fit', '체력', 'dumbbell', '트레이너'], ['wea', '날씨', 'weather', '기상캐스터'], ['cns', '상담 일지', 'talk', '상담교사']];
    const SKY = ['맑음', '구름 조금', '흐림', '비', '눈'], DUST = ['좋음', '보통', '나쁨', '매우 나쁨'], TOPIC = ['친구 관계', '공부', '가족', '기분', '기타'];
    const dateIn = D => `<label class="row small" style="gap:6px">날짜 <input type="date" id="scDate" value="${esc(st.date || D.today)}" style="width:auto;min-height:40px"></label>`;
    const day = D => st.date || D.today;
    const stuSel = (ctx, sel = '', blank = '— 친구 고르기 —') => `<option value="">${blank}</option>` + ctx.students.map(s => `<option value="${esc(s.id)}" ${s.id === sel ? 'selected' : ''}>${s.no}번 ${esc(s.name)}</option>`).join('');
    const nm = (ctx, id) => ctx.students.find(s => s.id === id)?.name || '';
    const ruleTxt = R => `받아쓰기 100점 꿈 ${R.d100} · 90점 이상 꿈 ${R.d90} · 한 달에 책 ${R.bookN}권마다 꿈 ${R.bookP} · 수학익힘 ${R.hwN}번 완료마다 꿈 ${R.hwP} · 급식 ${R.mealN}번 다 먹을 때마다 꿈 ${R.mealP} · 체력 최고 기록 꿈 ${R.fitP}`;
    function newsCards(D) {
      const n = D.news.find(x => x.d === D.today) || {}, m = n.meal, w = n.weather;
      return `<div class="grid2"><div class="card"><h3 style="margin-top:0">${icon('bowl')} 오늘 급식</h3>${m ? `<p class="big" style="margin:0">${esc(m.menu).replace(/,\s*/g, ' · ')}</p>${m.note ? `<p class="small mute" style="margin:6px 0 0">${esc(m.note)}</p>` : ''}` : '<p class="mute" style="margin:0">영양교사가 아직 안 올렸어요.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">${icon('weather')} 오늘 날씨</h3>${w ? `<p class="big" style="margin:0">${esc(w.sky)}${w.temp ? ` · ${esc(w.temp)}℃` : ''}</p><p style="margin:6px 0 0">미세먼지 <span class="pill ${{ '좋음': 'good', '나쁨': 'bad', '매우 나쁨': 'bad' }[w.dust] || ''}">${esc(w.dust || '-')}</span></p>${w.note ? `<p class="small mute" style="margin:6px 0 0">${esc(w.note)}</p>` : ''}` : '<p class="mute" style="margin:0">기상캐스터가 아직 안 올렸어요.</p>'}</div></div>`;
    }
    function mine(D) {
      const M = D.mine; if (!M) return '';
      const late = l => !l.back && (new Date(D.today) - new Date(l.out)) / 864e5 > 14;
      return `${newsCards(D)}<div class="grid" style="margin-top:16px">
        <div class="card"><h3 style="margin-top:0">${icon('pencil')} 받아쓰기</h3>${M.dict.length ? `<table><tbody>${M.dict.slice(0, 8).map(x => `<tr><td>${esc(x.round)}</td><td class="small mute">${esc(x.d.slice(5))}</td><td class="num"><b>${x.score}점</b></td></tr>`).join('')}</tbody></table>` : '<p class="mute">아직 기록이 없어요.</p>'}</div>
        <div class="card"><h3 style="margin-top:0">${icon('math')} 수학익힘</h3><p>이번 달 완료 <b>${M.hw}번</b></p>${M.math.slice(0, 6).map(x => `<p class="small" style="margin:4px 0">${esc(x.d.slice(5))} ${esc(x.item)} <span class="pill ${x.val === '완료' ? 'good' : x.val === '안함' ? 'bad' : ''}">${esc(x.val)}</span></p>`).join('')}</div>
        <div class="card"><h3 style="margin-top:0">${icon('book')} 독서</h3><p>이번 달 다 읽은 책 <b>${M.read}권</b></p>${M.loans.filter(l => !l.back).map(l => `<p class="small" style="margin:4px 0">빌린 책: ${esc(l.book)} (${esc(l.out.slice(5))})${late(l) ? ' <span class="pill bad">돌려줄 날이 지났어요</span>' : ''}</p>`).join('')}${M.loans.filter(l => l.back).slice(0, 5).map(l => `<p class="small mute" style="margin:4px 0">✔ ${esc(l.book)}</p>`).join('')}</div>
        <div class="card"><h3 style="margin-top:0">${icon('bowl')} 급식</h3><p>이번 달 골고루 다 먹은 날 <b>${M.meal}일</b></p></div>
        <div class="card"><h3 style="margin-top:0">${icon('dumbbell')} 체력</h3>${M.fit.length ? M.fit.slice(0, 8).map(x => `<p class="small" style="margin:4px 0">${esc(x.d.slice(5))} ${esc(x.item)} <b>${x.val}</b>${x.best ? ' <span class="pill sun">최고 기록!</span>' : ''}</p>`).join('') : '<p class="mute">아직 기록이 없어요.</p>'}</div>
      </div><p class="small mute" style="margin-top:14px">${icon('coin')} 학교 상금: ${esc(ruleTxt(D.rule))}</p>`;
    }
    const P = {
      lib(D, ctx) {
        const L = D.lib, late = l => (new Date(D.today) - new Date(l.out)) / 864e5;
        return `<div class="card"><h3 style="margin-top:0">책 빌려주기 · 다 읽은 책 기록</h3><div class="row"><select id="scSid" style="flex:1 1 160px">${stuSel(ctx)}</select><input id="scBook" maxlength="60" placeholder="책 이름" style="flex:2 1 220px">
          <button data-act="sc" data-op="loan">빌려주기</button><button class="ghost" data-act="sc" data-op="read">다 읽은 책으로 바로 기록</button></div>
          <p class="small mute" style="margin:8px 0 0">책을 돌려받으면 「다 읽었어요」를 눌러요. 다 읽은 책 수로 꿈 상금과 「책벌레출판」 주가가 정해져요.</p></div>
        <div class="card" style="margin-top:14px"><h3 style="margin-top:0">빌려 간 책 (${L.loans.length}권)</h3>${L.loans.length ? `<div class="scroll"><table><thead><tr><th>친구</th><th>책</th><th>빌린 날</th><th></th></tr></thead><tbody>${L.loans.map(l => `<tr><td>${esc(nm(ctx, l.sid))}</td><td>${esc(l.book)}</td><td>${esc(l.out.slice(5))}${late(l) > 14 ? ` <span class="pill bad">${Math.floor(late(l))}일째</span>` : ''}</td>
            <td><div class="row"><button class="sm" data-act="sc" data-op="ret" data-v="${l.id}">다 읽었어요</button><button class="ghost sm" data-act="sc" data-op="loanDel" data-v="${l.id}">지우기</button></div></td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">빌려 간 책이 없어요.</p>'}</div>
        <div class="grid2" style="margin-top:14px"><div class="card"><h3 style="margin-top:0">이번 달 다 읽은 책</h3>${L.counts.slice().sort((a, b) => b.n - a.n).filter(c => c.n).map(c => `<p style="margin:4px 0">${esc(nm(ctx, c.sid))} <b>${c.n}권</b></p>`).join('') || '<p class="mute">아직 없어요.</p>'}</div>
          <div class="card"><h3 style="margin-top:0">최근 돌려받은 책</h3>${L.recent.slice(0, 12).map(l => `<p class="small" style="margin:4px 0">${esc(l.back.slice(5))} ${esc(nm(ctx, l.sid))} · ${esc(l.book)}</p>`).join('') || '<p class="mute">아직 없어요.</p>'}</div></div>`;
      },
      kor(D, ctx) {
        const R = D.kor, cur = R.find(r => r.round === st.round), sc = cur ? cur.s : {};
        const vals = Object.values(sc), avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
        return `<div class="card"><h3 style="margin-top:0">받아쓰기 점수 적기</h3><div class="row"><label class="row small" style="gap:6px">회차 <input id="scRound" value="${esc(st.round || `${R.length + 1}회`)}" maxlength="20" style="width:110px;min-height:40px"></label>${dateIn(D)}
          ${R.length ? `<span class="small mute">지난 회차:</span>${R.slice(0, 8).map(r => `<button class="${r.round === st.round ? '' : 'ghost'} sm" data-act="sc" data-op="pickRound" data-v="${esc(r.round)}">${esc(r.round)}</button>`).join('')}<button class="ghost sm" data-act="sc" data-op="pickRound" data-v="">새 회차</button>` : ''}</div>
          <div class="scgrid">${ctx.students.map(s => `<label>${s.no}. ${esc(s.name)}<input type="number" min="0" max="100" inputmode="numeric" data-sc-sid="${esc(s.id)}" value="${sc[s.id] ?? ''}"></label>`).join('')}</div>
          <div class="row end"><span class="small mute" style="margin-right:auto">${cur ? `평균 ${avg}점 · ${vals.length}명` : '빈칸은 기록하지 않아요.'}</span><button data-act="sc" data-op="dict">저장하기</button></div></div>`;
      },
      math(D, ctx) {
        const d = day(D), today = Object.fromEntries(D.math.filter(r => r.d === d).map(r => [r.sid, r])), item = st.item || Object.values(today)[0]?.item || '';
        const cnt = id => D.math.filter(r => r.sid === id && r.d.slice(0, 7) === d.slice(0, 7) && r.val === '완료').length;
        return `<div class="card"><h3 style="margin-top:0">수학익힘 숙제 검사</h3><div class="row">${dateIn(D)}<label class="row small" style="gap:6px">범위 <input id="scItem" value="${esc(item)}" maxlength="30" placeholder="예: 24~25쪽" style="width:150px;min-height:40px"></label><button class="ghost sm" data-act="sc" data-op="allDone">모두 완료</button></div>
          <div class="scgrid">${ctx.students.map(s => `<label>${s.no}. ${esc(s.name)} <span class="small mute">이번 달 ${cnt(s.id)}번</span><select data-sc-sid="${esc(s.id)}">${['', '완료', '덜함', '안함'].map(v => `<option value="${v}" ${today[s.id]?.val === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select></label>`).join('')}</div>
          <div class="row end"><button data-act="sc" data-op="math">저장하기</button></div></div>`;
      },
      nut(D, ctx) {
        const d = day(D), n = D.news.find(x => x.d === d)?.meal || {}, set = new Set(D.nut.eaten.filter(r => r.d === d).map(r => r.sid));
        const cnt = Object.fromEntries(D.nut.counts.map(c => [c.sid, c.n]));
        return `<div class="card"><h3 style="margin-top:0">급식 메뉴 알리기</h3><div class="row">${dateIn(D)}</div><label for="scMenu">메뉴 (쉼표로 나눠요)</label><input id="scMenu" maxlength="200" value="${esc(n.menu || '')}" placeholder="예: 현미밥, 미역국, 불고기, 김치">
          <label for="scNote">한마디</label><input id="scNote" maxlength="80" value="${esc(n.note || '')}" placeholder="예: 오늘은 채소를 꼭 먹어 봐요!"><div class="row end"><button data-act="sc" data-op="menu">메뉴 올리기</button></div></div>
        <div class="card" style="margin-top:14px"><h3 style="margin-top:0">골고루 다 먹은 친구 체크</h3><p class="small mute">다 먹은 친구 비율로 「냠냠급식」 주가가 정해져요. 결석한 친구는 빼고 생각해요.</p>
          <div class="scgrid checks">${ctx.students.map(s => `<label><input type="checkbox" data-sc-sid="${esc(s.id)}" ${set.has(s.id) ? 'checked' : ''}> ${s.no}. ${esc(s.name)} <span class="small mute">${cnt[s.id] || 0}일</span></label>`).join('')}</div>
          <div class="row end"><button class="ghost sm" data-act="sc" data-op="allMeal">모두 체크</button><button data-act="sc" data-op="meal">저장하기 (${set.size}명)</button></div></div>`;
      },
      fit(D, ctx) {
        const d = day(D), items = [...new Set(D.fit.map(r => r.item))], item = st.item || items[0] || '줄넘기 1분';
        const rec = Object.fromEntries(D.fit.filter(r => r.d === d && r.item === item).map(r => [r.sid, r]));
        const best = id => { const v = D.fit.filter(r => r.sid === id && r.item === item).map(r => r.val); return v.length ? Math.max(...v) : ''; };
        return `<div class="card"><h3 style="margin-top:0">체력 기록</h3><div class="row">${dateIn(D)}<label class="row small" style="gap:6px">종목 <input id="scItem" list="scItems" value="${esc(item)}" maxlength="20" style="width:150px;min-height:40px"></label><datalist id="scItems">${items.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
          ${items.map(x => `<button class="${x === item ? '' : 'ghost'} sm" data-act="sc" data-op="pickItem" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
          <p class="small mute">숫자가 클수록 좋은 기록으로 봐요(예: 줄넘기 횟수). 내 최고 기록을 넘으면 꿈 상금을 받고, 「튼튼체육」 주가도 올라요.</p>
          <div class="scgrid">${ctx.students.map(s => `<label>${s.no}. ${esc(s.name)} <span class="small mute">최고 ${best(s.id)}</span>${rec[s.id]?.best ? ' <span class="pill sun">최고!</span>' : ''}<input type="number" min="0" inputmode="numeric" data-sc-sid="${esc(s.id)}" value="${rec[s.id]?.val ?? ''}"></label>`).join('')}</div>
          <div class="row end"><button data-act="sc" data-op="fit">저장하기</button></div></div>`;
      },
      wea(D) {
        const d = day(D), w = D.news.find(x => x.d === d)?.weather || {};
        const sel = (id, L, v) => `<select id="${id}">${L.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
        return `<div class="card" style="max-width:640px"><h3 style="margin-top:0">오늘 날씨 알리기</h3><div class="row">${dateIn(D)}</div>
          <label for="scSky">하늘</label>${sel('scSky', SKY, w.sky)}<label for="scDust">미세먼지</label>${sel('scDust', DUST, w.dust)}
          <label for="scTemp">기온 (℃)</label><input id="scTemp" maxlength="10" value="${esc(w.temp || '')}" placeholder="예: 3"><label for="scNote">한마디</label><input id="scNote" maxlength="80" value="${esc(w.note || '')}" placeholder="예: 미세먼지가 나빠요. 창문을 닫아요.">
          <p class="small mute">미세먼지에 따라 「맑음날씨」 주가가 정해져요.</p><div class="row end"><button data-act="sc" data-op="weather">날씨 올리기</button></div></div>
        <div class="card" style="margin-top:14px;max-width:640px"><h3 style="margin-top:0">지난 날씨</h3>${D.news.filter(x => x.weather).map(x => `<p class="small" style="margin:4px 0">${esc(x.d.slice(5))} ${esc(x.weather.sky)} · 미세먼지 ${esc(x.weather.dust)}${x.weather.temp ? ` · ${esc(x.weather.temp)}℃` : ''}</p>`).join('') || '<p class="mute">아직 없어요.</p>'}</div>`;
      },
      cns(D, ctx) {
        return `<div class="card" style="max-width:720px"><h3 style="margin-top:0">또래 상담 일지</h3><p class="small mute" style="margin-top:0">이 일지는 ${ctx.teacher ? '상담교사와 선생님' : '나와 선생님'}만 볼 수 있어요. 친구가 다치거나 위험한 이야기를 하면 일지에 쓰기 전에 <b>바로 선생님께</b> 알려요.</p>
          ${dateIn(D)}<label for="scSid">상담한 친구 (안 적어도 돼요)</label><select id="scSid">${stuSel(ctx, '', '— 적지 않기 —')}</select>
          <label for="scTopic">주제</label><select id="scTopic">${TOPIC.map(x => `<option>${x}</option>`).join('')}</select>
          <label for="scMemo">어떤 이야기를 나눴나요?</label><textarea id="scMemo" rows="3" maxlength="300"></textarea><div class="row end"><button data-act="sc" data-op="counsel">일지에 적기</button></div></div>
        <div class="card" style="margin-top:14px;max-width:720px"><h3 style="margin-top:0">${ctx.teacher ? '상담 일지 전체' : '내가 쓴 일지'}</h3>${D.cns.map(c => `<div class="postrow"><div><span class="small mute">${esc(c.d.slice(5))}</span> <span class="pill">${esc(c.topic)}</span> ${c.name ? `<b>${esc(c.name)}</b>` : ''}<br>${esc(c.memo)}${ctx.teacher ? ` <span class="small mute">— ${esc(c.by)}</span>` : ''}</div><button class="ghost sm" data-act="sc" data-op="counselDel" data-v="${c.id}">지우기</button></div>`).join('') || '<p class="mute">아직 없어요.</p>'}</div>`;
      }
    };
    function view(D, ctx) {
      const tabs = (ctx.teacher ? [] : [['mine', '내 기록', 'person']]).concat(TABS.filter(t => D.roles[t[0]]).map(t => [t[0], t[1], t[2], t[3]]));
      if (ctx.teacher) tabs.push(['rule', '상금 설정', 'coin']);
      if (!tabs.some(t => t[0] === st.tab)) st.tab = tabs[0][0];
      const sub = `<div class="subtabs" role="group" aria-label="학교">${tabs.map(([k, n, ic, job]) => `<button data-act="sc" data-op="tab" data-v="${k}" aria-pressed="${st.tab === k}">${icon(ic)} ${n}${job && !ctx.teacher ? ` <span class="small">(${job})</span>` : ''}</button>`).join('')}</div>`;
      let body = st.tab === 'mine' ? mine(D) : st.tab === 'rule' ? ruleCard(D) : P[st.tab](D, ctx);
      return sub + body;
    }
    function ruleCard(D) {
      const R = D.rule, f = (k, label, unit = '꿈') => `<label class="row small" style="gap:6px">${label} <input type="number" min="0" max="100" data-rule="${k}" value="${R[k]}" style="width:80px;min-height:40px"> ${unit}</label>`;
      return `<div class="card" style="max-width:760px"><h3 style="margin-top:0">학교 상금 정하기</h3><p class="small mute">0으로 두면 그 상금은 주지 않아요. 상금은 기록할 때 바로 통장에 들어가요(종류: 상금).</p>
        <div style="display:grid;gap:10px">${f('d100', '받아쓰기 100점')}${f('d90', '받아쓰기 90점 이상')}
        <div class="row">${f('bookN', '한 달에 책', '권마다')}${f('bookP', '')}</div><div class="row">${f('hwN', '수학익힘 완료', '번마다')}${f('hwP', '')}</div>
        <div class="row">${f('mealN', '급식 다 먹은 날', '번마다')}${f('mealP', '')}</div>${f('fitP', '체력 내 최고 기록 넘기')}</div>
        <div class="row end"><button data-act="sc" data-op="rule">저장하기</button></div></div>
        <div class="card" style="margin-top:14px;max-width:760px"><h3 style="margin-top:0">주가와 연결</h3><p class="small" style="margin:0">냠냠급식 ← 급식 다 먹은 친구 비율 · 책벌레출판 ← 그날 다 읽은 책 수(늦은 책 3권 넘으면 내려가요) · 튼튼체육 ← 그날 최고 기록 수 · 맑음날씨 ← 미세먼지<br><span class="mute">기록을 저장하면 그날 주가가 저절로 다시 계산돼요. 증권거래소에서 종목의 「점수 매길 직업」이 영양교사·사서교사·트레이너·기상캐스터로 되어 있어야 해요.</span></p></div>`;
    }
    /* 버튼 → 서버로 보낼 값 */
    function payload(op, b) {
      const $ = s => document.querySelector(s), d = $('#scDate')?.value || '', grab = sel => Object.fromEntries([...document.querySelectorAll(sel)].map(el => [el.dataset.scSid, el.type === 'checkbox' ? el.checked : el.value]));
      switch (op) {
        case 'loan': case 'read': return { op, d, sid: $('#scSid').value, book: $('#scBook').value };
        case 'ret': case 'loanDel': case 'counselDel': return { op, id: b.dataset.v };
        case 'dict': return { op, d, round: $('#scRound').value, scores: grab('[data-sc-sid]') };
        case 'math': return { op, d, item: $('#scItem').value, vals: grab('[data-sc-sid]') };
        case 'menu': return { op, d, menu: $('#scMenu').value, note: $('#scNote').value };
        case 'meal': return { op, d, eaten: Object.entries(grab('[data-sc-sid]')).filter(([, v]) => v).map(([k]) => k) };
        case 'fit': return { op, d, item: $('#scItem').value, vals: grab('[data-sc-sid]') };
        case 'weather': return { op, d, sky: $('#scSky').value, dust: $('#scDust').value, temp: $('#scTemp').value, note: $('#scNote').value };
        case 'counsel': return { op, d, sid: $('#scSid').value, topic: $('#scTopic').value, memo: $('#scMemo').value };
      }
      return null;
    }
    /* 공통 버튼 처리: send(payload) → 서버 응답, rerender() → 다시 그리기 */
    async function click(b, send, rerender, sendRule) {
      const op = b.dataset.op, v = b.dataset.v;
      if (op === 'tab') { st.tab = v; st.item = ''; rerender(); return; }
      if (op === 'pickRound') { st.round = v; rerender(); return; }
      if (op === 'pickItem') { st.item = v; rerender(); return; }
      if (op === 'allMeal') { document.querySelectorAll('.checks [data-sc-sid]').forEach(x => x.checked = true); return; }
      if (op === 'allDone') { document.querySelectorAll('select[data-sc-sid]').forEach(x => x.value = '완료'); return; }
      if (op === 'rule') { const rule = Object.fromEntries([...document.querySelectorAll('[data-rule]')].map(x => [x.dataset.rule, Number(x.value || 0)])); await sendRule(rule); G.toast('상금을 저장했어요.'); return; }
      if (op === 'dict') st.round = document.querySelector('#scRound').value;
      if (op === 'fit') st.item = document.querySelector('#scItem').value;
      if (op === 'math') st.item = document.querySelector('#scItem').value;
      const p = payload(op, b); if (!p) return;
      if ((op === 'loanDel' || op === 'counselDel') && !(await G.confirm('지울까요?', '이 기록을 지워요.', '지우기'))) return;
      const r = await send(p);
      if (op === 'loan' || op === 'read') { const bk = document.querySelector('#scBook'); if (bk) bk.value = ''; }
      if (op === 'counsel') { const mm = document.querySelector('#scMemo'); if (mm) mm.value = ''; }
      G.toast(r.msg || { loan: '빌려줬어요.', read: '다 읽은 책으로 기록했어요.', ret: '돌려받았어요. 다 읽은 책으로 기록했어요!', menu: '급식 메뉴를 올렸어요.', weather: '날씨를 올렸어요.', counsel: '일지에 적었어요.' }[op] || '저장했어요.');
    }
    document.addEventListener('change', e => { if (e.target.id === 'scDate') { st.date = e.target.value; document.dispatchEvent(new CustomEvent('sc-rerender')); } });
    return { st, view, click, newsCards };
  })();
})();
