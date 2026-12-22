/* Retour rapide (testeurs, site local) — bouton flottant sur /, /demo et /app.
   Un script autonome (sans React) pour fonctionner à l'identique sur les trois.
   Écrit dans .local-feedback/retours.json|md via /__local-feedback (voir local-feedback-plugin.mjs).
   Jamais chargé en production : injecté seulement par le serveur de développement. */
(function () {
  if (window.__myrteQuickFeedback) return;
  window.__myrteQuickFeedback = true;

  /* Serveur local : boucle locale, adresse du réseau privé (téléphone en Wi-Fi) ou nom en .local. */
  var host = location.hostname;
  var isLocal =
    ['localhost', '127.0.0.1', '[::1]'].indexOf(host) !== -1 ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
    /\.local$/.test(host);
  /* Sur le site publié, seulement quand l'application de la maquette est à l'écran : jamais sur la vitrine. */
  function allowedHere() {
    return isLocal || document.querySelector('.demo-app') !== null;
  }
  var ROOT_ID = 'myrte-qf-root';
  var state = { picking: false, target: null, shot: '', sentCount: 0, hover: null };

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      n.appendChild(c);
    });
    return n;
  }

  var css =
    '#' +
    ROOT_ID +
    '{all:initial;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '#' +
    ROOT_ID +
    ' *{box-sizing:border-box;font-family:inherit}' +
    '.qf-fab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:2147483000;min-height:48px;padding:0 10px 0 14px;border-radius:14px 0 0 14px;border:0;background:#4727a8;color:#fff;font:600 14px/1 system-ui,sans-serif;display:flex;gap:8px;align-items:center;cursor:pointer;box-shadow:0 4px 16px rgba(20,10,60,.35)}' +
    '.qf-badge{background:#f08a24;color:#1c1530;border-radius:10px;padding:2px 7px;font-size:12px;min-width:22px;text-align:center}' +
    '.qf-fab:focus-visible,.qf-btn:focus-visible,.qf-x:focus-visible{outline:3px solid #f08a24;outline-offset:2px}' +
    '.qf-panel{position:fixed;right:16px;top:50%;transform:translateY(-50%);max-height:calc(100vh - 32px);overflow:auto;z-index:2147483001;width:min(360px,calc(100vw - 32px));background:#fff;color:#1c1530;border-radius:16px;padding:16px;box-shadow:0 12px 40px rgba(20,10,60,.4);display:none;flex-direction:column;gap:12px;font-size:15px}' +
    '.qf-panel.open{display:flex}' +
    '.qf-head{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:16px}' +
    '.qf-x{min-width:44px;min-height:44px;border:0;background:none;font-size:22px;cursor:pointer;color:#1c1530}' +
    '.qf-where{background:#f1edfb;border-radius:10px;padding:10px;font-size:13px;line-height:1.4;word-break:break-word}' +
    '.qf-where b{display:block;font-size:12px;color:#4727a8;margin-bottom:2px}' +
    '.qf-row{display:flex;gap:8px;flex-wrap:wrap}' +
    '.qf-btn{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #c9bdf0;background:#fff;color:#4727a8;font:600 14px system-ui,sans-serif;cursor:pointer}' +
    '.qf-btn.primary{background:#4727a8;color:#fff;border-color:#4727a8;flex:1}' +
    '.qf-btn[disabled]{opacity:.5;cursor:default}' +
    '.qf-text{width:100%;min-height:96px;resize:vertical;border:1px solid #c9bdf0;border-radius:10px;padding:10px;font:15px/1.4 system-ui,sans-serif;color:#1c1530;background:#fff}' +
    '.qf-note{font-size:13px;color:#4a4066}' +
    '.qf-toast{position:fixed;right:16px;top:calc(50% - 90px);z-index:2147483002;background:#1c1530;color:#fff;padding:10px 14px;border-radius:10px;font-size:14px;display:none}' +
    '.qf-toast.open{display:block}' +
    '.qf-hl{position:fixed;z-index:2147482999;pointer-events:none;border:2px solid #f08a24;background:rgba(240,138,36,.12);border-radius:4px;display:none}' +
    '.qf-banner{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483003;background:#1c1530;color:#fff;border-radius:12px;padding:8px 8px 8px 14px;font-size:14px;display:none;gap:10px;align-items:center}' +
    '.qf-banner.open{display:flex}' +
    '@media (prefers-reduced-motion:no-preference){.qf-panel.open{animation:qfin .16s ease-out}@keyframes qfin{from{opacity:0}}}';

  var style = el('style');
  style.textContent = css;

  var root = el('div', { id: ROOT_ID });
  var fab = el('button', { class: 'qf-fab', type: 'button', 'aria-label': 'Laisser un retour' });
  var badge = el('span', { class: 'qf-badge', 'aria-hidden': 'true' });
  var COUNT_KEY = 'myrte.qf.count';
  function getCount() {
    try {
      return Number(localStorage.getItem(COUNT_KEY) || 0);
    } catch (e) {
      return 0;
    }
  }
  function paintFab() {
    fab.textContent = 'Retour ';
    badge.textContent = String(getCount());
    fab.appendChild(badge);
    fab.setAttribute('aria-label', 'Laisser un retour (' + getCount() + ' déjà envoyés)');
  }
  paintFab();
  var hl = el('div', { class: 'qf-hl' });
  var banner = el('div', { class: 'qf-banner', role: 'status' });
  var bannerText = el('span', { text: 'Touchez l’élément concerné' });
  var bannerNone = el('button', { class: 'qf-btn', type: 'button', text: 'Pas d’élément précis' });
  var bannerCancel = el('button', { class: 'qf-btn', type: 'button', text: 'Annuler' });
  banner.appendChild(bannerText);
  banner.appendChild(bannerNone);
  banner.appendChild(bannerCancel);

  var panel = el('div', { class: 'qf-panel', role: 'dialog', 'aria-label': 'Retour rapide' });
  var close = el('button', { class: 'qf-x', type: 'button', 'aria-label': 'Fermer', text: '×' });
  var head = el('div', { class: 'qf-head' }, [el('span', { text: 'Un retour rapide' }), close]);
  var where = el('div', { class: 'qf-where' });
  var pickBtn = el('button', { class: 'qf-btn', type: 'button', text: 'Choisir un autre élément' });
  var shotBtn = el('button', { class: 'qf-btn', type: 'button', text: 'Joindre une capture' });
  var text = el('textarea', {
    class: 'qf-text',
    placeholder: 'Qu’est-ce qui ne va pas, ou quelle idée ?',
    'aria-label': 'Votre retour',
  });
  var note = el('div', { class: 'qf-note' });
  var send = el('button', { class: 'qf-btn primary', type: 'button', text: 'Envoyer' });
  panel.appendChild(head);
  panel.appendChild(where);
  panel.appendChild(el('div', { class: 'qf-row' }, [pickBtn, shotBtn]));
  panel.appendChild(text);
  panel.appendChild(note);
  panel.appendChild(el('div', { class: 'qf-row' }, [send]));
  var toast = el('div', { class: 'qf-toast', role: 'status' });

  [style, fab, hl, banner, panel, toast].forEach(function (n) {
    root.appendChild(n);
  });

  function mount() {
    document.body.appendChild(root);
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  /* ---------- Identification de l'élément ---------- */
  function clip(s, n) {
    s = String(s || '')
      .replace(/\s+/g, ' ')
      .trim();
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
  function cssPath(node) {
    var parts = [];
    while (node && node.nodeType === 1 && node !== node.ownerDocument.body && parts.length < 6) {
      var seg = node.tagName.toLowerCase();
      var testid = node.getAttribute('data-testid');
      if (testid) {
        parts.unshift(seg + '[data-testid="' + testid + '"]');
        break;
      }
      if (node.id) {
        parts.unshift(seg + '#' + node.id);
        break;
      }
      var cls = (typeof node.className === 'string' ? node.className : '')
        .split(/\s+/)
        .filter(function (c) {
          return c && !/^qf-/.test(c);
        })
        .slice(0, 2)
        .join('.');
      if (cls) seg += '.' + cls;
      var parent = node.parentElement;
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (c) {
          return c.tagName === node.tagName;
        });
        if (same.length > 1) seg += ':nth-of-type(' + (same.indexOf(node) + 1) + ')';
      }
      parts.unshift(seg);
      node = node.parentElement;
    }
    return parts.join(' > ');
  }
  function sectionName(node) {
    var s = node.closest(
      'section,nav,header,footer,form,dialog,[role="dialog"],main,aside,[aria-label]',
    );
    if (!s) return '';
    var h = s.querySelector('h1,h2,h3');
    return clip(
      s.getAttribute('aria-label') || (h && h.textContent) || s.tagName.toLowerCase(),
      50,
    );
  }
  function screenName() {
    var frame = demoFrame();
    var h = ((frame && frame.contentDocument) || document).querySelector('main h1, h1');
    return clip((h && h.textContent) || document.title, 60);
  }
  function describe(node) {
    if (!node) return null;
    var inter =
      node.closest(
        'button,a,[role="button"],[role="tab"],input,select,textarea,label,summary,h1,h2,h3,img,svg',
      ) || node;
    var kind = inter.tagName.toLowerCase();
    /* Contenu saisi par la personne : jamais son texte, seulement « Contenu personnel ». */
    var personal = inter.closest('[data-user-content],[data-myrte-private]');
    var label = personal
      ? 'Contenu personnel'
      : kind === 'input' || kind === 'textarea' || kind === 'select'
        ? clip(inter.getAttribute('aria-label') || 'Champ', 70)
        : clip(
            inter.getAttribute('aria-label') ||
              inter.textContent ||
              inter.getAttribute('placeholder') ||
              '',
            70,
          );
    var zone = personal ? '' : sectionName(inter);
    var r = pageRect(inter);
    return {
      element_kind: kind,
      element_label: label,
      zone: zone,
      selector: cssPath(inter),
      rect: {
        x: Math.round(r.left),
        y: Math.round(r.top),
        w: Math.round(r.width),
        h: Math.round(r.height),
      },
    };
  }
  function pageInfo() {
    return {
      url:
        location.pathname +
        location.search +
        location.hash +
        (demoFrame() ? ' › ' + demoFrame().contentWindow.location.pathname : ''),
      screen: screenName(),
      zone:
        location.pathname.indexOf('/app') === 0
          ? 'App'
          : location.pathname.indexOf('/demo') === 0
            ? 'Maquette'
            : 'Vitrine',
      viewport: window.innerWidth + '×' + window.innerHeight,
      theme:
        document.documentElement.getAttribute('data-theme') ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
      userAgent: navigator.userAgent,
    };
  }

  function renderWhere() {
    var p = pageInfo();
    var t = state.target;
    where.textContent = '';
    where.appendChild(el('b', { text: 'Où vous êtes' }));
    var line = p.zone + ' · ' + p.url + ' · ' + p.screen;
    where.appendChild(el('div', { text: line }));
    where.appendChild(
      el('div', {
        text: t
          ? 'Élément : ' + (t.zone ? t.zone + ' → ' : '') + (t.element_label || t.element_kind)
          : 'Aucun élément précis (toute la page)',
      }),
    );
  }

  /* ---------- Sélection ---------- */
  /* La maquette affiche l'application dans un cadre de la même adresse : on y désigne aussi. */
  function demoFrame() {
    return document.querySelector('iframe[name^="myrte-demo:"]');
  }
  function eachDocument(run) {
    run(document);
    var frame = demoFrame();
    if (frame && frame.contentDocument) run(frame.contentDocument);
  }
  /* Position dans la page, même si le téléphone dessiné est réduit. */
  function pageRect(n) {
    var r = n.getBoundingClientRect();
    if (n.ownerDocument === document) return r;
    var frame = demoFrame();
    var box = frame.getBoundingClientRect();
    var k = box.width / frame.offsetWidth;
    return {
      left: box.left + r.left * k,
      top: box.top + r.top * k,
      width: r.width * k,
      height: r.height * k,
    };
  }
  function inOwnUi(n) {
    return n && n.closest && n.closest('#' + ROOT_ID);
  }
  function onMove(e) {
    var n = e.target;
    if (inOwnUi(n)) return;
    state.hover = n;
    var r = pageRect(n);
    hl.style.display = 'block';
    hl.style.left = r.left + 'px';
    hl.style.top = r.top + 'px';
    hl.style.width = r.width + 'px';
    hl.style.height = r.height + 'px';
  }
  function swallow(e) {
    if (inOwnUi(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
  }
  function onPick(e) {
    if (inOwnUi(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    state.target = describe(e.target);
    stopPicking();
    openPanel();
  }
  function onKey(e) {
    if (e.key === 'Escape') {
      stopPicking();
      openPanel();
    }
  }
  function startPicking() {
    state.picking = true;
    panel.classList.remove('open');
    banner.classList.add('open');
    eachDocument(function (d) {
      d.addEventListener('mousemove', onMove, true);
      d.addEventListener('click', onPick, true);
      ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchend'].forEach(function (t) {
        d.addEventListener(t, swallow, true);
      });
      d.addEventListener('keydown', onKey, true);
    });
  }
  function stopPicking() {
    state.picking = false;
    banner.classList.remove('open');
    hl.style.display = 'none';
    eachDocument(function (d) {
      d.removeEventListener('mousemove', onMove, true);
      d.removeEventListener('click', onPick, true);
      ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchend'].forEach(function (t) {
        d.removeEventListener(t, swallow, true);
      });
      d.removeEventListener('keydown', onKey, true);
    });
  }

  /* ---------- Panneau ---------- */
  function openPanel() {
    renderWhere();
    note.textContent = state.shot
      ? 'Capture jointe.'
      : 'Ne mettez aucune donnée personnelle dans le message.';
    shotBtn.textContent = state.shot ? 'Retirer la capture' : 'Joindre une capture';
    /* En ligne, le formulaire Netlify ne reçoit pas d'image : pas de capture proposée. */
    shotBtn.style.display = isLocal ? '' : 'none';
    panel.classList.add('open');
    text.focus();
  }
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('open');
    setTimeout(function () {
      toast.classList.remove('open');
    }, 2600);
  }

  fab.addEventListener('click', function () {
    if (panel.classList.contains('open')) {
      panel.classList.remove('open');
      return;
    }
    /* À l'ouverture, on propose tout de suite de désigner l'élément (le geste principal). */
    if (!state.target && !text.value) startPicking();
    else openPanel();
  });
  close.addEventListener('click', function () {
    panel.classList.remove('open');
  });
  pickBtn.addEventListener('click', startPicking);
  bannerNone.addEventListener('click', function () {
    state.target = null;
    stopPicking();
    openPanel();
  });
  bannerCancel.addEventListener('click', function () {
    stopPicking();
    openPanel();
  });

  shotBtn.addEventListener('click', function () {
    if (state.shot) {
      state.shot = '';
      note.textContent = '';
      shotBtn.textContent = 'Joindre une capture';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      note.textContent = 'Capture indisponible sur cet appareil.';
      return;
    }
    panel.classList.remove('open');
    /* Laisse le panneau se fermer avant de choisir l'onglet à capturer. */
    navigator.mediaDevices
      .getDisplayMedia({ video: true, preferCurrentTab: true })
      .then(function (stream) {
        var v = document.createElement('video');
        v.srcObject = stream;
        v.muted = true;
        return v.play().then(function () {
          return new Promise(function (res) {
            setTimeout(function () {
              var c = document.createElement('canvas');
              var scale = Math.min(1, 1400 / v.videoWidth);
              c.width = Math.round(v.videoWidth * scale);
              c.height = Math.round(v.videoHeight * scale);
              var g = c.getContext('2d');
              g.drawImage(v, 0, 0, c.width, c.height);
              if (state.target && state.target.rect) {
                var kx = c.width / window.innerWidth;
                var ky = c.height / window.innerHeight;
                var rr = state.target.rect;
                g.lineWidth = 4;
                g.strokeStyle = '#f08a24';
                g.strokeRect(rr.x * kx - 3, rr.y * ky - 3, rr.w * kx + 6, rr.h * ky + 6);
              }
              stream.getTracks().forEach(function (t) {
                t.stop();
              });
              res(c.toDataURL('image/jpeg', 0.7));
            }, 250);
          });
        });
      })
      .then(function (url) {
        state.shot = url;
        openPanel();
      })
      .catch(function () {
        openPanel();
        note.textContent = 'Capture annulée.';
      });
  });

  /* En ligne : le formulaire Netlify « myrte-feedback » (voir public/__forms.html), champs existants. */
  function netlifyBody(rec) {
    var el0 = rec.element;
    var fields = {
      'form-name': 'myrte-feedback',
      'bot-field': '',
      feedback_type: 'retour',
      title: rec.title,
      description: rec.message,
      details: '',
      severity: '',
      tester_name: '',
      target_screen: rec.page_zone + ' · ' + rec.page_url + ' · ' + rec.page_screen,
      target_type: el0 ? el0.element_kind : '',
      target_label: el0 ? (el0.zone ? el0.zone + ' → ' : '') + el0.element_label : '',
      target_selector: el0 ? el0.selector : '',
      target_rect: el0 ? JSON.stringify(el0.rect) : '',
      click_point: '',
      screenshot_included: 'Non',
      viewport_mode: rec.viewport,
      theme: rec.theme,
      persona: '',
      diagnostics_summary: '',
      app_version: 'maquette · retour rapide',
    };
    return Object.keys(fields)
      .map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(fields[k]);
      })
      .join('&');
  }

  send.addEventListener('click', function () {
    var msg = text.value.trim();
    if (!msg) {
      note.textContent = 'Écrivez quelques mots avant d’envoyer.';
      text.focus();
      return;
    }
    send.disabled = true;
    var p = pageInfo();
    var id = 'qf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var t = state.target;
    var record = {
      id: id,
      kind: 'quick',
      createdAt: new Date().toISOString(),
      message: msg,
      title: clip(msg, 60),
      page_url: p.url,
      page_screen: p.screen,
      page_zone: p.zone,
      viewport: p.viewport,
      theme: p.theme,
      user_agent: p.userAgent,
      element: t || null,
      /* Mêmes champs que les anciens retours : la vue chercheur (onglet Tests) les lit. */
      description: msg,
      feedback_type: 'idea',
      details: '',
      severity: 'Retour rapide',
      target_screen: p.zone + ' · ' + p.url + ' · ' + p.screen,
      target_type: t ? t.element_kind : 'general',
      target_label: t ? t.element_label || t.element_kind : 'Retour général',
      viewport_mode: p.viewport,
      app_version: 'maquette · retour rapide',
      target_breadcrumb:
        p.zone + ' → ' + p.screen + (t ? ' → ' + (t.element_label || t.element_kind) : ''),
    };
    if (state.shot) record.screenshot_data_url = state.shot;
    var request = isLocal
      ? fetch('/__local-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'quick', record: record }),
        })
      : fetch('/__forms.html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: netlifyBody(record),
        });
    request
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        state.sentCount += 1;
        try {
          localStorage.setItem(COUNT_KEY, String(getCount() + 1));
        } catch (e) {
          /* stockage indisponible */
        }
        paintFab();
        window.dispatchEvent(new CustomEvent('myrte:quick-feedback-sent', { detail: { id: id } }));
        text.value = '';
        state.target = null;
        state.shot = '';
        panel.classList.remove('open');
        showToast(
          'Retour envoyé (' + state.sentCount + ' cette session). Vous pouvez en faire un autre.',
        );
      })
      .catch(function () {
        note.textContent = 'Envoi impossible : vérifiez la connexion, puis réessayez.';
      })
      .then(function () {
        send.disabled = false;
      });
  });

  /* Une fois le panneau créé : masquer l'onglet hors de la maquette (site publié). */
  function syncVisibility() {
    fab.style.display = allowedHere() ? '' : 'none';
    if (!allowedHere()) panel.classList.remove('open');
  }
  syncVisibility();
  setInterval(syncVisibility, 700);
})();
