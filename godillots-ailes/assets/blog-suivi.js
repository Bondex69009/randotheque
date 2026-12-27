/* Randothèque – suivi des clics sur les audios (mp3) du blog des Godillots Ailés.
   Ce fichier tourne sur la page du blog : il y est amené par assets/promeneur.js, lui-même chargé par le code
   d'intégration du compteur (gadget HTML/JavaScript de Blogger). Le code déjà collé sur le blog n'a pas à changer.
   Chaque clic sur un lien audio d'un article (« PRESENTATION - Audio 2'34" », « RESUME - Audio… », fichier .mp3…)
   ou chaque lecture d'un lecteur audio est envoyé au moteur des stats (/stats/collect.php), qui le range dans
   l'onglet « Blog Godillots » de l'espace stats. Aucun cookie n'est posé sur le blog. */
(function () {
  'use strict';
  var me = document.currentScript;
  if (!me || !me.src || !window.fetch || !window.JSON || window.rtBlogSuivi) return;
  window.rtBlogSuivi = true;

  var END = me.getAttribute('data-endpoint') || new URL('../../stats/collect.php', me.src).href;
  var SITE = me.getAttribute('data-site') || 'ga';

  // Robots et navigateurs pilotés par un programme : rien n'est envoyé (comme assets/stats.js).
  var n = navigator, d = document, ua = n.userAgent || '';
  if (n.webdriver || /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|prerender|phantom|selenium|puppeteer|playwright|electron/i.test(ua)) return;
  if (!/^Mozilla\/5\.0 \(/.test(ua)) return;

  var AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|wma|flac)(?:$|[?#])/i;
  function clean(s, max) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, max); }

  // Lien audio : son texte parle d'« audio » ou de « mp3 » (liens Google Drive des articles), ou son adresse
  // est celle d'un fichier son.
  function isAudioLink(a) {
    var href = a.getAttribute('href') || '';
    if (!/^https?:/i.test(a.href || '')) return false;
    return AUDIO_EXT.test(href) || /\b(audio|mp3)\b/i.test(a.textContent || '') || /\b(audio|mp3)\b/i.test(a.getAttribute('title') || '');
  }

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

  // Article où se trouve l'élément : titre, adresse (sur la page d'accueil, le titre de l'article est un lien),
  // nom et date de la rando.
  function article(el) {
    var post = el.closest('.post, .post-outer, article, .hentry');
    var title = post && post.querySelector('.post-title, .entry-title, h1, h2, h3');
    var link = title && (title.querySelector('a[href]') || title.closest('a[href]'));
    var url = link ? link.href : location.href;
    try { var u = new URL(url, location.href); url = u.origin + u.pathname; } catch (e) { url = ''; }
    var body = post && post.querySelector('.post-body, .entry-content');
    var first = '';
    if (body) {
      var lines = String(body.innerText || body.textContent || '').split('\n');
      for (var i = 0; i < lines.length && i < 80; i++) if (/[A-Za-zÀ-ÿ]{3}/.test(lines[i])) { first = lines[i].trim(); break; }
    }
    var t = clean(title ? title.textContent : d.title, 200);
    return {
      title: t,
      url: post ? url.slice(0, 300) : '',
      name: clean(randoName(first), 200),
      date: frenchDate(t) || frenchDate(first),
    };
  }

  // Page du blog où le clic a eu lieu.
  function where() {
    var p = location.pathname;
    if (p === '/' || p === '') return 'accueil';
    if (/^\/\d{4}\/\d{2}\/[^/]+\.html$/.test(p)) return 'article';
    if (/^\/p\//.test(p)) return 'page';
    return 'liste'; // recherche, libellé, archives
  }

  // Un même audio cliqué deux fois dans les deux secondes (double clic) n'est compté qu'une fois.
  var lastKey = '', lastAt = 0;
  function send(href, text, el) {
    var now = Date.now();
    if (href === lastKey && now - lastAt < 2000) return;
    lastKey = href; lastAt = now;
    var art = article(el);
    var body = JSON.stringify({
      t: 'bl', s: SITE, tc: n.maxTouchPoints || 0,
      h: String(href).slice(0, 300), l: clean(text, 80), a: art.title, u: art.url, w: where(),
      n: art.name, d: art.date,
    });
    try {
      // keepalive : la requête part même si le lien s'ouvre dans le même onglet
      fetch(END, { method: 'POST', body: body, keepalive: true, credentials: 'omit', mode: 'cors', headers: { 'Content-Type': 'text/plain' } })
        .catch(function () { /* rien */ });
    } catch (e) { /* rien */ }
  }

  function onClick(e) {
    if (e.type === 'auxclick' && e.button !== 1) return; // clic du milieu : ouverture dans un nouvel onglet
    var t = e.target && e.target.closest ? e.target : null;
    var a = t && t.closest('a[href]');
    if (!a || !isAudioLink(a)) return;
    send(a.href, a.textContent || a.getAttribute('title') || 'Audio', a);
  }
  d.addEventListener('click', onClick, true);
  d.addEventListener('auxclick', onClick, true);

  // Lecteur audio intégré à un article (balise <audio>) : compté au lancement de la lecture.
  d.addEventListener('play', function (e) {
    var el = e.target;
    if (!el || el.tagName !== 'AUDIO') return;
    var src = el.currentSrc || el.src || '';
    if (!/^https?:/i.test(src)) return;
    send(src, el.getAttribute('title') || el.getAttribute('aria-label') || 'Lecteur audio', el);
  }, true);
})();
