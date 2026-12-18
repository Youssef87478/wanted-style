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
