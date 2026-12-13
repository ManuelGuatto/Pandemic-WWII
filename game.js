// ============================================================
//  FORTRESS EUROPE 1943 — rules engine (pure logic, no DOM)
// ============================================================
(function (root) {
  const D = (typeof module !== 'undefined') ? require('./data.js') : root.DATA;
  const { FORCES, NATIONS, ROLES, EVENTS, EVENT_IDS } = D;
  const W = (k, p) => k + '|' + JSON.stringify(p);
  const ekey = (a, b) => [a, b].sort().join('|');

  class Game {
    constructor(opts = {}) {
      this.rs = (opts.seed ?? (Math.random() * 2 ** 31)) | 0;
      if (opts.restore) return;
      this.side = opts.side === 'axis' ? 'axis' : 'allies';
      this.scenId = D.SCEN[opts.scenario] ? opts.scenario : 'italy';
      this.levelId = (D.LEVELS.find(l => l.id === opts.level) || D.LEVELS[1]).id;
      this.nPlayers = Math.max(1, Math.min(4, opts.players || 2));
      this.uid = 1; this.fx = []; this.log = []; this.over = null;
      this.setup(opts.roles);
    }
    // ---------- accessors ----------
    get S() { return D.SCEN[this.scenId]; }
    get SD() { return this.S[this.side]; }
    get level() { return D.LEVELS.find(l => l.id === this.levelId); }
    get enemyIds() { return Object.keys(this.SD.enemies); }
    get cur() { return this.players[this.curIdx]; }
    get invasionRate() { return D.INVASION_TRACK[Math.min(this.invIdx, D.INVASION_TRACK.length - 1)]; }
    get recruitRate() { return this.invasionRate; }
    get objToWin() { return this.level.obj || D.OBJ_TO_WIN; }
    get moraleMax() { return this.level.moraleMax || D.MORALE_MAX; }
    rng() {
      let a = this.rs = (this.rs + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    toJSON() { const o = {}; for (const k of Object.keys(this)) if (k !== 'fx') o[k] = this[k]; return o; }
    static fromJSON(o) { const g = new Game({ restore: true }); Object.assign(g, o); g.fx = []; return g; }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    note(key, p = {}, kind = 'info') { this.log.push({ key, p, kind, turn: this.turnNo }); }
    emit(e) { this.fx.push(e); }
    takeFx() { const f = this.fx; this.fx = []; return f; }
    city(c) { return this.S.C[c]; }
    adj(c) { return this.S.ADJ[c]; }
    region(c) { return this.S.C[c].region; }
    enemyCubes(c) { return this.enemyIds.reduce((s, f) => s + this.cubes[c][f], 0); }
    forceOnBoard(f) { return this.S.CITY_IDS.reduce((s, c) => s + this.cubes[c][f], 0); }
    isMine(c) { return NATIONS[this.control[c]] === this.side; }
    hasHq(c) { return this.hqs.includes(c); }
    pawnsIn(c) { return this.players.filter(p => p.city === c); }
    roleNation(r) { const R = ROLES[r]; if (this.side === 'axis' && this.scenId === 'italy' && R.italyAxis) return R.italyAxis; return R.nation[this.side]; }
    hasRail(a, b) { return this.rails.includes(ekey(a, b)); }
    findCard(p, uid) { return p.hand.find(c => c.uid === uid); }
    cardRegion(card) { return card.kind === 'city' ? this.region(card.city) : null; }
    bfs(from, pass = () => true) {
      const dist = { [from]: 0 }, q = [from];
      while (q.length) { const c = q.shift(); for (const n of this.adj(c)) if (dist[n] === undefined && pass(n, c)) { dist[n] = dist[c] + 1; q.push(n); } }
      return dist;
    }

    // ---------- setup ----------
    setup(roleChoice) {
      const S = this.S, SD = this.SD, L = this.level;
      this.cubes = {}; this.divs = {}; this.control = {};
      for (const c of S.CITY_IDS) { this.cubes[c] = {}; for (const f of this.enemyIds) this.cubes[c][f] = 0; this.divs[c] = 0; this.control[c] = S.regionNation[S.C[c].region]; }
      this.supply = {}; this.enemyIds.forEach(f => this.supply[f] = D.CUBES_PER_FORCE);
      this.divSupply = D.DIVS_TOTAL;
      this.hqs = [];
      this.rails = this.side === 'axis' ? S.railKeys.slice() : [];
      this.railSupply = D.RAIL_BUILD;
      this.secured = [];
      this.invIdx = 0; this.morale = 0;
      this.flags = { slow: 0, secureDiscount: 0 };
      this.turnNo = 1;

      // enemy deck: one card per (force, city on its paths)
      const deck = [], seen = new Set();
      for (const f of this.enemyIds) for (const p of SD.enemies[f].paths) for (const c of p) {
        const k = f + ':' + c; if (seen.has(k)) continue; seen.add(k);
        deck.push({ uid: this.uid++, force: f, city: c });
      }
      const isGold = b => SD.gold.some(([f, c]) => f === b.force && c === b.city);
      const gold = this.shuffle(deck.filter(isGold));
      this.eDeck = this.shuffle(deck.filter(b => !isGold(b)));
      this.eDiscard = []; this.eRemoved = [];
      const gN = i => (L.gold || [3, 2, 1])[Math.floor(i / 3)];
      const used = gold.slice(0, 9);
      this.initial = [];
      used.forEach((b, i) => {
        const n = gN(i);
        this.cubes[b.city][b.force] += n; this.supply[b.force] -= n;
        this.control[b.city] = FORCES[b.force].nation;
        this.eDiscard.push(b); this.initial.push({ ...b, n });
      });
      this.eDeck.push(...gold.slice(9)); this.shuffle(this.eDeck);

      // roles
      const pool = D.ROLE_IDS[this.side];
      const roles = (roleChoice && roleChoice.length >= this.nPlayers && roleChoice.every(r => pool.includes(r))) ? roleChoice.slice(0, this.nPlayers) : this.shuffle([...pool]).slice(0, this.nPlayers);
      // player cards
      const cityCards = S.CITY_IDS.map(c => ({ uid: this.uid++, kind: 'city', city: c }));
      const evIds = this.shuffle([...EVENT_IDS]);
      const nEv = D.EVENTS_BY_PLAYERS[this.nPlayers];
      const deckEvents = evIds.slice(0, nEv).map(e => ({ uid: this.uid++, kind: 'event', event: e }));
      const cards = this.shuffle([...cityCards, ...deckEvents]);
      const handN = D.HAND_BY_PLAYERS[this.nPlayers];
      const myNation = this.side === 'allies' ? 'us' : (this.scenId === 'italy' ? 'it' : 'de');
      // HQs and starting control
      for (const h of SD.hqs) { this.hqs.push(h); if (!this.isMine(h)) this.control[h] = myNation; }
      for (const [c, n] of Object.entries(SD.garrison)) { this.divs[c] += n; this.divSupply -= n; }
      this.players = roles.map((r, i) => {
        const city = SD.starts[i % SD.starts.length];
        const p = { idx: i, role: r, city, hand: cards.splice(0, handN) };
        const n = Math.min(L.startDivs || 2, this.divSupply);
        this.divs[city] += n; this.divSupply -= n;
        this.control[city] = this.roleNation(r);
        return p;
      });
      if (this.side === 'axis') for (const c of S.CITY_IDS) if (this.enemyCubes(c) === 0 && !this.isMine(c)) this.control[c] = S.regionNation[S.C[c].region];
      // escalation cards into piles
      const nEsc = L.esc;
      const piles = Array.from({ length: nEsc }, () => []);
      cards.forEach((c, i) => piles[i % nEsc].push(c));
      piles.sort((a, b) => b.length - a.length);
      this.pDeck = [];
      piles.forEach(p => { p.push({ uid: this.uid++, kind: 'esc' }); this.shuffle(p); this.pDeck.push(...p); });
      this.pDiscard = [];
      this.escTotal = nEsc; this.escDrawn = 0;
      this.eventReserve = evIds.slice(nEv);
      this.curIdx = 0;
      this.startTurn();
      this.note('log.start', { n: this.nPlayers, side: this.side, scen: this.scenId, level: this.levelId }, 'title');
    }
    startTurn() {
      this.actions = 4; this.phase = 'actions';
      this.turnFlags = { freeRail: false, liaison: false };
      this.pendingDiscard = []; this.invadeQueue = 0; this.intelPeek = null;
    }

    // ---------- legality ----------
    needAction() {
      if (this.over) return 'why.over';
      if (this.phase !== 'actions') return 'why.notActions';
      if (this.pendingDiscard.length) return 'why.handLimit';
      if (this.actions <= 0) return 'why.noActions';
      return null;
    }
    moveTargets() {
      const p = this.cur, c = p.city;
      if (p.role !== 'armored') return this.adj(c).slice();
      const d = this.bfs(c, (n, from) => from === c || this.enemyCubes(from) === 0);
      return Object.keys(d).filter(x => d[x] > 0 && d[x] <= 2);
    }
    trainTargets() {
      const c = this.cur.city;
      if (this.enemyCubes(c) > 0) return [];
      const seen = new Set([c]), q = [c];
      while (q.length) {
        const x = q.shift();
        for (const n of this.adj(x)) if (!seen.has(n) && this.hasRail(x, n) && this.isMine(n) && this.enemyCubes(n) === 0) { seen.add(n); q.push(n); }
      }
      seen.delete(c);
      return [...seen].filter(x => !this.adj(c).includes(x) || true);
    }
    sailTargets() {
      const p = this.cur, here = this.city(p.city);
      if (!here.port) return [];
      return this.S.CITY_IDS.filter(id => id !== p.city && this.city(id).port && this.city(id).seas.some(s => here.seas.includes(s)))
        .filter(id => p.role === 'navy' || p.hand.some(k => k.kind === 'city' && this.region(k.city) === this.region(id)));
    }
    railTargets() {
      const c = this.cur.city;
      if (!this.isMine(c) || this.railSupply <= 0) return [];
      return this.S.EDGES.filter(e => !e.sea && (e.a === c || e.b === c) && !this.rails.includes(e.key)).map(e => e.a === c ? e.b : e.a);
    }
    canMove() { return this.needAction() || (this.moveTargets().length ? null : 'why.cannotMove'); }
    canTrain() { const e = this.needAction(); if (e) return e; if (!this.trainTargets().length) return 'why.noTrain'; return null; }
    canSail() {
      const e = this.needAction(); if (e) return e;
      if (!this.city(this.cur.city).port) return 'why.needPort';
      if (!this.sailTargets().length) return 'why.sailNeedCard';
      return null;
    }
    canRail() {
      if (this.over) return 'why.over';
      if (this.phase !== 'actions') return 'why.notActions';
      if (this.pendingDiscard.length) return 'why.handLimit';
      if (this.actions <= 0 && !(this.cur.role === 'engineer' && !this.turnFlags.freeRail)) return 'why.noActions';
      if (!this.isMine(this.cur.city)) return 'why.notYourCity';
      if (this.railSupply <= 0) return 'why.noRails';
      if (!this.railTargets().length) return 'why.allRailsBuilt';
      return null;
    }
    canHq() {
      const e = this.needAction(); if (e) return e;
      const p = this.cur, c = p.city;
      if (!this.isMine(c)) return 'why.notYourCity';
      if (this.hasHq(c)) return 'why.hasHq';
      if (!p.hand.some(k => k.kind === 'city' && k.city === c) && !(p.role === 'engineer' && this.divs[c] >= 2)) return W('why.needCityCard', { city: c, eng: p.role === 'engineer' });
      return null;
    }
    canReinforce() {
      const e = this.needAction(); if (e) return e;
      if (!this.hasHq(this.cur.city)) return 'why.needHq';
      if (this.divSupply <= 0) return 'why.noDivs';
      return null;
    }
    canBattle() {
      const e = this.needAction(); if (e) return e;
      const c = this.cur.city;
      if (this.enemyCubes(c) === 0) return 'why.noEnemy';
      if (this.divs[c] === 0) return 'why.needDivs';
      return null;
    }
    liaisonOptions() {
      const p = this.cur, out = [];
      const others = this.players.filter(o => o !== p && o.city === p.city);
      const ok = card => card.kind === 'city' && (p.role === 'logistics' ? true : card.city === p.city);
      for (const o of others) {
        p.hand.filter(ok).forEach(card => out.push({ dir: 'give', other: o.idx, card }));
        o.hand.filter(ok).forEach(card => out.push({ dir: 'take', other: o.idx, card }));
      }
      return out;
    }
    canLiaison() {
      const e = this.needAction(); if (e) return e;
      if (!this.players.some(o => o !== this.cur && o.city === this.cur.city)) return 'why.needCompany';
      if (!this.liaisonOptions().length) return W('why.noCityCard', { city: this.cur.city });
      return null;
    }
    secureCost() { return Math.max(1, D.SECURE_COST - this.flags.secureDiscount); }
    canBig() {
      const e = this.needAction(); if (e) return e;
      const p = this.cur, c = p.city, r = this.region(c);
      const have = p.hand.filter(k => k.kind === 'city' && this.region(k.city) === r).length;
      if (this.side === 'allies') {
        if (!this.S.objectives.includes(c)) return 'why.notObjective';
        if (this.secured.includes(c)) return 'why.alreadySecured';
        if (!this.isMine(c) || this.enemyCubes(c) > 0) return 'why.objectiveNotHeld';
        if (have < this.secureCost()) return W('why.needRegionCards', { n: this.secureCost(), r });
        return null;
      }
      if (!this.hasHq(c)) return 'why.needHq';
      const tgt = [c, ...this.adj(c)].some(x => this.enemyCubes(x) > 0);
      if (!tgt) return 'why.noEnemyNear';
      if (have < D.COUNTER_COST) return W('why.needRegionCards', { n: D.COUNTER_COST, r });
      return null;
    }
    roleHasAction(r = this.cur.role) { return ['airborne', 'navy', 'resistance', 'intel'].includes(r); }
    canRole() {
      const e = this.needAction(); if (e) return e;
      const p = this.cur, c = p.city;
      switch (p.role) {
        case 'airborne': return this.dropTargets().length ? null : 'why.noTarget';
        case 'navy':
          if (!this.city(c).port) return 'why.needPort';
          return this.bombardTargets().length ? null : 'why.noEnemyNear';
        case 'resistance':
          if (!p.hand.some(k => k.kind === 'city' && this.region(k.city) === this.region(c))) return 'why.needColourCard';
          return this.uprisingTargets().length ? null : 'why.noEnemyRegion';
        case 'intel': return this.eDeck.length ? null : 'why.noTarget';
        default: return 'why.noRole';
      }
    }
    dropTargets() { const d = this.bfs(this.cur.city); return Object.keys(d).filter(x => d[x] > 0 && d[x] <= 3); }
    bombardTargets() { const c = this.cur.city; return [c, ...this.adj(c)].filter(x => this.enemyCubes(x) > 0); }
    uprisingTargets() { const r = this.region(this.cur.city); return this.S.CITY_IDS.filter(x => this.region(x) === r && this.enemyCubes(x) > 0); }

    // ---------- helpers ----------
    spend(name) { if (this.actions > 0) this.actions--; this.emit({ type: 'action', name }); }
    discard(p, uid) { const i = p.hand.findIndex(c => c.uid === uid); if (i < 0) throw new Error('card'); const [c] = p.hand.splice(i, 1); this.pDiscard.push(c); return c; }
    capture(c, nation) {
      if (this.control[c] === nation) return;
      const was = this.control[c];
      this.control[c] = nation;
      this.emit({ type: 'capture', city: c, nation, was });
    }
    claim(c, p) { if (this.divs[c] > 0 && this.enemyCubes(c) === 0 && !this.isMine(c)) { this.capture(c, this.roleNation(p.role)); this.note('log.capture', { city: c, nation: this.roleNation(p.role) }, 'good'); } }
    moveDivs(from, to, n) { n = Math.min(n || 0, this.divs[from], 3); this.divs[from] -= n; this.divs[to] += n; return n; }

    // ---------- actions ----------
    move(to, n = 0) {
      const e = this.canMove(); if (e) return { ok: false, msg: e };
      if (!this.moveTargets().includes(to)) return { ok: false, msg: 'why.notAdjacent' };
      const p = this.cur, from = p.city;
      const m = this.moveDivs(from, to, n);
      p.city = to; this.spend('move');
      this.emit({ type: 'move', player: p.idx, from, to, n: m });
      this.note('log.move', { role: p.role, from, to, n: m });
      this.claim(to, p); this.checkEnd();
      return { ok: true };
    }
    train(to, n = 0) {
      const e = this.canTrain(); if (e) return { ok: false, msg: e };
      if (!this.trainTargets().includes(to)) return { ok: false, msg: 'why.noTrain' };
      const p = this.cur, from = p.city;
      const m = this.moveDivs(from, to, n);
      p.city = to; this.spend('train');
      this.emit({ type: 'move', player: p.idx, from, to, n: m, rail: true });
      this.note('log.train', { role: p.role, from, to, n: m });
      return { ok: true };
    }
    sail(to, cardUid, n = 0) {
      const e = this.canSail(); if (e) return { ok: false, msg: e };
      if (!this.sailTargets().includes(to)) return { ok: false, msg: 'why.cannotSail' };
      const p = this.cur, from = p.city;
      if (p.role !== 'navy') {
        const card = this.findCard(p, cardUid) || p.hand.find(k => k.kind === 'city' && this.region(k.city) === this.region(to));
        if (!card || card.kind !== 'city' || this.region(card.city) !== this.region(to)) return { ok: false, msg: 'why.sailNeedCard' };
        this.discard(p, card.uid);
      }
      const m = this.moveDivs(from, to, n);
      p.city = to; this.spend('sail');
      this.emit({ type: 'move', player: p.idx, from, to, n: m, sea: true });
      this.note('log.sail', { role: p.role, from, to, n: m });
      this.claim(to, p); this.checkEnd();
      return { ok: true };
    }
    buildRail(to) {
      const e = this.canRail(); if (e) return { ok: false, msg: e };
      if (!this.railTargets().includes(to)) return { ok: false, msg: 'why.noTarget' };
      const p = this.cur, c = p.city;
      this.rails.push(ekey(c, to)); this.railSupply--;
      if (p.role === 'engineer' && !this.turnFlags.freeRail) this.turnFlags.freeRail = true; else this.spend('rail');
      this.emit({ type: 'rail', a: c, b: to });
      this.note('log.rail', { a: c, b: to }, 'good');
      return { ok: true };
    }
    buildHq(useDivs = false, moveFrom = null) {
      const e = this.canHq(); if (e) return { ok: false, msg: e };
      const p = this.cur, c = p.city;
      const card = p.hand.find(k => k.kind === 'city' && k.city === c);
      if (useDivs || !card) { if (p.role !== 'engineer' || this.divs[c] < 2) return { ok: false, msg: 'why.generic' }; this.divs[c] -= 2; this.divSupply += 2; }
      else this.discard(p, card.uid);
      if (this.hqs.length >= D.HQ_TOTAL) { const f = (moveFrom && this.hqs.includes(moveFrom)) ? moveFrom : this.hqs[0]; this.hqs = this.hqs.filter(h => h !== f); }
      this.hqs.push(c); this.spend('hq');
      this.emit({ type: 'hq', city: c }); this.note('log.hq', { city: c }, 'good');
      return { ok: true };
    }
    reinforce() {
      const e = this.canReinforce(); if (e) return { ok: false, msg: e };
      const p = this.cur, c = p.city;
      const n = Math.min(this.recruitRate + (p.role === 'logistics' ? 1 : 0), this.divSupply);
      this.divs[c] += n; this.divSupply -= n; this.spend('reinforce');
      this.emit({ type: 'divs', city: c, n }); this.note('log.reinforce', { n, city: c }, 'good');
      return { ok: true, n };
    }
    battle(priority = null, forced = null) {
      const e = this.canBattle(); if (e) return { ok: false, msg: e };
      const p = this.cur, c = p.city;
      const n = Math.min(3, this.divs[c]);
      const FACES = ['L', 'B', 'B', 'BL', 'BBL', 'R'];
      const faces = forced || Array.from({ length: n }, () => FACES[Math.floor(this.rng() * 6)]);
      let kill = 0, lose = 0, add = 0;
      for (const f of faces) {
        if (f === 'L') lose++; else if (f === 'B') kill++; else if (f === 'BL') { kill++; lose++; } else if (f === 'BBL') { kill += 2; lose++; }
        else switch (p.role) {
          case 'armored': kill += 2; break;
          case 'engineer': if (this.hasHq(c)) kill += 2; else kill++; break;
          case 'airborne': kill++; add++; break;
          case 'navy': if (this.city(c).port) kill += 2; break;
          case 'logistics': add++; break;
          case 'resistance': kill++; lose++; break;
          case 'intel': kill++; break;
        }
      }
      const removed = {};
      let k = kill;
      while (k > 0 && this.enemyCubes(c) > 0) {
        let f = (priority && this.cubes[c][priority] > 0) ? priority : this.enemyIds.filter(x => this.cubes[c][x] > 0).sort((a, b) => this.cubes[c][b] - this.cubes[c][a])[0];
        this.cubes[c][f]--; this.supply[f]++; removed[f] = (removed[f] || 0) + 1; k--;
      }
      const lost = Math.min(lose, this.divs[c]); this.divs[c] -= lost; this.divSupply += lost;
      const added = Math.min(add, this.divSupply); this.divs[c] += added; this.divSupply -= added;
      this.spend('battle');
      const killed = Object.values(removed).reduce((a, b) => a + b, 0);
      this.emit({ type: 'battle', city: c, faces, killed, lost, added, removed });
      this.note('log.battle', { city: c, k: killed, l: lost, a: added }, killed ? 'good' : 'bad');
      this.claim(c, p); this.checkEnd();
      return { ok: true, faces, killed, lost, added, removed };
    }
    liaison(other, cardUid, dir) {
      const e = this.canLiaison(); if (e) return { ok: false, msg: e };
      const opt = this.liaisonOptions().find(o => o.other === other && o.card.uid === cardUid && o.dir === dir);
      if (!opt) return { ok: false, msg: 'why.generic' };
      const p = this.cur, o = this.players[other];
      const [giver, taker] = dir === 'give' ? [p, o] : [o, p];
      giver.hand.splice(giver.hand.findIndex(c => c.uid === cardUid), 1); taker.hand.push(opt.card);
      this.spend('liaison');
      this.note('log.liaison', { from: giver.role, to: taker.role, city: opt.card.city });
      this.checkHandLimit(taker);
      return { ok: true };
    }
    big(cardUids = null) {
      const e = this.canBig(); if (e) return { ok: false, msg: e };
      const p = this.cur, c = p.city, r = this.region(c);
      const cost = this.side === 'allies' ? this.secureCost() : D.COUNTER_COST;
      let cards = (cardUids || []).map(u => this.findCard(p, u)).filter(k => k && k.kind === 'city' && this.region(k.city) === r);
      if (cards.length < cost) cards = p.hand.filter(k => k.kind === 'city' && this.region(k.city) === r);
      cards.slice(0, cost).forEach(k => this.discard(p, k.uid));
      this.spend('big');
      if (this.side === 'allies') {
        this.secured.push(c); this.flags.secureDiscount = 0;
        this.emit({ type: 'secure', city: c }); this.note('log.secure', { city: c }, 'great');
      } else {
        const removed = {};
        for (const x of [c, ...this.adj(c)]) for (const f of this.enemyIds) {
          const n = this.cubes[x][f]; if (!n) continue; this.cubes[x][f] = 0; this.supply[f] += n; removed[x] = (removed[x] || 0) + n;
          this.emit({ type: 'kill', city: x, n });
        }
        // retaken cities with our divisions or the HQ city itself
        for (const x of [c, ...this.adj(c)]) if (!this.isMine(x) && (this.divs[x] > 0 || x === c)) this.capture(x, this.roleNation(p.role));
        this.emit({ type: 'counter', city: c }); this.note('log.counter', { city: c, n: Object.values(removed).reduce((a, b) => a + b, 0) }, 'great');
      }
      this.checkEnd();
      return { ok: true };
    }
    roleAction(params = {}) {
      const e = this.canRole(); if (e) return { ok: false, msg: e };
      const p = this.cur, c = p.city;
      switch (p.role) {
        case 'airborne': {
          const to = params.city; if (!this.dropTargets().includes(to)) return { ok: false, msg: 'why.noTarget' };
          const m = this.moveDivs(c, to, Math.min(1, params.n ?? 1)); p.city = to; this.spend('role');
          this.emit({ type: 'move', player: p.idx, from: c, to, n: m, air: true });
          this.note('log.drop', { city: to }); this.claim(to, p); this.checkEnd(); return { ok: true };
        }
        case 'navy': {
          const to = params.city; if (!this.bombardTargets().includes(to)) return { ok: false, msg: 'why.noTarget' };
          const n = this.removeEnemy(to, 2, params.force); this.spend('role');
          this.note('log.bombard', { city: to, n }, 'good'); this.checkEnd(); return { ok: true };
        }
        case 'resistance': {
          const to = params.city; if (!this.uprisingTargets().includes(to)) return { ok: false, msg: 'why.noTarget' };
          const card = (params.cardUid && this.findCard(p, params.cardUid)) || p.hand.find(k => k.kind === 'city' && this.region(k.city) === this.region(c));
          this.discard(p, card.uid);
          const n = this.removeEnemy(to, 2, params.force); this.spend('role');
          this.note('log.uprising', { city: to, n }, 'good'); this.checkEnd(); return { ok: true };
        }
        case 'intel': {
          this.intelPeek = this.eDeck.slice(0, 3).map(b => b.uid); this.spend('role');
          this.note('log.intel'); return { ok: true, peek: this.eDeck.slice(0, 3) };
        }
      }
      return { ok: false, msg: 'why.noRole' };
    }
    intelBury(uid) {
      if (!this.intelPeek || !this.intelPeek.includes(uid)) return { ok: false };
      const i = this.eDeck.findIndex(b => b.uid === uid);
      if (i >= 0) { const [b] = this.eDeck.splice(i, 1); this.eDeck.push(b); }
      this.intelPeek = null; return { ok: true };
    }
    removeEnemy(c, n, force = null) {
      let k = n, done = 0;
      while (k > 0 && this.enemyCubes(c) > 0) {
        const f = (force && this.cubes[c][force] > 0) ? force : this.enemyIds.filter(x => this.cubes[c][x] > 0).sort((a, b) => this.cubes[c][b] - this.cubes[c][a])[0];
        this.cubes[c][f]--; this.supply[f]++; k--; done++;
      }
      if (done) this.emit({ type: 'kill', city: c, n: done });
      return done;
    }

    // ---------- events ----------
    eventTargets(ev) {
      const all = this.S.CITY_IDS;
      switch (EVENTS[ev].target) {
        case 'cityWithEnemy': return all.filter(c => this.enemyCubes(c) > 0);
        case 'ownCity': return all.filter(c => this.isMine(c));
        case 'ownCityNoHq': return all.filter(c => this.isMine(c) && !this.hasHq(c));
        case 'within3': { const d = this.bfs(this.cur.city); return all.filter(c => d[c] > 0 && d[c] <= 3); }
        default: return [];
      }
    }
    canPlayEvent() { if (this.over) return 'why.over'; if (this.phase === 'invading' || this.phase === 'draw') return 'why.waitInvasion'; return null; }
    playEvent(ownerIdx, cardUid, params = {}) {
      const e = this.canPlayEvent(); if (e) return { ok: false, msg: e };
      const owner = this.players[ownerIdx], card = this.findCard(owner, cardUid);
      if (!card || card.kind !== 'event') return { ok: false, msg: 'why.generic' };
      const ev = card.event, tg = this.eventTargets(ev);
      const need = ['cityWithEnemy', 'ownCity', 'ownCityNoHq', 'within3'].includes(EVENTS[ev].target);
      if (need && !tg.includes(params.city)) return { ok: false, msg: 'why.noTarget' };
      const c = params.city, p = this.cur;
      switch (ev) {
        case 'strike': this.removeEnemy(c, 2, params.force); break;
        case 'slow': this.flags.slow++; break;
        case 'supply': { const n = Math.min(2, this.divSupply); this.divs[c] += n; this.divSupply -= n; this.emit({ type: 'divs', city: c, n }); break; }
        case 'hq': { if (this.hqs.length >= D.HQ_TOTAL) { const f = params.moveFrom && this.hqs.includes(params.moveFrom) ? params.moveFrom : this.hqs[0]; this.hqs = this.hqs.filter(h => h !== f); } this.hqs.push(c); this.emit({ type: 'hq', city: c }); break; }
        case 'intel': { const u = (params.cards || []).slice(0, 2); if (!u.length) return { ok: false, msg: 'why.noTarget' }; for (const x of u) { const i = this.eDiscard.findIndex(b => b.uid === x); if (i >= 0) this.eRemoved.push(...this.eDiscard.splice(i, 1)); } break; }
        case 'region': {
          const r = this.region(c);
          const list = [c, ...this.S.CITY_IDS.filter(x => x !== c && this.region(x) === r && this.enemyCubes(x) > 0).sort((a, b) => this.enemyCubes(b) - this.enemyCubes(a))].slice(0, 3);
          for (const x of list) this.removeEnemy(x, 1);
          break;
        }
        case 'rails': {
          let n = 0;
          for (const ed of this.S.EDGES) if (n < 3 && !ed.sea && (ed.a === c || ed.b === c) && !this.rails.includes(ed.key) && this.railSupply > 0) { this.rails.push(ed.key); this.railSupply--; n++; this.emit({ type: 'rail', a: ed.a, b: ed.b }); }
          break;
        }
        case 'march': { const from = p.city; const m = this.moveDivs(from, c, params.n ?? 3); p.city = c; this.emit({ type: 'move', player: p.idx, from, to: c, n: m }); this.claim(c, p); break; }
        case 'morale': this.morale = Math.max(0, this.morale - 1); break;
      }
      this.discard(owner, cardUid);
      this.emit({ type: 'event', event: ev });
      this.note('log.event', { e: ev, side: this.side }, 'good');
      this.checkEnd();
      return { ok: true };
    }

    // ---------- turn flow ----------
    endActions() { if (this.over || this.phase !== 'actions' || this.pendingDiscard.length) return { ok: false }; this.phase = 'draw'; return { ok: true }; }
    drawOne() {
      if (this.phase !== 'draw') return null;
      if (this.pDeck.length === 0) { this.timeUp(); return null; }
      const card = this.pDeck.shift();
      if (card.kind === 'esc') { this.escDrawn++; return { card, esc: this.escalate() }; }
      this.cur.hand.push(card); return { card };
    }
    finishDraw() {
      this.checkHandLimit(this.cur);
      this.phase = 'preinvade';
      this.invadeQueue = Math.max(0, this.invasionRate - this.flags.slow); this.flags.slow = 0;
    }
    escalate() {
      this.invIdx = Math.min(this.invIdx + 1, D.INVASION_TRACK.length - 1);
      const b = this.eDeck.pop();
      const ctx = { broken: new Set() };
      this.emit({ type: 'esc', card: b });
      this.note('log.esc', { f: b.force, city: b.city, side: this.side }, 'bad');
      if (!this.secured.includes(b.city)) for (let i = 0; i < 3 && !this.over; i++) this.addEnemy(b.force, b.city, ctx);
      this.eDiscard.push(b); this.shuffle(this.eDiscard);
      this.eDeck.unshift(...this.eDiscard); this.eDiscard = [];
      this.checkEnd();
      return { card: b };
    }
    startInvasion() { if (this.phase !== 'preinvade' || this.pendingDiscard.length) return false; this.phase = 'invading'; return true; }
    canInvade(f, c) {
      if (this.secured.includes(c)) return false;
      if (this.cubes[c][f] > 0) return true;
      return this.SD.enemies[f].paths.some(p => { const i = p.indexOf(c); return i === 0 || (i > 0 && this.cubes[p[i - 1]][f] > 0); });
    }
    invasionTarget(f, c) {
      if (this.canInvade(f, c)) return c;
      let best = null, bd = 1e9;
      for (const p of this.SD.enemies[f].paths) {
        const i = p.indexOf(c); if (i < 0) continue;
        for (let j = i - 1; j >= 0; j--) if (this.canInvade(f, p[j])) { if (i - j < bd) { bd = i - j; best = p[j]; } break; }
      }
      return best;
    }
    invadeOne() {
      if (this.phase !== 'invading' || this.over || this.invadeQueue <= 0) return null;
      this.invadeQueue--;
      if (!this.eDeck.length) { this.shuffle(this.eDiscard); this.eDeck = this.eDiscard; this.eDiscard = []; }
      const card = this.eDeck.shift();
      const target = this.invasionTarget(card.force, card.city);
      this.emit({ type: 'invade', card, target });
      if (target) {
        this.addEnemy(card.force, target, { broken: new Set() });
        this.note(target === card.city ? 'log.invade' : 'log.invadeFallback', { f: card.force, city: card.city, target }, 'bad');
      } else this.note('log.invadeNone', { f: card.force, city: card.city });
      this.eDiscard.push(card);
      this.checkEnd();
      return { card, target };
    }
    endTurn() {
      if (this.over) return;
      this.checkEnd(true); if (this.over) return;
      this.curIdx = (this.curIdx + 1) % this.players.length;
      this.turnNo++; this.startTurn();
    }

    // ---------- core ----------
    addEnemy(f, c, ctx) {
      if (this.over || this.secured.includes(c)) return;
      const nation = FORCES[f].nation;
      if (this.divs[c] > 0) {
        const supported = this.pawnsIn(c).length > 0 || this.hasHq(c);
        if (supported) { this.divs[c]--; this.divSupply++; this.emit({ type: 'defend', city: c, f }); this.note('log.held', { city: c, f }); }
        else { const n = this.divs[c]; this.divSupply += n; this.divs[c] = 0; this.emit({ type: 'ambush', city: c, f, n }); this.note('log.ambush', { city: c, n }, 'bad'); }
        return;
      }
      if (this.cubes[c][f] >= 3) { this.breakthrough(f, c, ctx); return; }
      if (this.supply[f] <= 0) { this.emit({ type: 'noReserve', f }); return; }
      this.cubes[c][f]++; this.supply[f]--;
      this.emit({ type: 'cube', city: c, f });
      if (this.isMine(c)) {
        this.capture(c, nation);
        if (this.hasHq(c)) { this.hqs = this.hqs.filter(h => h !== c); this.emit({ type: 'hqLost', city: c }); }
        this.note('log.lost', { city: c, f }, 'bad');
        if (this.side === 'axis' && c === this.S.capital) this.lose('end.capital', { city: c });
      } else if (this.control[c] !== nation && NATIONS[this.control[c]] === NATIONS[nation]) {
        // same camp, keep
      } else if (NATIONS[this.control[c]] !== NATIONS[nation]) this.capture(c, nation);
    }
    breakthrough(f, c, ctx) {
      if (ctx.broken.has(c)) return;
      ctx.broken.add(c);
      this.emit({ type: 'break', city: c, f });
      this.note('log.break', { city: c, f }, 'bad');
      if (this.side === 'axis' && c === this.S.capital) { this.capture(c, FORCES[f].nation); this.lose('end.capital', { city: c }); return; }
      const threat = this.isMine(c) || this.adj(c).some(n => this.isMine(n));
      if (threat) this.worsenMorale({ cause: 'break', city: c });
      if (this.over) return;
      const before = this.rails.length;
      this.rails = this.rails.filter(k => !k.split('|').includes(c));
      if (this.rails.length < before) this.emit({ type: 'railCut', city: c });
      if (this.hasHq(c)) { this.hqs = this.hqs.filter(h => h !== c); this.emit({ type: 'hqLost', city: c }); }
      for (const n of this.adj(c)) { if (this.over) return; this.addEnemy(f, n, ctx); }
    }
    worsenMorale(cause) {
      this.morale++;
      this.emit({ type: 'morale', value: this.morale });
      if (this.morale >= this.moraleMax) this.lose('end.morale', cause);
    }
    checkHandLimit(p) { if (p.hand.length > D.HAND_LIMIT && !this.pendingDiscard.includes(p.idx)) this.pendingDiscard.push(p.idx); }
    resolveDiscard(pidx, uid) { const p = this.players[pidx]; this.discard(p, uid); if (p.hand.length <= D.HAND_LIMIT) this.pendingDiscard = this.pendingDiscard.filter(i => i !== pidx); }
    timeUp() {
      if (this.side === 'axis') this.win('end.axisHold'); else this.lose('end.time');
    }
    checkEnd(turnEnd = false) {
      if (this.over) return;
      if (this.side === 'allies') {
        if (this.secured.includes(this.S.capital) && this.secured.length >= this.objToWin) { this.win('end.alliesWin'); return; }
        if (!this.S.CITY_IDS.some(c => this.isMine(c))) { this.lose('end.beachheads'); return; }
      } else {
        if (this.turnNo > 1 && this.enemyIds.every(f => this.forceOnBoard(f) === 0)) { this.win('end.intoSea'); return; }
        if (!this.isMine(this.S.capital)) { this.lose('end.capital', { city: this.S.capital }); return; }
      }
    }
    win(key, p = {}) { if (this.over) return; this.over = { win: true, key, p }; this.emit({ type: 'win' }); this.note(key, p, 'great'); }
    lose(key, p = {}) { if (this.over) return; this.over = { win: false, key, p }; this.emit({ type: 'lose' }); this.note(key, p, 'bad'); }
    controlCount() { return this.S.CITY_IDS.filter(c => this.isMine(c)).length; }
  }
  const API = { Game };
  if (typeof module !== 'undefined') module.exports = API; else root.WW2 = API;
})(typeof window !== 'undefined' ? window : globalThis);
