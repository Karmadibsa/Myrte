/*
 * Comportement commun de l'application dans les explorations : onglets, tiroirs,
 * conditions du jour, annulation, coup de mou, focus clavier.
 * Chaque univers fournit ses gabarits : shell, today, goals, circle, bilan, sheet.
 */
(function () {
  'use strict';

  function mount(root, tpl, opts) {
    opts = opts || {};
    var ui = { tab: opts.tab || 'today', sheet: null, toast: null, lastFocus: null };
    var toastTimer = null;

    function ctx() {
      return {
        M: MYRTE, s: MYRTE.state, ic: MYRTE_ICON, ui: ui,
        flow: MYRTE.flow(), wk: MYRTE.weekProgress(),
      };
    }

    function render() {
      var scroller = root.querySelector('[data-scroll]');
      var top = scroller ? scroller.scrollTop : 0;
      var c = ctx();
      root.innerHTML = tpl.shell(c, tpl[ui.tab](c), ui.sheet ? tpl.sheet(c) : '', ui.toast ? tpl.toast(c) : '');
      var sc = root.querySelector('[data-scroll]');
      if (sc && !ui.resetScroll) sc.scrollTop = top;
      ui.resetScroll = false;
      if (ui.sheet && ui.focusSheet) {
        ui.focusSheet = false;
        var first = root.querySelector('[data-sheet] button, [data-sheet] textarea');
        if (first) first.focus();
      }
      if (opts.after) opts.after(root, c);
    }

    function showToast(text, undo) {
      ui.toast = { text: text, undo: !!undo };
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { ui.toast = null; render(); }, 6000);
    }

    function openSheet(kind) {
      ui.lastFocus = document.activeElement;
      ui.sheet = { kind: kind, conds: [] };
      ui.focusSheet = true;
      render();
    }
    function closeSheet() {
      ui.sheet = null;
      render();
      var back = ui.lastFocus && root.querySelector('[data-kind="' + (ui.lastFocus.getAttribute && ui.lastFocus.getAttribute('data-kind')) + '"]');
      if (back) back.focus();
    }

    var messages = {
      planB: 'Séance sauvée : Plan B jeudi 7:00.',
      adapt: 'Séance adaptée et comptée.',
      rest: 'Repos choisi. Rien n’est perdu.',
    };

    root.addEventListener('click', function (e) {
      var el = e.target.closest('[data-tab],[data-act],[data-cond],[data-feel]');
      if (!el || !root.contains(el)) return;
      if (el.hasAttribute('data-tab')) {
        ui.tab = el.getAttribute('data-tab'); ui.sheet = null; ui.resetScroll = true; render();
        var t = root.querySelector('[data-tab="' + ui.tab + '"]'); if (t) t.focus();
        return;
      }
      if (el.hasAttribute('data-cond')) {
        var id = el.getAttribute('data-cond'), list = ui.sheet.conds, at = list.indexOf(id);
        if (at >= 0) list.splice(at, 1); else list.push(id);
        render();
        var again = root.querySelector('[data-cond="' + id + '"]'); if (again) again.focus();
        return;
      }
      if (el.hasAttribute('data-feel')) {
        MYRTE.actions.feeling(Number(el.getAttribute('data-feel')));
        var f = root.querySelector('[data-feel="' + el.getAttribute('data-feel') + '"]'); if (f) f.focus();
        return;
      }
      var act = el.getAttribute('data-act');
      if (act === 'done') { showToast('Séance faite. Bravo pour la régularité.', true); MYRTE.actions.done(); }
      else if (act === 'sheet') { openSheet(el.getAttribute('data-kind')); }
      else if (act === 'close') { closeSheet(); }
      else if (act === 'confirm') {
        var k = ui.sheet.kind, conds = ui.sheet.conds.slice();
        ui.sheet = null;
        showToast(messages[k], true);
        MYRTE.actions[k](conds);
      }
      else if (act === 'undo') { ui.toast = null; MYRTE.actions.undo(); }
      else if (act === 'dismiss') { ui.toast = null; render(); }
      else if (act === 'boost') {
        var area = root.querySelector('[data-boost]');
        var text = area ? area.value.trim() : '';
        if (!text) { if (area) { area.setAttribute('aria-invalid', 'true'); area.focus(); } return; }
        var toFriends = ui.sheet.kind === 'sos';
        ui.sheet = null;
        if (toFriends) { showToast('Prisca et Marie ont reçu votre message.', false); MYRTE.actions.sos(text); }
        else { showToast('Message envoyé à Prisca.', false); MYRTE.actions.boost(text); }
      }
      else if (act === 'reset') { ui.toast = null; MYRTE.actions.reset(); }
    });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && ui.sheet) { e.stopPropagation(); closeSheet(); }
      if (e.key === 'Tab' && ui.sheet) {
        var f = root.querySelectorAll('[data-sheet] button, [data-sheet] textarea');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    MYRTE.subscribe(render);
    return { render: render, go: function (tab) { ui.tab = tab; ui.resetScroll = true; render(); } };
  }

  /* Petits utilitaires partagés par les gabarits */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function condLabel(id) {
    var c = MYRTE.conditions.find(function (x) { return x.id === id; });
    return c ? c.label : id;
  }
  var condIcon = { weather: 'rain', work: 'clock', fatigue: 'battery', discomfort: 'bandage' };
  var sheetCopy = {
    planB: { title: 'Passer au Plan B', lead: 'Votre version de secours est prête. Qu’est-ce qui coince aujourd’hui ?', cta: 'Confirmer le Plan B' },
    adapt: { title: 'Adapter la séance', lead: 'Plus courte ou plus douce, elle compte quand même. Qu’est-ce qui coince ?', cta: 'Valider la séance adaptée' },
    rest: { title: 'Choisir le repos', lead: 'Un repos choisi n’est pas un échec. Vous pouvez dire pourquoi, ou non.', cta: 'Confirmer le repos' },
  };

  window.MYRTE_APP = { mount: mount, esc: esc, condLabel: condLabel, condIcon: condIcon, sheetCopy: sheetCopy };
})();
