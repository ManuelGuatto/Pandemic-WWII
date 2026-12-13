// ============================================================
//  FORTRESS EUROPE — interface, map rendering, animations
// ============================================================
(() => {
  'use strict';
  const D = window.DATA, LAND = window.WW2_LAND;
  const { Game } = window.WW2;
  const I = window.I18N, t = I.t, tr = I.tr;
  const { FORCES, NATIONS, ROLES, EVENTS, REGION_COLORS } = D;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  let G = null, mode = null, busy = false;
  let speed = store.get('ww2-speed', 1), soundOn = store.get('ww2-sound', true), showPaths = store.get('ww2-paths', true);
  let openHands = new Set(), lastSettings = null;
  const prev = { cubes: {}, divs: {}, control: {}, rails: [] };
  const sleep = ms => new Promise(r => setTimeout(r, ms / speed));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function svg(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function html(str) { const tp = document.createElement('template'); tp.innerHTML = str.trim(); return tp.content.firstElementChild; }
  const insignia = (n, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 20 20" style="vertical-align:middle"><use href="#sym-${n}" width="20" height="20"/></svg>`;
  const S = () => G.S;
  const CN = c => S().C[c].name;
  const roleColor = r => ROLES[r].color;
  const fColor = f => FORCES[f].color;
  const regColor = r => REGION_COLORS[r];
  const divColor = () => G && G.side === 'axis' ? '#2b3036' : '#1f5fd0';

  // ---------------- sound ----------------
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
  function tone(freq, dur, type = 'sine', vol = .15, when = 0, glide = null) {
    const a = ac(); if (!a || !soundOn) return; const tt = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(freq, tt);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, tt + dur);
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(vol, tt + .01); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + dur + .05);
  }
  function noise(dur, vol = .2, when = 0, lp = 1200) {
    const a = ac(); if (!a || !soundOn) return; const tt = a.currentTime + when;
    const buf = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
    const g = a.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(tt);
  }
  const SFX = {
    click() { tone(700, .04, 'square', .03); },
    move() { for (let i = 0; i < 4; i++) noise(.05, .12, i * .09, 500); },
    train() { for (let i = 0; i < 6; i++) noise(.06, .1, i * .12, 900); tone(520, .4, 'triangle', .05, .1); tone(660, .4, 'triangle', .04, .1); },
    cube() { tone(120, .1, 'square', .05); noise(.08, .1, 0, 700); },
    boom() { noise(.9, .4, 0, 600); tone(55, .8, 'sawtooth', .12, 0, 30); },
    defend() { noise(.05, .15, 0, 4000); noise(.05, .12, .08, 4000); },
    alarm() { for (let i = 0; i < 3; i++) { tone(440, .25, 'sawtooth', .07, i * .3, 660); } noise(.5, .15, 0, 500); },
    dice() { for (let i = 0; i < 6; i++) noise(.04, .12, i * .07, 3000); },
    fanfare() { [392, 523, 659, 784].forEach((f, i) => tone(f, .45, 'triangle', .1, i * .12)); },
    good() { tone(523, .1, 'triangle', .08); tone(784, .16, 'triangle', .08, .08); },
    bad() { tone(196, .3, 'sawtooth', .07, 0, 130); },
    card() { noise(.08, .1, 0, 5000); },
    win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, .6, 'triangle', .1, i * .15)); },
    lose() { [392, 349, 311, 262, 196].forEach((f, i) => tone(f, .7, 'sawtooth', .07, i * .22)); },
  };
  const sfx = k => { try { SFX[k] && SFX[k](); } catch (e) { /* ignore */ } };

  // ---------------- title ----------------
  const cfg = store.get('ww2-cfg', { side: 'allies', scen: 'italy', level: 'veterano', players: 2, roleMode: 'random', roles: [] });
  function applyStatic() {
    document.documentElement.lang = I.lang;
    document.querySelectorAll('[data-i18n]').forEach(e => { e.innerHTML = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    const lb = $('#btnLang'); if (lb) lb.textContent = I.lang === 'it' ? 'EN' : 'IT';
    document.title = I.lang === 'it' ? 'Fortezza Europa' : 'Fortress Europe';
  }
  function miniMap(scen, side) {
    const Sc = D.SCEN[scen];
    let s = `<svg viewBox="0 0 ${Sc.W} ${Sc.H}" style="width:96px;height:${Math.round(96 * Sc.H / Sc.W)}px;flex:none;border-radius:10px;background:#23404a"><path d="${LAND[scen].land}" fill="#d9cda5"/>`;
    for (const o of (side === 'axis' ? [Sc.capital] : Sc.objectives)) { const c = Sc.C[o]; s += `<circle cx="${c.x}" cy="${c.y}" r="16" fill="${side === 'axis' ? '#d9b45a' : '#c0392b'}" stroke="#1a1a12" stroke-width="5"/>`; }
    return s + '</svg>';
  }
  function renderTitle() {
    I.setCtx(cfg.side, cfg.scen);
    const sd = $('#sides'); sd.innerHTML = '';
    for (const side of ['allies', 'axis']) {
      const flags = side === 'allies' ? ['us', 'uk', 'ca', 'fr'] : ['de', 'it'];
      const b = html(`<button class="sidecard ${side} ${cfg.side === side ? 'sel' : ''}">${insignia(side === 'allies' ? 'us' : 'de', 74)}
        <div><div class="nm">${esc(I.side(side))}</div><div class="ds">${esc(I.sideDesc(side))}</div><div class="flags">${flags.map(f => insignia(f, 22)).join('')}</div></div></button>`);
      b.onclick = () => { if (cfg.side !== side) { cfg.side = side; cfg.roles = []; } sfx('click'); renderTitle(); };
      sd.appendChild(b);
    }
    const sc = $('#scens'); sc.innerHTML = '';
    for (const scen of ['italy', 'france']) {
      const b = html(`<button class="sidecard ${cfg.scen === scen ? 'sel' : ''}" style="background:linear-gradient(135deg,#2c3324,#15170f)">${miniMap(scen, cfg.side)}
        <div><div class="nm">${esc(I.scen(scen))}</div><div class="ds">${esc(I.scenDesc(scen))}</div></div></button>`);
      b.onclick = () => { cfg.scen = scen; sfx('click'); renderTitle(); };
      sc.appendChild(b);
    }
    const Sc = D.SCEN[cfg.scen], L = D.LEVELS.find(l => l.id === cfg.level) || D.LEVELS[1];
    $('#objline').textContent = cfg.side === 'allies' ? t('title.objAllies', { n: L.obj || D.OBJ_TO_WIN, cap: Sc.C[Sc.capital].name }) : t('title.objAxis', { cap: Sc.C[Sc.capital].name });
    const stats = store.get('ww2-stats', {});
    const lv = $('#levels'); lv.innerHTML = '';
    D.LEVELS.forEach((Lv, i) => {
      const s = stats[`${cfg.scen}-${cfg.side}-${Lv.id}`] || { w: 0, p: 0 };
      const b = html(`<button class="level ${cfg.level === Lv.id ? 'sel' : ''}"><div class="rank">${['I', 'II', 'III', 'IV'][i]}</div>
        <div class="name">${esc(I.level(Lv.id))}</div><div class="desc">${esc(I.levelDesc(Lv.id))}</div>
        <div class="pips">${'<span class="pip"></span>'.repeat(Lv.esc)}</div>${s.p ? `<div class="record">🏆 ${s.w}/${s.p}</div>` : ''}</button>`);
      b.onclick = () => { cfg.level = Lv.id; sfx('click'); renderTitle(); };
      lv.appendChild(b);
    });
    const np = $('#nplayers'); np.innerHTML = '';
    [1, 2, 3, 4].forEach(n => {
      const b = html(`<button class="chip-btn ${cfg.players === n ? 'sel' : ''}">${esc(t('title.nCmd', { n }))}</button>`);
      b.onclick = () => { cfg.players = n; cfg.roles = cfg.roles.slice(0, n); sfx('click'); renderTitle(); };
      np.appendChild(b);
    });
    const rm = $('#rolemode'); rm.innerHTML = '';
    [['random', t('title.random')], ['choose', t('title.choose')]].forEach(([k, l]) => {
      const b = html(`<button class="chip-btn ${cfg.roleMode === k ? 'sel' : ''}">${esc(l)}</button>`);
      b.onclick = () => { cfg.roleMode = k; sfx('click'); renderTitle(); };
      rm.appendChild(b);
    });
    const rp = $('#rolepick'); rp.innerHTML = ''; rp.classList.toggle('hidden', cfg.roleMode !== 'choose');
    cfg.roles = cfg.roles.filter(r => D.ROLE_IDS[cfg.side].includes(r));
    for (const r of D.ROLE_IDS[cfg.side]) {
      const sel = cfg.roles.includes(r), full = cfg.roles.length >= cfg.players;
      const nat = (cfg.side === 'axis' && cfg.scen === 'italy' && ROLES[r].italyAxis) || ROLES[r].nation[cfg.side];
      const b = html(`<button class="role-pick ${sel ? 'sel' : ''} ${!sel && full ? 'dis' : ''}" title="${esc(I.roleText(r, cfg.side).join(' '))}">
        <div class="em" style="background:${roleColor(r)}">${ROLES[r].icon}</div><div class="rn">${esc(I.roleName(r, cfg.side))}</div><div style="margin-top:4px">${insignia(nat, 16)}</div></button>`);
      b.onclick = () => { if (sel) cfg.roles = cfg.roles.filter(x => x !== r); else if (!full) cfg.roles.push(r); sfx('click'); renderTitle(); };
      rp.appendChild(b);
    }
    const lg = $('#langpick'); lg.innerHTML = '';
    [['it', '🇮🇹 Italiano'], ['en', '🇬🇧 English']].forEach(([k, l]) => {
      const b = html(`<button class="chip-btn ${I.lang === k ? 'sel' : ''}">${l}</button>`);
      b.onclick = () => { setLang(k); sfx('click'); };
      lg.appendChild(b);
    });
    applyStatic();
    $('#start').textContent = cfg.roleMode === 'choose' && cfg.roles.length < cfg.players ? t('title.chooseMore', { n: cfg.players - cfg.roles.length }) : t(cfg.side === 'axis' ? 'title.startAxis' : 'title.start');
    $('#resume').classList.toggle('hidden', !store.get('ww2-save', null));
    store.set('ww2-cfg', cfg);
  }
  function setLang(l) {
    I.setLang(l); store.set('ww2-lang', l); applyStatic();
    if (!$('#title').classList.contains('hidden')) renderTitle();
    if (G && !$('#game').classList.contains('hidden')) renderAll();
  }
  I.setLang(store.get('ww2-lang', (navigator.language || 'it').toLowerCase().startsWith('en') ? 'en' : 'it'));
  $('#start').onclick = () => {
    if (cfg.roleMode === 'choose' && cfg.roles.length < cfg.players) { toast(t('title.pickRoles')); return; }
    ac();
    lastSettings = { side: cfg.side, scenario: cfg.scen, level: cfg.level, players: cfg.players, roles: cfg.roleMode === 'choose' ? cfg.roles.slice() : null };
    newGame(lastSettings);
  };
  $('#resume').onclick = () => {
    const s = store.get('ww2-save', null); if (!s) return;
    try { ac(); G = Game.fromJSON(s.game); lastSettings = s.settings; enterGame(false); }
    catch (e) { console.error(e); toast(t('title.saveBad')); store.del('ww2-save'); renderTitle(); }
  };
  $('#howto').onclick = () => showRules();

  function smoke(canvas) {
    const ctx = canvas.getContext('2d'); let W, H; const parts = [];
    const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; }; resize(); addEventListener('resize', resize);
    for (let i = 0; i < 60; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4, v: Math.random() * .5 + .15, w: Math.random() * 6.28 });
    (function loop() {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y -= p.v; p.w += .015; p.x += Math.sin(p.w) * .35; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fillStyle = `rgba(255,170,90,${.15 + .4 * Math.abs(Math.sin(p.w))})`; ctx.fill();
      }
      requestAnimationFrame(loop);
    })();
  }
  smoke($('#embers'));

  // ---------------- map: static ----------------
  const map = $('#map'); const L = {};
  let vb = { x: 0, y: 0, w: 900, h: 840 };
  function buildMap() {
    const Sc = S();
    map.innerHTML = '';
    const defs = svg('defs', {}, map);
    defs.innerHTML = `
      <radialGradient id="paper" cx="45%" cy="40%" r="80%"><stop offset="0" stop-color="#e9e0c2"/><stop offset=".75" stop-color="#d8caa0"/><stop offset="1" stop-color="#c2b080"/></radialGradient>
      <linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20404b"/><stop offset="1" stop-color="#2b4f5a"/></linearGradient>
      <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M56 0H0V56" fill="none" stroke="#6f8f95" stroke-width=".6" opacity=".35"/></pattern>
      <filter id="landShadow" x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feOffset dy="2" result="o"/><feFlood flood-color="#08161c" flood-opacity=".5"/><feComposite in2="o" operator="in" result="sh"/>
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="11" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 .3  0 0 0 0 .25  0 0 0 0 .12  0 0 0 .25 0" result="tint"/>
        <feComposite in="tint" in2="SourceGraphic" operator="in" result="grain"/>
        <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="grain"/></feMerge>
      </filter>
      <filter id="glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      ${G.enemyIds.map(f => `<marker id="arr-${f}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${fColor(f)}" stroke="#140e0b" stroke-width="1"/></marker>`).join('')}
      <radialGradient id="fireG"><stop offset="0" stop-color="#fff3b0"/><stop offset=".4" stop-color="#ff9a2e"/><stop offset="1" stop-color="#c3240c" stop-opacity="0"/></radialGradient>`;
    const world = L.world = svg('g', {}, map);
    svg('rect', { x: -500, y: -500, width: Sc.W + 1000, height: Sc.H + 1000, fill: 'url(#seaG)' }, world);
    svg('rect', { x: -500, y: -500, width: Sc.W + 1000, height: Sc.H + 1000, fill: 'url(#grid)' }, world);
    svg('path', { d: LAND[Sc.id].land, fill: 'none', stroke: '#4f8494', 'stroke-width': 7, opacity: .35, 'stroke-linejoin': 'round' }, world);
    svg('path', { d: LAND[Sc.id].land, fill: 'url(#paper)', stroke: '#6d5a3d', 'stroke-width': .8, filter: 'url(#landShadow)' }, world);
    svg('path', { d: LAND[Sc.id].borders, class: 'border' }, world);
    for (const [txt, x, y, land] of Sc.labels) {
      const e = svg('text', { x, y, 'font-family': 'Oswald, Arial Narrow, sans-serif', 'font-size': land ? 13 : 14, 'letter-spacing': 6, fill: land ? '#8a7a55' : '#9fc2cc', opacity: land ? .5 : .55, 'text-anchor': 'middle' }, world);
      e.textContent = txt;
    }
    const eg = svg('g', {}, world);
    for (const e of Sc.EDGES) {
      const a = Sc.C[e.a], b = Sc.C[e.b];
      if (e.sea) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), bow = Math.min(16, len * .12); svg('path', { d: `M${a.x} ${a.y} Q${mx - dy / len * bow} ${my + dx / len * bow} ${b.x} ${b.y}`, fill: 'none', stroke: '#a9d3e3', 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }, eg); }
      else svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#7a5a35', 'stroke-width': 2, opacity: .7, 'stroke-linecap': 'round' }, eg);
    }
    L.rails = svg('g', {}, world);
    L.mig = svg('g', {}, world);
    G.enemyIds.forEach((f, fi) => {
      const E = G.SD.enemies[f], off = (fi - 1) * 3; const drawn = new Set();
      for (const p of E.paths) {
        const pts = [E.supplyXY, ...p.map(c => [Sc.C[c].x, Sc.C[c].y])];
        for (let i = 1; i < pts.length; i++) {
          const key = (i === 1 ? 'S' + p[0] : p[i - 2]) + '>' + p[i - 1]; if (drawn.has(key)) continue; drawn.add(key);
          const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1; const nx = -dy / len * off, ny = dx / len * off, sh = 10 / len;
          svg('line', { x1: x1 + dx * sh + nx, y1: y1 + dy * sh + ny, x2: x2 - dx * sh + nx, y2: y2 - dy * sh + ny, class: 'mig mig-' + f, stroke: fColor(f), 'marker-end': `url(#arr-${f})`, 'stroke-dasharray': i === 1 ? '5 5' : '' }, L.mig);
        }
      }
    });
    L.supply = svg('g', {}, world);
    for (const f of G.enemyIds) {
      const E = G.SD.enemies[f], [x, y] = E.supplyXY;
      const g = svg('g', { class: 'supply-node', transform: `translate(${x} ${y})` }, L.supply);
      svg('circle', { r: 19, class: 'ring', stroke: fColor(f) }, g);
      svg('circle', { r: 12, fill: fColor(f), stroke: '#140e0b', 'stroke-width': 2 }, g);
      svg('use', { href: `#sym-${FORCES[f].nation}`, x: -8, y: -8, width: 16, height: 16 }, g);
      const n = svg('text', { y: 33 }, g); n.textContent = E.label.toUpperCase();
      const c = svg('text', { y: -24, 'font-size': 11 }, g); c.id = 'supn-' + f;
      g.style.cursor = 'pointer'; g.addEventListener('click', ev => { if (dragged) return; ev.stopPropagation(); forceInfo(f); });
    }
    L.under = svg('g', {}, world);
    L.cities = svg('g', {}, world);
    for (const c of Sc.CITY_IDS) {
      const C = Sc.C[c];
      const g = svg('g', { class: 'city', id: 'city-' + c, transform: `translate(${C.x} ${C.y})` }, L.cities);
      svg('circle', { r: 16, class: 'hit' }, g);
      svg('circle', { r: 14, class: 'target-ring' }, g);
      if (c === Sc.capital) svg('circle', { r: 13.5, fill: 'none', stroke: '#d9b45a', 'stroke-width': 2, 'stroke-dasharray': '2.5 2' }, g);
      svg('circle', { r: 10, class: 'badge-ring', stroke: regColor(C.region) }, g);
      const u = svg('use', { href: '#sym-de', x: -8, y: -8, width: 16, height: 16, class: 'ins' }, g); u.id = 'ins-' + c;
      g.addEventListener('click', ev => { if (dragged) return; ev.stopPropagation(); onCityClick(c); });
    }
    L.dyn = svg('g', {}, world);
    L.labels = svg('g', {}, world);
    for (const c of Sc.CITY_IDS) {
      const C = Sc.C[c];
      const up = (Sc.labelUp || []).includes(c);
      const tx = svg('text', { x: C.x, y: up ? C.y - 33 : C.y + 31, 'text-anchor': 'middle', id: 'lbl-' + c }, L.labels); tx.textContent = C.name;
      Object.assign(tx.style, { fontFamily: 'var(--display)', fontSize: c === Sc.capital ? '12px' : '10px', fontWeight: '600', fill: '#1d1a10', paintOrder: 'stroke', stroke: '#efe7cc', strokeWidth: '3px', strokeLinejoin: 'round', pointerEvents: 'none', letterSpacing: '.02em' });
    }
    L.pawns = svg('g', {}, world);
    L.fx = svg('g', {}, world);
    prev.cubes = {}; prev.divs = {}; prev.control = {}; prev.rails = G.rails.slice();
    for (const c of Sc.CITY_IDS) { prev.cubes[c] = {}; G.enemyIds.forEach(f => prev.cubes[c][f] = 0); prev.divs[c] = 0; prev.control[c] = G.control[c]; }
    fit();
    map.classList.toggle('show-paths', showPaths);
  }
  function star(cx, cy, r) {
    let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2); } return d + 'Z';
  }

  // ---------------- pan & zoom ----------------
  function applyVB() { map.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); placePawns(); }
  function fit() { const Sc = S(); vb = { x: 0, y: 0, w: Sc.W, h: Sc.H }; applyVB(); }
  function zoom(f, cx, cy) {
    const Sc = S(); const nw = Math.max(220, Math.min(Sc.W * 1.3, vb.w * f)); const k = nw / vb.w;
    if (cx === undefined) { cx = vb.x + vb.w / 2; cy = vb.y + vb.h / 2; }
    vb.x = cx - (cx - vb.x) * k; vb.y = cy - (cy - vb.y) * k; vb.w = nw; vb.h *= k; applyVB();
  }
  const isNarrow = () => innerWidth < 760;
  function focusCity(c, w = 420) { const r = map.getBoundingClientRect(); const asp = r.width ? r.height / r.width : .9; const C = S().C[c]; vb = { w, h: w * asp, x: C.x - w / 2, y: C.y - w * asp / 2 }; applyVB(); }
  function autoFocus() { if (isNarrow() && G) focusCity(G.cur.city); }
  function svgPoint(ev) { const r = map.getBoundingClientRect(); const s = Math.max(vb.w / r.width, vb.h / r.height); const ox = (r.width * s - vb.w) / 2, oy = (r.height * s - vb.h) / 2; return [vb.x + (ev.clientX - r.left) * s - ox, vb.y + (ev.clientY - r.top) * s - oy]; }
  let dragged = false, dragStart = null; const pointers = new Map();
  map.addEventListener('wheel', ev => { ev.preventDefault(); const [x, y] = svgPoint(ev); zoom(ev.deltaY > 0 ? 1.12 : 1 / 1.12, x, y); }, { passive: false });
  map.addEventListener('pointerdown', ev => {
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); dragged = false; dragStart = { x: ev.clientX, y: ev.clientY, vx: vb.x, vy: vb.y, dist: null };
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; dragStart.dist = Math.hypot(a.x - b.x, a.y - b.y); dragStart.w = vb.w; }
  });
  map.addEventListener('pointermove', ev => {
    if (!dragStart || !pointers.has(ev.pointerId)) return; pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const r = map.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height);
    if (pointers.size === 2 && dragStart.dist) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoom(dragStart.w * dragStart.dist / d / vb.w); dragged = true; return; }
    const dx = ev.clientX - dragStart.x, dy = ev.clientY - dragStart.y;
    if (!dragged && Math.hypot(dx, dy) > 6) { dragged = true; map.classList.add('panning'); try { map.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
    if (dragged) { vb.x = dragStart.vx - dx * s; vb.y = dragStart.vy - dy * s; applyVB(); }
  });
  const endPtr = ev => { pointers.delete(ev.pointerId); map.classList.remove('panning'); if (!pointers.size) { dragStart = null; setTimeout(() => { dragged = false; }, 0); } };
  map.addEventListener('pointerup', endPtr); map.addEventListener('pointercancel', endPtr);
  $('#zin').onclick = () => zoom(1 / 1.3); $('#zout').onclick = () => zoom(1.3);
  $('#zfit').onclick = () => { if (vb.w < S().W * .95) fit(); else if (G) focusCity(G.cur.city, isNarrow() ? 420 : 520); };
  $('#paths').onclick = () => { showPaths = !showPaths; store.set('ww2-paths', showPaths); map.classList.toggle('show-paths', showPaths); };

  // ---------------- map: dynamic ----------------
  const SLOTS = (() => { const s = []; [200, 240, 280, 320, 0, 160, 20].forEach(a => s.push([17, a])); [190, 215, 240, 265, 290, 315, 340, 5, 175].forEach(a => s.push([26, a])); return s.map(([r, a]) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r]); })();
  const PIN = 'M0 0 C-3 -6 -10 -11 -10 -20 A10 10 0 1 1 10 -20 C10 -11 3 -6 0 0 Z';
  function pawnScale() {
    const r = map.getBoundingClientRect(); if (!r.width) return 1.3;
    const ratio = Math.max(vb.w / r.width, vb.h / r.height);
    return Math.max(1, Math.min(2.8, 1.25 * ratio));
  }
  function placePawns() {
    if (!G || !L.pawns) return;
    const Sc = S(), sc = pawnScale(), byCity = {};
    G.players.forEach(p => (byCity[p.city] = byCity[p.city] || []).push(p.idx));
    G.players.forEach(p => {
      const g = document.getElementById('pawn-' + p.idx); if (!g) return;
      const list = byCity[p.city], i = list.indexOf(p.idx), n = list.length, C = Sc.C[p.city];
      g.style.transform = `translate(${C.x + (i - (n - 1) / 2) * 15 * sc}px, ${C.y - 6}px)`;
      g.firstChild.setAttribute('transform', `scale(${sc.toFixed(2)})`);
      g.classList.toggle('active', p.idx === G.curIdx && !G.over);
      if (p.idx === G.curIdx && L.pawns.lastChild !== g) L.pawns.appendChild(g);
    });
  }
  function renderMap() {
    const Sc = S();
    // rails
    L.rails.innerHTML = '';
    for (const k of G.rails) {
      const [a, b] = k.split('|'), A = Sc.C[a], B = Sc.C[b]; const isNew = !prev.rails.includes(k);
      svg('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'rail-ties' + (isNew ? ' new' : '') }, L.rails);
      svg('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'rail' + (isNew ? ' new' : '') }, L.rails);
    }
    prev.rails = G.rails.slice();
    // HQ under-layer
    L.under.innerHTML = '';
    for (const h of G.hqs) {
      const C = Sc.C[h];
      svg('rect', { x: C.x - 13, y: C.y - 13, width: 26, height: 26, rx: 5, fill: G.side === 'axis' ? '#6b7076' : '#d9b45a', stroke: '#1a1a12', 'stroke-width': 1.4, class: G.hqs.indexOf(h) >= 0 ? 'hq-sq' : '' }, L.under);
    }
    for (const c of Sc.CITY_IDS) {
      // insignia
      const u = document.getElementById('ins-' + c);
      if (u.getAttribute('href') !== '#sym-' + G.control[c]) {
        u.setAttribute('href', '#sym-' + G.control[c]);
        if (prev.control[c] !== undefined && prev.control[c] !== G.control[c]) { u.classList.remove('flip'); void u.getBBox(); u.classList.add('flip'); }
      }
      prev.control[c] = G.control[c];
      const lb = document.getElementById('lbl-' + c);
      const pre = G.side === 'allies' && Sc.objectives.includes(c) ? (G.secured.includes(c) ? '✔ ' : '★ ') : (G.side === 'axis' && c === Sc.capital ? '♛ ' : '');
      const txt = pre + Sc.C[c].name + (Sc.C[c].port ? ' ⚓' : '');
      if (lb.textContent !== txt) lb.textContent = txt;
      lb.style.fill = pre ? (G.secured.includes(c) ? '#1f5a14' : '#7a1010') : '#1d1a10';
      // units
      const key = JSON.stringify([G.cubes[c], G.divs[c]]);
      let grp = document.getElementById('dyn-' + c);
      if (grp && grp.dataset.key === key) continue;
      if (!grp) grp = svg('g', { id: 'dyn-' + c }, L.dyn);
      grp.dataset.key = key; grp.innerHTML = '';
      const C = Sc.C[c]; grp.setAttribute('transform', `translate(${C.x} ${C.y})`);
      let k = 0, ni = 0;
      for (const f of G.enemyIds) {
        const n = G.cubes[c][f], was = prev.cubes[c][f];
        for (let i = 0; i < n; i++) {
          const [x, y] = SLOTS[k % SLOTS.length]; k++;
          const r = svg('rect', { x: x - 4.6, y: y - 4.6, width: 9.2, height: 9.2, rx: 1.6, fill: fColor(f), class: 'cube' }, grp);
          if (i >= was) { r.classList.add('drop'); r.style.animationDelay = (ni++ * 90 / speed) + 'ms'; }
        }
        prev.cubes[c][f] = n;
      }
      const dv = G.divs[c];
      if (dv > 0) {
        const g = svg('g', { class: 'div-tok' + (dv > prev.divs[c] ? ' pop' : ''), transform: 'translate(0 18)' }, grp);
        svg('rect', { x: -11.5, y: -8, width: 23, height: 16, rx: 3, fill: '#111', transform: 'translate(1 1.5)', opacity: .55 }, g);
        svg('rect', { x: -11.5, y: -8, width: 23, height: 16, rx: 3, fill: divColor(), class: 'dbox' }, g);
        svg('path', { d: 'M-11.5-8L-3 0-11.5 8M11.5-8L3 0 11.5 8', stroke: '#fff', 'stroke-width': 1, opacity: .5, fill: 'none' }, g);
        const tx = svg('text', { y: 4.2 }, g); tx.textContent = dv;
      }
      prev.divs[c] = dv;
    }
    // pawns
    G.players.forEach(p => {
      if (document.getElementById('pawn-' + p.idx)) return;
      const g = svg('g', { class: 'pawn', id: 'pawn-' + p.idx }, L.pawns);
      const inner = svg('g', { class: 'pawn-in' }, g);
      svg('ellipse', { cx: 0, cy: 0, rx: 7, ry: 2.6, fill: 'rgba(0,0,0,.45)' }, inner);
      svg('circle', { cy: -20, r: 13, class: 'halo' }, inner);
      svg('path', { d: PIN, fill: '#111', stroke: '#111', 'stroke-width': 4.2, 'stroke-linejoin': 'round' }, inner);
      svg('path', { d: PIN, class: 'body', fill: roleColor(p.role) }, inner);
      svg('circle', { cy: -20, r: 6.4, fill: '#fff', opacity: .95 }, inner);
      const tx = svg('text', { y: -16.8, class: 'lt' }, inner); tx.textContent = ROLES[p.role].icon;
      const bg = svg('g', { transform: 'translate(8 -29)' }, inner);
      svg('circle', { r: 5.2, fill: '#f3d77a', stroke: '#111', 'stroke-width': 1.2 }, bg);
      const nt = svg('text', { y: 2.6, class: 'pn' }, bg); nt.textContent = p.idx + 1;
    });
    placePawns();
    for (const c of Sc.CITY_IDS) {
      const e = document.getElementById('city-' + c); const tg = mode && mode.targets;
      e.classList.toggle('targetable', !!(tg && tg.includes(c))); e.classList.toggle('dim', !!(tg && !tg.includes(c)));
      e.classList.toggle('here', c === G.cur.city);
    }
    for (const f of G.enemyIds) { const n = document.getElementById('supn-' + f); if (n) n.textContent = G.supply[f]; }
  }

  // ---------------- fx ----------------
  const XY = c => [S().C[c].x, S().C[c].y];
  function fxRing(c, color, delay = 0) { const [x, y] = XY(c); const r = svg('circle', { cx: x, cy: y, r: 10, class: 'fx-ring', stroke: color }, L.fx); r.style.animationDelay = delay + 'ms'; setTimeout(() => r.remove(), 1400 / speed + delay); }
  function fxText(c, text, color) { const [x, y] = XY(c); const tx = svg('text', { x, y: y - 20, class: 'fx-text', fill: color }, L.fx); tx.style.fontFamily = 'var(--display)'; tx.textContent = text; setTimeout(() => tx.remove(), 1600 / speed); }
  function fxSparks(c, color, n = 10) { const [x, y] = XY(c); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = 14 + Math.random() * 22; const s = svg('circle', { cx: x, cy: y, r: 2 + Math.random() * 2, fill: color, class: 'fx-spark' }, L.fx); s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px'); setTimeout(() => s.remove(), 1100 / speed); } }
  function fxFire(c) { const [x, y] = XY(c); for (let i = 0; i < 10; i++) { const f = svg('ellipse', { cx: x + (Math.random() - .5) * 24, cy: y + (Math.random() - .5) * 8, rx: 5 + Math.random() * 4, ry: 8 + Math.random() * 6, fill: 'url(#fireG)', class: 'fx-flame' }, L.fx); f.style.animationDelay = (i * 70) + 'ms'; setTimeout(() => f.remove(), 2400 / speed); } fxRing(c, '#ff5a1f'); fxRing(c, '#ffcf5a', 180); fxSparks(c, '#ffb347', 14); }
  function fxBeam(x1, y1, c, color) { const [x2, y2] = XY(c); const p = svg('path', { d: `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 60} ${x2} ${y2}`, class: 'fx-beam', stroke: color }, L.fx); setTimeout(() => p.remove(), 1000 / speed); }
  function shake() { const w = $('#mapwrap'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }
  function banner(text, sub = '', cls = '') { const b = html(`<div class="banner ${cls}" style="font-family:var(--display)">${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`); document.body.appendChild(b); setTimeout(() => b.remove(), 1900 / speed); }
  function vignette() { const v = html('<div class="vignette"></div>'); document.body.appendChild(v); setTimeout(() => v.remove(), 1700 / speed); }
  function toast(msg) { document.querySelectorAll('.toast').forEach(x => x.remove()); const x = html(`<div class="toast">${esc(msg)}</div>`); document.body.appendChild(x); setTimeout(() => x.remove(), 2800); }
  async function playFx(list) {
    let need = true;
    for (const f of list) {
      switch (f.type) {
        case 'cube': if (need) { renderAll(); need = false; sfx('cube'); } break;
        case 'defend': fxRing(f.city, '#7fc4ff'); fxText(f.city, t('fx.held'), '#9fd4ff'); sfx('defend'); break;
        case 'ambush': fxRing(f.city, '#ff4a3a'); fxText(f.city, t('fx.ambush'), '#ff8a7a'); sfx('bad'); break;
        case 'break': renderAll(); need = false; fxFire(f.city); shake(); sfx('boom'); fxText(f.city, t('fx.break'), '#ff7b54'); await sleep(900); break;
        case 'morale': flashMorale(); break;
        case 'hqLost': fxText(f.city, t('fx.hqLost'), '#ffb08a'); break;
        case 'railCut': fxText(f.city, t('fx.cut'), '#ffb08a'); break;
        case 'capture': {
          renderAll(); need = false;
          const mine = NATIONS[f.nation] === G.side;
          fxRing(f.city, mine ? '#f3d77a' : '#ff5a4a'); fxText(f.city, mine ? t('fx.captured') : t('fx.lost'), mine ? '#f3d77a' : '#ff8a7a');
          sfx(mine ? 'good' : 'bad'); break;
        }
        case 'hq': fxRing(f.city, '#f3d77a'); fxSparks(f.city, '#f3d77a', 8); sfx('good'); break;
        case 'rail': sfx('train'); break;
        case 'divs': fxText(f.city, `+${f.n}`, '#cfe1ff'); fxRing(f.city, divColor()); break;
        case 'kill': fxSparks(f.city, '#fff', 10); fxText(f.city, `−${f.n}`, '#fff'); sfx('boom'); break;
        case 'move': sfx(f.rail ? 'train' : 'move'); break;
        case 'secure': renderAll(); need = false; banner(t('fx.secured'), CN(f.city), 'gold'); fxSparks(f.city, '#7bd36b', 24); sfx('fanfare'); await sleep(1300); break;
        case 'counter': renderAll(); need = false; banner(t('fx.counter'), CN(f.city), 'gold'); shake(); sfx('fanfare'); await sleep(1300); break;
        case 'event': sfx('good'); break;
      }
    }
    if (need) renderAll();
  }
  function flashMorale() { const cells = document.querySelectorAll('#mortrack .cell.on'); const last = cells[cells.length - 1]; if (last) last.animate([{ transform: 'scale(1.8)', boxShadow: '0 0 30px #ff2d2d' }, { transform: 'scale(1)' }], { duration: 700 / speed }); }

  // ---------------- HUD / sidebar ----------------
  function renderAll() {
    if (!G) return;
    I.setCtx(G.side, G.scenId);
    renderMap(); renderHud(); renderSide(); renderPhase();
    if (!G.over && !busy) store.set('ww2-save', { game: JSON.parse(JSON.stringify(G)), settings: lastSettings });
  }
  function renderHud() {
    $('#lvlname').textContent = `${I.scen(G.scenId)} · ${I.side(G.side)} · ${I.level(G.levelId)} · ${t('hud.turn', { n: G.turnNo })}`.toUpperCase();
    const it = $('#invtrack'); it.innerHTML = '';
    D.INVASION_TRACK.forEach((v, i) => { if (i > G.escTotal) return; it.appendChild(html(`<div class="cell ${i === G.invIdx ? 'on' : i < G.invIdx ? 'past' : ''}" title="${esc(t('hud.rateTip', { v }))}">${v}</div>`)); });
    const mt = $('#mortrack'); mt.innerHTML = '';
    for (let i = 0; i <= G.moraleMax; i++) mt.appendChild(html(`<div class="cell ${i <= G.morale ? 'on' : ''} ${i === G.moraleMax ? 'last' : ''}"></div>`));
    $('#divsup').textContent = G.divSupply; $('#hqsup').textContent = D.HQ_TOTAL - G.hqs.length; $('#railsup').textContent = G.railSupply;
    $('#deckn').textContent = G.pDeck.length;
    $('#escn').textContent = G.side === 'axis' ? t('hud.escAxis', { n: G.escTotal - G.escDrawn }) : t('hud.esc', { n: G.escTotal - G.escDrawn });
    const di = document.getElementById('divIcon'); if (di) di.setAttribute('fill', divColor());
    const ob = $('#objs'); ob.innerHTML = '';
    if (G.side === 'allies') {
      ob.appendChild(html(`<span class="o" style="border:none">${t('hud.obj')} ${G.secured.length}/${G.objToWin}</span>`));
      for (const o of S().objectives) { const e = html(`<span class="o ${G.secured.includes(o) ? 'done' : ''} ${o === S().capital ? 'cap' : ''}">${G.secured.includes(o) ? '✔' : '★'} ${esc(CN(o))}</span>`); e.style.cursor = 'pointer'; e.onclick = () => cityInfo(o); ob.appendChild(e); }
    } else {
      const c = S().capital; const e = html(`<span class="o cap">♛ ${t('hud.hold')} ${esc(CN(c))}</span>`); e.style.cursor = 'pointer'; e.onclick = () => cityInfo(c); ob.appendChild(e);
    }
    const fc = $('#forces'); fc.innerHTML = '';
    for (const f of G.enemyIds) {
      const on = G.forceOnBoard(f);
      const chip = html(`<div class="force-chip" title="${esc(t('hud.forceTip', { name: I.force(f), on, res: G.supply[f] }))}">${insignia(FORCES[f].nation, 18)}<span class="sq" style="background:${fColor(f)}"></span><span><span class="tn">${esc(I.forceShort(f))}</span><br><span class="tc">${on}</span></span></div>`);
      chip.onmouseenter = () => focusForce(f, true); chip.onmouseleave = () => focusForce(f, false); chip.onclick = () => forceInfo(f);
      fc.appendChild(chip);
    }
  }
  function focusForce(f, on) { document.querySelectorAll('.mig-' + f).forEach(e => e.classList.toggle('focus', on)); }
  function cardHTML(card, extra = '') {
    if (card.kind === 'city') { const C = S().C[card.city]; return `<div class="card c-${C.region} ${extra}" data-uid="${card.uid}" title="${esc(C.name)} — ${esc(I.region(C.region))}">${esc(C.name)}${C.port ? ' ⚓' : ''}${S().objectives.includes(card.city) ? ' ★' : ''}<span class="ct">${esc(I.region(C.region).toUpperCase())}</span></div>`; }
    if (card.kind === 'event') return `<div class="card event ${extra}" data-uid="${card.uid}" title="${esc(I.eventText(card.event))}">✦ ${esc(I.eventName(card.event))}<span class="ct">${t('card.event')}</span></div>`;
    return `<div class="card revolt ${extra}">${t('card.esc.' + G.side)}</div>`;
  }
  let flyUid = null;
  function renderSide() {
    const p = G.cur;
    $('#leader').innerHTML = `<div class="leader-head"><div class="em" style="background:${roleColor(p.role)}">${ROLES[p.role].icon}</div>
      <div><h2 style="font-family:var(--display);letter-spacing:.03em">${esc(I.roleName(p.role))} ${insignia(G.roleNation(p.role), 18)}</h2><div class="where">${t('side.at', { city: esc(CN(p.city)), i: p.idx + 1, n: G.players.length })}</div>
      <div class="ap">${[0, 1, 2, 3].map(i => `<i class="${i >= G.actions ? 'spent' : ''}"></i>`).join('')}</div></div></div>
      <ul class="role-text">${I.roleText(p.role).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    renderActions();
    const hand = $('#hand'); hand.innerHTML = '';
    const sorted = p.hand.slice().sort((a, b) => (a.kind === 'event') - (b.kind === 'event') || (a.kind === 'city' && b.kind === 'city' ? S().C[a.city].region.localeCompare(S().C[b.city].region) : 0));
    for (const c of sorted) { const e = html(cardHTML(c, c.uid === flyUid ? 'fly' : '')); e.onclick = () => c.kind === 'event' ? startEvent(p.idx, c) : cityInfo(c.city); hand.appendChild(e); }
    flyUid = null;
    $('#handcount').textContent = `${p.hand.length}/${D.HAND_LIMIT}`;
    const oth = $('#others'); oth.innerHTML = '';
    for (const o of G.players) {
      if (o === p) continue;
      const open = openHands.has(o.idx);
      const row = html(`<div><div class="other"><div class="em" style="background:${roleColor(o.role)}">${ROLES[o.role].icon}</div><div><div class="on">${esc(I.roleName(o.role))}</div><div class="oc">${esc(CN(o.city))} · ${esc(t('side.cards', { n: o.hand.length }))} ${open ? '▾' : '▸'}</div></div>
        <div class="hc">${o.hand.map(c => `<i style="background:${c.kind === 'city' ? regColor(S().C[c.city].region) : '#d9b45a'}"></i>`).join('')}</div></div></div>`);
      row.firstElementChild.onclick = () => { open ? openHands.delete(o.idx) : openHands.add(o.idx); renderSide(); };
      if (open) { const hh = html('<div class="other-hand"></div>'); for (const c of o.hand) { const e = html(cardHTML(c, 'mini')); e.onclick = () => c.kind === 'event' ? startEvent(o.idx, c) : cityInfo(c.city); hh.appendChild(e); } row.appendChild(hh); }
      oth.appendChild(row);
    }
    const log = $('#log'); let lastTurn = null; const fr = [];
    for (const e of G.log.slice(-80)) { if (e.turn !== lastTurn) { fr.push(`<div class="turn">${esc(t('log.turn', { n: e.turn }))}</div>`); lastTurn = e.turn; } fr.push(`<div class="${e.kind}">${esc(I.logText(e))}</div>`); }
    log.innerHTML = fr.reverse().join('');
  }
  const ACTIONS = [
    { id: 'move', ic: '🥾', can: () => G.canMove(), run: doMove },
    { id: 'train', ic: '🚂', can: () => G.canTrain(), run: doTrain },
    { id: 'sail', ic: '⛴', can: () => G.canSail(), run: doSail },
    { id: 'rail', ic: '🛤', can: () => G.canRail(), run: doRail },
    { id: 'hq', ic: '⛳', can: () => G.canHq(), run: doHq },
    { id: 'reinforce', ic: '➕', can: () => G.canReinforce(), run: doReinforce },
    { id: 'battle', ic: '⚔', can: () => G.canBattle(), run: doBattle },
    { id: 'liaison', ic: '🤝', can: () => G.canLiaison(), run: doLiaison },
    { id: 'big', ic: '★', can: () => G.canBig(), run: doBig },
  ];
  function renderActions() {
    const box = $('#actions'); box.innerHTML = ''; const lock = busy || G.over;
    for (const a of ACTIONS) {
      const why = lock ? t('why.wait') : tr(a.can());
      const label = a.id === 'big' ? t('act.big.' + G.side) : t('act.' + a.id);
      const hint = a.id === 'big' ? t('hint.big.' + G.side) : t('hint.' + a.id);
      const b = html(`<button class="act ${a.id === 'big' ? 'role' : ''} ${mode && mode.act === a.id ? 'on' : ''}" ${why ? 'disabled' : ''}><span class="ai">${a.id === 'big' && G.side === 'axis' ? '⚡' : a.ic}</span>${esc(label)}</button>`);
      b.title = why || hint; b.onclick = () => { if (!why) { sfx('click'); a.run(); } };
      b.onmouseenter = () => setHint(why || hint); b.onmouseleave = () => setHint('');
      box.appendChild(b);
    }
    if (G.roleHasAction()) {
      const why = lock ? t('why.wait') : tr(G.canRole());
      const b = html(`<button class="act role ${mode && mode.act === 'role' ? 'on' : ''}" ${why ? 'disabled' : ''} style="grid-column:span 3"><span class="ai">${ROLES[G.cur.role].icon}</span>${esc(I.roleAction(G.cur.role))}</button>`);
      b.title = why || I.roleText(G.cur.role)[0]; b.onclick = () => { if (!why) { sfx('click'); doRole(); } };
      b.onmouseenter = () => setHint(why || I.roleText(G.cur.role)[0]); b.onmouseleave = () => setHint('');
      box.appendChild(b);
    }
    let label = '', fn = null, glow = false, dis = lock;
    if (G.phase === 'actions') { label = G.actions > 0 ? t('phase.end', { n: G.actions }) : t('phase.draw'); fn = drawPhase; glow = G.actions === 0; }
    else if (G.phase === 'preinvade') { label = t('phase.unleash.' + G.side, { n: G.invadeQueue }); fn = invasionPhase; glow = true; }
    else { label = '…'; dis = true; }
    if (G.over) { label = t('phase.over'); dis = true; }
    const pb = html(`<button class="act wide primary ${glow && !dis ? 'glow' : ''}" ${dis ? 'disabled' : ''}>${esc(label)}</button>`);
    pb.onclick = () => { if (!dis) { sfx('click'); fn(); } };
    box.appendChild(pb);
  }
  function setHint(x) { $('#hint').textContent = x || defaultHint(); }
  function defaultHint() { if (!G || G.over) return ''; if (mode) return mode.prompt; if (G.phase === 'preinvade') return t('hint.pre'); if (G.phase === 'actions' && G.actions > 0) return t('hint.tap'); return ''; }
  function renderPhase() {
    const ph = $('#phase'); ph.innerHTML = '';
    if (G.over) { ph.textContent = G.over.win ? t('phase.win') : t('phase.lose'); return; }
    if (mode) { ph.appendChild(document.createTextNode(mode.prompt)); const b = html(`<button>${t('m.cancel')}</button>`); b.onclick = cancelMode; ph.appendChild(b); }
    else if (G.phase === 'actions') ph.textContent = t('phase.actions', { role: I.roleName(G.cur.role), n: G.actions });
    else if (G.phase === 'preinvade') ph.textContent = t('phase.pre', { n: G.invadeQueue });
    else if (G.phase === 'invading') ph.textContent = t('phase.inv');
    else ph.textContent = t('phase.drawing');
    setHint('');
  }

  // ---------------- modals ----------------
  function modal(inner, { wide = false, onClose = null, closable = true } = {}) {
    const ov = html(`<div class="overlay"><div class="modal ${wide ? 'wide' : ''}"></div></div>`); const m = ov.firstElementChild;
    if (typeof inner === 'string') m.innerHTML = inner; else m.appendChild(inner);
    if (closable) ov.addEventListener('click', e => { if (e.target === ov) { ov.remove(); onClose && onClose(); } });
    $('#overlay-root').appendChild(ov); return { el: m, close: () => ov.remove() };
  }
  function choose(title, text, options, { cancel = true } = {}) {
    return new Promise(res => {
      const box = html(`<div><h3 style="font-family:var(--display)">${esc(title)}</h3>${text ? `<p>${text}</p>` : ''}<div class="opt-list"></div><div class="btns"></div></div>`);
      let done = false; const m = modal(box, { onClose: () => { if (!done) res(null); }, closable: cancel });
      const list = box.querySelector('.opt-list');
      for (const o of options) { const b = html(`<button class="opt">${o.sw ? `<span class="sw" style="background:${o.sw}"></span>` : ''}${o.ins ? insignia(o.ins, 20) : ''}<span>${o.label}</span></button>`); b.onclick = () => { done = true; m.close(); sfx('click'); res(o.value); }; list.appendChild(b); }
      if (cancel) { const c = html(`<button class="mbtn">${t('m.cancel')}</button>`); c.onclick = () => { done = true; m.close(); res(null); }; box.querySelector('.btns').appendChild(c); }
    });
  }
  function stepper(title, text, max, value) {
    return new Promise(res => {
      const box = html(`<div><h3 style="font-family:var(--display)">${esc(title)}</h3><p>${text}</p><div class="stepper"><div class="sl"><span class="sw" style="display:inline-block;width:12px;height:12px;border-radius:2px;background:${divColor()}"></span>${esc(t('esc.divs', { n: max }))}</div><button>−</button><div class="sv">${value}</div><button>+</button></div><div class="btns"><button class="mbtn">${t('m.cancel')}</button><button class="mbtn gold">${t('m.go')}</button></div></div>`);
      let v = value, done = false; const m = modal(box, { onClose: () => { if (!done) res(null); } });
      const [minus, plus] = box.querySelectorAll('.stepper button'); const sv = box.querySelector('.sv');
      minus.onclick = () => { if (v > 0) sv.textContent = --v; }; plus.onclick = () => { if (v < max) sv.textContent = ++v; };
      const [cancel, go] = box.querySelectorAll('.btns button');
      cancel.onclick = () => { done = true; m.close(); res(null); }; go.onclick = () => { done = true; m.close(); sfx('click'); res(v); };
    });
  }
  function pickCards(title, text, cards, n, exact = false) {
    return new Promise(res => {
      const box = html(`<div><h3 style="font-family:var(--display)">${esc(title)}</h3><p>${text}</p><div class="hand" style="padding:0"></div><div class="btns"><button class="mbtn">${t('m.cancel')}</button><button class="mbtn gold">${t('m.confirm')}</button></div></div>`);
      let done = false; const m = modal(box, { onClose: () => { if (!done) res(null); } });
      const picked = new Set(exact ? cards.slice(0, n).map(c => c.uid) : []); const hand = box.querySelector('.hand');
      const sync = () => hand.querySelectorAll('[data-uid]').forEach(x => x.classList.toggle('picked', picked.has(+x.dataset.uid)));
      for (const c of cards) {
        const e = html(c.kind === 'enemy' ? enemyMini(c) : cardHTML(c, 'selectable'));
        e.onclick = () => { if (picked.has(c.uid)) picked.delete(c.uid); else { if (picked.size >= n) { if (exact) return; picked.delete([...picked][0]); } picked.add(c.uid); } sync(); };
        hand.appendChild(e);
      }
      sync();
      const [cancel, go] = box.querySelectorAll('.btns button');
      cancel.onclick = () => { done = true; m.close(); res(null); };
      go.onclick = () => { if (!picked.size || (exact && picked.size !== n)) { toast(t('pick.exact', { n })); return; } done = true; m.close(); res([...picked]); };
    });
  }
  const enemyMini = b => `<div class="card selectable" data-uid="${b.uid}" style="background:linear-gradient(160deg,${fColor(b.force)},#14160f);color:#fff">${esc(CN(b.city))}<span class="ct">${esc(I.forceShort(b.force).toUpperCase())}</span></div>`;

  function cityInfo(c) {
    if (!G) return; const Sc = S(), C = Sc.C[c];
    const here = G.enemyIds.filter(f => G.cubes[c][f] > 0);
    const lines = [];
    for (const f of G.enemyIds) {
      const nx = new Set(), pv = new Set();
      for (const p of G.SD.enemies[f].paths) { const i = p.indexOf(c); if (i < 0) continue; if (i + 1 < p.length) nx.add(CN(p[i + 1])); pv.add(i === 0 ? G.SD.enemies[f].label : CN(p[i - 1])); }
      if (pv.size) lines.push(`<li><span style="color:${FORCES[f].text}">■</span> <b>${esc(I.forceShort(f))}</b>: ${esc(t('city.from', { list: [...pv].join(' / ') }))}${nx.size ? ' → ' + esc([...nx].join(' / ')) : t('city.end')}</li>`);
    }
    const tags = [];
    if (Sc.objectives.includes(c) && G.side === 'allies') tags.push(G.secured.includes(c) ? t('city.secured') : t('city.objective'));
    if (c === Sc.capital && G.side === 'axis') tags.push(t('city.capital'));
    if (G.hasHq(c)) tags.push(t('city.hq'));
    const cmds = G.pawnsIn(c).map(p => I.roleName(p.role));
    const box = html(`<div class="rules"><h3 style="font-family:var(--display)">${insignia(G.control[c], 22)} ${esc(C.name)} ${C.port ? '⚓' : ''}</h3>
      <p>${tags.length ? `<b style="color:var(--gold2)">${esc(tags.join(' · '))}</b><br>` : ''}<span style="color:${regColor(C.region)}">■</span> ${esc(t('city.region', { r: I.region(C.region) }))}${C.port ? t('city.port') : ''} · ${esc(t('city.control', { n: I.nation(G.control[c]) }))}</p>
      <p>${t('city.divs')}: <b>${G.divs[c]}</b>${cmds.length ? ' · ' + t('city.cmds') + ': ' + esc(cmds.join(', ')) : ''}</p>
      <p>${here.length ? here.map(f => `<span style="color:${FORCES[f].text}">■</span> ${G.cubes[c][f]} ${esc(I.force(f))}${G.cubes[c][f] === 3 ? ` <b style="color:#ff8a7a">${t('city.next')}</b>` : ''}`).join('<br>') : t('city.noEnemy')}</p>
      <h4>${t('city.paths')}</h4><ul>${lines.join('') || `<li>${t('city.noPath')}</li>`}</ul>
      <p style="font-size:14px">${t('city.neigh')} ${esc(Sc.ADJ[c].map(n => CN(n)).join(', '))}</p><div class="btns"></div></div>`);
    const m = modal(box); const btns = box.querySelector('.btns');
    if (!busy && !G.needAction()) {
      if (G.moveTargets().includes(c)) { const b = html(`<button class="mbtn gold">${t('city.moveHere')}</button>`); b.onclick = () => { m.close(); moveTo(c); }; btns.appendChild(b); }
      if (!G.canTrain() && G.trainTargets().includes(c)) { const b = html(`<button class="mbtn gold">${t('city.trainHere')}</button>`); b.onclick = () => { m.close(); trainTo(c); }; btns.appendChild(b); }
      if (!G.canSail() && G.sailTargets().includes(c)) { const b = html(`<button class="mbtn gold">${t('city.sailHere')}</button>`); b.onclick = () => { m.close(); sailTo(c); }; btns.appendChild(b); }
    }
    const x = html(`<button class="mbtn">${t('m.close')}</button>`); x.onclick = m.close; btns.appendChild(x);
  }
  function forceInfo(f) {
    const E = G.SD.enemies[f];
    const box = html(`<div class="rules"><h3 style="font-family:var(--display)">${insignia(FORCES[f].nation, 24)} ${esc(I.force(f))}</h3>
      <p>${esc(t('hud.forceTip', { name: I.force(f), on: G.forceOnBoard(f), res: G.supply[f] }))}</p>
      <h4>${t('city.paths')}</h4><ul>${E.paths.map(p => `<li>${esc(E.label)} → ${p.map(c => esc(CN(c))).join(' → ')}</li>`).join('')}</ul>
      <div class="btns"><button class="mbtn">${t('m.close')}</button></div></div>`);
    const m = modal(box, { wide: true }); box.querySelector('.mbtn').onclick = m.close;
    focusForce(f, true); setTimeout(() => focusForce(f, false), 2500);
  }
  function showRules() { const box = html(`<div class="rules">${t('rules')}<div class="btns"><button class="mbtn gold">${t('rules.ok')}</button></div></div>`); const m = modal(box, { wide: true }); box.querySelector('.mbtn').onclick = m.close; }

  // ---------------- target mode ----------------
  function targetMode(act, targets, prompt) {
    return new Promise(res => { if (!targets.length) { toast(t('tg.none')); res(null); return; } mode = { act, targets, prompt, res }; renderAll(); });
  }
  function cancelMode() { if (!mode) return; const r = mode.res; mode = null; renderAll(); r(null); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cancelMode(); });
  function onCityClick(c) {
    if (!G) return;
    if (mode) { if (mode.targets.includes(c)) { const r = mode.res; mode = null; sfx('click'); r(c); } else toast(t('tg.pick')); return; }
    if (busy) return;
    if (G.phase === 'actions' && !G.canMove() && G.moveTargets().includes(c)) { moveTo(c); return; }
    cityInfo(c);
  }

  // ---------------- actions ----------------
  async function escort(from, to, max = 3) {
    const n = Math.min(max, G.divs[from]);
    if (!n) return 0;
    return stepper(CN(to), t('esc.who', { city: esc(CN(to)), max: n }), n, n);
  }
  async function act(fn) {
    G.takeFx(); const r = fn();
    if (r && r.ok === false) { toast(tr(r.msg || 'why.generic')); return r; }
    await playFx(G.takeFx()); renderAll();
    if (G.over) await gameOver();
    return r;
  }
  async function doMove() { const c = await targetMode('move', G.moveTargets(), t('pr.move')); if (c) moveTo(c); }
  async function moveTo(c) { const n = await escort(G.cur.city, c); if (n === null) return; await act(() => G.move(c, n)); }
  async function doTrain() { const c = await targetMode('train', G.trainTargets(), t('pr.train')); if (c) trainTo(c); }
  async function trainTo(c) { const n = await escort(G.cur.city, c); if (n === null) return; await act(() => G.train(c, n)); }
  async function doSail() { const c = await targetMode('sail', G.sailTargets(), t('pr.sail')); if (c) sailTo(c); }
  async function sailTo(c) {
    const p = G.cur; let uid = null;
    if (p.role !== 'navy') {
      const cards = p.hand.filter(k => k.kind === 'city' && G.region(k.city) === G.region(c));
      if (cards.length > 1) { const pick = await pickCards(t('sail.pay'), t('sail.discard', { r: esc(I.region(G.region(c))) }), cards, 1); if (!pick) return; uid = pick[0]; } else uid = cards[0] && cards[0].uid;
    }
    const n = await escort(p.city, c); if (n === null) return;
    await act(() => G.sail(c, uid, n));
  }
  async function doRail() { const c = await targetMode('rail', G.railTargets(), t('pr.rail')); if (c) await act(() => G.buildRail(c)); }
  async function doHq() {
    const p = G.cur, c = p.city; let useDivs = false, moveFrom = null;
    const hasCard = p.hand.some(k => k.kind === 'city' && k.city === c);
    if (p.role === 'engineer' && G.divs[c] >= 2) {
      if (hasCard) { const v = await choose(t('hq.title'), t('hq.how'), [{ label: esc(t('hq.card', { city: CN(c) })), value: 'card' }, { label: t('hq.divs'), value: 'div' }]); if (!v) return; useDivs = v === 'div'; }
      else useDivs = true;
    }
    if (G.hqs.length >= D.HQ_TOTAL) { moveFrom = await choose(t('hq.full'), t('hq.which'), G.hqs.map(h => ({ label: esc(CN(h)), value: h }))); if (!moveFrom) return; }
    await act(() => G.buildHq(useDivs, moveFrom));
  }
  async function doReinforce() { await act(() => G.reinforce()); }
  async function doBattle() {
    const c = G.cur.city; const present = G.enemyIds.filter(f => G.cubes[c][f] > 0); let pr = null;
    if (present.length > 1) { pr = await choose(t('bat.title'), t('bat.which'), [...present.map(f => ({ label: `${esc(I.force(f))} (${G.cubes[c][f]})`, value: f, sw: fColor(f) })), { label: t('bat.auto'), value: 'auto' }]); if (!pr) return; if (pr === 'auto') pr = null; }
    G.takeFx(); const r = G.battle(pr); if (!r.ok) { toast(tr(r.msg)); return; }
    busy = true; await diceAnim(r); busy = false;
    await playFx(G.takeFx()); renderAll(); if (G.over) await gameOver();
  }
  function faceHTML(f, role) {
    const cube = '<span class="mini-cube" style="background:#555"></span>', leg = `<span class="mini-leg x" style="background:${divColor()}"></span>`;
    switch (f) {
      case 'L': return `<div class="face-ic"><div class="row">${leg}</div></div>`;
      case 'B': return `<div class="face-ic"><div class="row">${cube}</div><small>✕</small></div>`;
      case 'BL': return `<div class="face-ic"><div class="row">${cube}${leg}</div></div>`;
      case 'BBL': return `<div class="face-ic"><div class="row">${cube}${cube}</div><div class="row">${leg}</div></div>`;
      default: return `<div class="face-ic" style="color:${roleColor(role)}">★<small style="font-size:10px">${ROLES[role].icon}</small></div>`;
    }
  }
  function diceAnim(r) {
    return new Promise(res => {
      const role = G.cur.role, others = ['L', 'B', 'BL', 'BBL', 'R'];
      const dice = r.faces.map(f => `<div class="die">${[f, ...others.filter(o => o !== f)].map(x => `<div class="f">${faceHTML(x, role)}</div>`).join('')}</div>`).join('');
      const box = html(`<div style="text-align:center"><h3 style="font-family:var(--display)">${esc(t('bat.at', { city: CN(G.cur.city) }))}</h3><div class="dice-tray">${dice}</div><div class="battle-sum"></div><div class="btns" style="justify-content:center"><button class="mbtn gold" style="visibility:hidden">${t('bat.continue')}</button></div></div>`);
      const m = modal(box, { closable: false });
      box.querySelectorAll('.die').forEach((d, i) => d.style.animationDelay = (i * 120) + 'ms');
      sfx('dice');
      setTimeout(() => {
        const rm = Object.entries(r.removed).map(([f, n]) => `<span style="color:${FORCES[f].text}">${n} ${esc(I.forceShort(f))}</span>`);
        const parts = [r.killed ? t('bat.slain', { list: rm.join(', ') }) : t('bat.none'), esc(t('bat.lost', { n: r.lost }))];
        if (r.added) parts.push(esc(t('bat.added', { n: r.added })));
        box.querySelector('.battle-sum').innerHTML = parts.join(' · ');
        if (r.killed) { fxSparks(G.cur.city, '#fff', 8 + r.killed * 4); sfx('boom'); } else sfx('bad');
        renderMap();
        const b = box.querySelector('.mbtn'); b.style.visibility = 'visible'; b.onclick = () => { m.close(); res(); }; b.focus();
      }, (1100 + r.faces.length * 120) / speed + 150);
    });
  }
  async function doLiaison() {
    const opts = G.liaisonOptions();
    const v = await choose(t('li.title'), t('li.text'), opts.map((o, i) => ({ label: t(o.dir === 'give' ? 'li.give' : 'li.take', { city: esc(CN(o.card.city)), role: esc(I.roleName(G.players[o.other].role)) }), value: String(i), sw: regColor(G.region(o.card.city)) })));
    if (v === null) return; const o = opts[+v];
    await act(() => G.liaison(o.other, o.card.uid, o.dir)); await handLimits();
  }
  async function doBig() {
    const p = G.cur, r = G.region(p.city); const cost = G.side === 'allies' ? G.secureCost() : D.COUNTER_COST;
    const cards = p.hand.filter(k => k.kind === 'city' && G.region(k.city) === r);
    let uids = cards.slice(0, cost).map(c => c.uid);
    const pick = await pickCards(t('big.' + G.side + '.title'), esc(t('big.choose', { n: cost, r: I.region(r) })), cards, cost, true);
    if (!pick) return; uids = pick;
    await act(() => G.big(uids));
  }
  async function doRole() {
    const p = G.cur;
    if (p.role === 'airborne') { const c = await targetMode('role', G.dropTargets(), t('pr.drop')); if (!c) return; const n = await escort(p.city, c, 1); if (n === null) return; await act(() => G.roleAction({ city: c, n })); }
    else if (p.role === 'navy') { const c = await targetMode('role', G.bombardTargets(), t('pr.bombard')); if (c) await act(() => G.roleAction({ city: c })); }
    else if (p.role === 'resistance') {
      const c = await targetMode('role', G.uprisingTargets(), t('pr.uprising')); if (!c) return;
      const cards = p.hand.filter(k => k.kind === 'city' && G.region(k.city) === G.region(p.city)); let uid = cards[0].uid;
      if (cards.length > 1) { const pick = await pickCards(t('role.uprising'), t('role.uprisingCard'), cards, 1); if (!pick) return; uid = pick[0]; }
      await act(() => G.roleAction({ city: c, cardUid: uid }));
    } else if (p.role === 'intel') {
      const r = await act(() => G.roleAction({}));
      if (r && r.ok && r.peek && r.peek.length) {
        const v = await choose(t('role.intel'), t('role.intelText'), r.peek.map(b => ({ label: `${esc(CN(b.city))} — ${esc(I.force(b.force))}`, value: String(b.uid), sw: fColor(b.force) })), { cancel: false });
        G.intelBury(+v); sfx('good'); renderAll();
      }
    }
  }
  async function startEvent(ownerIdx, card) {
    if (busy || mode) return;
    const why = G.canPlayEvent(); if (why) { toast(tr(why)); return; }
    const ev = card.event, name = I.eventName(ev);
    const v = await choose(`✦ ${name}`, esc(t('ev.held', { role: I.roleName(G.players[ownerIdx].role) })), [{ label: `<b>${t('ev.play')}</b> — ${esc(I.eventText(ev))}`, value: 'play' }]);
    if (!v) return;
    const params = {}; const tgt = EVENTS[ev].target;
    if (['cityWithEnemy', 'ownCity', 'ownCityNoHq', 'within3'].includes(tgt)) {
      if (ev === 'march' && G.phase !== 'actions') { toast(t('ev.moveOnly')); return; }
      const c = await targetMode('event', G.eventTargets(ev), t('pr.event', { e: name })); if (!c) return; params.city = c;
      if (ev === 'strike') { const present = G.enemyIds.filter(f => G.cubes[c][f] > 0); if (present.length > 1) { params.force = await choose(name, t('ev.whichForce'), present.map(f => ({ label: `${esc(I.force(f))} (${G.cubes[c][f]})`, value: f, sw: fColor(f) }))); if (!params.force) return; } }
      if (ev === 'hq' && G.hqs.length >= D.HQ_TOTAL) { params.moveFrom = await choose(t('hq.full'), t('hq.which'), G.hqs.map(h => ({ label: esc(CN(h)), value: h }))); if (!params.moveFrom) return; }
      if (ev === 'march') { const n = await escort(G.cur.city, c); if (n === null) return; params.n = n; }
    } else if (tgt === 'enemyDiscard') {
      if (!G.eDiscard.length) { toast(t('ev.empty')); return; }
      const pick = await pickCards(name, t('ev.pickDiscard'), G.eDiscard.map(b => ({ ...b, kind: 'enemy' })), 2); if (!pick) return; params.cards = pick;
    }
    banner(name.toUpperCase(), t('ev.banner'), 'gold');
    await act(() => G.playEvent(ownerIdx, card.uid, params)); await handLimits();
  }
  async function handLimits() {
    while (G.pendingDiscard.length && !G.over) {
      const pi = G.pendingDiscard[0], p = G.players[pi];
      const v = await choose(t('hl.title', { role: I.roleName(p.role) }), t('hl.text', { lim: D.HAND_LIMIT, n: p.hand.length }),
        p.hand.map(c => ({ label: c.kind === 'event' ? t('hl.event', { e: esc(I.eventName(c.event)) }) : t('hl.discard', { city: esc(CN(c.city)) }), value: String(c.uid), sw: c.kind === 'city' ? regColor(G.region(c.city)) : '#d9b45a' })), { cancel: false });
      const card = p.hand.find(c => c.uid === +v);
      if (card.kind === 'event') {
        const w = await choose(I.eventName(card.event), esc(I.eventText(card.event)), [{ label: t('hl.play'), value: 'play' }, { label: t('hl.toss'), value: 'toss' }], { cancel: false });
        if (w === 'play') { G.pendingDiscard = G.pendingDiscard.filter(i => i !== pi); await startEvent(pi, card); if (p.hand.length > D.HAND_LIMIT) G.checkHandLimit(p); continue; }
      }
      G.resolveDiscard(pi, card.uid); sfx('card'); renderAll();
    }
  }

  // ---------------- turn flow ----------------
  async function drawPhase() {
    if (busy) return;
    if (G.actions > 0) { const ok = await choose(t('turn.early'), t('turn.left', { n: G.actions }), [{ label: t('turn.yes'), value: 'y' }]); if (!ok) return; }
    if (mode) cancelMode();
    G.endActions(); busy = true; renderAll();
    for (let i = 0; i < 2; i++) {
      G.takeFx(); const r = G.drawOne(); if (!r) break;
      if (r.esc) await escAnim(r.esc); else { flyUid = r.card.uid; sfx('card'); renderAll(); await sleep(550); }
      if (G.over) break;
    }
    if (!G.over) G.finishDraw();
    busy = false; renderAll();
    if (G.over) { await gameOver(); return; }
    await handLimits(); renderAll();
    if (G.invadeQueue === 0) toast(t('turn.none'));
  }
  async function escAnim(e) {
    const fx = G.takeFx();
    vignette(); shake(); sfx('alarm');
    banner(t('esc.banner.' + G.side), t('esc.sub', { f: I.force(e.card.force), city: CN(e.card.city) }));
    renderHud(); await sleep(900);
    await showEnemyCard(e.card, t('esc.banner.' + G.side) + ' · ' + t('esc.card'), e.card.city);
    await playFx(fx); await sleep(500);
    toast(t('esc.reshuffle')); await sleep(400);
  }
  async function showEnemyCard(card, kind, target) {
    const F = FORCES[card.force], rv = $('#reveal');
    rv.innerHTML = `<div class="bcard"><div class="inner" style="background:radial-gradient(circle at 50% 30%, ${F.color}, ${F.dark});color:#fff">
      <div class="k" style="font-family:var(--display)">${esc(kind)}</div>${insignia(F.nation, 64)}<div class="city" style="font-family:var(--display)">${esc(CN(card.city))}</div><div class="tribe" style="font-family:var(--display)">${esc(I.force(card.force).toUpperCase())}</div></div></div>`;
    sfx('card'); await sleep(700);
    if (!target) { rv.innerHTML = ''; return; }
    const r = map.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height), ox = (r.width * s - vb.w) / 2, oy = (r.height * s - vb.h) / 2;
    const [cx, cy] = XY(target); const px = r.left + (cx - vb.x + ox) / s, py = r.top + (cy - vb.y + oy) / s;
    const bc = rv.firstElementChild; bc.style.setProperty('--tx', (px - innerWidth / 2) + 'px'); bc.style.setProperty('--ty', (py - innerHeight * .42) + 'px'); bc.classList.add('out');
    if (target !== card.city) fxText(card.city, t('inv.blocked'), '#e8e0cc');
    const [sx, sy] = G.SD.enemies[card.force].supplyXY; fxBeam(sx, sy, target, F.color);
    await sleep(420); rv.innerHTML = '';
  }
  async function invasionPhase() {
    if (busy) return;
    if (!G.startInvasion()) { await handLimits(); return; }
    busy = true; renderAll();
    while (true) {
      G.takeFx(); const r = G.invadeOne(); if (!r) break;
      const fx = G.takeFx();
      await showEnemyCard(r.card, t('inv.card.' + G.side), r.target);
      await playFx(fx); await sleep(450);
      if (G.over) break;
    }
    busy = false;
    if (G.over) { renderAll(); await gameOver(); return; }
    G.endTurn();
    if (G.over) { renderAll(); await gameOver(); return; }
    renderAll(); autoFocus();
    banner(I.roleName(G.cur.role).toUpperCase(), t('turn.banner', { n: G.turnNo, city: CN(G.cur.city) }), 'blue');
  }

  // ---------------- start / end ----------------
  function newGame(s) { G = new Game(s); enterGame(true); }
  async function enterGame(fresh) {
    I.setCtx(G.side, G.scenId);
    $('#title').classList.add('hidden'); $('#game').classList.remove('hidden');
    document.documentElement.style.setProperty('--speed', speed);
    $('#btnSpeed').textContent = speed + '×'; $('#btnSound').textContent = soundOn ? '🔊' : '🔇';
    openHands = new Set(G.players.map(p => p.idx)); mode = null; busy = false;
    applyStatic(); buildMap();
    if (fresh) {
      const saved = JSON.parse(JSON.stringify(G.cubes)), savedCtl = Object.assign({}, G.control);
      for (const c of S().CITY_IDS) for (const f of G.enemyIds) G.cubes[c][f] = 0;
      for (const b of G.initial) G.control[b.city] = S().regionNation[S().C[b.city].region];
      for (const c of S().CITY_IDS) prev.control[c] = G.control[c];
      busy = true; renderAll();
      banner(I.scen(G.scenId).toUpperCase(), t('start.sub', { scen: I.level(G.levelId), side: I.side(G.side) }), 'gold');
      await sleep(1200);
      for (const b of G.initial) {
        G.cubes[b.city][b.force] = saved[b.city][b.force]; G.control[b.city] = savedCtl[b.city];
        fxBeam(...G.SD.enemies[b.force].supplyXY, b.city, fColor(b.force)); renderMap(); sfx('cube'); await sleep(260);
      }
      G.cubes = saved; G.control = savedCtl;
      busy = false; renderAll(); await sleep(400); autoFocus();
      banner(I.roleName(G.cur.role).toUpperCase(), t('start.first'), 'blue');
      if (!store.get('ww2-seen-rules', false)) { store.set('ww2-seen-rules', true); setTimeout(showRules, 1600 / speed); }
    } else { renderAll(); autoFocus(); }
  }
  async function gameOver() {
    if (gameOver.shown === G) return; gameOver.shown = G;
    const win = G.over.win; const key = `${G.scenId}-${G.side}-${G.levelId}`;
    const stats = store.get('ww2-stats', {}); const s = stats[key] || { w: 0, p: 0 }; s.p++; if (win) s.w++; stats[key] = s; store.set('ww2-stats', stats);
    store.del('ww2-save'); renderAll();
    sfx(win ? 'win' : 'lose');
    if (win) { banner(t('end.win'), I.side(G.side), 'gold'); confetti(); } else { vignette(); shake(); banner(t('end.lose'), I.side(G.side)); }
    await sleep(1600);
    const box = html(`<div class="endscreen ${win ? 'win' : 'lose'}"><div class="big" style="font-family:var(--display)">${t(win ? 'end.win' : 'end.lose')}</div>
      <p>${esc(I.logText({ key: G.over.key, p: G.over.p }))}</p>
      <p style="font-size:15px">${esc(t('end.stats', { scen: I.scen(G.scenId), side: I.side(G.side), level: I.level(G.levelId), turns: G.turnNo, m: G.morale, mm: G.moraleMax, w: s.w, p: s.p }))}</p>
      <div class="btns" style="justify-content:center"><button class="mbtn">${t('end.menu')}</button><button class="mbtn">${t('end.look')}</button><button class="mbtn gold">${t('end.again')}</button></div></div>`);
    const m = modal(box, { closable: false }); const [menu, look, again] = box.querySelectorAll('button');
    menu.onclick = () => { m.close(); toMenu(); }; look.onclick = () => m.close();
    again.onclick = () => { m.close(); newGame(lastSettings || { side: G.side, scenario: G.scenId, level: G.levelId, players: G.players.length }); };
  }
  function toMenu() { $('#game').classList.add('hidden'); $('#title').classList.remove('hidden'); $('#overlay-root').innerHTML = ''; renderTitle(); }
  function confetti() {
    const cv = $('#confetti'); cv.classList.remove('hidden'); const ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#f1d58e', '#d9b45a', '#fff4c6', '#8f1d1d', '#2f6fd6', '#4f8a3c'];
    const P = Array.from({ length: 180 }, () => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, c: cols[(Math.random() * cols.length) | 0], s: 5 + Math.random() * 6 }));
    let k = 0;
    (function loop() { ctx.clearRect(0, 0, cv.width, cv.height); for (const p of P) { p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); } if (k++ < 360) requestAnimationFrame(loop); else cv.classList.add('hidden'); })();
  }
  $('#btnSound').onclick = () => { soundOn = !soundOn; store.set('ww2-sound', soundOn); $('#btnSound').textContent = soundOn ? '🔊' : '🔇'; };
  $('#btnSpeed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1; store.set('ww2-speed', speed); $('#btnSpeed').textContent = speed + '×'; document.documentElement.style.setProperty('--speed', speed); };
  $('#btnRules').onclick = showRules;
  $('#btnLang').onclick = () => { sfx('click'); setLang(I.lang === 'it' ? 'en' : 'it'); };
  $('#btnMenu').onclick = async () => {
    if (busy) return;
    const v = await choose(t('menu.title'), t('menu.text'), [{ label: t('menu.menu'), value: 'menu' }, { label: t('menu.new'), value: 'new' }]);
    if (v === 'menu') toMenu();
    if (v === 'new') { store.del('ww2-save'); newGame(lastSettings || { side: G.side, scenario: G.scenId, level: G.levelId, players: G.players.length }); }
  };
  $('#brand').onclick = () => $('#btnMenu').click();
  renderTitle();
  window.__ww2 = { get G() { return G; }, renderAll };
})();
