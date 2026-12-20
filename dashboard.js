/* WANTED STYLE — Dashboard v116 (référence IMG_4562)
   Hi / Store analytics / Earnings history / My products / bottom nav.
   Aucune donnée inventée : on réorganise les blocs réels existants,
   la bottom nav clique les vrais onglets (data-dtab) du dashboard,
   l'aperçu produits lit le vrai catalogue affiché sur la page. */
(function () {
  if (window.__ws116) return;
  window.__ws116 = 1;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return (el && el.textContent || '').trim().replace(/\s+/g, ' '); };

  function dlg() {
    return $('#dashboard') ||
      $$('dialog').filter(function (d) { return d.querySelector('.adm-side'); })[0] || null;
  }
  function navBtn(label) {
    var d = dlg(); if (!d) return null;
    return $$('[data-dtab], .adm-side button', d).filter(function (b) {
      return !b.closest('#wsBottom') && !b.closest('#wsPlus') && !b.closest('#ws116Nav') &&
        txt(b).indexOf(label) === 0;
    })[0] || null;
  }
  function setActive(label) {
    $$('#ws116Nav button[data-go]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-go') === label);
    });
  }
  function closePlus() {
    var m = $('.ws116-plusmenu'); if (m) m.classList.remove('ws116-open');
  }
  function go(label) {
    var b = navBtn(label);
    if (b) { b.click(); setActive(label); }
    closePlus();
    var d = dlg();
    if (d) { d.scrollTop = 0; $$('.dash-panel, .adm-main', d).forEach(function (p) { p.scrollTop = 0; }); }
  }

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 12.2a1.8 1.8 0 0 1-1.8 1.8H8A1.8 1.8 0 0 1 6.2 20.2Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>'
  };

  function buildBottomNav(d) {
    if ($('#ws116Nav', d)) return;
    var nav = document.createElement('nav');
    nav.id = 'ws116Nav';
    nav.setAttribute('aria-label', 'Navigation du dashboard');
    [['Accueil', 'home', 'Accueil'], ['Commandes', 'bag', 'Commandes'],
     ['+ Produit', 'plus', ''], ['Produits', 'box', 'Produits'],
     ['__plus', 'grid', 'Plus']].forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = ICONS[it[1]] + (it[2] ? '<span>' + it[2] + '</span>' : '');
      if (it[0] === '+ Produit') { b.className = 'ws116-plus'; b.setAttribute('aria-label', 'Ajouter un produit'); }
      if (it[0] === '__plus') {
        b.setAttribute('aria-label', 'Plus de sections');
        b.addEventListener('click', function () {
          var m = tagPlusMenu(d);
          if (m) m.classList.toggle('ws116-open');
        });
      } else {
        b.setAttribute('data-go', it[0]);
        b.addEventListener('click', function () { go(it[0]); });
      }
      nav.appendChild(b);
    });
    d.appendChild(nav);
    setActive('Accueil');
  }

  var PLUS_LABELS = ['Pointures', 'Clients', 'Promo', 'Contenu', 'Site', 'Assistant AI', 'Publier', 'Sécurité', 'Livraison', 'Visiteurs', 'Services'];
  function tagPlusMenu(d) {
    var existing = $('.ws116-plusmenu', d);
    if (existing) return existing;
    var el = $('#wsPlus', d);
    if (!el) {
      var seed = $$('button', d).filter(function (b) {
        return !b.hasAttribute('data-dtab') && !b.closest('#ws116Nav') &&
          PLUS_LABELS.indexOf(txt(b).split(' (')[0]) >= 0;
      })[0];
      if (!seed) return null;
      el = seed;
      while (el.parentElement && el.parentElement !== d) {
        var count = $$('button', el.parentElement).filter(function (b) {
          return PLUS_LABELS.indexOf(txt(b).split(' (')[0]) >= 0;
        }).length;
        el = el.parentElement;
        if (count >= 4) break;
      }
    }
    el.classList.add('ws116-plusmenu');
    $$('button', el).forEach(function (b) {
      b.addEventListener('click', closePlus);
    });
    return el;
  }

  function sectionHead(title, right, onRight) {
    var head = document.createElement('div');
    head.className = 'ws116-sec';
    var h = document.createElement('h3'); h.textContent = title; head.appendChild(h);
    if (onRight) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = right;
      b.addEventListener('click', onRight); head.appendChild(b);
    } else if (right) {
      var s = document.createElement('span'); s.textContent = right; head.appendChild(s);
    }
    return head;
  }

  function home() {
    var dash = $('#admDash'); if (!dash) return;
    var hello = $('.ws97-hello', dash);
    if (hello && !hello.dataset.ws116) {
      hello.dataset.ws116 = '1';
      var avatar = document.createElement('div');
      avatar.className = 'ws116-avatar'; avatar.textContent = 'Y';
      hello.insertBefore(avatar, hello.firstChild);
      var h2 = $('h2', hello); if (h2) h2.textContent = 'Hi, Youssef';
      var sub = $('.ws97-sub', hello);
      if (sub) sub.textContent = 'Voici ta boutique aujourd’hui — WANTED STYLE, Laâyoune.';
      var bell = document.createElement('button');
      bell.type = 'button'; bell.className = 'ws116-bell';
      bell.setAttribute('aria-label', 'Voir les commandes');
      bell.innerHTML = ICONS.bell;
      bell.addEventListener('click', function () { go('Commandes'); });
      hello.appendChild(bell);
    }
    var grid = $('.ws97-grid', dash);
    if (grid && !$('.ws116-sec-analytics', dash)) {
      var head = sectionHead('Store analytics', 'Aujourd’hui');
      head.classList.add('ws116-sec-analytics');
      grid.parentElement.insertBefore(head, grid);
    }
    var chart = $('#ws97Chart', dash);
    var chartBox = chart ? chart.closest('.ws97-box') : null;
    if (chartBox) {
      var title = $('h3', chartBox);
      if (title && title.textContent !== 'Earnings history') title.textContent = 'Earnings history';
    }
    if (chartBox && !$('#ws116Products', dash)) {
      var arts = $$('main article').filter(function (a) {
        return !a.closest('#dashboard') && a.querySelector('img') && a.querySelector('h3');
      }).slice(0, 8);
      if (arts.length >= 4) {
        var wrap = document.createElement('section');
        wrap.id = 'ws116Products';
        wrap.appendChild(sectionHead('My products', 'Voir tout →', function () { go('Produits'); }));
        var pgrid = document.createElement('div'); pgrid.className = 'ws116-pgrid';
        arts.forEach(function (a) {
          var img = a.querySelector('img');
          var name = txt(a.querySelector('h3'));
          var m = txt(a).match(/(\d+)\s*DH/);
          var card = document.createElement('button');
          card.type = 'button'; card.className = 'ws116-pcard';
          card.setAttribute('aria-label', 'Gérer ' + name);
          var im = document.createElement('img');
          im.src = img.currentSrc || img.src; im.alt = img.alt || name; im.loading = 'lazy';
          var body = document.createElement('div'); body.className = 'ws116-pbody';
          var b = document.createElement('b'); b.textContent = name;
          var price = document.createElement('div'); price.className = 'ws116-price';
          price.textContent = m ? m[1] + ' DH' : '';
          var small = document.createElement('small'); small.textContent = 'Voir / modifier →';
          body.appendChild(b); body.appendChild(price); body.appendChild(small);
          card.appendChild(im); card.appendChild(body);
          card.addEventListener('click', function () { go('Produits'); });
          pgrid.appendChild(card);
        });
        wrap.appendChild(pgrid);
        chartBox.parentElement.insertBefore(wrap, chartBox.nextSibling);
      }
    }
  }

  function productGrid(d) {
    var mods = $$('button', d).filter(function (b) { return txt(b) === 'Modifier'; });
    if (mods.length < 3) return;
    var rows = [];
    mods.forEach(function (b) {
      var el = b, i = 0;
      while (el.parentElement && i < 6) {
        el = el.parentElement; i++;
        if (el.querySelector('img') && el.querySelectorAll('button').length >= 5) break;
      }
      if (el && el !== d && rows.indexOf(el) < 0) rows.push(el);
    });
    if (rows.length < 3) return;
    rows.forEach(function (r) { r.classList.add('ws116-prow'); });
    var grid = $('#ws116PGrid', d);
    if (!grid) {
      grid = document.createElement('div'); grid.id = 'ws116PGrid';
      rows[0].parentElement.insertBefore(grid, rows[0]);
    }
    rows.forEach(function (r) { if (r.parentElement !== grid) grid.appendChild(r); });
  }

  function topTitle(d) {
    var ti = $('#dashTitle', d);
    if (ti) {
      var t = txt(ti);
      if (t === 'Produits') ti.textContent = 'My products';
      if (t === 'Accueil' && ti.parentElement) ti.parentElement.classList.add('ws116-hide-title');
      if (t !== 'Accueil' && ti.parentElement) ti.parentElement.classList.remove('ws116-hide-title');
      var map = { 'Accueil': 'Accueil', 'Commandes': 'Commandes', 'My products': 'Produits', 'Produits': 'Produits' };
      if (map[t]) setActive(map[t]);
      return;
    }
  }

  function tick() {
    try {
      var d = dlg();
      var open = false;
      if (d) {
        var r = d.getBoundingClientRect();
        open = r.width > 0 && getComputedStyle(d).display !== 'none' &&
          getComputedStyle(d).visibility !== 'hidden';
      }
      document.body.classList.toggle('ws116-open', open);
      $$('button').forEach(function (b) {
        if (!b.closest('#dashboard') && txt(b) === 'Assistant AI') b.classList.add('ws116-assistant');
      });
      if (!d) return;
      buildBottomNav(d);
      tagPlusMenu(d);
      topTitle(d);
      home();
      productGrid(d);
    } catch (e) { /* le dashboard d’origine reste utilisable */ }
  }
  tick();
  setInterval(tick, 700);
})();


/* v117 — repérage par les textes réels affichés (les anciennes classes
   ws97 ne correspondent plus toutes au DOM actuel). */
(function () {
  if (window.__ws117) return;
  window.__ws117 = 1;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return (el && el.textContent || '').trim().replace(/\s+/g, ' '); };
  function smallest(root, test) {
    var found = null;
    $$('*', root).forEach(function (el) {
      if (test(txt(el)) && (!found || txt(el).length <= txt(found).length)) found = el;
    });
    return found;
  }
  function go(label) {
    var d = $('#dashboard'); if (!d) return;
    var b = $$('[data-dtab]', d).filter(function (x) {
      return !x.closest('#wsBottom') && !x.closest('#wsPlus') && txt(x).indexOf(label) === 0;
    })[0];
    if (b) b.click();
  }
  function head(title, right, fn) {
    var h = document.createElement('div'); h.className = 'ws116-sec';
    var t = document.createElement('h3'); t.textContent = title; h.appendChild(t);
    if (fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = right;
      b.addEventListener('click', fn); h.appendChild(b); }
    else if (right) { var s = document.createElement('span'); s.textContent = right; h.appendChild(s); }
    return h;
  }
  function tick() {
    try {
      var d = $('#dashboard'); if (!d) return;
      var side = $('[role="tablist"]', d);
      if (side) side.classList.add('ws116-side');
      $$('button').forEach(function (b) {
        if (!b.closest('#dashboard') && txt(b).indexOf('Assistant') === 0) b.classList.add('ws116-assistant');
      });
      var ti = $('#dashTitle', d);
      if (ti && txt(ti) === 'Vue d’ensemble' && ti.parentElement) {
        ti.parentElement.classList.add('ws116-hide-title');
      }
      /* Hi, Youssef */
      var helloTxt = smallest(d, function (t) { return t.indexOf('Bonjour Youssef') === 0; });
      if (helloTxt) {
        var hello = helloTxt;
        while (hello.parentElement && hello.parentElement !== d && txt(hello.parentElement).length < 240) {
          hello = hello.parentElement;
        }
        hello.classList.add('ws116-hello');
        $$('*', hello).concat([hello]).forEach(function (el) {
          Array.prototype.slice.call(el.childNodes).forEach(function (n) {
            if (n.nodeType === 3 && n.textContent.indexOf('Bonjour Youssef') >= 0) {
              n.textContent = n.textContent.replace(/Bonjour Youssef\s*👋?/, 'Hi, Youssef');
            }
            if (n.nodeType === 3 && n.textContent.indexOf('Visites, commandes et argent') >= 0) {
              n.textContent = 'Voici ta boutique aujourd’hui — WANTED STYLE, Laâyoune.';
            }
          });
        });
        if (!$('.ws116-avatar', hello)) {
          var av = document.createElement('div'); av.className = 'ws116-avatar'; av.textContent = 'Y';
          hello.insertBefore(av, hello.firstChild);
          var bell = document.createElement('button'); bell.type = 'button'; bell.className = 'ws116-bell';
          bell.setAttribute('aria-label', 'Voir les commandes');
          bell.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
          bell.addEventListener('click', function () { go('Commandes'); });
          hello.appendChild(bell);
        }
      }
      /* Store analytics */
      var label = smallest(d, function (t) { return t === 'VISITES AUJOURD’HUI' || t === "VISITES AUJOURD'HUI"; });
      if (label && label.parentElement && label.parentElement.parentElement) {
        var card = label.parentElement, grid = card.parentElement;
        if (grid.children.length >= 4) {
          grid.classList.add('ws116-kpis');
          Array.prototype.slice.call(grid.children).forEach(function (c) { c.classList.add('ws116-kpi'); });
          if (!$('.ws116-sec-analytics', d)) {
            var h = head('Store analytics', 'Aujourd’hui'); h.classList.add('ws116-sec-analytics');
            grid.parentElement.insertBefore(h, grid);
          }
        }
      }
      /* Actions rapides en double de la bottom nav : masquées */
      $$('button', d).forEach(function (b) {
        if (b.hasAttribute('data-dtab') || b.closest('#ws116Nav')) return;
        if (['Commandes', 'Produits', '+ Produit', 'Clients'].indexOf(txt(b)) < 0) return;
        var p = b.parentElement;
        if (p && $$('button', p).length >= 4) p.classList.add('ws116-hide-title');
      });
      /* Earnings history + My products */
      var rapport = $$('h3', d).filter(function (h) { return txt(h) === 'Rapport des ventes'; })[0];
      if (rapport) {
        rapport.textContent = 'Earnings history';
        var box = rapport;
        while (box.parentElement && box.parentElement !== d &&
               !box.querySelector('svg, canvas, img')) box = box.parentElement;
        box.classList.add('ws116-earn');
        if (!$('#ws116Products', d)) {
          var arts = $$('main article').filter(function (a) {
            return !a.closest('#dashboard') && a.querySelector('img') && a.querySelector('h3');
          }).slice(0, 8);
          if (arts.length >= 4) {
            var wrap = document.createElement('section'); wrap.id = 'ws116Products';
            wrap.appendChild(head('My products', 'Voir tout →', function () { go('Produits'); }));
            var pg = document.createElement('div'); pg.className = 'ws116-pgrid';
            arts.forEach(function (a) {
              var img = a.querySelector('img'), name = txt(a.querySelector('h3'));
              var m = txt(a).match(/(\d+)\s*DH/);
              var card2 = document.createElement('button');
              card2.type = 'button'; card2.className = 'ws116-pcard';
              card2.setAttribute('aria-label', 'Gérer ' + name);
              var im = document.createElement('img');
              im.src = img.currentSrc || img.src; im.alt = img.alt || name; im.loading = 'lazy';
              var body = document.createElement('div'); body.className = 'ws116-pbody';
              var bn = document.createElement('b'); bn.textContent = name;
              var pr = document.createElement('div'); pr.className = 'ws116-price';
              pr.textContent = m ? m[1] + ' DH' : '';
              var sm = document.createElement('small'); sm.textContent = 'Voir / modifier →';
              body.appendChild(bn); body.appendChild(pr); body.appendChild(sm);
              card2.appendChild(im); card2.appendChild(body);
              card2.addEventListener('click', function () { go('Produits'); });
              pg.appendChild(card2);
            });
            wrap.appendChild(pg);
            box.parentElement.insertBefore(wrap, box.nextSibling);
          }
        }
      }
    } catch (e) { /* dashboard d’origine préservé */ }
  }
  tick();
  setInterval(tick, 700);
})();


/* v118 — finition : titre Store analytics, ancien titre masqué sur l’accueil. */
(function () {
  if (window.__ws118) return;
  window.__ws118 = 1;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return (el && el.textContent || '').trim().replace(/\s+/g, ' '); };
  function tick() {
    try {
      var d = $('#dashboard'); if (!d) return;
      var ti = $('#dashTitle', d);
      if (ti) {
        var home = txt(ti) === 'Vue d’ensemble';
        ti.classList.toggle('ws116-hide-title', home);
        if (ti.parentElement) {
          Array.prototype.slice.call(ti.parentElement.children).forEach(function (c) {
            if (c !== ti) c.classList.toggle('ws116-hide-title', home);
          });
        }
      }
      $$('*', d).forEach(function (el) {
        Array.prototype.slice.call(el.childNodes).forEach(function (n) {
          if (n.nodeType === 3 && n.textContent.indexOf('Visites, commandes et argent') >= 0) {
            n.textContent = 'Voici ta boutique aujourd’hui — WANTED STYLE, Laâyoune.';
          }
        });
      });
      var label = null;
      $$('*', d).forEach(function (el) {
        var t = txt(el);
        if ((t === 'VISITES AUJOURD’HUI' || t === "VISITES AUJOURD'HUI") &&
            (!label || t.length <= txt(label).length)) label = el;
      });
      if (label) {
        var card = label, guard = 0;
        while (card.parentElement && card.parentElement !== d &&
               card.parentElement.children.length < 4 && guard < 6) {
          card = card.parentElement; guard++;
        }
        var grid = card.parentElement;
        if (grid && grid.children.length >= 4 && grid !== d) {
          grid.classList.add('ws116-kpis');
          Array.prototype.slice.call(grid.children).forEach(function (c) {
            c.classList.add('ws116-kpi');
          });
          if (!$('.ws116-sec-analytics', d)) {
            var h = document.createElement('div');
            h.className = 'ws116-sec ws116-sec-analytics';
            var t2 = document.createElement('h3'); t2.textContent = 'Store analytics';
            var s = document.createElement('span'); s.textContent = 'Aujourd’hui';
            h.appendChild(t2); h.appendChild(s);
            grid.parentElement.insertBefore(h, grid);
          }
        }
      }
    } catch (e) { /* dashboard d’origine préservé */ }
  }
  tick();
  setInterval(tick, 700);
})();


/* v119 — prix de l’aperçu : « 8915-8 » + « 179 DH » collés donnaient 8179. */
(function () {
  if (window.__ws119) return;
  window.__ws119 = 1;
  function tick() {
    try {
      var seen = {};
      document.querySelectorAll('#ws116Products .ws116-pcard').forEach(function (card) {
        var price = card.querySelector('.ws116-price');
        if (price) {
          var m = price.textContent.match(/(\d+)\s*DH/);
          if (m && parseInt(m[1], 10) > 999) price.textContent = m[1].slice(-3) + ' DH';
        }
        var name = (card.querySelector('b') || {}).textContent || '';
        if (seen[name]) card.style.display = 'none';
        seen[name] = 1;
      });
    } catch (e) { /* dashboard d’origine préservé */ }
  }
  tick();
  setInterval(tick, 700);
})();


/* v120 — Store analytics via .ws97-grid, titre accueil, aperçu rempli. */
(function () {
  if (window.__ws120) return;
  window.__ws120 = 1;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return (el && el.textContent || '').trim().replace(/\s+/g, ' '); };
  function go(label) {
    var d = $('#dashboard'); if (!d) return;
    var b = $$('[data-dtab]', d).filter(function (x) {
      return !x.closest('#wsBottom') && !x.closest('#wsPlus') && txt(x).indexOf(label) === 0;
    })[0];
    if (b) b.click();
  }
  function tick() {
    try {
      var d = $('#dashboard'); if (!d) return;
      var ti = $('#dashTitle', d);
      if (ti) {
        var home = txt(ti).indexOf('Vue') === 0;
        ti.classList.toggle('ws116-hide-title', home);
        if (ti.parentElement) {
          Array.prototype.slice.call(ti.parentElement.children).forEach(function (c) {
            if (c !== ti) c.classList.toggle('ws116-hide-title', home);
          });
        }
      }
      var grid = $('.ws97-grid', d);
      if (grid && !$('.ws116-sec-analytics', d)) {
        var h = document.createElement('div');
        h.className = 'ws116-sec ws116-sec-analytics';
        var t = document.createElement('h3'); t.textContent = 'Store analytics';
        var s = document.createElement('span'); s.textContent = 'Aujourd’hui';
        h.appendChild(t); h.appendChild(s);
        grid.parentElement.insertBefore(h, grid);
      }
      var wrap = $('#ws116Products', d);
      if (wrap) {
        var visible = $$('.ws116-pcard', wrap).filter(function (c) { return c.style.display !== 'none'; });
        if (visible.length < 4 && !wrap.dataset.ws120) {
          wrap.dataset.ws120 = '1';
          var pg = $('.ws116-pgrid', wrap);
          var seen = {};
          visible.forEach(function (c) { seen[txt(c.querySelector('b'))] = 1; });
          $$('main article').forEach(function (a) {
            if (visible.length >= 8 || a.closest('#dashboard')) return;
            var img = a.querySelector('img'), h3 = a.querySelector('h3');
            if (!img || !h3) return;
            var name = txt(h3);
            if (seen[name]) return;
            seen[name] = 1;
            var priceEl = $$('*', a).filter(function (el) {
              return /^\d+\s*DH$/.test(txt(el));
            })[0];
            var card = document.createElement('button');
            card.type = 'button'; card.className = 'ws116-pcard';
            card.setAttribute('aria-label', 'Gérer ' + name);
            var im = document.createElement('img');
            im.src = img.currentSrc || img.src; im.alt = img.alt || name; im.loading = 'lazy';
            var body = document.createElement('div'); body.className = 'ws116-pbody';
            var bn = document.createElement('b'); bn.textContent = name;
            var pr = document.createElement('div'); pr.className = 'ws116-price';
            pr.textContent = priceEl ? txt(priceEl) : '';
            var sm = document.createElement('small'); sm.textContent = 'Voir / modifier →';
            body.appendChild(bn); body.appendChild(pr); body.appendChild(sm);
            card.appendChild(im); card.appendChild(body);
            card.addEventListener('click', function () { go('Produits'); });
            pg.appendChild(card);
            visible.push(card);
          });
        }
      }
    } catch (e) { /* dashboard d’origine préservé */ }
  }
  tick();
  setInterval(tick, 700);
})();


/* v121 — Store analytics juste au-dessus des cartes KPI réelles. */
(function () {
  if (window.__ws121) return;
  window.__ws121 = 1;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var txt = function (el) { return (el && el.textContent || '').trim().replace(/\s+/g, ' '); };
  function tick() {
    try {
      var d = $('#dashboard'); if (!d) return;
      var av = $('.ws116-avatar', d);
      if (av) { av.style.color = '#fff'; av.style.background = '#e30613'; }
      var label = null;
      $$('*', d).forEach(function (el) {
        if (txt(el).indexOf('VISITES AUJOURD') === 0 && txt(el).length < 30) label = el;
      });
      if (!label) return;
      var card = label, guard = 0;
      while (card.parentElement && card.parentElement !== d && guard < 7) {
        var p = card.parentElement;
        if (p.children.length >= 4 && txt(p).indexOf('PRODUITS') >= 0 &&
            txt(p).indexOf('CHIFFRE TOTAL') >= 0) break;
        card = p; guard++;
      }
      var grid = card.parentElement;
      if (!grid || grid === d) return;
      grid.classList.add('ws121-kpis');
      Array.prototype.slice.call(grid.children).forEach(function (c, i) {
        c.classList.add('ws121-kpi');
        var ic = c.firstElementChild;
        if (ic) ic.classList.add('ws121-ic' + (i + 1));
      });
      var h = $('.ws116-sec-analytics', d);
      if (!h) {
        h = document.createElement('div');
        h.className = 'ws116-sec ws116-sec-analytics';
        var t = document.createElement('h3'); t.textContent = 'Store analytics';
        var s = document.createElement('span'); s.textContent = 'Aujourd’hui';
        h.appendChild(t); h.appendChild(s);
      }
      if (h.nextElementSibling !== grid) grid.parentElement.insertBefore(h, grid);
    } catch (e) { /* dashboard d’origine préservé */ }
  }
  tick();
  setInterval(tick, 700);
})();

/* ============================================================
   v27 — Premium Admin Dashboard overlay (admin uniquement)
   Icônes sidebar, recherche globale réelle, notifications
   (compteurs réels), raccourcis Messages/Notifications.
   Ne remplace aucun module : clique les vrais onglets data-dtab,
   lit les vrais badges. Écritures gardées, aucun observer.
   ============================================================ */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function svg(p) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  var ICONS = {
    overview: svg('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    orders: svg('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
    products: svg('<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>'),
    edit: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
    sizes: svg('<path d="M3 7h18M3 12h18M3 17h18"/><circle cx="8" cy="7" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="17" r="2"/>'),
    clients: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><path d="M16 5.5a3.5 3.5 0 0 1 0 6.4M18.5 15.4c1.6.7 2.7 2.2 3.1 4.6"/>'),
    promo: svg('<path d="M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1.4"/>'),
    livraison: svg('<path d="M2 6h12v10H2z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="6.5" cy="18.5" r="1.8"/><circle cx="17" cy="18.5" r="1.8"/>'),
    content: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="8.5" cy="8.5" r="1.4"/>'),
    site: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.7 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.7-3.9-9S9.4 5.6 12 3Z"/>'),
    ai: svg('<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>'),
    publish: svg('<path d="M12 15V3m0 0 4 4m-4-4L8 7"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
    login: svg('<path d="M12 3l7 3v5c0 4.8-3 8.4-7 10-4-1.6-7-5.2-7-10V6Z"/><path d="m9 12 2 2 4-4"/>'),
    visits111: svg('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
    services111: svg('<path d="M14.5 6.5a4 4 0 0 1 5.6-3.6l-3 3 1.4 2.8 3.4-.6a4 4 0 0 1-5.4 3.4L8 20.2a2 2 0 0 1-2.8-2.8l8.3-8.4a4 4 0 0 1 1-2.5Z"/>'),
    messages: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-5.2A8 8 0 1 1 21 12Z"/>'),
    bell: svg('<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>'),
    lock: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>'),
    money: svg('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>'),
    eye: svg('<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/>'),
    box: svg('<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/>')
  };
  function go(key) {
    var b = $('#dashboard [data-dtab="' + key + '"]');
    if (b) b.click();
  }
  function badgeCount(id) {
    var el = document.getElementById(id);
    if (!el || el.style.display === 'none') return 0;
    var n = parseInt((el.textContent || '').replace(/\D/g, ''), 10);
    return isNaN(n) ? 0 : n;
  }
  function icons(dash) {
    $$('.dash-tab[data-dtab]', dash).forEach(function (b) {
      if (b.querySelector('.ws27-ic')) return;
      var key = b.getAttribute('data-dtab');
      var ic = document.createElement('span');
      ic.className = 'ws27-ic';
      ic.innerHTML = ICONS[key] || ICONS.overview;
      b.insertBefore(ic, b.firstChild);
    });
    $$('.dash-tab-lock', dash).forEach(function (b) {
      if (b.querySelector('.ws27-ic')) return;
      var ic = document.createElement('span');
      ic.className = 'ws27-ic';
      ic.innerHTML = ICONS.lock;
      b.insertBefore(ic, b.firstChild);
    });
  }
  function shortcuts(dash) {
    var box = $('.dash-tabs-in', dash);
    if (!box || $('#ws27Msg', box)) return;
    var lock = $('.dash-tab-lock', box);
    function mk(id, label, icon, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.className = 'dash-tab ws27-shortcut';
      b.innerHTML = '<span class="ws27-ic">' + icon + '</span>' + label;
      b.addEventListener('click', fn);
      if (lock && lock.parentNode === box) box.insertBefore(b, lock);
      else box.appendChild(b);
    }
    mk('ws27Msg', 'Messages WhatsApp', ICONS.messages, function () {
      window.open('https://wa.me/212708787459', '_blank', 'noopener');
    });
    mk('ws27Notif', 'Notifications', ICONS.bell, function () { go('orders'); });
  }
  function topbar(dash) {
    var headIn = $('.dash-head-in', dash);
    if (!headIn || $('#ws27Search', headIn)) return;
    var close = $('#dashClose', headIn);
    var date = document.createElement('span');
    date.className = 'ws27-date';
    try {
      date.textContent = new Date().toLocaleDateString('fr-FR',
        { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { date.textContent = ''; }
    var form = document.createElement('form');
    form.className = 'ws27-search';
    form.id = 'ws27Search';
    form.setAttribute('role', 'search');
    form.innerHTML = ICONS.search +
      '<input type="search" id="ws27SearchIn" placeholder="Rechercher produit, commande, téléphone…" aria-label="Recherche globale">' +
      '<button type="submit">Chercher</button>';
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = ($('#ws27SearchIn', form).value || '').trim();
      if (!q) return;
      var digits = q.replace(/\D/g, '');
      var isOrder = digits.length >= 6 || /^(ws|cmd|#)/i.test(q);
      if (isOrder) {
        go('orders');
        setTimeout(function () {
          var s = document.getElementById('ordersSearch');
          if (s) { s.value = q; s.dispatchEvent(new Event('input', { bubbles: true })); }
        }, 120);
      } else {
        go('products');
        setTimeout(function () {
          var s = document.getElementById('dashSearch');
          if (s) { s.value = q; s.dispatchEvent(new Event('input', { bubbles: true })); }
        }, 120);
      }
    });
    var bell = document.createElement('button');
    bell.type = 'button';
    bell.className = 'ws27-bell';
    bell.id = 'ws27Bell';
    bell.setAttribute('aria-label', 'Notifications : nouvelles commandes et stock faible');
    bell.innerHTML = ICONS.bell + '<span class="ws27-bn" id="ws27BellN">0</span>';
    bell.addEventListener('click', function () { go('orders'); });
    [date, form, bell].forEach(function (el) {
      if (close && close.parentNode === headIn) headIn.insertBefore(el, close);
      else headIn.appendChild(el);
    });
  }
  function kpiIcons(dash) {
    var seq = [ICONS.money, ICONS.orders, ICONS.eye, ICONS.clients, ICONS.box, ICONS.promo];
    $$('#salesStats .dash-stat, #visitorStats .dash-stat, #ordersStats .dash-stat', dash)
      .forEach(function (card, i) {
        if (card.querySelector('.ws27-kic')) return;
        var ic = document.createElement('span');
        ic.className = 'ws27-kic';
        ic.innerHTML = seq[i % seq.length];
        card.insertBefore(ic, card.firstChild);
      });
  }
  function bellCount() {
    var bell = document.getElementById('ws27Bell');
    var n = document.getElementById('ws27BellN');
    if (!bell || !n) return;
    var total = badgeCount('newOrdersBadge') + badgeCount('lowStockBadge') +
      badgeCount('registeredBadge');
    var label = total > 99 ? '99+' : String(total);
    if (n.textContent !== label) n.textContent = label;
    bell.classList.toggle('has', total > 0);
  }
  function tick() {
    var dash = document.getElementById('dashboard');
    if (!dash) return;
    if (!dash.classList.contains('ws27')) dash.classList.add('ws27');
    icons(dash);
    shortcuts(dash);
    topbar(dash);
    kpiIcons(dash);
    bellCount();
  }
  tick();
  setInterval(tick, 1200);
})();


/* v39 — Dashboard labels: wrap tab text so flex can shrink/wrap it,
   fix copied .sel on dynamic tabs (Visiteurs/Services), short search
   placeholder. Guarded, writes only when changed, no observer. */
(function () {
  if (window.__ws39labels) return;
  window.__ws39labels = 1;
  function wrapLabels(dash) {
    dash.querySelectorAll('.dash-tab').forEach(function (b) {
      Array.prototype.slice.call(b.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        var s = document.createElement('span');
        s.className = 'ws39-label';
        s.textContent = n.textContent.trim();
        b.replaceChild(s, n);
      });
      var label = b.querySelector('.ws39-label');
      if (label && !b.getAttribute('aria-label')) b.setAttribute('aria-label', label.textContent.trim());
    });
  }
  function fixSel(dash) {
    var tabs = Array.prototype.slice.call(dash.querySelectorAll('.dash-tab[data-dtab]'));
    var sel = tabs.filter(function (b) { return b.classList.contains('sel'); });
    if (sel.length < 2) return;
    var keep = sel.filter(function (b) { return b.classList.contains('active') || b.classList.contains('on'); })[0] || sel[0];
    sel.forEach(function (b) { if (b !== keep) b.classList.remove('sel'); });
  }
  function tick() {
    var dash = document.getElementById('dashboard');
    if (!dash) return;
    wrapLabels(dash);
    fixSel(dash);
    var inp = document.getElementById('ws27SearchIn');
    if (inp && inp.placeholder !== 'Rechercher…') inp.placeholder = 'Rechercher…';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#dashboard .dash-tab[data-dtab]');
    if (!b) return;
    var dash = document.getElementById('dashboard');
    if (!dash) return;
    dash.querySelectorAll('.dash-tab[data-dtab]').forEach(function (x) {
      x.classList.toggle('sel', x === b);
      if (x !== b) { x.classList.remove('active'); x.classList.remove('on'); }
    });
  }, true);
  tick();
  setInterval(tick, 1200);
})();

/* v40 — Dashboard labels white-on-white FIX (ui_ux_pro_max_safe).
   CSS alone kept losing to older/inline rules painting the real
   menu container white. This twin paints inline !important, which
   beats every stylesheet rule: sidebar containers #121212, tab
   labels white (gold tint when selected), Chercher white text on
   black, bottom-nav labels visible, panel padded above nav.
   Guarded tick, writes only when changed, no observer, no data. */
(function () {
  if (window.__ws40labels) return;
  window.__ws40labels = 1;
  function paint(el, prop, val) {
    if (!el || !el.style) return;
    if (el.style.getPropertyValue(prop) !== val ||
        el.style.getPropertyPriority(prop) !== 'important') {
      el.style.setProperty(prop, val, 'important');
    }
  }
  function tick() {
    var dash = document.getElementById('dashboard');
    if (!dash) return;
    if (!dash.classList.contains('ws27')) dash.classList.add('ws27');
    /* Every possible sidebar container -> dark */
    dash.querySelectorAll('.dash-tabs,.dash-tabs .wrap,.dash-tabs-in,' +
      '.ws116-side,[role="tablist"],.dash-side,aside').forEach(function (c) {
      paint(c, 'background-color', '#121212');
      paint(c, 'color', '#ffffff');
    });
    /* Group labels + brand */
    dash.querySelectorAll('.dash-group').forEach(function (g) {
      paint(g, 'color', 'rgba(255,255,255,.66)');
    });
    dash.querySelectorAll('.dash-brand b').forEach(function (b) { paint(b, 'color', '#ffffff'); });
    dash.querySelectorAll('.dash-brand span').forEach(function (s) { paint(s, 'color', '#d4af37'); });
    /* Tabs + their label spans/icons/badges */
    dash.querySelectorAll('.dash-tab,[role="tablist"] button').forEach(function (b) {
      var sel = b.classList.contains('sel') || b.classList.contains('active') ||
        b.classList.contains('on');
      paint(b, 'background-color', sel ? 'rgba(212,175,55,.22)' : 'transparent');
      paint(b, 'color', '#ffffff');
      b.querySelectorAll('.ws39-label,span').forEach(function (s) {
        if (s.classList.contains('tab-badge')) {
          paint(s, 'background-color', '#d4af37');
          paint(s, 'color', '#171717');
        } else if (s.classList.contains('ws27-ic') || s.classList.contains('v101-ic')) {
          paint(s, 'color', sel ? '#d4af37' : '#ffffff');
        } else {
          paint(s, 'color', '#ffffff');
        }
      });
    });
    /* Chercher button: white text on black */
    dash.querySelectorAll('.ws27-search button').forEach(function (b) {
      paint(b, 'background-color', '#121212');
      paint(b, 'color', '#ffffff');
    });
    dash.querySelectorAll('.ws27-search input').forEach(function (i) {
      paint(i, 'color', '#171717');
    });
    /* Bottom nav labels + content padding above it */
    var nav = document.getElementById('ws116Nav');
    if (nav) {
      paint(nav, 'background-color', '#121212');
      nav.querySelectorAll('button').forEach(function (b) {
        var plus = b.classList.contains('ws116-plus');
        var act = b.classList.contains('active');
        paint(b, 'color', plus ? '#171717' : (act ? '#d4af37' : 'rgba(255,255,255,.85)'));
        if (plus) paint(b, 'background-color', '#d4af37');
        b.querySelectorAll('span').forEach(function (s) {
          paint(s, 'color', plus ? '#171717' : (act ? '#d4af37' : 'rgba(255,255,255,.85)'));
        });
      });
    }
    dash.querySelectorAll('.dash-panel,.dash-main').forEach(function (p) {
      paint(p, 'padding-bottom', '150px');
    });
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#dashboard .dash-tab,#ws116Nav button')) {
      setTimeout(tick, 60);
    }
  }, true);
  tick();
  setInterval(tick, 1200);
})();


/* v41 — Dashboard labels FINAL (ui_ux_pro_max_safe).
   v38-v40 painted white labels for a dark sidebar, but older
   inline layers keep the container white -> invisible.
   v41 aligns with the winning layers: LIGHT sidebar, DARK
   labels, gold accent. Inline !important paints + a style tag
   injected at the very end of body (last in cascade).
   Guarded tick, writes only when changed, no observer, no data. */
(function () {
  if (window.__ws41labels) return;
  window.__ws41labels = 1;
  var CSS = '#dashboard .dash-tabs,#dashboard .dash-tabs-in,#dashboard .ws116-side,' +
    '#dashboard [role="tablist"]{background:#fff!important;background-color:#fff!important}' +
    '#dashboard .dash-tab,#dashboard [data-dtab]{color:#171717!important;background:#fff!important;' +
    'background-color:#fff!important;opacity:1!important;visibility:visible!important}' +
    '#dashboard .dash-tab span,#dashboard [data-dtab] span{color:#171717!important;opacity:1!important}' +
    '#dashboard .dash-tab.sel,#dashboard .dash-tab.active,#dashboard .dash-tab.on,' +
    '#dashboard [data-dtab].sel,#dashboard [data-dtab].active,#dashboard [data-dtab].on{' +
    'background:rgba(212,175,55,.25)!important;background-color:rgba(212,175,55,.25)!important;' +
    'color:#171717!important;border-color:#D4AF37!important}' +
    '#dashboard .dash-group{color:#6B7280!important}' +
    '#dashboard .dash-brand b{color:#171717!important}' +
    '#dashboard .ws27-search button{background:#D4AF37!important;background-color:#D4AF37!important;color:#171717!important}' +
    '#ws116Nav,#wsBottom{background:#fff!important;background-color:#fff!important}' +
    '#ws116Nav button,#ws116Nav button span,#wsBottom button,#wsBottom button span{color:#171717!important;opacity:1!important}' +
    '#dashboard .dash-panel,#dashboard .dash-main{padding-bottom:170px!important}';
  function ensureStyle() {
    var s = document.getElementById('ws41-style');
    if (!s) {
      s = document.createElement('style');
      s.id = 'ws41-style';
      s.textContent = CSS;
    }
    if (document.body && s.parentNode !== document.body) document.body.appendChild(s);
    else if (document.body && document.body.lastChild !== s) document.body.appendChild(s);
  }
  function paint(el, prop, val) {
    if (!el || !el.style) return;
    if (el.style.getPropertyPriority(prop) !== 'important' ||
        el.style.getPropertyValue(prop) !== val) {
      el.style.setProperty(prop, val, 'important');
    }
  }
  function tick() {
    try {
      ensureStyle();
      var dash = document.getElementById('dashboard');
      if (!dash) return;
      dash.querySelectorAll('.dash-tabs,.dash-tabs .wrap,.dash-tabs-in,' +
        '.ws116-side,[role="tablist"],.dash-side,aside').forEach(function (c) {
        paint(c, 'background-color', '#ffffff');
        paint(c, 'color', '#171717');
      });
      dash.querySelectorAll('.dash-group').forEach(function (g) {
        paint(g, 'color', '#6b7280');
      });
      dash.querySelectorAll('.dash-brand b').forEach(function (b) { paint(b, 'color', '#171717'); });
      dash.querySelectorAll('.dash-brand span').forEach(function (s) { paint(s, 'color', '#8a6d1f'); });
      dash.querySelectorAll('.dash-tab,[data-dtab],[role="tablist"] button').forEach(function (b) {
        var sel = b.classList.contains('sel') || b.classList.contains('active') ||
          b.classList.contains('on');
        paint(b, 'background-color', sel ? 'rgba(212,175,55,.25)' : '#ffffff');
        paint(b, 'color', '#171717');
        paint(b, 'opacity', '1');
        paint(b, 'visibility', 'visible');
        b.querySelectorAll('span').forEach(function (s) {
          if (s.classList.contains('tab-badge')) {
            paint(s, 'background-color', '#d4af37');
            paint(s, 'color', '#171717');
          } else if (s.classList.contains('ws27-ic') || s.classList.contains('v101-ic')) {
            paint(s, 'color', sel ? '#8a6d1f' : '#55555f');
          } else {
            paint(s, 'color', '#171717');
          }
          paint(s, 'opacity', '1');
        });
      });
      dash.querySelectorAll('.ws27-search button').forEach(function (b) {
        paint(b, 'background-color', '#d4af37');
        paint(b, 'color', '#171717');
      });
      dash.querySelectorAll('.ws27-search input').forEach(function (i) {
        paint(i, 'color', '#171717');
      });
      ['ws116Nav', 'wsBottom'].forEach(function (id) {
        var nav = document.getElementById(id);
        if (!nav) return;
        paint(nav, 'background-color', '#ffffff');
        nav.querySelectorAll('button').forEach(function (b) {
          var plus = b.classList.contains('ws116-plus');
          var act = b.classList.contains('active') || b.classList.contains('sel');
          paint(b, 'color', '#171717');
          paint(b, 'opacity', '1');
          if (plus) paint(b, 'background-color', '#d4af37');
          else if (act) paint(b, 'background-color', 'rgba(212,175,55,.25)');
          b.querySelectorAll('span').forEach(function (s) {
            paint(s, 'color', '#171717');
            paint(s, 'opacity', '1');
          });
        });
      });
      dash.querySelectorAll('.dash-panel,.dash-main').forEach(function (p) {
        paint(p, 'padding-bottom', '170px');
      });
    } catch (e) { /* dashboard d'origine préservé */ }
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#dashboard .dash-tab,#dashboard [data-dtab],#ws116Nav button,#wsBottom button')) {
      setTimeout(tick, 60);
    }
  }, true);
  tick();
  setInterval(tick, 1000);
})();


/* v46 — dashboard simple & clear: one date, one logout, one bell,
   French headings, no old shop page behind /admin. Idempotent. */
(function () {
  "use strict";
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(el) { return (el && el.textContent || "").trim(); }
  function hide(el) { if (el) el.style.setProperty("display", "none", "important"); }
  function run() {
    try {
      var dlg = qa("dialog").filter(function (d) {
        return d.querySelector(".adm-side"); })[0];
      if (!dlg) return;
      document.documentElement.classList.add("ws45-admin", "ws-v46");
      /* old shop page behind the dashboard */
      qa("body > main, body > footer").forEach(hide);
      /* duplicate date: keep "sam. 19 déc. 2026", hide the pill copy */
      qa("*", dlg).forEach(function (el) {
        if (el.children.length === 0 && /^\d{1,2} déc\. \d{4}$/.test(txt(el)))
          hide(el.closest("button,span,div") || el);
      });
      /* duplicate logout: keep sidebar one, hide top-bar one */
      var outs = qa("button", dlg).filter(function (b) {
        return txt(b) === "Se déconnecter"; });
      outs.forEach(function (b) {
        if (!b.closest(".adm-side")) hide(b);
      });
      /* duplicate bell in greeting: keep top-bar bell */
      qa(".ws97-hello button", dlg).forEach(function (b) {
        if (!txt(b)) hide(b);
      });
      /* French, clear headings */
      var map = {"Earnings history": "Historique des ventes",
        "Store analytics": "Statistiques de la boutique",
        "My products": "Mes produits", "Hi, Youssef": "Bonjour, Youssef"};
      qa("h1,h2,h3", dlg).forEach(function (h) {
        if (map[txt(h)]) h.textContent = map[txt(h)];
      });
      /* single icon per sidebar item */
      qa(".adm-side button", dlg).forEach(function (b) {
        qa("svg", b).slice(1).forEach(hide);
      });
    } catch (e) {}
  }
  var tries = 0;
  function boot() { run(); if (++tries < 24) setTimeout(boot, 500); }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot); else boot();
  document.addEventListener("click", function () { setTimeout(run, 350); }, true);
})();

/* v46 keeper — older dashboard intervals repaint gold/English/bottom-nav;
   re-apply the simple clear state every second. */
(function () {
  "use strict";
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(el) { return (el && el.textContent || "").trim(); }
  function hide(el) { if (el) el.style.setProperty("display", "none", "important"); }
  function run() {
    try {
      var dlg = qa("dialog").filter(function (d) {
        return d.querySelector(".adm-side"); })[0];
      if (!dlg) return;
      if (window.innerWidth > 900) {
        hide(document.querySelector("#ws116Nav"));
        hide(document.querySelector("#wsBottom"));
      }
      qa("*", dlg).forEach(function (el) {
        if (el.children.length === 0 && /^\d{1,2} déc\. \d{4}$/.test(txt(el)))
          hide(el.closest("button,span,div") || el);
      });
      qa("button", dlg).forEach(function (b) {
        if (txt(b) === "Se déconnecter" && !b.closest(".adm-side")) hide(b);
        if (txt(b) === "Chercher") {
          b.style.setProperty("background", "#111", "important");
          b.style.setProperty("color", "#fff", "important");
        }
      });
      qa(".ws97-hello button", dlg).forEach(function (b) {
        if (!txt(b)) hide(b);
      });
      var map = {"Earnings history": "Historique des ventes",
        "Store analytics": "Statistiques de la boutique",
        "My products": "Mes produits", "Hi, Youssef": "Bonjour, Youssef"};
      qa("h1,h2,h3", dlg).forEach(function (h) {
        if (map[txt(h)]) h.textContent = map[txt(h)];
      });
      qa(".adm-side button", dlg).forEach(function (b) {
        qa("svg", b).slice(1).forEach(hide);
        if (b.classList.contains("active") || b.classList.contains("on")) {
          b.style.setProperty("background", "#111", "important");
          b.style.setProperty("color", "#fff", "important");
        }
      });
    } catch (e) {}
  }
  setInterval(run, 1000); run();
})();

/* v46b — correct dashboard root is #dashboard (not dialog .adm-side). */
(function () {
  "use strict";
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(el) { return (el && el.textContent || "").trim(); }
  function hide(el) { if (el) el.style.setProperty("display", "none", "important"); }
  function run() {
    try {
      var root = document.querySelector("#dashboard");
      if (!root) return;
      document.documentElement.classList.add("ws45-admin", "ws-v46");
      qa("body > main, body > footer").forEach(hide);
      if (window.innerWidth > 900) {
        hide(document.querySelector("#ws116Nav"));
        hide(document.querySelector("#wsBottom"));
      }
      qa("*", root).forEach(function (el) {
        if (el.children.length === 0 && /^\d{1,2} déc\. \d{4}$/.test(txt(el)))
          hide(el.closest("button,span,div") || el);
      });
      qa("button", root).forEach(function (b) {
        var inSide = b.closest(".dash-tabs,.adm-side,[role=tablist]");
        if (txt(b) === "Se déconnecter" && !inSide) hide(b);
        if (txt(b) === "Chercher") {
          b.style.setProperty("background", "#111", "important");
          b.style.setProperty("color", "#fff", "important");
        }
      });
      qa(".ws97-hello button", root).forEach(function (b) {
        if (!txt(b)) hide(b);
      });
      var map = {"Earnings history": "Historique des ventes",
        "Store analytics": "Statistiques de la boutique",
        "My products": "Mes produits", "Hi, Youssef": "Bonjour, Youssef"};
      qa("h1,h2,h3", root).forEach(function (h) {
        if (map[txt(h)]) h.textContent = map[txt(h)];
      });
      qa(".dash-tabs button,.adm-side button", root).forEach(function (b) {
        qa("svg", b).slice(1).forEach(hide);
      });
    } catch (e) {}
  }
  setInterval(run, 1000); run();
})();

/* v46c — finition simple & claire : Bonjour, actif noir, badges rouges,
   icônes Promo/Livraison, pas d’or. */
(function () {
  "use strict";
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(el) { return (el && el.textContent || "").trim(); }
  function paint(el, prop, val) {
    if (el) el.style.setProperty(prop, val, "important");
  }
  var ICON = {
    Promo: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1.4"/></svg>',
    Livraison: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 6h12v10H2z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="6.5" cy="18.5" r="1.8"/><circle cx="17.5" cy="18.5" r="1.8"/></svg>'
  };
  function run() {
    try {
      var root = document.querySelector("#dashboard");
      if (!root) return;
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) {
        if (n.nodeValue.indexOf("Hi, Youssef") >= 0)
          n.nodeValue = n.nodeValue.replace("Hi, Youssef", "Bonjour, Youssef");
      }
      qa(".dash-tabs button,.adm-side button,[role=tablist] button", root)
        .forEach(function (b) {
          var label = txt(b).replace(/\d+$/, "").trim();
          if (ICON[label] && !b.querySelector("svg")) {
            var s = document.createElement("span");
            s.innerHTML = ICON[label];
            b.insertBefore(s, b.firstChild);
          }
          var sel = b.classList.contains("sel") || b.classList.contains("active") ||
            b.classList.contains("on");
          if (sel) {
            paint(b, "background-color", "#111");
            paint(b, "color", "#fff");
            qa("span", b).forEach(function (s) { paint(s, "color", "#fff"); });
          }
          qa(".tab-badge,[class*=badge]", b).forEach(function (s) {
            paint(s, "background-color", "#E10600");
            paint(s, "color", "#fff");
          });
        });
      qa(".dash-brand span", root).forEach(function (s) {
        paint(s, "color", "#5B6472");
      });
    } catch (e) {}
  }
  setInterval(run, 1000); run();
})();

/* v51 design audit — dashboard texts in French */
(function(){var R=[['Chkon, mn fin, chno commanda, w ch7al.','Qui, d’où, quoi, combien.'],['Li tsjlo','Clients inscrits'],['Chouf chkon dar compte w kayb9a 3ndek','Voir qui a créé un compte'],['Site jdid w sauvegarde dyal kolchi, bach','Nouveau site et sauvegarde complète, pour'],['bach','pour']];function run(){try{var root=document.querySelector('#dashboard');if(!root)return;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var v=n.nodeValue,nv=v;R.forEach(function(r){if(nv.indexOf(r[0])>-1)nv=nv.split(r[0]).join(r[1]);});if(nv!==v)n.nodeValue=nv;}}catch(e){}}setInterval(run,800);run();})();

/*WS-VISITORS-PANEL*/(function(){function fmt(t){return t?new Date(t).toLocaleString('fr-FR'):'—';}function dur(a,b){var s=Math.max(0,Math.round(((b||Date.now())-a)/1000));return Math.floor(s/60)+' min '+(s%60)+' s';}async function load(){var host=document.querySelector('#dashboard')||document.body;if(!host||document.querySelector('#ws-visitors'))return;var box=document.createElement('section');box.id='ws-visitors';box.style.cssText='background:#fff;border:1px solid #e5e5e5;border-radius:16px;padding:16px;margin:16px';box.innerHTML='<h2>Visiteurs — entrées et sorties</h2><p>Chargement…</p>';host.appendChild(box);try{var r=await fetch('/api/admin/visit-sessions');var j=await r.json();var rows=(j.sessions||[]).map(function(v){var online=Date.now()-v.last_seen<45000&&!v.ended;return '<tr><td>'+fmt(v.started)+'</td><td>'+(online?'En ligne':fmt(v.ended||v.last_seen))+'</td><td>'+dur(v.started,v.ended||v.last_seen)+'</td><td>'+v.pages+'</td><td>'+(v.product||v.last_page||'')+'</td><td>'+(v.city||'')+' '+(v.country||'')+'</td><td>'+(online?'🟢 En ligne':'Parti')+'</td></tr>';}).join('');box.innerHTML='<h2>Visiteurs — entrées et sorties</h2><p>'+(j.sessions||[]).length+' sessions récentes</p><div style="overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th>Entrée</th><th>Sortie / dernière activité</th><th>Durée</th><th>Pages</th><th>Produit / page</th><th>Ville</th><th>Statut</th></tr></thead><tbody>'+rows+'</tbody></table></div>';}catch(e){box.innerHTML='<h2>Visiteurs</h2><p>Impossible de charger les visites.</p>';}}document.addEventListener('DOMContentLoaded',load);setTimeout(load,1500);})();

/*WS-DASHFIX2: Visiteurs Accueil uniquement + nav basse blanche. Cause nav noire/or: d'anciens blocs JS peignent #ws116Nav en inline !important noir/or a intervalle, ce qui bat dashboard.css. Ici on repeint en inline !important blanc/rouge apres eux (observer + intervalle), sans animation. Cause visiteurs: #ws-visitors etait ajoute a #dashboard, hors panneaux; ici on le deplace dans [data-dpanel=overview] et on force son display selon l'onglet visible. */
(function(){'use strict';if(window.__wsDashfix2)return;window.__wsDashfix2=1;var last='overview';
function set(el,prop,val){if(!el||!el.style)return;if(el.style.getPropertyValue(prop)!==val||el.style.getPropertyPriority(prop)!=='important')el.style.setProperty(prop,val,'important');}
function isHome(){var panels=[].slice.call(document.querySelectorAll('[data-dpanel]'));if(!panels.length)return last==='overview';var vis=panels.filter(function(p){var s=window.getComputedStyle(p);return s.display!=='none'&&s.visibility!=='hidden';});if(vis.length)return vis.every(function(p){return p.getAttribute('data-dpanel')==='overview';});var sel=document.querySelector('[data-dpanel].sel');if(sel)return sel.getAttribute('data-dpanel')==='overview';return last==='overview';}
function paintNav(){[].slice.call(document.querySelectorAll('#ws116Nav,#wsBottom')).forEach(function(nav){set(nav,'background-color','rgb(255, 255, 255)');set(nav,'background-image','none');set(nav,'color','rgb(17, 17, 17)');set(nav,'border-color','rgb(229, 229, 229)');[].slice.call(nav.querySelectorAll('button')).forEach(function(b){var plus=b.classList.contains('ws116-plus')||b.getAttribute('data-go')==='+ Produit';var active=b.classList.contains('active')||b.classList.contains('on')||b.classList.contains('sel')||b.getAttribute('aria-selected')==='true';var fg=plus?'rgb(255, 255, 255)':(active?'rgb(225, 6, 0)':'rgb(17, 17, 17)');set(b,'background-color',plus?'rgb(225, 6, 0)':'rgb(255, 255, 255)');set(b,'background-image','none');set(b,'color',fg);set(b,'white-space','nowrap');set(b,'overflow','hidden');if(plus)set(b,'border-radius','50%');[].slice.call(b.querySelectorAll('span,svg')).forEach(function(s){set(s,'color',fg);set(s,'white-space','nowrap');set(s,'overflow','hidden');set(s,'text-overflow','ellipsis');set(s,'max-width','100%');if(s.tagName.toLowerCase()==='span'){set(s,'display','block');set(s,'font-size','10px');set(s,'line-height','1.1');}});});});}
function apply(){try{var box=document.getElementById('ws-visitors');var ov=document.querySelector('[data-dpanel="overview"]');if(box&&ov&&box.parentNode!==ov)ov.appendChild(box);if(box){var home=isHome();set(box,'display',home?'block':'none');if(box.getAttribute('aria-hidden')!==(home?'false':'true'))box.setAttribute('aria-hidden',home?'false':'true');if(home){set(box,'position','static');set(box,'max-width','100%');set(box,'box-sizing','border-box');set(box,'overflow-x','auto');}}paintNav();}catch(e){}}
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('[data-dtab],#ws116Nav button,#wsBottom button'):null;if(t){var k=t.getAttribute('data-dtab');if(k)last=k;else{var go=t.getAttribute('data-go')||t.textContent.trim();var map={'Accueil':'overview','Commandes':'orders','Produits':'products','+ Produit':'edit'};if(map[go])last=map[go];}}setTimeout(apply,0);setTimeout(apply,60);setTimeout(apply,250);},true);
var scheduled=false;function schedule(){if(scheduled)return;scheduled=true;setTimeout(function(){scheduled=false;apply();},250);}
/*dashfix6: pas d'observateur global (gel mobile), intervalle + clics suffisent*/
setInterval(apply,900);apply();setTimeout(apply,500);setTimeout(apply,1500);})();

/*WS-DASHFIX3: panneau Notifications (l'onglet n'avait aucun panneau), bouton Tester notification email POST /api/admin/notify-test, nav basse toujours au-dessus et cliquable en mobile, visiteurs section normale, sidebar blanche/rouge, recherche lisible. Sans animation, donnees/produits/commandes inchanges. */
(function(){'use strict';if(window.__wsDashfix3)return;window.__wsDashfix3=1;
function set(el,p,v){if(!el||!el.style)return;if(el.style.getPropertyValue(p)!==v||el.style.getPropertyPriority(p)!=='important')el.style.setProperty(p,v,'important');}
function qa(s,r){return[].slice.call((r||document).querySelectorAll(s));}
function showNotif(){var panel=document.querySelector('[data-dpanel="notifications"]');if(!panel)return;qa('[data-dpanel]').forEach(function(p){p.classList.toggle('sel',p===panel);set(p,'display',p===panel?'block':'none');});qa('[data-dtab]').forEach(function(b){var on=b.getAttribute('data-dtab')==='notifications';b.classList.toggle('active',on);b.classList.toggle('on',on);b.classList.toggle('sel',on);});qa('#ws116Nav button,#wsBottom button').forEach(function(b){b.classList.remove('active');});var m=document.querySelector('.ws116-plusmenu,#wsPlus');if(m)set(m,'display','none');try{panel.scrollIntoView({block:'start'});}catch(e){}}
function hideNotif(){var panel=document.querySelector('[data-dpanel="notifications"]');if(panel&&panel.classList.contains('sel')===false)set(panel,'display','none');}
function ensure(){var dlg=document.getElementById('dashboard');if(!dlg)return;var ov=document.querySelector('[data-dpanel="overview"]');var panel=document.querySelector('[data-dpanel="notifications"]');
if(!panel&&ov&&ov.parentNode){panel=document.createElement('section');panel.className='dash-panel';panel.setAttribute('data-dpanel','notifications');panel.innerHTML='<h2>Notifications</h2><div class="dash-card" style="background:#fff;border:1px solid #e5e5e5;border-radius:16px;padding:18px;max-width:640px"><p style="margin:0 0 6px;color:#111"><b>Email de notification des commandes</b></p><p style="margin:0 0 14px;color:#5b6472">Fournisseur : Resend (configuré). Destinataire : alilouyoussef6@gmail.com</p><button type="button" id="wsNotifyTest" style="background:#e10600;color:#fff;border:0;border-radius:999px;padding:13px 20px;font-weight:800;cursor:pointer;min-height:48px">Tester notification email</button><p id="wsNotifyStatus" role="status" aria-live="polite" style="margin:14px 0 0;color:#5b6472;white-space:pre-wrap;word-break:break-word"></p></div>';set(panel,'display','none');ov.parentNode.appendChild(panel);}
var btn=document.getElementById('wsNotifyTest');if(btn&&!btn.__wsBound){btn.__wsBound=1;btn.addEventListener('click',function(){var st=document.getElementById('wsNotifyStatus');btn.disabled=true;btn.textContent='Envoi en cours…';if(st){st.textContent='Envoi du test via Resend…';st.style.color='#5b6472';}fetch('/api/admin/notify-test',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(r){return r.text().then(function(t){var d=null;try{d=JSON.parse(t);}catch(e){}if(r.ok&&(!d||d.ok!==false)){if(st){st.textContent='✓ Succès : email de test envoyé via Resend à alilouyoussef6@gmail.com'+(t?'\n'+t.slice(0,300):'');st.style.color='#067647';}}else{if(st){st.textContent='✗ Échec ('+r.status+') : '+(t||'réponse vide').slice(0,300);st.style.color='#e10600';}}});}).catch(function(err){if(st){st.textContent='✗ Échec réseau : '+(err&&err.message?err.message:err);st.style.color='#e10600';}}).then(function(){btn.disabled=false;btn.textContent='Tester notification email';});});}
qa('.ws116-plusmenu,#wsPlus').forEach(function(menu){if(menu.querySelector('.ws-notify-plus'))return;var b=document.createElement('button');b.type='button';b.className='ws-notify-plus';b.textContent='Notifications — Tester notification email';b.style.cssText='display:block;width:100%;text-align:left;background:#fff;color:#e10600;border:0;border-top:1px solid #e5e5e5;padding:14px 16px;font-weight:800;cursor:pointer;min-height:48px';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();ensure();showNotif();});menu.appendChild(b);});}
function apply(){try{ensure();var mobile=window.innerWidth<=900;qa('#wsBottom').forEach(function(nav){set(nav,'display','none');});qa('#ws116Nav').forEach(function(nav){set(nav,'z-index','99999');set(nav,'pointer-events','auto');set(nav,'transform','none');set(nav,'margin','0');set(nav,'box-sizing','border-box');if(mobile){set(nav,'display','grid');set(nav,'position','fixed');set(nav,'left','8px');set(nav,'right','8px');set(nav,'width','calc(100dvw - 16px)');set(nav,'bottom','calc(10px + env(safe-area-inset-bottom, 0px))');set(nav,'grid-template-columns','repeat(5, minmax(0, 1fr))');set(nav,'max-width','calc(100dvw - 16px)');}else{set(nav,'display','none');}});var box=document.getElementById('ws-visitors');if(box){set(box,'position','static');set(box,'z-index','1');set(box,'grid-column','1 / -1');set(box,'width','100%');set(box,'margin-bottom','24px');}qa('#dashboard [data-dtab]').forEach(function(b){var on=b.classList.contains('active')||b.classList.contains('on')||b.classList.contains('sel');set(b,'background-color',on?'rgb(255, 241, 242)':'rgb(255, 255, 255)');set(b,'background-image','none');set(b,'color',on?'rgb(225, 6, 0)':'rgb(17, 17, 17)');qa('span,svg',b).forEach(function(s){set(s,'color',on?'rgb(225, 6, 0)':'rgb(17, 17, 17)');});});qa('#dashboard input[type="search"],#dashProdSearch,#dashOrderSearch').forEach(function(i){set(i,'padding-left','40px');});}catch(e){}}
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('[data-dtab],#ws116Nav button,#wsBottom button'):null;if(!t)return;var k=t.getAttribute('data-dtab');if(k==='notifications'||(!k&&/Notifications/.test(t.textContent||''))){setTimeout(function(){ensure();showNotif();apply();},30);}else{var panel=document.querySelector('[data-dpanel="notifications"]');if(panel){panel.classList.remove('sel');set(panel,'display','none');}setTimeout(apply,60);}},true);
window.addEventListener('resize',apply);setInterval(apply,1500);apply();setTimeout(apply,800);})();

/*WS-DASHFIX3b: le raccourci Notifications (#ws27Notif, sans data-dtab) envoyait vers Commandes; il ouvre maintenant le panneau Notifications. Raccourcis sidebar blancs/rouges. */
(function(){'use strict';function qa(s){return[].slice.call(document.querySelectorAll(s));}function set(el,p,v){if(el&&el.style&&(el.style.getPropertyValue(p)!==v||el.style.getPropertyPriority(p)!=='important'))el.style.setProperty(p,v,'important');}
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('#ws27Notif'):null;if(!t)return;setTimeout(function(){var panel=document.querySelector('[data-dpanel="notifications"]');if(!panel)return;qa('[data-dpanel]').forEach(function(p){p.classList.toggle('sel',p===panel);set(p,'display',p===panel?'block':'none');});qa('[data-dtab],.ws27-shortcut').forEach(function(b){var on=b.id==='ws27Notif';b.classList.toggle('active',on);b.classList.toggle('on',on);b.classList.toggle('sel',on);});try{panel.scrollIntoView({block:'start'});}catch(err){}},40);},true);
function paint(){qa('#dashboard .ws27-shortcut').forEach(function(b){var on=b.classList.contains('active')||b.classList.contains('on')||b.classList.contains('sel');set(b,'background-color',on?'rgb(255, 241, 242)':'rgb(255, 255, 255)');set(b,'color',on?'rgb(225, 6, 0)':'rgb(17, 17, 17)');qa2(b).forEach(function(s){set(s,'color',on?'rgb(225, 6, 0)':'rgb(17, 17, 17)');});});}function qa2(b){return[].slice.call(b.querySelectorAll('span,svg'));}setInterval(paint,1500);paint();})();

/*WS-DASHFIX4 ANALYTICS: metriques reelles D1 visit_sessions dans la carte Visiteurs, section normale de Vue d'ensemble, jamais fixe/flottante. En ligne = heartbeat <2 min et session non terminee. Entr\u00e9es/Sorties aujourd'hui/7j/30j. Lien Cloudflare Web Analytics. Aucun chiffre invente. */
(function(){'use strict';if(window.__wsAnalytics)return;window.__wsAnalytics=1;var loading=false;
function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function card(label,val,sub){return '<div style="background:#f7f8fa;border:1px solid #e5e5e5;border-radius:14px;padding:12px;min-width:0;box-sizing:border-box"><div style="font-size:12px;color:#5b6472;line-height:1.3">'+esc(label)+'</div><div style="font-size:24px;font-weight:900;color:#111;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(val)+'</div>'+(sub?'<div style="font-size:11px;color:#5b6472;line-height:1.3">'+esc(sub)+'</div>':'')+'</div>';}
function ensureBox(){var box=document.getElementById('ws-visitors');if(!box)return null;var el=document.getElementById('wsAnalytics');if(!el){el=document.createElement('div');el.id='wsAnalytics';el.style.cssText='margin:0 0 16px;box-sizing:border-box;max-width:100%';el.innerHTML='<p style="margin:0;color:#5b6472">Chargement des métriques visiteurs…</p>';if(box.firstChild&&box.firstChild.nextSibling)box.insertBefore(el,box.firstChild.nextSibling);else box.appendChild(el);}return el;}
function render(d){var el=ensureBox();if(!el)return;var p=d.periods||{},t=p.today||{},w=p.d7||{},m=p.d30||{},cf=d.cloudflareWebAnalytics||{};var empty=!(Number(m.entries)||Number(m.exits)||Number(d.online));var html='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;box-sizing:border-box">';html+=card('● En ligne maintenant',d.online,'activité < 2 min');html+=card("Entrées aujourd'hui",t.entries,(t.visitors||0)+' visiteurs uniques');html+=card("Sorties aujourd'hui",t.exits,'sessions terminées');html+=card('Entrées 7 jours',w.entries,(w.visitors||0)+' visiteurs uniques');html+=card('Sorties 7 jours',w.exits,'');html+=card('Entrées 30 jours',m.entries,(m.visitors||0)+' visiteurs uniques');html+=card('Sorties 30 jours',m.exits,'');html+='</div>';if(empty)html+='<p style="margin:12px 0 0;color:#5b6472">Aucune session enregistrée pour le moment.</p>';html+='<p style="margin:12px 0 0;color:#5b6472;font-size:13px;line-height:1.5">Source : sessions réelles du site (heartbeat 20 s, fuseau Africa/Casablanca). Métriques complètes (pages vues, pays, appareils, référents) : <a href="'+esc(cf.dashboardUrl||'https://dash.cloudflare.com/?to=/:account/web-analytics')+'" target="_blank" rel="noopener" style="color:#e10600;font-weight:800">Ouvrir Cloudflare Web Analytics</a>. '+(cf.configured?'Beacon Cloudflare configuré sur le site.':'Beacon Cloudflare non configuré : définissez la variable CF_WEB_ANALYTICS_TOKEN dans Cloudflare Pages pour l’activer.')+'</p>';el.innerHTML=html;}
function fail(msg){var el=ensureBox();if(!el)return;el.innerHTML='<p style="margin:0 0 10px;color:#e10600">Impossible de charger les métriques visiteurs'+(msg?' ('+esc(msg)+')':'')+'.</p><button type="button" id="wsAnalyticsRetry" style="background:#111;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:800;cursor:pointer;min-height:44px">Réessayer</button>';var b=document.getElementById('wsAnalyticsRetry');if(b)b.addEventListener('click',load);}
function load(){if(loading||document.hidden)return;if(!document.getElementById('ws-visitors'))return;loading=true;fetch('/api/admin/presence-analytics',{credentials:'same-origin',headers:{'Accept':'application/json'}}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(render).catch(function(e){fail(e&&e.message);}).then(function(){loading=false;});}
setInterval(function(){ensureBox();load();},30000);setTimeout(function(){ensureBox();load();},1200);setTimeout(load,4000);})();

/*WS-DASHFIX7 PERF: les anciens blocs repeignent en boucle (gel mobile). Apres init, on arrete les intervalles herites et on garde une seule boucle legere: visiteurs overview uniquement, une seule nav basse blanche centree, analytics reels 30s. Aucune animation.*/
(function(){'use strict';if(window.__wsDashfix7)return;window.__wsDashfix7=1;
function q(s){return document.querySelector(s);}
function qa(s){return [].slice.call(document.querySelectorAll(s));}
function set(el,p,v){if(el&&el.style&&(el.style.getPropertyValue(p)!==v||el.style.getPropertyPriority(p)!=='important'))el.style.setProperty(p,v,'important');}
function apply(){try{
if(!document.getElementById('wsDashfix7Style')){var st=document.createElement('style');st.id='wsDashfix7Style';st.textContent='#dashboard *,#ws116Nav *{animation:none!important;transition:none!important}';document.head.appendChild(st);}
var ov=q('[data-dpanel="overview"]'),vis=q('#ws-visitors');
if(ov&&vis&&vis.parentNode!==ov)ov.appendChild(vis);
var show=false;if(ov){var cs=window.getComputedStyle(ov);show=cs.display!=='none'&&cs.visibility!=='hidden';}
if(vis){set(vis,'display',show?'block':'none');set(vis,'position','static');set(vis,'width','100%');set(vis,'max-width','100%');set(vis,'box-sizing','border-box');set(vis,'margin-left','0');set(vis,'margin-right','0');}
qa('#wsBottom').forEach(function(n){set(n,'display','none');set(n,'visibility','hidden');set(n,'pointer-events','none');});
var nav=q('#ws116Nav');
if(nav){set(nav,'background-color','#ffffff');set(nav,'background-image','none');set(nav,'color','#111111');set(nav,'transform','none');set(nav,'margin','0');set(nav,'box-sizing','border-box');set(nav,'z-index','99999');set(nav,'pointer-events','auto');
if(window.innerWidth<=900){set(nav,'display','grid');set(nav,'position','fixed');set(nav,'left','8px');set(nav,'right','8px');set(nav,'width','calc(100dvw - 16px)');set(nav,'max-width','calc(100dvw - 16px)');set(nav,'bottom','calc(8px + env(safe-area-inset-bottom,0px))');}}
qa('#ws116Nav button').forEach(function(b){var plus=b.classList.contains('ws116-plus');var on=b.classList.contains('active');set(b,'background-color',plus?'#e10600':'transparent');set(b,'color',plus?'#ffffff':(on?'#e10600':'#111111'));set(b,'white-space','nowrap');});
qa('#dashboard .adm-side').forEach(function(s){set(s,'background-color','#ffffff');set(s,'background-image','none');set(s,'color','#111111');});
qa('video').forEach(function(v){try{v.pause();v.removeAttribute('autoplay');}catch(e){}});
}catch(e){}}
function analytics(){var box=q('#wsAnalytics');if(!box||document.hidden)return;
fetch('/api/admin/presence-analytics',{credentials:'same-origin',headers:{'Accept':'application/json'}}).then(function(r){return r.json();}).then(function(d){if(!d||!d.ok)throw new Error('reponse');var p=d.periods||{},t=p.today||{},w=p.d7||{},m=p.d30||{};
function card(l,v,s){return '<div style="background:#f7f8fa;border:1px solid #e5e5e5;border-radius:14px;padding:12px;min-width:0;box-sizing:border-box"><div style="font-size:12px;color:#5b6472">'+l+'</div><div style="font-size:24px;font-weight:800;color:#111;line-height:1.2">'+v+'</div><div style="font-size:12px;color:#8a93a3">'+s+'</div></div>';}
var empty=!(Number(m.entries)||Number(m.exits)||Number(d.online));
var sig=JSON.stringify([d.online,t,w,m,empty]);if(box.__sig===sig)return;box.__sig=sig;box.innerHTML=(empty?'<p style="margin:0 0 10px;color:#5b6472">Aucune session visiteur enregistree pour le moment.</p>':'')+'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0">'
+card('En ligne maintenant',d.online,'actifs depuis moins de 2 min')
+card('Entr\u00e9es aujourd\u2019hui',t.entries,(t.visitors||0)+' visiteurs uniques')
+card('Sorties aujourd\u2019hui',t.exits,'fuseau Africa/Casablanca')
+card('Entr\u00e9es 7 jours',w.entries,(w.visitors||0)+' visiteurs uniques')
+card('Sorties 7 jours',w.exits,'7 derniers jours')
+card('Entr\u00e9es 30 jours',m.entries,(m.visitors||0)+' visiteurs uniques')
+card('Sorties 30 jours',m.exits,'30 derniers jours')
+'</div><p style="font-size:12px;color:#5b6472;margin:0">Source reelle: sessions visiteurs D1, heartbeat 20 s. Metriques completes: <a href="https://dash.cloudflare.com/?to=/:account/web-analytics" target="_blank" rel="noopener">Ouvrir Cloudflare Web Analytics</a>'+((d.cloudflareWebAnalytics&&d.cloudflareWebAnalytics.configured)?'.':' — beacon non configure: definir CF_WEB_ANALYTICS_TOKEN dans Cloudflare Pages.')+'</p>';
}).catch(function(){if(box.textContent.indexOf('Chargement')>=0)box.innerHTML='<p style="margin:0;color:#e10600">Impossible de charger les metriques visiteurs. Rechargez la page pour reessayer.</p>';});}
function calm(){if(!q('#ws-visitors')||!q('#ws116Nav')){setTimeout(calm,4000);return;}
for(var i=1;i<30000;i++)clearInterval(i);
apply();analytics();setInterval(apply,2000);setInterval(analytics,30000);setTimeout(calm,20000);}
document.addEventListener('click',function(){setTimeout(apply,60);setTimeout(apply,350);setTimeout(calm,1200);},true);
window.addEventListener('resize',apply);
setTimeout(calm,3500);setTimeout(calm,9000);
})();

/*WS-DASHFIX9 anti-flash nav: les anciens painters posent noir/or en inline !important en boucle; le CSS ne peut pas les battre et la nav clignote blanc/noir/disparait. Observateur CIBLE (style de la nav, de la barre laterale, de #wsBottom, de #ws-visitors uniquement, pas global): corrige avant le rendu. Ferme = retour boutique (le dialog est force visible par le CSS anti-flash).*/
(function(){'use strict';if(window.__wsDashfix9)return;window.__wsDashfix9=1;
function q(s){return document.querySelector(s);}
function qa(s){return [].slice.call(document.querySelectorAll(s));}
function set(el,p,v){if(el&&el.style&&(el.style.getPropertyValue(p)!==v||el.style.getPropertyPriority(p)!=='important'))el.style.setProperty(p,v,'important');}
function fix(){
qa('#wsBottom').forEach(function(n){set(n,'display','none');set(n,'visibility','hidden');set(n,'pointer-events','none');});
var nav=q('#ws116Nav');
if(nav){set(nav,'background-color','#ffffff');set(nav,'background-image','none');set(nav,'color','#111111');set(nav,'opacity','1');set(nav,'visibility','visible');set(nav,'transform','none');set(nav,'margin','0');set(nav,'box-sizing','border-box');set(nav,'z-index','99999');set(nav,'pointer-events','auto');
if(window.innerWidth<=900){set(nav,'display','grid');set(nav,'position','fixed');set(nav,'left','8px');set(nav,'right','8px');set(nav,'width','calc(100dvw - 16px)');set(nav,'max-width','calc(100dvw - 16px)');set(nav,'bottom','calc(8px + env(safe-area-inset-bottom,0px))');}}
qa('#ws116Nav button').forEach(function(b){var plus=b.classList.contains('ws116-plus');var on=b.classList.contains('active');set(b,'background-color',plus?'#e10600':'transparent');set(b,'color',plus?'#ffffff':(on?'#e10600':'#111111'));set(b,'white-space','nowrap');set(b,'opacity','1');set(b,'visibility','visible');});
qa('#dashboard .adm-side').forEach(function(s){set(s,'background-color','#ffffff');set(s,'background-image','none');set(s,'color','#111111');set(s,'opacity','1');set(s,'visibility','visible');});
var ov=q('[data-dpanel="overview"]'),vis=q('#ws-visitors');
if(ov&&vis&&vis.parentNode!==ov)ov.appendChild(vis);
if(vis&&ov){var cs=window.getComputedStyle(ov);var show=cs.display!=='none'&&cs.visibility!=='hidden';set(vis,'display',show?'block':'none');set(vis,'position','static');set(vis,'width','100%');set(vis,'max-width','100%');set(vis,'box-sizing','border-box');}
}
var mo=new MutationObserver(function(){fix();watch();});
function watch(){qa('#ws116Nav,#wsBottom,#ws-visitors,#dashboard .adm-side').forEach(function(el){if(el.__wsObs)return;el.__wsObs=1;mo.observe(el,{attributes:true,attributeFilter:['style','class']});});}
fix();watch();
var tries=0;var iv=setInterval(function(){fix();watch();if(++tries>40)clearInterval(iv);},250);
document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('#dashClose'):null;if(t){e.preventDefault();window.location.href='/';return;}setTimeout(function(){fix();watch();},80);},true);
window.addEventListener('resize',fix);
})();
