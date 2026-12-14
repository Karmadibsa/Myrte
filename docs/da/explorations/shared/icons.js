/* Jeu d'icônes utilitaires unique (trait, viewBox 24, currentColor). Chaque univers règle l'épaisseur en CSS. */
(function () {
  'use strict';
  var P = {
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    branch: '<path d="M6 20V10a4 4 0 0 1 4-4h8"/><path d="M15 3l3 3-3 3"/><path d="M6 20v-4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    sliders: '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/>',
    hand: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11"/><path d="M10 10V5a1.5 1.5 0 0 1 3 0v5"/><path d="M13 10V6a1.5 1.5 0 0 1 3 0v6"/><path d="M16 11a1.5 1.5 0 0 1 3 0v2a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L4 14.5a1.6 1.6 0 0 1 2.6-1.8L8 14"/>',
    today: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16"/><path d="M9 3v4"/><path d="M15 3v4"/><path d="M9 15h2"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.6"/>',
    users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6"/><path d="M17 14.3a5.5 5.5 0 0 1 3.5 4.7"/>',
    flow: '<path d="M4 6h3c5 0 5 12 10 12h3"/><path d="M4 6h3c4 0 6 0 10 0h3"/><path d="M4 12h16"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    undo: '<path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
    rain: '<path d="M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17 15z"/><path d="M8 18l-1 2.5"/><path d="M12 18l-1 2.5"/><path d="M16 18l-1 2.5"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>',
    battery: '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3"/><path d="M6 11v3"/>',
    bandage: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M10.5 11.5h.01"/><path d="M13.5 12.5h.01"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    chevronRight: '<path d="M9.5 6l6 6-6 6"/>',
    chevronDown: '<path d="M6 9.5l6 6 6-6"/>',
    star: '<path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7z"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    heart: '<path d="M12 19.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>',    sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2"/><path d="M12 19v2"/><path d="M3 12h2"/><path d="M19 12h2"/><path d="M5.6 5.6l1.4 1.4"/><path d="M17 17l1.4 1.4"/><path d="M5.6 18.4L7 17"/><path d="M17 7l1.4-1.4"/>',
    leaf: '<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7z"/><path d="M12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pause: '<path d="M8.5 5.5v13"/><path d="M15.5 5.5v13"/>',
    run: '<circle cx="15" cy="4.6" r="1.9"/><path d="M5.5 11.5l3.2-2.6 4.3.4 2.6 3.2 3.4.6"/><path d="M13 9.3l-1.9 5 3.4 2.6-.9 4.6"/><path d="M11.1 14.3l-2.3 3.4-4.3.6"/>',
    dumbbell: '<path d="M6.5 7.5v9"/><path d="M17.5 7.5v9"/><path d="M3.5 10v4"/><path d="M20.5 10v4"/><path d="M6.5 12h11"/>',
    mountain: '<path d="M2.5 19.5l6.5-11 4 6.4 2.2-3.4 6.3 8z"/><path d="M7.2 11.4l1.8 1.4 1.6-1.6"/>',
    walk: '<circle cx="12.5" cy="4.6" r="1.9"/><path d="M12 8.5l-1.2 6 2.6 2.4.6 4.1"/><path d="M10.8 14.5l-2.3 6.5"/><path d="M8 12.5l2.8-3.7 3.6 3.2 2.6.6"/>',
  };
  window.MYRTE_ICON = function (name, opts) {
    opts = opts || {};
    var label = opts.label ? ' role="img" aria-label="' + opts.label + '"' : ' aria-hidden="true"';
    return '<svg class="ic ' + (opts.cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"' + label + '>' + (P[name] || '') + '</svg>';
  };
})();
