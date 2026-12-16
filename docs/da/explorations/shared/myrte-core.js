/*
 * Myrte — moteur commun aux explorations de direction artistique.
 * Données fictives du « Cercle d'Axel » (CDC V2 §15.2), état partagé et calculs.
 * Aucune mise en page ici : chaque univers dessine ses propres écrans.
 */
(function () {
  'use strict';

  var today = {
    id: 'wed',
    dayShort: 'Mer',
    dayLong: 'Mercredi 9 décembre',
    time: '18:30',
    sport: 'Course à pied',
    tag: 'Endurance fondamentale',
    title: 'Blablarun Lunéville',
    minutes: 45,
    km: 7,
    place: 'Parc des Bosquets',
    social: 'En groupe · Lun&Run',
    company: ['Prisca', 'Thomas', 'Marie', '+3'],
    planB: {
      when: 'Jeudi 7:00',
      whenShort: 'Jeu 7:00',
      title: 'Footing souple en solo',
      minutes: 30,
      km: 4.5,
      note: 'Boucle du canal, frontale conseillée',
    },
  };

  var week = [
    { id: 'mon', dayShort: 'Lun', date: 7, title: 'Renfo haut du corps', detail: '30 min · tractions', status: 'done', sport: 'strength' },
    { id: 'tue', dayShort: 'Mar', date: 8, title: 'Repos', detail: '', status: 'off', sport: null },
    { id: 'wed', dayShort: 'Mer', date: 9, title: 'Blablarun Lunéville', detail: '45 min · 7 km', status: 'pending', sport: 'running', isToday: true },
    { id: 'thu', dayShort: 'Jeu', date: 10, title: 'Repos', detail: '', status: 'off', sport: null },
    { id: 'fri', dayShort: 'Ven', date: 11, title: 'Fractionné progressif', detail: '40 min · 7,5 km', status: 'planned', sport: 'running', planB: 'Sam 9:00 · EF souple 30 min' },
    { id: 'sat', dayShort: 'Sam', date: 12, title: 'Repos', detail: '', status: 'off', sport: null },
    { id: 'sun', dayShort: 'Dim', date: 13, title: 'Forêt de Mondon', detail: '65 min · 10 km · 280 m D+', status: 'planned', sport: 'trail', planB: 'Dim 15:00 · marche active 45 min avec Prisca' },
  ];

  var conditions = [
    { id: 'weather', label: 'Pluie / météo' },
    { id: 'work', label: 'Retard au travail' },
    { id: 'fatigue', label: 'Fatigue' },
    { id: 'discomfort', label: 'Légère gêne' },
  ];

  /* États : libellé + sens. Chaque univers leur donne couleur et forme. */
  var states = {
    done: { label: 'Fait', long: 'Fait comme prévu' },
    planb: { label: 'Plan B', long: 'Sauvée par le Plan B' },
    adapted: { label: 'Adaptée', long: 'Adaptée (plus courte ou plus douce)' },
    rest: { label: 'Repos choisi', long: 'Repos choisi' },
    cancelled: { label: 'Annulée', long: 'Annulée' },
    pending: { label: 'Prévue', long: 'Prévue' },
  };

  /* Mois S1 → S4, hors séance du jour (résolue en direct). */
  var baseFlow = {
    planned: 13,
    bonus: 1,
    clear: 8, // sans obstacle (dont la séance bonus)
    hurdles: 6, // imprévus
    outcomes: { done: 8, planb: 2, adapted: 2, rest: 1, cancelled: 1 },
    minutesKept: 128 * 5, // 10 h 40 maintenues
  };

  var goals = [
    { id: 'reg', kind: 'Régularité', title: 'Tenir 4 séances par semaine', value: 12, target: 16, unit: 'séances ce mois' },
    { id: 'pull', kind: 'Cap sportif', title: '3 tractions strictes', value: 2, target: 3, unit: 'tractions' },
    { id: 'run', kind: 'Cap sportif', title: '10 km en aisance respiratoire', value: 8, target: 10, unit: 'km' },
  ];

  var weeksBars = [
    { label: 'S1', done: 2, planb: 1, adapted: 0, rest: 0, cancelled: 1 },
    { label: 'S2', done: 3, planb: 0, adapted: 1, rest: 0, cancelled: 0 },
    { label: 'S3', done: 2, planb: 1, adapted: 1, rest: 1, cancelled: 0 },
    { label: 'S4', done: 1, planb: 0, adapted: 0, rest: 0, cancelled: 0 },
  ];

  var circle = {
    sos: {
      who: 'Prisca',
      initials: 'PM',
      closeFriend: true,
      ago: 'il y a 18 min',
      session: 'Course souple · 40 min',
      text: 'Grosse journée, zéro énergie. J’hésite à sortir pour mes 40 min ce soir.',
    },
    feed: [
      { who: 'Prisca', initials: 'PM', ago: 'hier, 19:40', kind: 'adapted', text: 'Séance raccourcie à 25 min au lieu de 40, après le message d’Axel. Et pas de culpabilité.', reactions: 4 },
      { who: 'Thomas', initials: 'TH', ago: 'hier, 12:05', kind: 'planb', text: 'Pluie à midi : Plan B tapis de course à la salle du boulot, 30 min.', reactions: 2 },
      { who: 'Lun&Run', initials: 'LR', ago: 'lundi', kind: 'group', text: 'Blablarun mercredi 18:30, parc des Bosquets. Allure conversation, tout le monde est bienvenu.', reactions: 6 },
    ],
    friends: [
      { who: 'Prisca', initials: 'PM', close: true, state: 'sos' },
      { who: 'Thomas', initials: 'TH', close: false, state: 'planb' },
      { who: 'Marie', initials: 'MA', close: true, state: 'done' },
      { who: 'Stéphane', initials: 'ST', close: false, state: 'pending' },
      { who: 'Océane', initials: 'OC', close: false, state: 'rest' },
    ],
  };

  /* ---------- État partagé ---------- */
  var KEY = 'myrte-da-state-v1';
  function initial() {
    return { today: 'pending', conditions: [], feeling: null, boostSent: null, sosSent: null, history: [] };
  }
  var state = initial();
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') state = Object.assign(initial(), saved);
  } catch (e) { /* stockage indisponible : on garde l'état initial */ }

  var listeners = [];
  function emit() {
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* rien */ }
    listeners.forEach(function (fn) { fn(state); });
  }
  function set(patch) {
    state.history.push({ today: state.today, conditions: state.conditions.slice(), feeling: state.feeling });
    if (state.history.length > 10) state.history.shift();
    Object.assign(state, patch);
    emit();
  }

  var actions = {
    done: function () { set({ today: 'done', conditions: [] }); },
    planB: function (conds) { set({ today: 'planb', conditions: conds || [] }); },
    adapt: function (conds) { set({ today: 'adapted', conditions: conds || [] }); },
    rest: function (conds) { set({ today: 'rest', conditions: conds || [] }); },
    feeling: function (v) { state.feeling = v; emit(); },
    boost: function (text) { state.boostSent = text; emit(); },
    sos: function (text) { state.sosSent = text; emit(); },
    undo: function () {
      var prev = state.history.pop();
      if (!prev) return;
      state.today = prev.today; state.conditions = prev.conditions; state.feeling = prev.feeling;
      emit();
    },
    reset: function () { state = initial(); emit(); },
  };

  /* ---------- Calculs ---------- */
  function flow() {
    var f = {
      planned: baseFlow.planned + 1,
      bonus: baseFlow.bonus,
      clear: baseFlow.clear,
      hurdles: baseFlow.hurdles,
      outcomes: Object.assign({}, baseFlow.outcomes),
      pending: 0,
    };
    var t = state.today;
    if (t === 'pending') { f.pending = 1; }
    else if (t === 'done') { f.clear += 1; f.outcomes.done += 1; }
    else { f.hurdles += 1; f.outcomes[t] += 1; }
    f.saved = f.outcomes.planb + f.outcomes.adapted;
    f.total = f.planned + f.bonus;
    return f;
  }

  function weekProgress() {
    var planned = week.filter(function (d) { return d.status !== 'off'; }).length;
    var done = week.filter(function (d) { return d.status === 'done'; }).length;
    if (state.today === 'done' || state.today === 'adapted') done += 1;
    var saved = state.today === 'planb' ? 1 : 0;
    return { planned: planned, done: done, saved: saved };
  }

  /*
   * Mise en page du diagramme de flux (3 colonnes).
   * Retourne des nœuds et des liens en coordonnées ; le dessin appartient à chaque univers.
   */
  function sankeyLayout(opts) {
    var w = opts.width, h = opts.height, gap = opts.gap || 10, nodeW = opts.nodeWidth || 10;
    var f = flow();
    var order = ['done', 'planb', 'adapted', 'rest', 'cancelled'];
    var total = f.total - f.pending;
    var usable = h - gap * (order.length - 1);
    var k = usable / total;
    var x0 = 0, x1 = (w - nodeW) / 2, x2 = w - nodeW;

    var sources = [
      { id: 'planned', label: 'Prévues', value: f.planned - f.pending },
      { id: 'bonus', label: 'Spontanées', value: f.bonus },
    ];
    var mids = [
      { id: 'clear', label: 'Sans obstacle', value: f.clear },
      { id: 'hurdles', label: 'Imprévus', value: f.hurdles },
    ];
    var outs = order.map(function (id) { return { id: id, label: states[id].label, value: f.outcomes[id] }; })
      .filter(function (n) { return n.value > 0; });

    function stack(nodes, x, spacing) {
      var totalH = nodes.reduce(function (s, n) { return s + n.value * k; }, 0) + spacing * (nodes.length - 1);
      var y = (h - totalH) / 2;
      nodes.forEach(function (n) { n.x = x; n.y = y; n.h = n.value * k; n.w = nodeW; n.out = 0; n.in = 0; y += n.h + spacing; });
    }
    stack(sources, x0, gap * 3);
    stack(mids, x1, gap * 3);
    stack(outs, x2, gap);

    var byId = {};
    sources.concat(mids, outs).forEach(function (n) { byId[n.id] = n; });
    var raw = [
      ['planned', 'clear', f.clear - f.bonus],
      ['bonus', 'clear', f.bonus],
      ['planned', 'hurdles', f.hurdles],
      ['clear', 'done', f.clear],
    ];
    ['planb', 'adapted', 'rest', 'cancelled'].forEach(function (id) {
      if (f.outcomes[id] > 0) raw.push(['hurdles', id, f.outcomes[id]]);
    });
    var links = raw.filter(function (r) { return r[2] > 0; }).map(function (r) {
      var s = byId[r[0]], t = byId[r[1]], th = r[2] * k;
      var l = { source: s.id, target: t.id, value: r[2], thickness: th,
        sx: s.x + s.w, sy: s.y + s.out + th / 2, tx: t.x, ty: t.y + t.in + th / 2 };
      s.out += th; t.in += th;
      return l;
    });
    return { nodes: { sources: sources, mids: mids, outs: outs }, links: links, flow: f };
  }

  function linkPath(l, curve) {
    var c = (l.tx - l.sx) * (curve == null ? 0.5 : curve);
    return 'M' + l.sx + ',' + l.sy + ' C' + (l.sx + c) + ',' + l.sy + ' ' + (l.tx - c) + ',' + l.ty + ' ' + l.tx + ',' + l.ty;
  }

  /* ---------- Liste d'attente (maquette : enregistrement local) ---------- */
  function joinWaitlist(email, consent) {
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
    if (!ok) return { ok: false, error: 'Adresse e-mail à vérifier (exemple : prenom@domaine.fr).' };
    if (!consent) return { ok: false, error: 'Cochez la case pour accepter d’être prévenu·e par e-mail.' };
    try {
      var list = JSON.parse(localStorage.getItem('myrte-da-waitlist') || '[]');
      list.push({ at: new Date().toISOString() });
      localStorage.setItem('myrte-da-waitlist', JSON.stringify(list));
    } catch (e) { /* rien */ }
    return { ok: true };
  }

  function fmtMinutes(m) {
    var h = Math.floor(m / 60), r = m % 60;
    return h ? h + ' h ' + (r < 10 ? '0' : '') + r : r + ' min';
  }

  window.MYRTE = {
    persona: { name: 'Axel', city: 'Lunéville', perWeek: 4 },
    today: today, week: week, conditions: conditions, states: states, goals: goals,
    weeksBars: weeksBars, circle: circle,
    get state() { return state; },
    subscribe: function (fn) { listeners.push(fn); fn(state); },
    actions: actions, flow: flow, weekProgress: weekProgress,
    sankeyLayout: sankeyLayout, linkPath: linkPath, joinWaitlist: joinWaitlist, fmtMinutes: fmtMinutes,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
})();
