// ============================================================
//  FORTRESS EUROPE — translations (Italiano / English)
// ============================================================
(function (root) {
  const D = (typeof module !== 'undefined') ? require('./data.js') : root.DATA;
  let lang = 'it';
  let ctx = { side: 'allies', scen: 'italy' };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const cityName = id => { for (const S of Object.values(D.SCEN)) if (S.C[id]) return S.C[id].name; return id; };
  const yr = () => ctx.scen === 'france' ? 1944 : 1943;
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const aC = id => { const n = cityName(id); return (/^[AÀ]/i.test(n) ? 'ad ' : 'a ') + n; };

  const T = {
    it: {
      forces: { wehr: 'Wehrmacht', panz: 'Divisioni Panzer', fall: 'Fallschirmjäger', ital: 'Regio Esercito', us: 'Esercito USA', uk: 'Esercito britannico', ca: 'Esercito canadese' },
      forcesShort: { wehr: 'Wehrmacht', panz: 'Panzer', fall: 'Paracadutisti', ital: 'Regio Esercito', us: 'USA', uk: 'UK', ca: 'Canada' },
      nations: { de: 'Germania', it: 'Italia', us: 'Stati Uniti', uk: 'Regno Unito', ca: 'Canada', fr: 'Francia Libera' },
      regions: { italy: { r1: 'Sicilia', r2: 'Sud', r3: 'Centro', r4: 'Nord' }, france: { r1: 'Normandia', r2: 'Bretagna e Loira', r3: 'Île-de-France', r4: 'Nord e Belgio' } },
      sides: { allies: 'Alleati', axis: 'Asse' },
      sideDesc: { allies: 'Sbarca, avanza e consolida gli obiettivi prima che finisca l\'anno.', axis: 'Difendi le coste e tieni la capitale fino alla fine dell\'anno.' },
      scens: { italy: 'Italia 1943', france: 'Francia 1944' },
      scenDesc: {
        italy: 'Sicilia, lo Stretto, Salerno e Anzio: la risalita della penisola verso Roma.',
        france: 'Lo sbarco in Normandia: da Utah, Omaha, Juno e Sword verso Parigi e Anversa.',
      },
      levels: {
        recluta: ['Recluta', '4 contrattacchi, primo schieramento leggero, 3 divisioni a testa, morale più resistente. Agli Alleati bastano 2 obiettivi.'],
        veterano: ['Veterano', '5 contrattacchi. La partita vera: 3 obiettivi per gli Alleati.'],
        eroico: ['Eroico', '6 contrattacchi. Per comandanti esperti.'],
        leggenda: ['Leggenda', '7 contrattacchi. Gli Alleati devono consolidare tutti e 4 gli obiettivi.'],
      },
      roles: {
        allies: {
          armored: ['Comandante corazzato', ['Con Muovi puoi avanzare fino a 2 città (la prima deve essere libera da nemici).', 'Dado ★: elimina 2 unità nemiche.']],
          engineer: ['Genio', ['Una volta per turno costruisci una ferrovia senza spendere azioni.', 'Puoi costruire un QG rimuovendo 2 divisioni invece di scartare una carta.', 'Dado ★: elimina 2 nemici in una città con QG, altrimenti 1.']],
          airborne: ['Paracadutisti', ['Azione — Lancio: spostati in una città entro 3 passi con 1 divisione, anche oltre le linee.', 'Dado ★: elimina 1 nemico e aggiungi 1 divisione.']],
          navy: ['Royal Navy', ['Naviga da porto a porto senza scartare carte.', 'Azione — Bombardamento navale: da un porto, elimina fino a 2 nemici nella tua città o in una vicina.', 'Dado ★: in un porto elimina 2 nemici.']],
          logistics: ['Logistica', ['Rinforzi: +1 divisione.', 'Collegamento con qualsiasi carta città, non solo quella della città.', 'Dado ★: aggiungi 1 divisione.']],
          resistance: ['Collegamento Resistenza', ['Azione — Insurrezione: scarta una carta della regione in cui ti trovi per eliminare fino a 2 nemici in una città di quella regione.', 'Dado ★: elimina 1 nemico ma perdi 1 divisione.']],
        },
        axis: {
          armored: ['Panzer-Kommandeur', ['Con Muovi puoi avanzare fino a 2 città (la prima deve essere libera da nemici).', 'Dado ★: elimina 2 unità nemiche.']],
          engineer: ['Pionieri', ['Una volta per turno costruisci una ferrovia senza spendere azioni.', 'Puoi costruire un QG (bunker) rimuovendo 2 divisioni invece di scartare una carta.', 'Dado ★: elimina 2 nemici in una città con QG, altrimenti 1.']],
          airborne: ['Fallschirmjäger', ['Azione — Lancio: spostati in una città entro 3 passi con 1 divisione.', 'Dado ★: elimina 1 nemico e aggiungi 1 divisione.']],
          navy: ['Marina', ['Naviga da porto a porto senza scartare carte.', 'Azione — Bombardamento navale: da un porto, elimina fino a 2 nemici nella tua città o in una vicina.', 'Dado ★: in un porto elimina 2 nemici.']],
          logistics: ['Intendenza', ['Rinforzi: +1 divisione.', 'Collegamento con qualsiasi carta città, non solo quella della città.', 'Dado ★: aggiungi 1 divisione.']],
          intel: ['Controspionaggio', ['Azione — Intercetta: guarda le prime 3 carte nemiche e metti 1 di esse in fondo al mazzo.', 'Dado ★: elimina 1 nemico.']],
        },
      },
      roleActions: { airborne: 'Lancio', navy: 'Bombardamento', resistance: 'Insurrezione', intel: 'Intercetta' },
      events: {
        allies: { strike: 'Supremazia aerea', slow: 'Bombardamento strategico', supply: 'Rifornimenti aviolanciati', hq: 'Porto artificiale', intel: 'Ultra', region: 'Insurrezione partigiana', rails: 'Ferrovieri del Genio', march: 'Marcia forzata', morale: 'Lettere da casa' },
        axis: { strike: 'Attacco della Luftwaffe', slow: 'Maltempo', supply: 'Riserve mobilitate', hq: 'Organizzazione Todt', intel: 'Decrittazione', region: 'Contrattacco locale', rails: 'Reichsbahn', march: 'Marcia forzata', morale: 'Propaganda' },
      },
      eventText: {
        strike: 'Elimina fino a 2 unità nemiche da una città.', slow: 'La prossima fase nemica rivela 1 carta in meno.',
        supply: 'Aggiungi 2 divisioni in una città che controlli.', hq: 'Costruisci un quartier generale in una città che controlli.',
        intel: 'Rimuovi dal gioco fino a 2 carte dagli scarti nemici.', region: 'Elimina 1 unità nemica in un massimo di 3 città della stessa regione.',
        rails: 'Costruisci fino a 3 tratti di ferrovia da una città che controlli.', march: 'Sposta il comandante di turno fino a 3 città con fino a 3 divisioni.',
        morale: 'Il morale migliora di 1.',
      },
      s: {
        'title.game': 'FORTEZZA EUROPA',
        'title.sub': 'Un gioco cooperativo nello stile di Pandemic. Scegli da che parte stare.',
        'title.side': 'SCEGLI LO SCHIERAMENTO', 'title.scen': 'SCEGLI LO SCENARIO', 'title.level': 'DIFFICOLTÀ', 'title.cmd': 'COMANDANTI', 'title.lang': 'LINGUA',
        'title.nCmd': p => p.n === 1 ? '1 comandante' : `${p.n} comandanti`,
        'title.random': '🎲 Ruoli casuali', 'title.choose': '✋ Scegli i ruoli', 'title.start': 'ALL\'ATTACCO!', 'title.startAxis': 'ALLE DIFESE!',
        'title.chooseMore': p => `SCEGLINE ANCORA ${p.n}`, 'title.resume': '⟲ Riprendi la partita salvata', 'title.howto': '📜 Come si gioca',
        'title.disclaimer': 'Gioco amatoriale non ufficiale ispirato alle meccaniche di <em>Pandemic</em> (Matt Leacock, Z-Man Games). Mappe, regole di dettaglio e grafica sono originali. Le insegne sono i contrassegni militari dell\'epoca, usati solo per indicare chi controlla ogni città.',
        'title.pickRoles': 'Scegli un ruolo per ogni comandante.', 'title.saveBad': 'Impossibile caricare il salvataggio.',
        'title.objAllies': p => `Obiettivo: consolida ${p.n} obiettivi, tra cui ${p.cap}.`, 'title.objAxis': p => `Obiettivo: tieni ${p.cap} finché il mazzo non finisce.`,
        'hud.rate': 'TASSO NEMICO', 'hud.morale': 'MORALE', 'hud.divs': 'DIVISIONI', 'hud.hq': 'QG', 'hud.rails': 'FERROVIE', 'hud.esc': p => `${p.n} ${p.n === 1 ? 'CONTRATTACCO' : 'CONTRATTACCHI'}`, 'hud.escAxis': p => `${p.n} ${p.n === 1 ? 'SBARCO' : 'SBARCHI'}`,
        'hud.turn': p => `TURNO ${p.n}`, 'hud.rateTip': p => `Carte nemiche per turno e divisioni per Rinforzi: ${p.v}`, 'hud.obj': 'OBIETTIVI', 'hud.hold': 'TIENI',
        'hud.divsTip': 'Divisioni nella riserva', 'hud.hqTip': 'Quartier generali ancora costruibili', 'hud.railsTip': 'Tratti di ferrovia ancora costruibili', 'hud.deckTip': 'Carte nel mazzo comandanti',
        'hud.forceTip': p => `${p.name}: ${p.on} sulla mappa, ${p.res} in riserva`,
        'btn.sound': 'Suono', 'btn.speed': 'Velocità animazioni', 'btn.rules': 'Regole', 'btn.menu': 'Menu principale', 'btn.lang': 'English',
        'map.zin': 'Ingrandisci', 'map.zout': 'Riduci', 'map.fit': 'Adatta / centra', 'map.paths': 'Mostra le linee di rifornimento nemiche',
        'lg.road': 'Strada', 'lg.rail': 'Ferrovia', 'lg.lane': 'Rotta marittima', 'lg.port': 'Porto', 'lg.obj': 'Obiettivo', 'lg.hq': 'Quartier generale', 'lg.path': 'Avanzata nemica',
        'side.hand': 'MANO', 'side.others': 'ALTRI COMANDANTI', 'side.log': 'DIARIO DI GUERRA',
        'side.at': p => `a <b>${p.city}</b> · Comandante ${p.i}/${p.n}`, 'side.cards': p => pl(p.n, 'carta', 'carte'), 'log.turn': p => `TURNO ${p.n}`,
        'act.move': 'Muovi', 'act.train': 'Treno', 'act.sail': 'Nave', 'act.rail': 'Ferrovia', 'act.hq': 'QG', 'act.reinforce': 'Rinforzi', 'act.battle': 'Battaglia', 'act.liaison': 'Collegamento',
        'act.big.allies': 'Consolida', 'act.big.axis': 'Controffensiva',
        'hint.move': 'Spostati in una città collegata con fino a 3 divisioni (oppure tocca una città vicina). Entrare con divisioni in una città senza nemici la conquista.',
        'hint.train': 'Viaggia lungo le ferrovie, attraverso città tue e libere, fino a qualsiasi stazione collegata, con fino a 3 divisioni.',
        'hint.sail': 'Da porto a porto nello stesso mare: scarta una carta della regione di destinazione.',
        'hint.rail': 'Costruisci un tratto di ferrovia dalla tua città (che devi controllare) a una città collegata da strada.',
        'hint.hq': 'Scarta la carta di questa città per costruire un quartier generale (permette Rinforzi e sostiene la difesa).',
        'hint.reinforce': 'In una città con QG: aggiungi divisioni pari al tasso.',
        'hint.battle': 'Tira un dado per divisione qui (massimo 3).',
        'hint.liaison': 'Dai o prendi la carta di questa città con un comandante nella stessa città.',
        'hint.big.allies': 'In un obiettivo che controlli e senza nemici: scarta 3 carte della sua regione per consolidarlo per sempre.',
        'hint.big.axis': 'In una città con QG: scarta 4 carte della sua regione per eliminare tutti i nemici qui e nelle città vicine.',
        'hint.pre': 'Ultima occasione per giocare eventi prima della fase nemica.', 'hint.tap': 'Tocca una città vicina per muoverti. Tocca qualsiasi città per i dettagli.',
        'why.wait': 'Attendere…',
        'phase.end': p => `Termina azioni (${p.n} rimaste) → Pesca`, 'phase.draw': 'Pesca 2 carte', 'phase.unleash.allies': p => `Fase nemica · ${pl(p.n, 'carta', 'carte')}`, 'phase.unleash.axis': p => `Avanzata alleata · ${pl(p.n, 'carta', 'carte')}`,
        'phase.over': 'Partita finita', 'phase.win': '🏆 Vittoria', 'phase.lose': '☠ Sconfitta',
        'phase.actions': p => `${p.role} · ${p.n === 1 ? '1 azione rimasta' : p.n + ' azioni rimaste'}`, 'phase.pre': p => `Il nemico si muove · ${pl(p.n, 'carta', 'carte')} da rivelare`,
        'phase.inv': 'Fase nemica…', 'phase.drawing': 'Pesca delle carte…',
        'card.event': 'EVENTO · TOCCA', 'card.esc.allies': 'CONTRATTACCO!', 'card.esc.axis': 'SBARCO!',
        'm.cancel': 'Annulla', 'm.go': 'Vai', 'm.confirm': 'Conferma', 'm.close': 'Chiudi',
        'city.region': p => `Regione: ${p.r}`, 'city.port': ' · porto', 'city.control': p => `Controllo: ${p.n}`, 'city.divs': 'Divisioni', 'city.cmds': 'Comandanti',
        'city.noEnemy': 'Nessuna unità nemica.', 'city.next': '(la prossima sfonda!)', 'city.paths': 'LINEE NEMICHE', 'city.from': p => `da ${p.list}`, 'city.end': ' (capolinea)',
        'city.noPath': 'Nessuna linea nemica passa di qui.', 'city.neigh': 'Città collegate:', 'city.moveHere': '🥾 Muovi qui', 'city.trainHere': '🚂 Treno fin qui', 'city.sailHere': '⛵ Naviga qui',
        'city.objective': '★ Obiettivo', 'city.secured': '✔ Consolidato', 'city.capital': '♛ Capitale da difendere', 'city.hq': 'QG',
        'tg.none': 'Nessun bersaglio valido.', 'tg.pick': 'Scegli una delle città evidenziate (o Annulla).',
        'esc.divs': p => `Divisioni (${p.n} qui)`, 'esc.who': p => `Quante divisioni portano con te a <b>${p.city}</b>? (massimo ${p.max})`,
        'pr.move': 'Scegli dove muoverti', 'pr.train': 'Scegli la stazione di arrivo', 'pr.sail': 'Scegli il porto di arrivo', 'pr.rail': 'Scegli dove posare la ferrovia', 'pr.drop': 'Scegli dove lanciarti',
        'pr.bombard': 'Scegli la città da bombardare', 'pr.uprising': 'Scegli la città dell\'insurrezione', 'pr.event': p => `${p.e}: scegli una città`,
        'sail.pay': 'Paga il trasporto', 'sail.discard': p => `Scarta una carta <b>${p.r}</b>.`,
        'hq.title': 'Costruisci un QG', 'hq.how': 'Come paghi?', 'hq.card': p => `Scarta la carta ${p.city}`, 'hq.divs': 'Rimuovi 2 divisioni', 'hq.full': 'Tutti i 6 QG sono costruiti', 'hq.which': 'Quale QG smantellare?',
        'bat.title': 'Battaglia', 'bat.which': 'Quale nemico attacchi per primo?', 'bat.auto': 'Il più numeroso', 'bat.at': p => `Battaglia a ${p.city}`,
        'bat.slain': p => `⚔ Eliminati: ${p.list}`, 'bat.none': 'Nessun nemico cade', 'bat.lost': p => p.n === 1 ? '1 divisione persa' : `${p.n} divisioni perse`, 'bat.added': p => `+${p.n} divisione`, 'bat.continue': 'Continua',
        'li.title': 'Collegamento', 'li.text': 'Scambia una carta con un comandante nella tua città.', 'li.give': p => `Dai <b>${p.city}</b> a ${p.role}`, 'li.take': p => `Prendi <b>${p.city}</b> da ${p.role}`,
        'big.allies.title': 'Consolida l\'obiettivo', 'big.axis.title': 'Controffensiva', 'big.choose': p => `Scegli ${p.n} carte ${p.r} da scartare.`, 'pick.exact': p => `Scegline esattamente ${p.n}.`,
        'role.drop': 'Lancio', 'role.bombard': 'Bombardamento navale', 'role.uprising': 'Insurrezione', 'role.uprisingCard': 'Scarta una carta della regione.', 'role.intel': 'Intercettazione', 'role.intelText': 'Le prossime 3 carte nemiche, dalla prima. Scegline una da mettere in fondo al mazzo.',
        'ev.held': p => `In mano a ${p.role}. Giocare un evento non costa azioni.`, 'ev.play': 'Gioca', 'ev.empty': 'Gli scarti nemici sono vuoti.', 'ev.pickDiscard': 'Scegli fino a 2 carte da rimuovere dal gioco.',
        'ev.moveOnly': 'Gli eventi di movimento si giocano solo durante le azioni di un comandante.', 'ev.banner': 'Evento', 'ev.whichForce': 'Quale nemico?',
        'hl.title': p => `${p.role}: troppe carte`, 'hl.text': p => `Il limite di mano è ${p.lim}. Scarta una carta o gioca un evento (${p.n} in mano).`,
        'hl.event': p => `✦ <b>${p.e}</b> — gioca o scarta`, 'hl.discard': p => `Scarta <b>${p.city}</b>`, 'hl.play': 'Giocalo', 'hl.toss': 'Scartalo',
        'turn.early': 'Terminare le azioni in anticipo?', 'turn.left': p => p.n === 1 ? 'Hai ancora 1 azione.' : `Hai ancora ${p.n} azioni.`, 'turn.yes': 'Sì, pesca le carte', 'turn.none': 'Nessuna carta nemica da rivelare in questo turno.',
        'esc.banner.allies': 'CONTRATTACCO!', 'esc.banner.axis': 'NUOVO SBARCO!', 'esc.sub': p => `${p.f} a ${p.city}`, 'esc.card': '3 UNITÀ', 'esc.reshuffle': 'Gli scarti nemici tornano in cima al mazzo.',
        'inv.card.allies': 'RINFORZI NEMICI', 'inv.card.axis': 'AVANZATA ALLEATA', 'inv.blocked': '↩ linea bloccata', 'turn.banner': p => `Turno ${p.n} · ${p.city}`,
        'start.sub': p => `${p.scen} · ${p.side}`, 'start.first': 'apre le operazioni',
        'fx.held': 'TENUTA!', 'fx.ambush': 'ACCERCHIATI!', 'fx.break': 'SFONDAMENTO!', 'fx.hqLost': 'QG PERDUTO', 'fx.cut': 'FERROVIA TAGLIATA', 'fx.captured': 'CONQUISTATA', 'fx.lost': 'PERDUTA', 'fx.secured': 'CONSOLIDATO!', 'fx.counter': 'CONTROFFENSIVA!',
        'end.win': 'VITTORIA', 'end.lose': 'SCONFITTA', 'end.stats': p => `${p.scen} · ${p.side} · ${p.level} · ${pl(p.turns, 'turno', 'turni')} · morale ${p.m}/${p.mm} · record ${p.w}/${p.p}`,
        'end.menu': 'Menu principale', 'end.look': 'Guarda la mappa', 'end.again': 'Gioca ancora',
        'menu.title': 'Lasciare il comando?', 'menu.text': 'La partita è salvata automaticamente: puoi riprenderla dal menu principale.', 'menu.menu': 'Menu principale', 'menu.new': 'Abbandona e inizia una nuova partita',
        // engine log
        'log.start': p => `Operazioni avviate: ${p.scenName}, ${p.sideName}, ${p.n === 1 ? '1 comandante' : p.n + ' comandanti'}.`,
        'log.move': p => `${p.role} avanza da ${cityName(p.from)} ${aC(p.to)}${p.n ? ` con ${pl(p.n, 'divisione', 'divisioni')}` : ''}.`,
        'log.train': p => `${p.role} viaggia in treno da ${cityName(p.from)} ${aC(p.to)}.`,
        'log.sail': p => `${p.role} naviga da ${cityName(p.from)} ${aC(p.to)}.`,
        'log.rail': p => `Nuova ferrovia ${cityName(p.a)}–${cityName(p.b)}.`, 'log.hq': p => `Quartier generale ${aC(p.city)}.`,
        'log.reinforce': p => `${pl(p.n, 'divisione', 'divisioni')} di rinforzo ${aC(p.city)}.`,
        'log.battle': p => `Battaglia ${aC(p.city)}: ${pl(p.k, 'nemico eliminato', 'nemici eliminati')}, ${pl(p.l, 'divisione persa', 'divisioni perse')}${p.a ? `, +${p.a}` : ''}.`,
        'log.liaison': p => `${p.from} passa ${cityName(p.city)} a ${p.to}.`, 'log.secure': p => `${cityName(p.city)} è consolidata!`,
        'log.counter': p => `Controffensiva da ${cityName(p.city)}: ${pl(p.n, 'unità nemica eliminata', 'unità nemiche eliminate')}.`,
        'log.drop': p => `Lancio su ${cityName(p.city)}.`, 'log.bombard': p => `Bombardamento navale su ${cityName(p.city)}: ${pl(p.n, 'unità colpita', 'unità colpite')}.`,
        'log.uprising': p => `Insurrezione ${aC(p.city)}: ${pl(p.n, 'nemico eliminato', 'nemici eliminati')}.`, 'log.intel': 'Messaggi nemici intercettati.',
        'log.event': p => `Evento: ${p.name}.`, 'log.esc.allies': p => `CONTRATTACCO! ${p.fname} ${aC(p.city)}.`, 'log.esc.axis': p => `NUOVO SBARCO! ${p.fname} ${aC(p.city)}.`,
        'log.invade': p => `${p.fname}: ${cityName(p.city)}.`, 'log.invadeFallback': p => `${p.fname} avanzano verso ${cityName(p.city)} e colpiscono ${cityName(p.target)}.`,
        'log.invadeNone': p => `${p.fname}: nessun bersaglio per ${cityName(p.city)}.`,
        'log.held': p => `Le divisioni tengono ${cityName(p.city)} (1 divisione persa).`, 'log.ambush': p => `Accerchiamento! ${pl(p.n, 'divisione isolata distrutta', 'divisioni isolate distrutte')} ${aC(p.city)}.`,
        'log.lost': p => `${cityName(p.city)} perduta: la conquistano ${p.fname}.`, 'log.break': p => `SFONDAMENTO ${aC(p.city)}!`,
        'log.capture': p => `${cityName(p.city)} conquistata (${p.nname}).`,
        'end.capital': p => `${cityName(p.city)} è caduta. Il fronte crolla.`, 'end.morale': 'Il morale delle truppe è a pezzi: il comando ordina la ritirata.',
        'end.axisHold': () => `Il ${yr()} finisce e la linea ha tenuto. L'offensiva alleata si è esaurita.`, 'end.time': 'L\'inverno è arrivato e gli obiettivi non sono stati raggiunti. L\'offensiva si ferma.',
        'end.alliesWin': 'Gli obiettivi sono consolidati. La liberazione è cominciata!', 'end.beachheads': 'Tutte le teste di ponte sono perdute: le truppe vengono evacuate.',
        'end.intoSea': 'Gli Alleati sono stati ricacciati in mare!',
        // reasons
        'why.over': 'La partita è finita.', 'why.notActions': 'Non è la fase delle azioni.', 'why.handLimit': 'Prima risolvi il limite di mano.', 'why.noActions': 'Nessuna azione rimasta.',
        'why.cannotMove': 'Nessuna città raggiungibile.', 'why.noTrain': 'Nessuna stazione raggiungibile su ferrovie tue e libere.', 'why.needPort': 'Devi trovarti in un porto.',
        'why.sailNeedCard': 'Serve una carta della regione di un porto di destinazione.', 'why.notYourCity': 'Devi controllare questa città.', 'why.noRails': 'Tratti di ferrovia esauriti.',
        'why.allRailsBuilt': 'Tutte le ferrovie possibili da qui sono già costruite.', 'why.hasHq': 'Qui c\'è già un QG.',
        'why.needCityCard': p => `Serve la carta ${cityName(p.city)}${p.eng ? ' oppure 2 divisioni qui' : ''}.`, 'why.needHq': 'Serve un QG in questa città.', 'why.noDivs': 'Nessuna divisione nella riserva.',
        'why.noEnemy': 'Nessun nemico qui.', 'why.needDivs': 'Ti servono divisioni qui per combattere.', 'why.needCompany': 'Un altro comandante deve trovarsi nella tua città.',
        'why.noCityCard': p => `Nessuno qui ha la carta ${cityName(p.city)}.`, 'why.notObjective': 'Questa città non è un obiettivo.', 'why.alreadySecured': 'Obiettivo già consolidato.',
        'why.objectiveNotHeld': 'Devi controllare l\'obiettivo e non devono esserci nemici.', 'why.needRegionCards': p => `Servono ${p.n} carte ${p.rname}.`,
        'why.noEnemyNear': 'Nessun nemico qui o nelle città vicine.', 'why.noTarget': 'Nessun bersaglio valido.', 'why.needColourCard': 'Serve una carta della regione in cui ti trovi.',
        'why.noEnemyRegion': 'Nessun nemico in questa regione.', 'why.noRole': 'Il tuo ruolo non ha un\'azione speciale.', 'why.notAdjacent': 'Città non raggiungibile.', 'why.cannotSail': 'Non puoi navigare fin lì.',
        'why.generic': 'Non è possibile.', 'why.waitInvasion': 'Attendi la fine della fase nemica.',
        'rules': `<h3>Come si gioca</h3>
        <p>Gioco cooperativo: tutti i comandanti vincono o perdono insieme. Il nemico non ha un giocatore: si muove con un mazzo di carte, come i virus in <em>Pandemic</em>.</p>
        <h4>OBIETTIVI</h4><ul><li><b>Alleati:</b> raggiungete gli obiettivi ★, conquistateli e <b>consolidateli</b> (3 carte della loro regione). Vincete quando ne avete consolidati abbastanza, capitale compresa (2, 3 o 4 a seconda della difficoltà). Perdete se finisce il mazzo, se il morale crolla o se perdete tutte le città.</li>
        <li><b>Asse:</b> tenete la capitale ♛ finché il mazzo comandanti non si esaurisce (fine dell'anno), oppure ricacciate in mare tutte le unità alleate. Perdete se la capitale cade o se il morale crolla.</li></ul>
        <h4>IL TURNO</h4><ul><li><b>4 azioni</b> (anche ripetute).</li><li><b>Pesca 2 carte.</b> Una carta Contrattacco / Sbarco alza il tasso nemico, mette 3 unità nella città dell'ultima carta del mazzo nemico e rimescola gli scarti nemici in cima.</li><li><b>Fase nemica:</b> rivela tante carte quanto il tasso.</li></ul>
        <h4>AZIONI</h4><ul>
        <li><b>Muovi</b> in una città collegata con fino a 3 divisioni. Se entri con divisioni in una città senza nemici, la <b>conquisti</b> e ci compare la tua insegna.</li>
        <li><b>Treno:</b> lungo le ferrovie, attraverso città tue e libere, fino a qualsiasi stazione collegata.</li>
        <li><b>Ferrovia:</b> posa un tratto dalla tua città verso una città collegata da strada (come in Pandemic Iberia). Lo sfondamento nemico taglia le ferrovie.</li>
        <li><b>Nave:</b> da porto a porto nello stesso mare, scartando una carta della regione di arrivo.</li>
        <li><b>QG:</b> scarta la carta della città per costruire un quartier generale (massimo 6).</li>
        <li><b>Rinforzi:</b> in una città con QG, aggiungi divisioni pari al tasso.</li>
        <li><b>Battaglia:</b> un dado per divisione (massimo 3). Facce: perdi 1 · elimina 1 (×2) · elimina 1 e perdi 1 · elimina 2 e perdi 1 · ★ potere del ruolo.</li>
        <li><b>Collegamento:</b> dai o prendi la carta della tua città con un comandante nella stessa città.</li>
        <li><b>Consolida</b> (Alleati) / <b>Controffensiva</b> (Asse): la mossa decisiva, che costa un set di carte della regione.</li></ul>
        <h4>IL NEMICO</h4><ul>
        <li>Il nemico avanza lungo le sue <b>linee</b> (attivale con ➶): una città può essere colpita solo se contiene già quel nemico o se lo contiene la città precedente sulla linea, altrimenti il colpo arretra.</li>
        <li><b>Difesa:</b> un'unità nemica che entra dove hai divisioni viene fermata. Con un comandante o un QG perdi solo 1 divisione, altrimenti le divisioni sono <b>accerchiate</b> e le perdi tutte.</li>
        <li>Se un'unità nemica entra in una tua città senza difensori, la <b>conquista</b>: l'insegna cambia e l'eventuale QG va perduto.</li>
        <li>La <b>4ª unità</b> dello stesso tipo provoca uno <b>sfondamento</b>: taglia le ferrovie, dilaga nelle città vicine e, se minaccia una tua città, fa calare il morale.</li></ul>
        <h4>EVENTI</h4><p>Le carte dorate si giocano in qualsiasi momento tranne durante la fase nemica, da qualunque comandante, senza spendere azioni.</p>`,
        'rules.ok': 'Agli ordini!',
      },
    },
    en: {
      forces: { wehr: 'Wehrmacht', panz: 'Panzer divisions', fall: 'Fallschirmjäger', ital: 'Royal Italian Army', us: 'US Army', uk: 'British Army', ca: 'Canadian Army' },
      forcesShort: { wehr: 'Wehrmacht', panz: 'Panzer', fall: 'Paratroops', ital: 'Italian Army', us: 'USA', uk: 'UK', ca: 'Canada' },
      nations: { de: 'Germany', it: 'Italy', us: 'United States', uk: 'United Kingdom', ca: 'Canada', fr: 'Free France' },
      regions: { italy: { r1: 'Sicily', r2: 'South', r3: 'Centre', r4: 'North' }, france: { r1: 'Normandy', r2: 'Brittany & Loire', r3: 'Île-de-France', r4: 'North & Belgium' } },
      sides: { allies: 'Allies', axis: 'Axis' },
      sideDesc: { allies: 'Land, advance and secure the objectives before the year is over.', axis: 'Defend the coast and hold the capital until the end of the year.' },
      scens: { italy: 'Italy 1943', france: 'France 1944' },
      scenDesc: {
        italy: 'Sicily, the Strait, Salerno and Anzio: the long climb up the peninsula to Rome.',
        france: 'D-Day in Normandy: from Utah, Omaha, Juno and Sword to Paris and Antwerp.',
      },
      levels: {
        recluta: ['Recruit', '4 counter-attacks, lighter starting deployment, 3 divisions each, sturdier morale. The Allies need only 2 objectives.'],
        veterano: ['Veteran', '5 counter-attacks. The real game: 3 objectives for the Allies.'],
        eroico: ['Heroic', '6 counter-attacks. For seasoned commanders.'],
        leggenda: ['Legend', '7 counter-attacks. The Allies must secure all 4 objectives.'],
      },
      roles: {
        allies: {
          armored: ['Armored commander', ['Move can advance up to 2 cities (the first must be free of enemies).', 'Battle die ★: eliminate 2 enemy units.']],
          engineer: ['Royal Engineers', ['Once per turn, build a railway without spending an action.', 'Build an HQ by removing 2 divisions instead of discarding a card.', 'Battle die ★: eliminate 2 enemies in an HQ city, otherwise 1.']],
          airborne: ['Airborne', ['Action — Air drop: move to a city within 3 steps with 1 division, even behind the lines.', 'Battle die ★: eliminate 1 enemy and add 1 division.']],
          navy: ['Royal Navy', ['Sail port to port without discarding a card.', 'Action — Naval bombardment: from a port, eliminate up to 2 enemies in your city or a neighbouring one.', 'Battle die ★: in a port, eliminate 2 enemies.']],
          logistics: ['Quartermaster', ['Reinforce: +1 division.', 'Liaison with any city card, not only the city\'s own.', 'Battle die ★: add 1 division.']],
          resistance: ['Resistance liaison', ['Action — Uprising: discard a card of the region you are in to eliminate up to 2 enemies in one city of that region.', 'Battle die ★: eliminate 1 enemy but lose 1 division.']],
        },
        axis: {
          armored: ['Panzer commander', ['Move can advance up to 2 cities (the first must be free of enemies).', 'Battle die ★: eliminate 2 enemy units.']],
          engineer: ['Pioneers', ['Once per turn, build a railway without spending an action.', 'Build an HQ (bunker) by removing 2 divisions instead of discarding a card.', 'Battle die ★: eliminate 2 enemies in an HQ city, otherwise 1.']],
          airborne: ['Fallschirmjäger', ['Action — Air drop: move to a city within 3 steps with 1 division.', 'Battle die ★: eliminate 1 enemy and add 1 division.']],
          navy: ['Navy', ['Sail port to port without discarding a card.', 'Action — Naval bombardment: from a port, eliminate up to 2 enemies in your city or a neighbouring one.', 'Battle die ★: in a port, eliminate 2 enemies.']],
          logistics: ['Quartermaster', ['Reinforce: +1 division.', 'Liaison with any city card, not only the city\'s own.', 'Battle die ★: add 1 division.']],
          intel: ['Counter-intelligence', ['Action — Intercept: look at the top 3 enemy cards and put 1 of them on the bottom of the deck.', 'Battle die ★: eliminate 1 enemy.']],
        },
      },
      roleActions: { airborne: 'Air drop', navy: 'Bombard', resistance: 'Uprising', intel: 'Intercept' },
      events: {
        allies: { strike: 'Air superiority', slow: 'Strategic bombing', supply: 'Supply drop', hq: 'Mulberry harbour', intel: 'Ultra', region: 'Partisan uprising', rails: 'Railway engineers', march: 'Forced march', morale: 'Letters from home' },
        axis: { strike: 'Luftwaffe strike', slow: 'Bad weather', supply: 'Reserves mobilised', hq: 'Organisation Todt', intel: 'Codebreakers', region: 'Local counter-attack', rails: 'Reichsbahn', march: 'Forced march', morale: 'Propaganda' },
      },
      eventText: {
        strike: 'Eliminate up to 2 enemy units from one city.', slow: 'The next enemy phase flips 1 fewer card.',
        supply: 'Add 2 divisions to a city you control.', hq: 'Build a headquarters in a city you control.',
        intel: 'Remove up to 2 cards in the enemy discard pile from the game.', region: 'Eliminate 1 enemy unit in up to 3 cities of the same region.',
        rails: 'Build up to 3 railway segments from a city you control.', march: 'Move the active commander up to 3 cities with up to 3 divisions.',
        morale: 'Morale improves by 1.',
      },
      s: {
        'title.game': 'FORTRESS EUROPE',
        'title.sub': 'A cooperative game in the style of Pandemic. Choose your side.',
        'title.side': 'CHOOSE YOUR SIDE', 'title.scen': 'CHOOSE THE SCENARIO', 'title.level': 'DIFFICULTY', 'title.cmd': 'COMMANDERS', 'title.lang': 'LANGUAGE',
        'title.nCmd': p => p.n === 1 ? '1 commander' : `${p.n} commanders`,
        'title.random': '🎲 Random roles', 'title.choose': '✋ Choose roles', 'title.start': 'ATTACK!', 'title.startAxis': 'TO THE DEFENCES!',
        'title.chooseMore': p => `CHOOSE ${p.n} MORE`, 'title.resume': '⟲ Resume saved game', 'title.howto': '📜 How to play',
        'title.disclaimer': 'An unofficial fan game inspired by the mechanics of <em>Pandemic</em> (Matt Leacock, Z-Man Games). Maps, detailed rules and art are original. Insignia are the period military markings, used only to show who controls each city.',
        'title.pickRoles': 'Pick a role for every commander.', 'title.saveBad': 'That save could not be loaded.',
        'title.objAllies': p => `Goal: secure ${p.n} objectives, including ${p.cap}.`, 'title.objAxis': p => `Goal: hold ${p.cap} until the deck runs out.`,
        'hud.rate': 'ENEMY RATE', 'hud.morale': 'MORALE', 'hud.divs': 'DIVISIONS', 'hud.hq': 'HQ', 'hud.rails': 'RAILWAYS', 'hud.esc': p => `${p.n} COUNTER-ATTACK${p.n === 1 ? '' : 'S'}`, 'hud.escAxis': p => `${p.n} LANDING${p.n === 1 ? '' : 'S'}`,
        'hud.turn': p => `TURN ${p.n}`, 'hud.rateTip': p => `Enemy cards per turn and divisions per Reinforce: ${p.v}`, 'hud.obj': 'OBJECTIVES', 'hud.hold': 'HOLD',
        'hud.divsTip': 'Divisions in reserve', 'hud.hqTip': 'HQs still available', 'hud.railsTip': 'Railway segments still available', 'hud.deckTip': 'Cards in the commanders\' deck',
        'hud.forceTip': p => `${p.name}: ${p.on} on the map, ${p.res} in reserve`,
        'btn.sound': 'Sound', 'btn.speed': 'Animation speed', 'btn.rules': 'Rules', 'btn.menu': 'Main menu', 'btn.lang': 'Italiano',
        'map.zin': 'Zoom in', 'map.zout': 'Zoom out', 'map.fit': 'Fit / centre', 'map.paths': 'Show enemy supply lines',
        'lg.road': 'Road', 'lg.rail': 'Railway', 'lg.lane': 'Sea lane', 'lg.port': 'Port', 'lg.obj': 'Objective', 'lg.hq': 'Headquarters', 'lg.path': 'Enemy advance',
        'side.hand': 'HAND', 'side.others': 'FELLOW COMMANDERS', 'side.log': 'WAR DIARY',
        'side.at': p => `at <b>${p.city}</b> · Commander ${p.i}/${p.n}`, 'side.cards': p => pl(p.n, 'card', 'cards'), 'log.turn': p => `TURN ${p.n}`,
        'act.move': 'Move', 'act.train': 'Train', 'act.sail': 'Ship', 'act.rail': 'Railway', 'act.hq': 'HQ', 'act.reinforce': 'Reinforce', 'act.battle': 'Battle', 'act.liaison': 'Liaison',
        'act.big.allies': 'Secure', 'act.big.axis': 'Counter-offensive',
        'hint.move': 'Move to a connected city with up to 3 divisions (or tap a neighbouring city). Entering an enemy-free city with divisions captures it.',
        'hint.train': 'Travel along railways, through your own enemy-free cities, to any connected station, with up to 3 divisions.',
        'hint.sail': 'Port to port in the same sea: discard a card of the destination\'s region.',
        'hint.rail': 'Lay a railway segment from your city (which you must control) to a road-connected city.',
        'hint.hq': 'Discard this city\'s card to build a headquarters (enables Reinforce and supports defence).',
        'hint.reinforce': 'In an HQ city: add divisions equal to the rate.',
        'hint.battle': 'Roll one die per division here (max 3).',
        'hint.liaison': 'Give or take this city\'s card with a commander in the same city.',
        'hint.big.allies': 'In an objective you control with no enemies: discard 3 cards of its region to secure it for good.',
        'hint.big.axis': 'In an HQ city: discard 4 cards of its region to eliminate every enemy here and in neighbouring cities.',
        'hint.pre': 'Last chance to play events before the enemy phase.', 'hint.tap': 'Tap a neighbouring city to move. Tap any city for details.',
        'why.wait': 'Please wait…',
        'phase.end': p => `End actions (${p.n} left) → Draw`, 'phase.draw': 'Draw 2 cards', 'phase.unleash.allies': p => `Enemy phase · ${pl(p.n, 'card', 'cards')}`, 'phase.unleash.axis': p => `Allied advance · ${pl(p.n, 'card', 'cards')}`,
        'phase.over': 'Game over', 'phase.win': '🏆 Victory', 'phase.lose': '☠ Defeat',
        'phase.actions': p => `${p.role} · ${pl(p.n, 'action', 'actions')} left`, 'phase.pre': p => `The enemy moves · ${pl(p.n, 'card', 'cards')} to flip`,
        'phase.inv': 'Enemy phase…', 'phase.drawing': 'Drawing cards…',
        'card.event': 'EVENT · TAP', 'card.esc.allies': 'COUNTER-ATTACK!', 'card.esc.axis': 'LANDING!',
        'm.cancel': 'Cancel', 'm.go': 'Go', 'm.confirm': 'Confirm', 'm.close': 'Close',
        'city.region': p => `Region: ${p.r}`, 'city.port': ' · port', 'city.control': p => `Controlled by: ${p.n}`, 'city.divs': 'Divisions', 'city.cmds': 'Commanders',
        'city.noEnemy': 'No enemy units.', 'city.next': '(next one breaks through!)', 'city.paths': 'ENEMY LINES', 'city.from': p => `from ${p.list}`, 'city.end': ' (end of line)',
        'city.noPath': 'No enemy line runs through here.', 'city.neigh': 'Connected cities:', 'city.moveHere': '🥾 Move here', 'city.trainHere': '🚂 Train here', 'city.sailHere': '⛵ Sail here',
        'city.objective': '★ Objective', 'city.secured': '✔ Secured', 'city.capital': '♛ Capital to defend', 'city.hq': 'HQ',
        'tg.none': 'No valid target.', 'tg.pick': 'Pick one of the highlighted cities (or Cancel).',
        'esc.divs': p => `Divisions (${p.n} here)`, 'esc.who': p => `How many divisions come with you to <b>${p.city}</b>? (max ${p.max})`,
        'pr.move': 'Choose where to move', 'pr.train': 'Choose the destination station', 'pr.sail': 'Choose the destination port', 'pr.rail': 'Choose where to lay the railway', 'pr.drop': 'Choose the drop zone',
        'pr.bombard': 'Choose the city to bombard', 'pr.uprising': 'Choose the city of the uprising', 'pr.event': p => `${p.e}: choose a city`,
        'sail.pay': 'Pay for transport', 'sail.discard': p => `Discard one <b>${p.r}</b> card.`,
        'hq.title': 'Build an HQ', 'hq.how': 'How will you pay?', 'hq.card': p => `Discard the ${p.city} card`, 'hq.divs': 'Remove 2 divisions', 'hq.full': 'All 6 HQs are built', 'hq.which': 'Dismantle which HQ?',
        'bat.title': 'Battle', 'bat.which': 'Which enemy do you strike first?', 'bat.auto': 'The largest', 'bat.at': p => `Battle at ${p.city}`,
        'bat.slain': p => `⚔ Eliminated: ${p.list}`, 'bat.none': 'No enemy falls', 'bat.lost': p => `${pl(p.n, 'division', 'divisions')} lost`, 'bat.added': p => `+${p.n} division`, 'bat.continue': 'Continue',
        'li.title': 'Liaison', 'li.text': 'Trade a card with a commander in your city.', 'li.give': p => `Give <b>${p.city}</b> to ${p.role}`, 'li.take': p => `Take <b>${p.city}</b> from ${p.role}`,
        'big.allies.title': 'Secure the objective', 'big.axis.title': 'Counter-offensive', 'big.choose': p => `Choose ${p.n} ${p.r} cards to discard.`, 'pick.exact': p => `Pick exactly ${p.n}.`,
        'role.drop': 'Air drop', 'role.bombard': 'Naval bombardment', 'role.uprising': 'Uprising', 'role.uprisingCard': 'Discard a card of the region.', 'role.intel': 'Intercept', 'role.intelText': 'The next 3 enemy cards, top first. Pick one to put on the bottom of the deck.',
        'ev.held': p => `Held by ${p.role}. Playing an event costs no action.`, 'ev.play': 'Play', 'ev.empty': 'The enemy discard pile is empty.', 'ev.pickDiscard': 'Choose up to 2 cards to remove from the game.',
        'ev.moveOnly': 'Movement events can only be played during a commander\'s actions.', 'ev.banner': 'Event', 'ev.whichForce': 'Which enemy?',
        'hl.title': p => `${p.role}: too many cards`, 'hl.text': p => `Hand limit is ${p.lim}. Discard a card or play an event (${p.n} held).`,
        'hl.event': p => `✦ <b>${p.e}</b> — play or discard`, 'hl.discard': p => `Discard <b>${p.city}</b>`, 'hl.play': 'Play it', 'hl.toss': 'Discard it',
        'turn.early': 'End actions early?', 'turn.left': p => `You still have ${pl(p.n, 'action', 'actions')}.`, 'turn.yes': 'Yes, draw cards', 'turn.none': 'No enemy cards to flip this turn.',
        'esc.banner.allies': 'COUNTER-ATTACK!', 'esc.banner.axis': 'NEW LANDING!', 'esc.sub': p => `${p.f} at ${p.city}`, 'esc.card': '3 UNITS', 'esc.reshuffle': 'The enemy discard pile goes back on top of the deck.',
        'inv.card.allies': 'ENEMY REINFORCEMENTS', 'inv.card.axis': 'ALLIED ADVANCE', 'inv.blocked': '↩ line blocked', 'turn.banner': p => `Turn ${p.n} · ${p.city}`,
        'start.sub': p => `${p.scen} · ${p.side}`, 'start.first': 'opens operations',
        'fx.held': 'HELD!', 'fx.ambush': 'ENCIRCLED!', 'fx.break': 'BREAKTHROUGH!', 'fx.hqLost': 'HQ LOST', 'fx.cut': 'RAIL CUT', 'fx.captured': 'CAPTURED', 'fx.lost': 'LOST', 'fx.secured': 'SECURED!', 'fx.counter': 'COUNTER-OFFENSIVE!',
        'end.win': 'VICTORY', 'end.lose': 'DEFEAT', 'end.stats': p => `${p.scen} · ${p.side} · ${p.level} · ${pl(p.turns, 'turn', 'turns')} · morale ${p.m}/${p.mm} · record ${p.w}/${p.p}`,
        'end.menu': 'Main menu', 'end.look': 'Look at the map', 'end.again': 'Play again',
        'menu.title': 'Leave command?', 'menu.text': 'The game is saved automatically — resume it from the main menu.', 'menu.menu': 'Main menu', 'menu.new': 'Abandon and start a new game',
        'log.start': p => `Operations begin: ${p.scenName}, ${p.sideName}, ${pl(p.n, 'commander', 'commanders')}.`,
        'log.move': p => `${p.role} advances from ${cityName(p.from)} to ${cityName(p.to)}${p.n ? ` with ${pl(p.n, 'division', 'divisions')}` : ''}.`,
        'log.train': p => `${p.role} takes the train from ${cityName(p.from)} to ${cityName(p.to)}.`,
        'log.sail': p => `${p.role} sails from ${cityName(p.from)} to ${cityName(p.to)}.`,
        'log.rail': p => `New railway ${cityName(p.a)}–${cityName(p.b)}.`, 'log.hq': p => `Headquarters at ${cityName(p.city)}.`,
        'log.reinforce': p => `${pl(p.n, 'division', 'divisions')} reinforce ${cityName(p.city)}.`,
        'log.battle': p => `Battle at ${cityName(p.city)}: ${pl(p.k, 'enemy', 'enemies')} eliminated, ${pl(p.l, 'division', 'divisions')} lost${p.a ? `, +${p.a}` : ''}.`,
        'log.liaison': p => `${p.from} passes ${cityName(p.city)} to ${p.to}.`, 'log.secure': p => `${cityName(p.city)} is secured!`,
        'log.counter': p => `Counter-offensive from ${cityName(p.city)}: ${pl(p.n, 'enemy unit', 'enemy units')} eliminated.`,
        'log.drop': p => `Air drop on ${cityName(p.city)}.`, 'log.bombard': p => `Naval bombardment on ${cityName(p.city)}: ${p.n} hit.`,
        'log.uprising': p => `Uprising at ${cityName(p.city)}: ${p.n} enemies eliminated.`, 'log.intel': 'Enemy messages intercepted.',
        'log.event': p => `Event: ${p.name}.`, 'log.esc.allies': p => `COUNTER-ATTACK! ${p.fname} at ${cityName(p.city)}.`, 'log.esc.axis': p => `NEW LANDING! ${p.fname} at ${cityName(p.city)}.`,
        'log.invade': p => `${p.fname}: ${cityName(p.city)}.`, 'log.invadeFallback': p => `${p.fname} push toward ${cityName(p.city)} and strike ${cityName(p.target)}.`,
        'log.invadeNone': p => `${p.fname}: no target for ${cityName(p.city)}.`,
        'log.held': p => `Divisions hold ${cityName(p.city)} (1 division lost).`, 'log.ambush': p => `Encircled! ${pl(p.n, 'isolated division', 'isolated divisions')} destroyed at ${cityName(p.city)}.`,
        'log.lost': p => `${cityName(p.city)} lost to the ${p.fname}.`, 'log.break': p => `BREAKTHROUGH at ${cityName(p.city)}!`,
        'log.capture': p => `${cityName(p.city)} captured (${p.nname}).`,
        'end.capital': p => `${cityName(p.city)} has fallen. The front collapses.`, 'end.morale': 'Troop morale is shattered: command orders a retreat.',
        'end.axisHold': () => `${yr()} is over and the line has held. The Allied offensive has run out of steam.`, 'end.time': 'Winter has come and the objectives were not reached. The offensive grinds to a halt.',
        'end.alliesWin': 'The objectives are secured. Liberation has begun!', 'end.beachheads': 'Every beachhead is lost: the troops are evacuated.',
        'end.intoSea': 'The Allies have been thrown back into the sea!',
        'why.over': 'The game is over.', 'why.notActions': 'Not in the action phase.', 'why.handLimit': 'Resolve the hand limit first.', 'why.noActions': 'No actions left.',
        'why.cannotMove': 'No reachable city.', 'why.noTrain': 'No station reachable on your own clear railways.', 'why.needPort': 'You must be in a port.',
        'why.sailNeedCard': 'Need a card of a destination port\'s region.', 'why.notYourCity': 'You must control this city.', 'why.noRails': 'No railway segments left.',
        'why.allRailsBuilt': 'Every possible railway from here is already built.', 'why.hasHq': 'There is already an HQ here.',
        'why.needCityCard': p => `Need the ${cityName(p.city)} card${p.eng ? ' or 2 divisions here' : ''}.`, 'why.needHq': 'Needs an HQ in this city.', 'why.noDivs': 'No divisions in reserve.',
        'why.noEnemy': 'No enemies here.', 'why.needDivs': 'You need divisions here to fight.', 'why.needCompany': 'Another commander must share your city.',
        'why.noCityCard': p => `Nobody here holds the ${cityName(p.city)} card.`, 'why.notObjective': 'This city is not an objective.', 'why.alreadySecured': 'Objective already secured.',
        'why.objectiveNotHeld': 'You must control the objective and it must be free of enemies.', 'why.needRegionCards': p => `Need ${p.n} ${p.rname} cards.`,
        'why.noEnemyNear': 'No enemies here or in neighbouring cities.', 'why.noTarget': 'No valid target.', 'why.needColourCard': 'Need a card of the region you are in.',
        'why.noEnemyRegion': 'No enemies in this region.', 'why.noRole': 'Your role has no special action.', 'why.notAdjacent': 'City not reachable.', 'why.cannotSail': 'Cannot sail there.',
        'why.generic': 'Not possible.', 'why.waitInvasion': 'Wait for the enemy phase to end.',
        'rules': `<h3>How to play</h3>
        <p>Cooperative: all commanders win or lose together. The enemy has no player: it moves with a deck of cards, like the diseases in <em>Pandemic</em>.</p>
        <h4>GOALS</h4><ul><li><b>Allies:</b> reach the ★ objectives, capture them and <b>secure</b> them (3 cards of their region). You win when enough are secured, including the capital (2, 3 or 4 depending on difficulty). You lose if the deck runs out, morale collapses or you lose every city.</li>
        <li><b>Axis:</b> hold the ♛ capital until the commanders' deck runs out (the end of the year), or throw every Allied unit back into the sea. You lose if the capital falls or morale collapses.</li></ul>
        <h4>THE TURN</h4><ul><li><b>4 actions</b> (repeats allowed).</li><li><b>Draw 2 cards.</b> A Counter-attack / Landing card raises the enemy rate, puts 3 units on the city of the bottom enemy card and shuffles the enemy discard back on top.</li><li><b>Enemy phase:</b> flip as many cards as the rate.</li></ul>
        <h4>ACTIONS</h4><ul>
        <li><b>Move</b> to a connected city with up to 3 divisions. Entering an enemy-free city with divisions <b>captures</b> it and your insignia appears.</li>
        <li><b>Train:</b> along railways, through your own clear cities, to any connected station.</li>
        <li><b>Railway:</b> lay a segment from your city to a road-connected city (as in Pandemic Iberia). Enemy breakthroughs cut railways.</li>
        <li><b>Ship:</b> port to port in the same sea, discarding a card of the destination's region.</li>
        <li><b>HQ:</b> discard the city's card to build a headquarters (max 6).</li>
        <li><b>Reinforce:</b> in an HQ city, add divisions equal to the rate.</li>
        <li><b>Battle:</b> one die per division (max 3). Faces: lose 1 · eliminate 1 (×2) · eliminate 1 &amp; lose 1 · eliminate 2 &amp; lose 1 · ★ role power.</li>
        <li><b>Liaison:</b> give or take your city's card with a commander in the same city.</li>
        <li><b>Secure</b> (Allies) / <b>Counter-offensive</b> (Axis): the decisive move, paid with a set of region cards.</li></ul>
        <h4>THE ENEMY</h4><ul>
        <li>The enemy advances along its <b>lines</b> (toggle with ➶): a city can be hit only if it already holds that enemy or the previous city on the line does; otherwise the hit falls back.</li>
        <li><b>Defence:</b> an enemy unit entering a city with your divisions is stopped. With a commander or HQ there you lose 1 division, otherwise they are <b>encircled</b> and all lost.</li>
        <li>An enemy unit entering one of your undefended cities <b>captures</b> it: the insignia changes and any HQ is lost.</li>
        <li>A <b>4th unit</b> of the same type causes a <b>breakthrough</b>: it cuts railways, spills into neighbouring cities and, if it threatens one of your cities, lowers morale.</li></ul>
        <h4>EVENTS</h4><p>Gold cards can be played at any time except during the enemy phase, by any commander, at no action cost.</p>`,
        'rules.ok': 'Yes, sir!',
      },
    },
  };
  const X = () => T[lang];
  function t(key, p = {}) {
    let v = X().s[key]; if (v === undefined) v = T.en.s[key];
    if (v === undefined) return key;
    return typeof v === 'function' ? v(p) : v;
  }
  function tr(s) {
    if (!s) return '';
    const i = s.indexOf('|');
    if (i < 0) return t(s);
    let p = {}; try { p = JSON.parse(s.slice(i + 1)); } catch (e) { /* ignore */ }
    if (p.r) p.rname = I.region(p.r);
    return t(s.slice(0, i), p);
  }
  // enrich engine log params with names
  function logText(e) {
    const p = Object.assign({}, e.p);
    if (p.role) p.role = I.roleName(p.role);
    if (p.from && D.ROLES[p.from]) p.from = I.roleName(p.from);
    if (p.to && D.ROLES[p.to]) p.to = I.roleName(p.to);
    if (p.f) p.fname = X().forces[p.f];
    if (p.nation) p.nname = X().nations[p.nation];
    if (p.e) p.name = I.eventName(p.e);
    if (p.scen) { p.scenName = X().scens[p.scen]; p.sideName = X().sides[p.side]; }
    let key = e.key;
    if (key === 'log.esc') key = 'log.esc.' + (p.side || ctx.side);
    return t(key, p);
  }
  const I = {
    t, tr, logText, cap,
    get lang() { return lang; }, setLang(l) { lang = T[l] ? l : 'it'; },
    setCtx(side, scen) { ctx = { side, scen }; },
    force: f => X().forces[f], forceShort: f => X().forcesShort[f], nation: n => X().nations[n],
    region: r => X().regions[ctx.scen][r], regionOf: (scen, r) => X().regions[scen][r],
    side: s => X().sides[s], sideDesc: s => X().sideDesc[s], scen: s => X().scens[s], scenDesc: s => X().scenDesc[s],
    level: l => X().levels[l][0], levelDesc: l => X().levels[l][1],
    roleName: (r, side = ctx.side) => (X().roles[side][r] || X().roles.allies[r] || X().roles.axis[r])[0],
    roleText: (r, side = ctx.side) => (X().roles[side][r] || [r, []])[1],
    roleAction: r => X().roleActions[r],
    eventName: (e, side = ctx.side) => X().events[side][e], eventText: e => X().eventText[e],
  };
  if (typeof module !== 'undefined') module.exports = I; else root.I18N = I;
})(typeof window !== 'undefined' ? window : globalThis);
