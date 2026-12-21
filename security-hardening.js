/* WANTED STYLE - durcissement client (boutique + admin).
   Injecte en tete de page par _worker.js. Il neutralise le HTML dangereux
   issu de champs non echappes, valide les URL d'images et assainit le
   stockage local. Les gestionnaires inline volontaires (onclick, onchange,
   oninput, onsubmit, clavier) sont conserves car l'interface en depend;
   les gestionnaires automatiques (onerror, onload...) sont retires, sauf
   le repli d'image connu (this.src = ...). */
(function () {
  'use strict';
  if (window.__wsHardened) return;
  window.__wsHardened = true;
  var PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="100%" height="100%" fill="#eeeeee"/></svg>');
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  window.__wsEsc = esc;
  function safeImgUrl(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return PLACEHOLDER;
    if (/^data:image\/(png|jpe?g|gif|webp|avif);/i.test(s)) return s;
    if (/^blob:/i.test(s)) return s;
    if (/^(javascript|vbscript|data):/i.test(s)) return PLACEHOLDER;
    try {
      var u = new URL(s, location.href);
      if (u.protocol === 'https:' || u.origin === location.origin) return s;
    } catch (e) {}
    return PLACEHOLDER;
  }
  window.__wsSafeImgUrl = safeImgUrl;
  function badUrl(v) {
    var s = String(v || '').replace(/[\u0000-\u0020]/g, '').toLowerCase();
    return s.indexOf('javascript:') === 0 || s.indexOf('vbscript:') === 0 ||
      s.indexOf('data:text/html') === 0 || s.indexOf('data:application/xhtml') === 0;
  }
  var KEEP_HANDLER = { onclick: 1, ondblclick: 1, onchange: 1, oninput: 1, onsubmit: 1, onkeydown: 1, onkeyup: 1, onkeypress: 1 };
  function clean(root) {
    var els = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var i = els.length - 1; i >= 0; i--) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'iframe') {
        var src = el.getAttribute('src') || '';
        if (!/^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//i.test(src)) { el.remove(); continue; }
      }
      if (tag === 'link') {
        var rel = (el.getAttribute('rel') || '').toLowerCase(), href = el.getAttribute('href') || '';
        var okLink = rel === 'stylesheet' && (/^https:/i.test(href) || href.charAt(0) === '/');
        if (!okLink) { el.remove(); continue; }
      }
      if (['script', 'object', 'embed', 'base', 'meta', 'foreignobject', 'animate', 'set', 'handler'].indexOf(tag) >= 0) { el.remove(); continue; }
      var attrs = el.attributes ? Array.prototype.slice.call(el.attributes) : [];
      for (var j = 0; j < attrs.length; j++) {
        var a = attrs[j], n = a.name.toLowerCase(), v = a.value || '';
        if (n.indexOf('on') === 0) {
          if (KEEP_HANDLER[n]) continue;
          if (n === 'onerror' && /^\s*this\.(src|onerror)\s*=/.test(v) && !badUrl(v)) continue;
          el.removeAttribute(a.name); continue;
        }
        if (n === 'srcdoc' || (n === 'xlink:href' && badUrl(v))) { el.removeAttribute(a.name); continue; }
        if ((n === 'href' || n === 'action' || n === 'formaction' || n === 'background' || n === 'poster' || n === 'data') && badUrl(v)) { el.removeAttribute(a.name); continue; }
        if (tag === 'img' && (n === 'src' || n === 'data-src')) { el.setAttribute(a.name, safeImgUrl(v)); continue; }
        if (n === 'srcset') {
          el.setAttribute(a.name, v.split(',').map(function (p) {
            var t = p.trim().split(/\s+/); if (t[0]) t[0] = safeImgUrl(t[0]); return t.join(' ');
          }).join(', '));
          continue;
        }
        if (n === 'style' && /expression\s*\(|javascript:|-moz-binding/i.test(v)) { el.removeAttribute(a.name); continue; }
      }
      if (tag === 'a' && el.getAttribute('target') === '_blank') el.setAttribute('rel', 'noopener noreferrer');
    }
  }
  var busy = false;
  function sanitize(html) {
    var s = String(html == null ? '' : html);
    if (busy || s.indexOf('<') < 0) return s;
    busy = true;
    try {
      var t = document.createElement('template');
      t.innerHTML = s;
      clean(t.content);
      return t.innerHTML;
    } catch (e) { return esc(s); } finally { busy = false; }
  }
  window.__wsSanitizeHtml = sanitize;
  try {
    var desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (desc && desc.set && desc.configurable) {
      Object.defineProperty(Element.prototype, 'innerHTML', {
        configurable: true, enumerable: desc.enumerable, get: desc.get,
        set: function (v) { desc.set.call(this, sanitize(v)); }
      });
    }
  } catch (e) {}
  try {
    var origInsert = Element.prototype.insertAdjacentHTML;
    Element.prototype.insertAdjacentHTML = function (pos, html) { return origInsert.call(this, pos, sanitize(html)); };
  } catch (e) {}
  try {
    var imgDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (imgDesc && imgDesc.set && imgDesc.configurable) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        configurable: true, enumerable: imgDesc.enumerable, get: imgDesc.get,
        set: function (v) { imgDesc.set.call(this, safeImgUrl(v)); }
      });
    }
  } catch (e) {}
  function cleanValue(v, depth) {
    if (!v || typeof v !== 'object' || depth > 8) return v;
    if (Array.isArray(v)) return v.slice(0, 1000).map(function (x) { return cleanValue(x, depth + 1); });
    var o = {};
    Object.keys(v).slice(0, 500).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      o[k] = cleanValue(v[k], depth + 1);
    });
    return o;
  }
  function validateStored(key, val) {
    if (val == null) return val;
    var s = String(val);
    if (s.length > 4500000) return null;
    var t = s.trim();
    if (t.charAt(0) === '{' || t.charAt(0) === '[') {
      try {
        var p = cleanValue(JSON.parse(t), 0);
        if (/cart|panier/i.test(key)) {
          if (!Array.isArray(p)) return '[]';
          p = p.filter(function (it) { return it && typeof it === 'object'; }).slice(0, 200).map(function (it) {
            it.qty = Math.min(99, Math.max(1, parseInt(it.qty || it.quantity || 1, 10) || 1));
            return it;
          });
        }
        if (/fav/i.test(key) && !Array.isArray(p)) return '[]';
        return JSON.stringify(p);
      } catch (e) { return null; }
    }
    return s;
  }
  window.__wsValidateStored = validateStored;
  try {
    [window.localStorage, window.sessionStorage].forEach(function (store) {
      if (!store) return;
      var keys = [];
      for (var i = 0; i < store.length; i++) keys.push(store.key(i));
      keys.forEach(function (k) {
        if (!k) return;
        var v = store.getItem(k), nv = validateStored(k, v);
        if (nv === null) store.removeItem(k);
        else if (nv !== v) store.setItem(k, nv);
      });
    });
    var origSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      var key = String(k);
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
      var nv = validateStored(key, v);
      if (nv === null) return;
      return origSet.call(this, key, nv);
    };
  } catch (e) {}
})();
