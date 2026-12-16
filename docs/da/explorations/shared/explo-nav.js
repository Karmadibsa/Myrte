/* Barre d'exploration (hors univers) : passer d'un univers à l'autre, revenir au comparatif. */
(function () {
  'use strict';
  var list = [
    { file: '1-carnet.html', name: 'Carnet' },
    { file: '2-balise.html', name: 'Balise' },
    { file: '3-myrte.html', name: 'Myrte' },
    { file: '4-piste.html', name: 'Piste' },
  ];
  var here = location.pathname.split('/').pop();
  var i = list.findIndex(function (u) { return u.file === here; });
  if (i < 0) return;
  var prev = list[(i + list.length - 1) % list.length];
  var next = list[(i + 1) % list.length];

  var css = '' +
    '.xnav{position:fixed;left:12px;bottom:12px;z-index:9999;display:flex;align-items:center;gap:2px;padding:4px;' +
    'background:#111;color:#f2f2f2;border-radius:999px;font:500 13px/1 system-ui,sans-serif;box-shadow:0 1px 2px #0006,0 8px 24px #0003}' +
    '.xnav a,.xnav button{all:unset;cursor:pointer;display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border-radius:999px;color:inherit}' +
    '.xnav a:hover,.xnav button:hover{background:#ffffff1f}.xnav a:focus-visible,.xnav button:focus-visible{outline:2px solid #fff;outline-offset:1px}' +
    '.xnav b{padding:0 10px;font-weight:650}.xnav .sep{width:1px;height:18px;background:#ffffff33;margin:0 4px}' +
    '@media (max-width:520px){.xnav .hide-s{display:none}}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var nav = document.createElement('nav');
  nav.className = 'xnav';
  nav.setAttribute('aria-label', 'Explorations de direction artistique');
  nav.innerHTML =
    '<a href="' + prev.file + '" aria-label="Univers précédent : ' + prev.name + '">‹</a>' +
    '<b>' + (i + 1) + '/4 · ' + list[i].name + '</b>' +
    '<a href="' + next.file + '" aria-label="Univers suivant : ' + next.name + '">›</a>' +
    '<span class="sep" aria-hidden="true"></span>' +
    '<a href="../planches.html#u' + (i + 1) + '">Donner mon avis</a>' +
    '<button type="button" class="hide-s" data-x="reset">Réinitialiser</button>';
  nav.querySelector('[data-x="reset"]').addEventListener('click', function () { window.MYRTE && MYRTE.actions.reset(); });
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(nav); });
})();
