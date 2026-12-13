// ============================================================
//  FORTRESS EUROPE — scenario data (maps, forces, roles, events)
// ============================================================
(function (root) {
  // ---- forces (enemy unit types) ----
  const FORCES = {
    wehr: { id: 'wehr', nation: 'de', color: '#8a9096', dark: '#4a4f54', text: '#c9ced3' },
    panz: { id: 'panz', nation: 'de', color: '#2b2b30', dark: '#0e0e10', text: '#b9b9c6' },
    fall: { id: 'fall', nation: 'de', color: '#5f80a8', dark: '#2c4463', text: '#9fbde2' },
    ital: { id: 'ital', nation: 'it', color: '#4f8a3c', dark: '#24461a', text: '#8fcf78' },
    us: { id: 'us', nation: 'us', color: '#7e8f2e', dark: '#3d4713', text: '#c3d46a' },
    uk: { id: 'uk', nation: 'uk', color: '#c9a35d', dark: '#6e5528', text: '#e6c68a' },
    ca: { id: 'ca', nation: 'ca', color: '#c0392b', dark: '#6b1a12', text: '#ff8f80' },
  };
  const NATIONS = { de: 'axis', it: 'axis', us: 'allies', uk: 'allies', ca: 'allies', fr: 'allies' };
  const REGION_COLORS = { r1: '#e2b13c', r2: '#e07a3a', r3: '#9a6bc4', r4: '#2fa39a' };

  // ---- roles ----
  // nation per side; italy-axis override for navy/logistics
  const ROLES = {
    armored: { id: 'armored', color: '#6d4c2f', icon: '▲', nation: { allies: 'us', axis: 'de' } },
    engineer: { id: 'engineer', color: '#b5651d', icon: '⚒', nation: { allies: 'uk', axis: 'de' } },
    airborne: { id: 'airborne', color: '#3a7bd5', icon: '☂', nation: { allies: 'us', axis: 'de' } },
    navy: { id: 'navy', color: '#1d3f7a', icon: '⚓', nation: { allies: 'uk', axis: 'de' }, italyAxis: 'it' },
    logistics: { id: 'logistics', color: '#4b8b3b', icon: '⛟', nation: { allies: 'ca', axis: 'de' }, italyAxis: 'it' },
    resistance: { id: 'resistance', color: '#b03030', icon: '✠', nation: { allies: 'fr' }, side: 'allies' },
    intel: { id: 'intel', color: '#555c66', icon: '◉', nation: { axis: 'de' }, side: 'axis' },
  };
  const ROLE_IDS = { allies: ['armored', 'engineer', 'airborne', 'navy', 'logistics', 'resistance'], axis: ['armored', 'engineer', 'airborne', 'navy', 'logistics', 'intel'] };

  const EVENTS = {
    strike: { id: 'strike', target: 'cityWithEnemy' },
    slow: { id: 'slow', target: 'none' },
    supply: { id: 'supply', target: 'ownCity' },
    hq: { id: 'hq', target: 'ownCityNoHq' },
    intel: { id: 'intel', target: 'enemyDiscard' },
    region: { id: 'region', target: 'cityWithEnemy' },
    rails: { id: 'rails', target: 'ownCity' },
    march: { id: 'march', target: 'within3' },
    morale: { id: 'morale', target: 'none' },
  };
  const EVENT_IDS = Object.keys(EVENTS);

  const LEVELS = [
    { id: 'recluta', esc: 4, moraleMax: 9, gold: [2, 1, 1], startDivs: 3, obj: 2 },
    { id: 'veterano', esc: 5 },
    { id: 'eroico', esc: 6 },
    { id: 'leggenda', esc: 7, obj: 4 },
  ];

  // ---- scenarios ----
  const SCEN = {
    italy: {
      id: 'italy', lon0: 5, lat1: 47.3, ky: 75, kx: 55.998, W: 900, H: 840,
      labelUp: ['messina', 'palermo', 'trapani', 'trento', 'venezia', 'roma'],
      capital: 'roma', objectives: ['messina', 'napoli', 'roma', 'firenze'],
      regionNation: { r1: 'it', r2: 'it', r3: 'de', r4: 'de' },
      cities: [
        ['palermo', 'Palermo', 13.36, 38.12, 'r1', ['tyr']], ['trapani', 'Trapani', 12.51, 38.02, 'r1', ['tyr', 'ion']],
        ['agrigento', 'Agrigento', 13.58, 37.31, 'r1', ['ion']], ['gela', 'Gela', 14.25, 37.07, 'r1', ['ion']],
        ['siracusa', 'Siracusa', 15.29, 37.07, 'r1', ['ion']], ['catania', 'Catania', 15.09, 37.5, 'r1', ['ion']],
        ['messina', 'Messina', 15.5, 38.19, 'r1', ['tyr', 'ion']], ['enna', 'Enna', 14.28, 37.57, 'r1', []],
        ['reggio', 'Reggio Calabria', 16.05, 38.3, 'r2', ['tyr', 'ion']], ['cosenza', 'Cosenza', 16.25, 39.3, 'r2', []],
        ['taranto', 'Taranto', 17.24, 40.47, 'r2', ['ion']], ['bari', 'Bari', 16.87, 41.12, 'r2', ['adr']],
        ['foggia', 'Foggia', 15.55, 41.46, 'r2', []], ['potenza', 'Potenza', 15.8, 40.64, 'r2', []],
        ['salerno', 'Salerno', 14.77, 40.68, 'r2', ['tyr']], ['napoli', 'Napoli', 14.25, 40.85, 'r2', ['tyr']],
        ['cassino', 'Cassino', 13.83, 41.49, 'r3', []], ['anzio', 'Anzio', 12.62, 41.45, 'r3', ['tyr']],
        ['roma', 'Roma', 12.5, 41.9, 'r3', []], ['civitavecchia', 'Civitavecchia', 11.8, 42.09, 'r3', ['tyr']],
        ['pescara', 'Pescara', 14.21, 42.46, 'r3', ['adr']], ['termoli', 'Termoli', 14.99, 42.0, 'r3', ['adr']],
        ['perugia', 'Perugia', 12.39, 43.11, 'r3', []], ['ancona', 'Ancona', 13.52, 43.62, 'r3', ['adr']],
        ['firenze', 'Firenze', 11.26, 43.77, 'r4', []], ['livorno', 'Livorno', 10.31, 43.55, 'r4', ['tyr']],
        ['bologna', 'Bologna', 11.34, 44.49, 'r4', []], ['genova', 'Genova', 8.93, 44.41, 'r4', ['tyr']],
        ['milano', 'Milano', 9.19, 45.46, 'r4', []], ['torino', 'Torino', 7.69, 45.07, 'r4', []],
        ['verona', 'Verona', 10.99, 45.44, 'r4', []], ['venezia', 'Venezia', 12.33, 45.44, 'r4', ['adr']],
        ['trento', 'Trento', 11.12, 46.07, 'r4', []],
      ],
      roads: ['trapani-palermo', 'trapani-agrigento', 'palermo-enna', 'palermo-messina', 'agrigento-gela', 'agrigento-enna', 'gela-enna',
        'gela-siracusa', 'siracusa-catania', 'catania-enna', 'catania-messina', 'reggio-cosenza', 'cosenza-taranto', 'cosenza-potenza',
        'taranto-bari', 'taranto-potenza', 'bari-foggia', 'potenza-foggia', 'potenza-salerno', 'salerno-napoli', 'napoli-cassino',
        'napoli-foggia', 'cassino-roma', 'cassino-pescara', 'anzio-roma', 'anzio-cassino', 'roma-civitavecchia', 'roma-perugia',
        'roma-pescara', 'pescara-termoli', 'termoli-foggia', 'pescara-ancona', 'perugia-ancona', 'perugia-firenze', 'civitavecchia-livorno',
        'firenze-livorno', 'firenze-bologna', 'ancona-bologna', 'livorno-genova', 'bologna-verona', 'bologna-milano', 'genova-milano',
        'genova-torino', 'milano-torino', 'milano-verona', 'verona-venezia', 'verona-trento', 'venezia-bologna'],
      lanes: ['messina-reggio', 'palermo-napoli'],
      rails: ['trento-verona', 'verona-bologna', 'milano-verona', 'milano-torino', 'bologna-milano', 'firenze-bologna', 'perugia-firenze',
        'roma-perugia', 'cassino-roma', 'napoli-cassino', 'salerno-napoli', 'ancona-bologna', 'pescara-ancona', 'pescara-termoli',
        'termoli-foggia', 'bari-foggia', 'taranto-bari', 'genova-milano', 'livorno-genova', 'civitavecchia-livorno', 'roma-civitavecchia',
        'verona-venezia', 'potenza-salerno', 'palermo-messina', 'catania-messina', 'siracusa-catania'],
      labels: [['MAR TIRRENO', 170, 470], ['MARE ADRIATICO', 600, 260], ['MAR IONIO', 760, 700], ['CANALE DI SICILIA', 380, 805], ['SARDEGNA', 228, 545, 1], ['CORSICA', 228, 380, 1]],
      allies: { // player = Allies, enemies = Axis
        enemies: {
          wehr: { supply: [11.6, 47.05], label: 'Brennero', paths: [
            ['trento', 'verona', 'bologna', 'firenze', 'perugia', 'roma', 'cassino', 'napoli', 'salerno', 'potenza', 'cosenza', 'reggio', 'messina', 'catania', 'siracusa'],
            ['trento', 'verona', 'bologna', 'firenze', 'perugia', 'roma', 'anzio']] },
          panz: { supply: [6.1, 45.9], label: 'Francia', paths: [
            ['torino', 'milano', 'bologna', 'ancona', 'pescara', 'termoli', 'foggia', 'bari', 'taranto'],
            ['torino', 'milano', 'bologna', 'ancona', 'pescara', 'termoli', 'foggia', 'napoli', 'salerno'],
            ['torino', 'genova', 'livorno', 'civitavecchia', 'roma']] },
          ital: { supply: [10.7, 38.4], label: 'Sardegna', paths: [
            ['trapani', 'palermo', 'enna', 'gela'], ['trapani', 'agrigento', 'gela'], ['trapani', 'palermo', 'messina', 'catania']] },
        },
        gold: [['ital', 'palermo'], ['ital', 'agrigento'], ['ital', 'enna'], ['wehr', 'catania'], ['wehr', 'messina'], ['wehr', 'napoli'], ['panz', 'foggia'], ['wehr', 'roma'], ['panz', 'bologna'], ['ital', 'trapani']],
        starts: ['gela', 'siracusa', 'gela', 'siracusa'], hqs: ['gela', 'siracusa'], garrison: {},
      },
      axis: { // player = Axis, enemies = Allies
        enemies: {
          us: { supply: [11.7, 39.3], label: 'Flotta USA', paths: [
            ['gela', 'enna', 'palermo', 'trapani'],
            ['salerno', 'napoli', 'cassino', 'roma', 'perugia', 'firenze', 'bologna', 'verona', 'trento'],
            ['anzio', 'roma', 'civitavecchia', 'livorno', 'genova', 'torino']] },
          uk: { supply: [14.6, 36.35], label: 'Malta', paths: [
            ['siracusa', 'catania', 'messina', 'reggio', 'cosenza', 'potenza', 'foggia', 'termoli', 'pescara', 'ancona', 'bologna', 'milano'],
            ['taranto', 'bari', 'foggia']] },
          ca: { supply: [17.6, 37.9], label: '8ª Armata', paths: [
            ['gela', 'enna', 'catania', 'messina'],
            ['reggio', 'cosenza', 'taranto', 'bari', 'foggia', 'termoli', 'pescara', 'ancona', 'bologna', 'venezia']] },
        },
        gold: [['us', 'gela'], ['uk', 'siracusa'], ['ca', 'gela'], ['us', 'enna'], ['uk', 'catania'], ['ca', 'reggio'], ['us', 'salerno'], ['uk', 'taranto'], ['ca', 'cosenza'], ['us', 'palermo']],
        starts: ['messina', 'napoli', 'roma', 'foggia'], hqs: ['roma', 'napoli', 'messina'], garrison: { roma: 2 },
      },
    },
    france: {
      id: 'france', lon0: -5.6, lat1: 52.4, ky: 110, kx: 71.916, W: 975, H: 710,
      labelUp: ['cherbourg', 'utah', 'omaha', 'juno', 'sword', 'lehavre', 'dieppe', 'boulogne', 'calais', 'anvers', 'saintmalo'],
      capital: 'paris', objectives: ['cherbourg', 'rennes', 'paris', 'anvers'],
      regionNation: { r1: 'de', r2: 'de', r3: 'de', r4: 'de' },
      cities: [
        ['cherbourg', 'Cherbourg', -1.7, 49.68, 'r1', ['chan']], ['utah', 'Utah', -1.2, 49.45, 'r1', ['chan']],
        ['omaha', 'Omaha', -0.75, 49.42, 'r1', ['chan']], ['juno', 'Juno', -0.25, 49.42, 'r1', ['chan']],
        ['sword', 'Sword', 0.25, 49.38, 'r1', ['chan']], ['saintlo', 'Saint-Lô', -1.05, 49.05, 'r1', []],
        ['caen', 'Caen', -0.35, 49.1, 'r1', []], ['falaise', 'Falaise', -0.05, 48.78, 'r1', []],
        ['brest', 'Brest', -4.49, 48.39, 'r2', ['chan', 'atl']], ['saintmalo', 'Saint-Malo', -2.0, 48.65, 'r2', ['chan']],
        ['avranches', 'Avranches', -1.36, 48.68, 'r2', []], ['rennes', 'Rennes', -1.68, 48.11, 'r2', []],
        ['saintnazaire', 'Saint-Nazaire', -2.21, 47.27, 'r2', ['atl']], ['nantes', 'Nantes', -1.55, 47.22, 'r2', []],
        ['lemans', 'Le Mans', 0.2, 48.0, 'r2', []], ['tours', 'Tours', 0.69, 47.39, 'r2', []],
        ['lehavre', 'Le Havre', 0.45, 49.66, 'r3', ['chan']], ['rouen', 'Rouen', 1.1, 49.44, 'r3', []],
        ['evreux', 'Évreux', 1.15, 49.02, 'r3', []], ['chartres', 'Chartres', 1.49, 48.45, 'r3', []],
        ['paris', 'Paris', 2.35, 48.86, 'r3', []], ['orleans', 'Orléans', 1.9, 47.9, 'r3', []],
        ['reims', 'Reims', 4.03, 49.26, 'r3', []], ['troyes', 'Troyes', 4.07, 48.3, 'r3', []],
        ['dieppe', 'Dieppe', 1.08, 49.92, 'r4', ['chan']], ['amiens', 'Amiens', 2.3, 49.9, 'r4', []],
        ['boulogne', 'Boulogne', 1.61, 50.73, 'r4', ['chan']], ['calais', 'Calais', 1.86, 50.95, 'r4', ['chan', 'nord']],
        ['lille', 'Lille', 3.06, 50.63, 'r4', []], ['bruxelles', 'Bruxelles', 4.35, 50.85, 'r4', []],
        ['anvers', 'Anvers', 4.4, 51.22, 'r4', ['nord']], ['liege', 'Liège', 5.57, 50.63, 'r4', []],
      ],
      roads: ['cherbourg-utah', 'utah-omaha', 'utah-saintlo', 'omaha-saintlo', 'omaha-juno', 'juno-caen', 'juno-sword', 'sword-caen',
        'caen-saintlo', 'caen-falaise', 'saintlo-avranches', 'falaise-avranches', 'caen-evreux', 'falaise-lemans', 'avranches-saintmalo',
        'avranches-rennes', 'saintmalo-rennes', 'saintmalo-brest', 'brest-rennes', 'brest-saintnazaire', 'rennes-nantes', 'rennes-lemans',
        'saintnazaire-nantes', 'nantes-tours', 'lemans-tours', 'lemans-chartres', 'tours-orleans', 'lehavre-rouen', 'rouen-evreux',
        'rouen-dieppe', 'rouen-amiens', 'evreux-paris', 'evreux-chartres', 'chartres-paris', 'chartres-orleans', 'orleans-paris',
        'paris-reims', 'paris-troyes', 'paris-amiens', 'reims-troyes', 'reims-liege', 'reims-lille', 'troyes-orleans', 'amiens-boulogne',
        'boulogne-calais', 'calais-lille', 'amiens-lille', 'lille-bruxelles', 'bruxelles-anvers', 'bruxelles-liege', 'dieppe-boulogne'],
      lanes: ['lehavre-sword'],
      rails: ['evreux-paris', 'caen-evreux', 'caen-saintlo', 'lehavre-rouen', 'rouen-amiens', 'amiens-lille', 'lille-bruxelles', 'bruxelles-liege',
        'bruxelles-anvers', 'paris-reims', 'orleans-paris', 'tours-orleans', 'nantes-tours', 'chartres-paris', 'lemans-chartres',
        'rennes-lemans', 'brest-rennes', 'saintmalo-rennes', 'paris-amiens', 'rouen-evreux'],
      labels: [['LA MANCHE', 170, 150], ['OCÉAN ATLANTIQUE', 90, 560], ['MER DU NORD', 520, 40], ['ENGLAND', 260, 40, 1]],
      allies: {
        enemies: {
          wehr: { supply: [6.9, 51.15], label: 'Reich', paths: [
            ['liege', 'bruxelles', 'lille', 'amiens', 'rouen', 'lehavre', 'sword'],
            ['liege', 'bruxelles', 'lille', 'amiens', 'rouen', 'evreux', 'caen', 'juno']] },
          panz: { supply: [6.0, 48.75], label: 'Lorena', paths: [
            ['reims', 'paris', 'evreux', 'caen', 'saintlo', 'omaha'],
            ['troyes', 'orleans', 'chartres', 'lemans', 'falaise', 'caen']] },
          fall: { supply: [-0.6, 46.35], label: 'Loira', paths: [
            ['tours', 'lemans', 'rennes', 'avranches', 'saintlo', 'utah', 'cherbourg'],
            ['nantes', 'saintnazaire', 'brest']] },
        },
        gold: [['wehr', 'caen'], ['wehr', 'lehavre'], ['wehr', 'rouen'], ['panz', 'saintlo'], ['panz', 'evreux'], ['panz', 'paris'], ['fall', 'cherbourg'], ['fall', 'avranches'], ['fall', 'rennes'], ['wehr', 'amiens']],
        starts: ['omaha', 'sword', 'utah', 'juno'], hqs: ['omaha', 'sword'], garrison: {},
      },
      axis: {
        enemies: {
          us: { supply: [-1.75, 50.72], label: 'Task Force Ovest', paths: [
            ['utah', 'cherbourg'], ['omaha', 'saintlo', 'avranches', 'rennes', 'lemans', 'chartres', 'paris'],
            ['omaha', 'saintlo', 'avranches', 'saintmalo', 'brest']] },
          uk: { supply: [0.2, 50.78], label: 'Task Force Est', paths: [
            ['sword', 'caen', 'evreux', 'rouen', 'amiens', 'lille', 'bruxelles', 'anvers'], ['sword', 'lehavre'],
            ['sword', 'caen', 'falaise', 'lemans', 'tours', 'orleans']] },
          ca: { supply: [-0.75, 50.95], label: 'Forza J', paths: [
            ['juno', 'caen', 'evreux', 'rouen', 'dieppe', 'boulogne', 'calais'], ['juno', 'caen', 'falaise']] },
        },
        gold: [['us', 'utah'], ['us', 'omaha'], ['uk', 'sword'], ['ca', 'juno'], ['us', 'saintlo'], ['uk', 'caen'], ['ca', 'caen'], ['uk', 'lehavre'], ['ca', 'falaise'], ['us', 'avranches']],
        starts: ['paris', 'rouen', 'rennes', 'chartres'], hqs: ['paris', 'rouen', 'cherbourg'], garrison: { paris: 2, cherbourg: 1 },
      },
    },
  };

  // build geometry
  for (const S of Object.values(SCEN)) {
    S.proj = (lon, lat) => [Math.round((lon - S.lon0) * S.kx * 10) / 10, Math.round((S.lat1 - lat) * S.ky * 10) / 10];
    S.C = {}; S.ADJ = {}; S.EDGES = []; S.CITY_IDS = [];
    for (const [id, name, lon, lat, region, seas] of S.cities) {
      const [x, y] = S.proj(lon, lat);
      S.C[id] = { id, name, x, y, region, seas, port: seas.length > 0 };
      S.ADJ[id] = []; S.CITY_IDS.push(id);
    }
    const add = (s, sea) => {
      const [a, b] = s.split('-');
      if (!S.C[a] || !S.C[b]) throw new Error(S.id + ' bad edge ' + s);
      S.EDGES.push({ a, b, sea, key: [a, b].sort().join('|') }); S.ADJ[a].push(b); S.ADJ[b].push(a);
    };
    S.roads.forEach(s => add(s, false)); S.lanes.forEach(s => add(s, true));
    S.railKeys = S.rails.map(s => { const [a, b] = s.split('-'); if (!S.ADJ[a] || !S.ADJ[a].includes(b)) throw new Error(S.id + ' bad rail ' + s); return [a, b].sort().join('|'); });
    for (const side of ['allies', 'axis']) {
      const sd = S[side];
      for (const f in sd.enemies) {
        const E = sd.enemies[f]; E.supplyXY = S.proj(E.supply[0], E.supply[1]);
        for (const p of E.paths) for (let i = 1; i < p.length; i++) if (!S.ADJ[p[i - 1]].includes(p[i])) throw new Error(`${S.id}/${side}/${f} path broken ${p[i - 1]}->${p[i]}`);
      }
      for (const [f, c] of sd.gold) if (!sd.enemies[f].paths.some(p => p.includes(c))) throw new Error(`${S.id} gold not on path ${f} ${c}`);
    }
  }

  const DATA = {
    FORCES, NATIONS, REGION_COLORS, ROLES, ROLE_IDS, EVENTS, EVENT_IDS, LEVELS, SCEN,
    INVASION_TRACK: [2, 2, 2, 3, 3, 4, 4, 5], MORALE_MAX: 7, EVENTS_BY_PLAYERS: { 1: 4, 2: 4, 3: 5, 4: 6 },
    HAND_BY_PLAYERS: { 1: 5, 2: 4, 3: 3, 4: 2 }, DIVS_TOTAL: 20, HQ_TOTAL: 6, CUBES_PER_FORCE: 30, HAND_LIMIT: 7,
    RAIL_BUILD: 14, OBJ_TO_WIN: 3, SECURE_COST: 3, COUNTER_COST: 4,
  };
  if (typeof module !== 'undefined') module.exports = DATA; else root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
