/* Randothèque – suivi de ce qui est cliqué sur le blog des Godillots Ailés.
   Ce fichier tourne sur la page du blog : il y est amené par assets/promeneur.js, lui-même chargé par le code
   d'intégration du compteur (gadget HTML/JavaScript de Blogger). Le code déjà collé sur le blog n'a pas à changer.
   Sont relevés, avec la rando de l'article et sa date :
   - dans les articles : audios (mp3), traces GPX, cartes et profils, fiches d'effort (HKG), traces Google Earth,
     vues du parking et points de départ (Google Maps), albums photos, photos agrandies, vidéos et survols 3D
     (premier clic dans le cadre), météo, autres documents ;
   - autour : pages du menu, départements (libellés), articles ouverts, archives, pages suivantes, recherches,
     liens externes des colonnes ;
   - chaque page du blog affichée (pour savoir quels articles sont lus).
   Tout part au moteur des stats (/stats/collect.php), onglet « Blog Godillots » de l'espace stats.
   Aucun cookie n'est posé sur le blog. */
(function () {
  'use strict';
  var me = document.currentScript;
  if (!me || !me.src || !window.fetch || !window.JSON || window.rtBlogSuivi) return;
  window.rtBlogSuivi = true;

  var END = me.getAttribute('data-endpoint') || new URL('../../stats/collect.php', me.src).href;
  var SITE = me.getAttribute('data-site') || 'ga';
  var HOME = new URL(me.src).host; // les cadres de la Randothèque (compteur, survol 3D)

  // Robots et navigateurs pilotés par un programme : rien n'est envoyé (comme assets/stats.js).
  var n = navigator, d = document, ua = n.userAgent || '';
  if (n.webdriver || /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|prerender|phantom|selenium|puppeteer|playwright|electron/i.test(ua)) return;
  if (!/^Mozilla\/5\.0 \(/.test(ua)) return;

  var AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|wma|flac)(?:$|[?#])/i;
  var TRACE_EXT = /\.(gpx|kmz|kml)(?:$|[?#])/i;
  var FILE_EXT = /\.(pdf|docx?|xlsx?|pptx?|odt|ods|zip)(?:$|[?#])/i;
  function clean(s, max) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, max); }

  // Date de la rando, écrite en toutes lettres dans le titre de l'article (« Mardi 15 décembre 2026 ») ou sur
  // sa première ligne : rendue en AAAA-MM-JJ (même lecture que scripts/scrape-blog.mjs).
  var MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
  function frenchDate(s) {
    var t = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    var m = t.match(/(\d{1,2})(?:er)?\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(\d{4})/);
    return m ? m[3] + '-' + ('0' + (MONTHS.indexOf(m[2]) + 1)).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
  }
  // Nom de la rando : première ligne de l'article, sans ce qui suit (effort, trace, animateurs…).
  function randoName(line) {
    var s = String(line || '').replace(/\s+/g, ' ').trim();
    var cut = s.search(/\s(?:EFFORT\b|\d{1,3}\s*HKG\b|_\s*\d|Route\b|Trace\b|GPX\b|Reco\b|Carte\b|M[ée]t[ée]o|Animateurs?\b|Accompagnateurs?\b|\*{2,}|-\s*\d+(?:[.,]\d+)?\s*km|Participation\b)/i);
    if (cut > 0) s = s.slice(0, cut);
    s = s.replace(/[\s\-–:>_*.]+$/, '').replace(/^[\s\-–:"«]+/, '').replace(/["»]+$/, '').trim();
    return s.replace(/\s+\d{1,3}$/, '').trim();
  }

  // Article où se trouve l'élément (ou l'article affiché, pour une page d'article) : titre, adresse (sur la page
  // d'accueil, le titre de l'article est un lien), nom et date de la rando. Hors d'un article : tout est vide.
  function article(el) {
    var post = el && el.closest ? el.closest('.post, .post-outer, article, .hentry') : null;
    if (!post) return { title: '', url: '', name: '', date: '' };
    var title = post.querySelector('.post-title, .entry-title, h1, h2, h3');
    var link = title && (title.querySelector('a[href]') || title.closest('a[href]'));
    var url = link ? link.href : location.href;
    try { var u = new URL(url, location.href); url = u.origin + u.pathname; } catch (e) { url = ''; }
    var body = post.querySelector('.post-body, .entry-content');
    var first = '';
    if (body) {
      var lines = String(body.innerText || body.textContent || '').split('\n');
      for (var i = 0; i < lines.length && i < 80; i++) if (/[A-Za-zÀ-ÿ]{3}/.test(lines[i])) { first = lines[i].trim(); break; }
    }
    var t = clean(title ? title.textContent : '', 200);
    return { title: t, url: url.slice(0, 300), name: clean(randoName(first), 200), date: frenchDate(t) || frenchDate(first) };
  }

  // Page du blog où l'on se trouve.
  function where() {
    var p = location.pathname;
    if (p === '/' || p === '') return 'accueil';
    if (/^\/\d{4}\/\d{2}\/[^/]+\.html$/.test(p)) return 'article';
    if (/^\/p\//.test(p)) return 'page';
    return 'liste'; // recherche, libellé, archives
  }

  // Nature d'un lien cliqué (clé reconnue par le serveur), ou '' s'il n'est pas compté.
  function linkKind(a) {
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return ''; }
    if (!/^https?:$/.test(url.protocol)) return '';
    var host = url.hostname.replace(/^www\./, '').toLowerCase(), p = url.pathname, href = url.href;
    var text = clean((a.textContent || '') + ' ' + (a.getAttribute('title') || ''), 200);
    var inPost = !!a.closest('.post-body, .entry-content');
    var hasImg = !!a.querySelector('img');
    var file = /(^|\.)(drive|docs)\.google\.com$|dropbox(usercontent)?\.com$/.test(host);

    if (AUDIO_EXT.test(href) || /\b(audio|mp3)\b/i.test(text)) return 'mp3';
    if (TRACE_EXT.test(href) || (inPost && /\bgpx\b|\b(circuit|trace)\s+gps\b/i.test(text))) return 'gpx';
    if (/^photos\.(google\.com|app\.goo\.gl)$|^picasaweb\.google\.com$/.test(host) || (host === 'goo.gl' && /^\/photos/.test(p))) return 'photos';
    if (host === 'earth.google.com') return 'earth';
    if (/^maps\.app\.goo\.gl$|^maps\.google\.|^goo\.gl$/.test(host) || (/(^|\.)google\.[a-z.]+$/.test(host) && /^\/maps/.test(p))) return /parking/i.test(text) ? 'parking' : 'depart';
    if (/(^|\.)(youtube\.com|youtu\.be|vimeo\.com|relive\.cc|relive\.com)$/.test(host)) return 'video';
    if (host === location.hostname.replace(/^www\./, '').toLowerCase()) {
      if (/^\/p\//.test(p)) return 'page';
      if (/^\/search\/label\//.test(p)) return 'label';
      if (/^\/search/.test(p)) return 'pager';
      if (/^\/\d{4}\/\d{2}\/[^/]+\.html$/.test(p)) return 'article';
      if (/^\/\d{4}\/(\d{2}\/)?$/.test(p)) return 'archive';
      if (p === '/') return 'page';
      return '';
    }
    if (inPost && hasImg && /googleusercontent\.com$|\.bp\.blogspot\.com$|^blogger\.com$/.test(host)) return 'image';
    if (inPost && (file || FILE_EXT.test(href) || hasImg) && /\bcarte|\bprofil/i.test(text)) return 'carte';
    if (inPost && /\bhkg\b|\beffort\b|\bibp\b/i.test(text)) return 'effort';
    if (/meteo|vigilance|vigicrues/.test(host)) return 'meteo';
    if (file || FILE_EXT.test(href)) return 'doc';
    return 'lien';
  }

  // Une même chose cliquée deux fois dans les deux secondes (double clic) n'est comptée qu'une fois.
  var lastKey = '', lastAt = 0;
  function send(kind, href, text, el) {
    var now = Date.now(), key = kind + '|' + href;
    if (key === lastKey && now - lastAt < 2000) return;
    lastKey = key; lastAt = now;
    var art = article(el);
    var body = JSON.stringify({
      t: 'bl', s: SITE, k: kind, tc: n.maxTouchPoints || 0,
      h: String(href).slice(0, 300), l: clean(text, 80), a: art.title, u: art.url, w: where(),
      n: art.name, d: art.date,
    });
    try {
      // keepalive : la requête part même si le lien s'ouvre dans le même onglet
      fetch(END, { method: 'POST', body: body, keepalive: true, credentials: 'omit', mode: 'cors', headers: { 'Content-Type': 'text/plain' } })
        .catch(function () { /* rien */ });
    } catch (e) { /* rien */ }
  }

  function linkText(a) {
    var img = a.querySelector('img');
    return clean(a.textContent, 80) || clean(a.getAttribute('title') || (img && (img.getAttribute('alt') || img.getAttribute('title'))), 80)
      || (img ? 'Image' : a.hostname.replace(/^www\./, ''));
  }
  function onClick(e) {
    if (e.type === 'auxclick' && e.button !== 1) return; // clic du milieu : ouverture dans un nouvel onglet
    var t = e.target && e.target.closest ? e.target : null;
    var a = t && t.closest('a[href]');
    if (!a) return;
    var kind = linkKind(a);
    if (kind) send(kind, a.href, linkText(a), a);
  }
  d.addEventListener('click', onClick, true);
  d.addEventListener('auxclick', onClick, true);

  // Lecteur audio ou vidéo intégré à un article (balises <audio>, <video>) : compté au lancement de la lecture.
  d.addEventListener('play', function (e) {
    var el = e.target;
    if (!el || (el.tagName !== 'AUDIO' && el.tagName !== 'VIDEO')) return;
    var src = el.currentSrc || el.src || '';
    if (!/^https?:/i.test(src)) return;
    send(el.tagName === 'AUDIO' ? 'mp3' : 'video', src, el.getAttribute('title') || el.getAttribute('aria-label') || (el.tagName === 'AUDIO' ? 'Lecteur audio' : 'Vidéo'), el);
  }, true);

  // Vidéos (Blogger, YouTube…) et survols 3D : ce sont des cadres, dont les clics ne se voient pas d'ici.
  // Le premier clic dans un cadre lui donne la main (la page perd le focus) : compté une fois par cadre.
  var framesSeen = [];
  addEventListener('blur', function () {
    setTimeout(function () {
      var f = d.activeElement;
      if (!f || f.tagName !== 'IFRAME' || framesSeen.indexOf(f) >= 0) return;
      var url;
      try { url = new URL(f.src, location.href); } catch (e) { return; }
      var host = url.hostname.replace(/^www\./, '').toLowerCase(), kind = '';
      if (url.host === HOME) kind = /survol\.html$/.test(url.pathname) ? 'survol' : '';
      else if (/youtube(-nocookie)?\.com$|youtu\.be$|vimeo\.com$|dailymotion\.com$|relive\.(cc|com)$/.test(host) || (host === 'blogger.com' && /^\/video/.test(url.pathname))) kind = 'video';
      if (!kind) return;
      framesSeen.push(f);
      var label = kind === 'survol' ? (url.searchParams.get('t') || f.getAttribute('title') || 'Survol 3D') : (f.getAttribute('title') || 'Vidéo ' + host);
      send(kind, url.origin + url.pathname + (url.searchParams.get('id') ? '?id=' + url.searchParams.get('id') : ''), label, f);
    }, 0);
  });

  // Recherche dans le blog.
  d.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || f.tagName !== 'FORM' || !/\/search/.test(f.getAttribute('action') || '')) return;
    var q = f.querySelector('input[name="q"], input[type="text"], input[type="search"]');
    var text = clean(q && q.value, 80);
    if (text) send('search', location.origin + '/search?q=' + encodeURIComponent(text), text.toLowerCase(), null);
  }, true);

  // Page du blog affichée : sur la page d'un article, avec sa rando et sa date.
  function view() {
    var post = where() === 'article' ? d.querySelector('.post, .post-outer, article, .hentry') : null;
    send('view', location.origin + location.pathname, clean(d.title, 80), post);
  }
  if (d.prerendering) d.addEventListener('prerenderingchange', view, { once: true });
  else view();
})();
