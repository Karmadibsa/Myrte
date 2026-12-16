/*
 * Itération 3 — coque commune aux univers de direction artistique.
 * Données, état, actions, 4 onglets, tiroirs (Plan B, Adapter, Repos, Coup de mou, répondre),
 * réactions du cercle, valeurs privées, thème, toast et animations d'entrée.
 * Chaque univers fournit sa mise en page : window.U = { today(c), goals(c), circle(c), bilan(c), after(c, tab) }
 * et habille les tiroirs avec ses propres variables (--card, --ink, --soft, --line, --f-head).
 * Pas de plante : l'effort se lit comme un cumul qui ne redescend jamais (issue #47, 14 déc. 2026).
 */
(function () {
  'use strict';
  var M = window.MYRTE, baseIc = window.MYRTE_ICON, html = document.documentElement;
  var SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>';
  function ic(name, o) {
    if (name !== 'sun') return baseIc(name, o);
    return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">' + SUN + '</svg>';
  }

  /* Les 4 semaines d'Axel, cohérentes avec le flux du moteur commun (8 faites, 2 Plan B, 2 adaptées, 1 repos, 1 annulée). */
  var SESS = [
    { j: 1, st: 'done', min: 30 }, { j: 3, st: 'planb', min: 30 }, { j: 5, st: 'cancelled', min: 0 }, { j: 6, st: 'done', min: 45 },
    { j: 8, st: 'done', min: 30 }, { j: 10, st: 'adapted', min: 25 }, { j: 12, st: 'done', min: 40 }, { j: 13, st: 'done', min: 65 },
    { j: 15, st: 'done', min: 30 }, { j: 17, st: 'planb', min: 30 }, { j: 18, st: 'rest', min: 0 }, { j: 19, st: 'adapted', min: 30 }, { j: 20, st: 'done', min: 60 },
    { j: 22, st: 'done', min: 30 }
  ];
  var HELD = { done: 1, planb: 1, adapted: 1 }, TODAY_MIN = { done: 45, planb: 30, adapted: 25 };
  var COND_IC = { weather: 'rain', work: 'clock', fatigue: 'battery', discomfort: 'bandage' };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + ' h ' + (r < 10 ? '0' : '') + r : r + ' min'; }

  var ui = { tab: 'today', sheet: null, showPrivate: false, reacted: {}, seg: { goals: 0, circle: 0, bilan: 0 } };
  var TABS = ['today', 'goals', 'circle', 'bilan'];
  var h0 = location.hash.slice(1); if (TABS.indexOf(h0) >= 0) ui.tab = h0;

  function condLabel(id) { var c = M.conditions.filter(function (x) { return x.id === id; })[0]; return c ? c.label : id; }
  function ctx() {
    var s = M.state, all = SESS.slice();
    if (s.today !== 'pending') all.push({ j: 24, st: s.today, min: TODAY_MIN[s.today] || 0, today: true });
    var weeks = [0, 1, 2, 3].map(function (w) {
      var list = all.filter(function (x) { return Math.floor((x.j - 1) / 7) === w; });
      return { label: 'S' + (w + 1), list: list, min: list.reduce(function (a, x) { return a + (HELD[x.st] ? x.min : 0); }, 0), held: list.filter(function (x) { return HELD[x.st]; }).length };
    });
    var cum = 0; weeks.forEach(function (w) { cum += w.min; w.cum = cum; });
    return {
      M: M, s: s, t: M.today, ui: ui, seg: ui.seg,
      week: M.week.map(function (d) { return Object.assign({}, d, { st: d.isToday ? s.today : d.status }); }),
      weeks: weeks, total: cum,
      held: all.filter(function (x) { return HELD[x.st]; }).length,
      saved: all.filter(function (x) { return x.st === 'planb' || x.st === 'adapted'; }).length,
      flow: M.flow(), result: RESULT[s.today] || null,
      goals: M.goals, circle: M.circle,
      conditions: s.conditions.map(function (id) { return { id: id, icon: COND_IC[id], label: condLabel(id) }; }),
      repere: { label: 'Monter 3 étages sans être essoufflé', pts: [[0, 5], [14, 7], [23, 7.5]], target: 8 },
      body: { kg: '77,1 kg', kg0: '78,4 kg', cm: '86 cm', cm0: '88 cm' },
      fmt: fmt, ic: ic, esc: esc
    };
  }

  var RESULT = {
    done: { icon: 'check', title: 'Fait comme prévu', text: '45 minutes de plus à votre cumul.' },
    planb: { icon: 'branch', title: 'Sauvée par le Plan B', text: 'Jeudi 7:00, footing souple de 30 min. Elle compte.' },
    adapted: { icon: 'sliders', title: 'Adaptée', text: 'Plus courte ou plus douce : elle compte.' },
    rest: { icon: 'moon', title: 'Repos choisi', text: 'Écouter son corps fait partie du plan. On reprend vendredi.' }
  };

  /* ---------- Sankey : données du moteur commun, couleurs portées par des classes st-* ---------- */
  function sankey(o) {
    var L = M.sankeyLayout({ width: o.w - o.left - o.right, height: o.h, nodeWidth: o.node || 6, gap: o.gap || 10 }), out = '';
    L.links.forEach(function (l, i) {
      out += '<path class="sk-link st-' + l.target + '" style="--i:' + i + '" d="' + M.linkPath({ sx: l.sx + o.left, sy: l.sy, tx: l.tx + o.left, ty: l.ty }) + '" stroke-width="' + Math.max(2, l.thickness - 1).toFixed(1) + '"/>';
    });
    function nodes(list, side) {
      list.forEach(function (n) {
        out += '<rect class="sk-node st-' + n.id + '" x="' + (n.x + o.left) + '" y="' + n.y.toFixed(1) + '" width="' + n.w + '" height="' + Math.max(2, n.h).toFixed(1) + '" rx="' + (o.r == null ? 2 : o.r) + '"/>';
        var x = side === 'l' ? n.x + o.left - 8 : side === 'r' ? n.x + o.left + n.w + 8 : n.x + o.left + n.w / 2;
        var y = side === 'm' ? n.y - 7 : n.y + n.h / 2 + 4;
        out += '<text class="sk-label" x="' + x + '" y="' + y.toFixed(1) + '" text-anchor="' + (side === 'l' ? 'end' : side === 'r' ? 'start' : 'middle') + '">' + esc(n.label) + ' <tspan class="sk-num">' + n.value + '</tspan></text>';
      });
    }
    nodes(L.nodes.sources, 'l'); nodes(L.nodes.mids, 'm'); nodes(L.nodes.outs, 'r');
    var f = L.flow.outcomes;
    return '<svg class="sankey" viewBox="0 0 ' + o.w + ' ' + (o.h + 24) + '" role="img" aria-label="Du prévu au réel : ' + f.done + ' faites, ' + f.planb + ' sauvées par le Plan B, ' + f.adapted + ' adaptées, ' + f.rest + ' repos choisi, ' + f.cancelled + ' annulée"><g transform="translate(0 20)">' + out + '</g></svg>';
  }

  /* ---------- Rendu ---------- */
  var root = document.getElementById('view');
  function render() {
    var c = ctx();
    root.innerHTML = window.U[ui.tab](c);
    root.dataset.view = ui.tab;
    if (window.U.after) window.U.after(c, ui.tab);
    document.querySelectorAll('[data-tab]').forEach(function (b) { if (b.getAttribute('data-tab') === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    countUp();
  }
  function move(fn) { if (document.startViewTransition && !M.reducedMotion) document.startViewTransition(fn); else fn(); }
  function countUp() {
    root.querySelectorAll('[data-count]').forEach(function (el) {
      var to = Number(el.getAttribute('data-count')), suffix = el.getAttribute('data-suffix') || '';
      if (M.reducedMotion) { el.textContent = to + suffix; return; }
      var t0 = performance.now();
      (function step(t) { var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e) + suffix; if (k < 1) requestAnimationFrame(step); })(t0);
    });
  }

  var toastEl = document.getElementById('toast'), toastT;
  function toast(text, undo) {
    clearTimeout(toastT);
    toastEl.innerHTML = '<div class="toast" role="status"><span>' + esc(text) + '</span>' + (undo ? '<button type="button" data-act="undo">Annuler</button>' : '') + '</div>';
    toastT = setTimeout(function () { toastEl.innerHTML = ''; }, 5000);
  }

  /* ---------- Tiroirs ---------- */
  var layer = document.createElement('div'); layer.id = 'layer'; document.body.appendChild(layer);
  var appEl = document.querySelector('.app'), lastFocus = null;
  var COPY = {
    planB: ['Passer au Plan B', 'Votre version courte est prête. La séance comptera comme sauvée.', 'Confirmer le Plan B'],
    adapt: ['Adapter la séance', 'Plus courte, plus douce, ailleurs : elle compte quand même.', 'Valider l’adaptation'],
    rest: ['Choisir le repos', 'Écouter son corps fait partie du plan. Rien n’est perdu.', 'Je me repose ce soir']
  };
  var HOW = [['short', 'Plus courte'], ['soft', 'Plus douce'], ['place', 'Ailleurs'], ['other', 'Autre sport']];
  function sheetHTML() {
    var k = ui.sheet.kind, t = M.today, body;
    if (k === 'sos' || k === 'sos-reply') {
      var reply = k === 'sos-reply';
      body = '<h2 id="sh">' + (reply ? 'Un mot pour Prisca' : 'Prévenir mes proches') + '</h2><p class="lead">' + (reply ? 'Vos mots, pas un message tout fait.' : 'Seuls Prisca et Marie le verront. Pas de pression, juste un signe.') + '</p>' +
        '<label class="q" for="msg">Votre message</label><textarea id="msg" rows="3" placeholder="' + (reply ? 'Même 20 minutes, ça compte…' : 'Pas la forme ce soir…') + '" aria-describedby="msg-err"></textarea><p class="err" id="msg-err" role="alert"></p>' +
        '<div class="row"><button class="btn-main" type="button" data-act="send">' + ic('send') + 'Envoyer</button><button class="btn-quiet" type="button" data-act="close">Fermer</button></div>';
    } else {
      var c = COPY[k];
      body = '<h2 id="sh">' + c[0] + '</h2><p class="lead">' + c[1] + '</p>' +
        (k === 'planB' ? '<div class="plan">' + ic('branch') + '<span><b>' + esc(t.planB.when) + ' · ' + esc(t.planB.title) + '</b>' + t.planB.minutes + ' min · ' + String(t.planB.km).replace('.', ',') + ' km · ' + esc(t.planB.note) + '</span></div>' : '') +
        (k === 'adapt' ? '<p class="q">Comment ?</p><div class="picks" role="group" aria-label="Type d’adaptation">' + HOW.map(function (a) { return '<button type="button" data-how="' + a[0] + '" aria-pressed="' + (ui.sheet.how === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div>' : '') +
        '<p class="q">Ce qui coince aujourd’hui <small>facultatif</small></p><div class="picks" role="group" aria-label="Conditions du jour">' + M.conditions.map(function (x) {
          return '<button type="button" data-cond="' + x.id + '" aria-pressed="' + (ui.sheet.conds.indexOf(x.id) >= 0) + '">' + ic(COND_IC[x.id]) + esc(x.label) + '</button>';
        }).join('') + '</div>' +
        '<div class="row"><button class="btn-main' + (k === 'planB' ? ' is-planb' : '') + '" type="button" data-act="confirm">' + c[2] + '</button><button class="btn-quiet" type="button" data-act="close">Annuler</button></div>';
    }
    return '<div class="veil" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh"><span class="grab" aria-hidden="true"></span>' + body + '</div>';
  }
  function openSheet(kind) {
    lastFocus = document.activeElement;
    ui.sheet = { kind: kind, conds: [], how: null };
    layer.className = 'open'; layer.innerHTML = sheetHTML();
    appEl.inert = true;
    var f = layer.querySelector('textarea, .sheet button'); if (f) f.focus();
  }
  function closeSheet(after) {
    if (!ui.sheet) return;
    ui.sheet = null; layer.className = 'closing'; appEl.inert = false;
    setTimeout(function () { layer.innerHTML = ''; layer.className = ''; if (after) after(); else if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }, M.reducedMotion ? 0 : 200);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.sheet) closeSheet();
    if (e.key === 'Tab' && ui.sheet) {
      var f = layer.querySelectorAll('button, textarea'), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Actions ---------- */
  function act(fn, msg) { move(function () { fn(); render(); }); toast(msg, true); }
  function setTheme(v) {
    var apply = function () {
      html.dataset.theme = v; try { localStorage.setItem('myrte-it3-theme', v); } catch (e) { /* rien */ }
      document.querySelectorAll('[data-act="theme"]').forEach(function (b) { b.setAttribute('aria-pressed', String(v === 'night')); b.setAttribute('aria-label', v === 'night' ? 'Passer en thème Jour' : 'Passer en thème Soir'); b.innerHTML = ic(v === 'night' ? 'sun' : 'moon'); });
      render();
    };
    if (document.startViewTransition && !M.reducedMotion && root.innerHTML) document.startViewTransition(apply); else apply();
  }

  document.addEventListener('click', function (e) {
    var tb = e.target.closest('[data-tab]');
    if (tb) { var tab = tb.getAttribute('data-tab'); if (tab !== ui.tab) { ui.tab = tab; history.replaceState(null, '', '#' + tab); move(function () { render(); root.scrollTop = 0; }); } return; }
    var cd = e.target.closest('[data-cond]');
    if (cd && ui.sheet) { var id = cd.getAttribute('data-cond'), l = ui.sheet.conds, at = l.indexOf(id); if (at >= 0) l.splice(at, 1); else l.push(id); cd.setAttribute('aria-pressed', String(at < 0)); return; }
    var hw = e.target.closest('[data-how]');
    if (hw && ui.sheet) { var k = hw.getAttribute('data-how'); ui.sheet.how = ui.sheet.how === k ? null : k; layer.querySelectorAll('[data-how]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-how') === ui.sheet.how)); }); return; }
    var el = e.target.closest('[data-act]'); if (!el) return;
    var a = el.getAttribute('data-act');
    if (a === 'theme') setTheme(html.dataset.theme === 'night' ? 'day' : 'night');
    else if (a === 'done') act(function () { M.actions.done(); }, 'Bravo. 45 min de plus à votre cumul.');
    else if (a === 'sheet') openSheet(el.getAttribute('data-kind'));
    else if (a === 'close') closeSheet();
    else if (a === 'confirm') {
      var kind = ui.sheet.kind, conds = ui.sheet.conds.slice();
      var msg = { planB: 'Sauvée par le Plan B. Elle compte.', adapt: 'Adaptée, et comptée.', rest: 'Repos choisi. Rien ne se perd.' }[kind];
      closeSheet(function () { act(function () { M.actions[kind](conds); }, msg); });
    } else if (a === 'send') {
      var ta = layer.querySelector('#msg'), v = ta.value.trim(), kd = ui.sheet.kind;
      if (!v) { ta.setAttribute('aria-invalid', 'true'); layer.querySelector('#msg-err').textContent = 'Écrivez quelques mots avant d’envoyer.'; ta.focus(); return; }
      closeSheet(function () { if (kd === 'sos') { M.actions.sos(v); toast('Prisca et Marie ont reçu votre message.'); } else { move(function () { M.actions.boost(v); render(); }); toast('Message envoyé à Prisca.'); } });
    }
    else if (a === 'undo' || a === 'undo-inline') { toastEl.innerHTML = ''; move(function () { M.actions.undo(); render(); }); }
    else if (a === 'private') { ui.showPrivate = !ui.showPrivate; render(); var p = root.querySelector('[data-act="private"]'); if (p) p.focus(); }
    else if (a === 'react') { var pid = el.getAttribute('data-id'); ui.reacted[pid] = !ui.reacted[pid]; render(); var r = root.querySelector('[data-act="react"][data-id="' + pid + '"]'); if (r) r.focus(); }
    else if (a === 'seg') { var key = el.getAttribute('data-seg'), i = Number(el.getAttribute('data-i')); if (ui.seg[key] !== i) { ui.seg[key] = i; move(render); } }
  });

  /* ---------- Tiroir : mise en page commune, couleurs de l'univers ---------- */
  var css = document.createElement('style');
  css.textContent =
    '#layer{position:fixed;inset:0;z-index:40;pointer-events:none}' +
    '#layer.open,#layer.closing{pointer-events:auto}' +
    '#layer .veil{position:absolute;inset:0;background:rgba(10,12,18,.42);animation:it3-fade .25s ease both}' +
    '#layer .sheet{position:absolute;right:20px;top:20px;bottom:20px;width:min(460px,calc(100vw - 40px));overflow:auto;background:var(--card);color:var(--ink);border-radius:var(--r,18px);padding:28px 26px 24px;box-shadow:0 30px 80px -20px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:6px;animation:it3-in .38s cubic-bezier(.2,.9,.25,1.05) both}' +
    '#layer.closing .veil{animation:it3-fade .2s ease reverse both}#layer.closing .sheet{animation:it3-in .2s ease reverse both}' +
    '#layer .grab{display:none}' +
    '#layer h2{font:800 1.75rem/1.05 var(--f-head);letter-spacing:-.01em}' +
    '#layer .lead{color:var(--soft);margin-bottom:10px}' +
    '#layer .q{display:block;font:700 .9375rem/1.2 var(--f-head);margin-top:14px}#layer .q small{font-weight:400;color:var(--soft)}' +
    '#layer .picks{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}' +
    '#layer .picks button{appearance:none;cursor:pointer;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:none;color:var(--ink);display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:.9375rem;transition:background-color .2s,border-color .2s,color .2s}' +
    '#layer .picks button .ic{width:18px;height:18px}' +
    '#layer .picks button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--card)}' +
    '#layer .plan{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:start;padding:14px 16px;border-radius:14px;background:var(--st-planb-wash);color:var(--st-planb);font-size:.9375rem}#layer .plan b{display:block}' +
    '#layer textarea{width:100%;margin-top:8px;padding:12px 14px;border-radius:12px;border:1.5px solid var(--line);background:none;color:var(--ink);font:inherit;resize:vertical;min-height:96px}' +
    '#layer textarea[aria-invalid="true"]{border-color:var(--st-cancelled)}#layer .err{color:var(--st-cancelled);font-size:.875rem;min-height:1.2em}' +
    '#layer .row{display:grid;gap:8px;margin-top:auto;padding-top:20px}' +
    '#layer .btn-main{appearance:none;border:0;cursor:pointer;min-height:54px;border-radius:14px;background:var(--ink);color:var(--card);display:flex;align-items:center;justify-content:center;gap:10px;font:700 1.0625rem/1 var(--f-head)}' +
    '#layer .btn-main.is-planb{background:var(--st-planb);color:#fff}' +
    '[data-theme="night"] #layer .btn-main.is-planb{color:#120d2b}' +
    '#layer .btn-quiet{appearance:none;border:0;background:none;cursor:pointer;min-height:48px;color:var(--soft);font-weight:600;font-size:.9375rem;text-decoration:underline;text-underline-offset:4px}' +
    '@keyframes it3-fade{from{opacity:0}}@keyframes it3-in{from{opacity:0;transform:translateX(40px)}}' +
    '@media (max-width:899px){#layer .sheet{left:0;right:0;top:auto;bottom:0;width:auto;max-height:88dvh;border-radius:22px 22px 0 0;padding:14px 18px calc(18px + env(safe-area-inset-bottom));animation-name:it3-up}#layer .grab{display:block;width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px}#layer h2{font-size:1.5rem}}' +
    '@keyframes it3-up{from{transform:translateY(100%)}}' +
    '@media (prefers-reduced-motion:reduce){#layer .veil,#layer .sheet{animation:none!important}}';
  document.head.appendChild(css);

  window.IT3 = { ctx: ctx, render: render, sankey: sankey, toast: toast, ic: ic, esc: esc, fmt: fmt };
  var saved = null; try { saved = localStorage.getItem('myrte-it3-theme'); } catch (e) { /* rien */ }
  document.addEventListener('DOMContentLoaded', function () { setTheme(saved === 'night' ? 'night' : 'day'); });
})();
