/* ---------- Assemblage d'une page du portfolio ----------
   Chaque page (index.html, curiosites.html, a-propos.html) ne contient que SA partie, dans <template id="tpl-page">.
   Tout le reste (en-tête, menu, avatar, fenêtres : fiches projets, carnet, vidéos, lettre…) est dans
   partials/commun.html, partagé par les 3 pages. On insère la partie de la page à la place de <page-sections>,
   puis on lance le site (window.__mountSite, défini dans js/app.js).

   Version téléphone (mobile.html) : même gabarit commun (donc mêmes fiches, carnet, vidéos, affiches, lettre),
   et les cartes de projets + les objets de l'étagère sont repris tels quels dans index.html et curiosites.html :
   une modification faite sur le site ordinateur apparaît aussi sur téléphone. */
(function () {
  const build = (communHtml, prep) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = '<x-dc>' + communHtml + '</x-dc>';
    const slot = tpl.content.querySelector('page-sections');
    const page = document.getElementById('tpl-page');
    if (slot && page) {
      const frag = document.importNode(page.content, true);
      if (prep) prep(frag);
      slot.replaceWith(frag);
    }
    window.__mountSite(tpl);
  };

  const MOBILE = document.body.dataset.page === 'mobile';
  if (!MOBILE) {
    const inline = document.getElementById('tpl-commun');   // version hors-ligne : gabarit commun déjà dans la page
    if (inline) build(inline.innerHTML);
    else fetch('partials/commun.html').then((r) => r.text()).then(build);
    return;
  }

  // ---- téléphone : on va chercher les cartes de projets et les objets de l'étagère sur les pages ordinateur ----
  const get = (u) => fetch(u).then((r) => r.text());
  const partOf = (html) => {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const t = d.getElementById('tpl-page');
    return t ? t.content : d.createDocumentFragment();
  };
  // chaque page téléphone ne va chercher que ce qu'elle affiche (allège le chargement)
  const tplPage = document.getElementById('tpl-page');
  const veutCartes = !!(tplPage && tplPage.content.querySelector('#m-cards'));
  const veutObjets = !!(tplPage && tplPage.content.querySelector('#m-objs'));
  const veutMachine = !!(tplPage && tplPage.content.querySelector('#m-machine'));
  Promise.all([get('partials/commun.html'), veutCartes ? get('index.html') : '', veutObjets ? get('curiosites.html') : '', veutMachine ? get('a-propos.html') : '']).then(([commun, idx, cur, apr]) => {
    const accueil = partOf(idx), curio = partOf(cur);
    build(commun, (frag) => {
      // machine à boules de la page à propos (dessin + ses couleurs), reprise telle quelle
      const mz = frag.querySelector('#m-machine');
      if (mz && apr) {
        const d = new DOMParser().parseFromString(apr, 'text/html'), bt = d.getElementById('bonbon-tpl');
        const src = bt ? bt.content : d;
        const pink = src.querySelector('#pink'), defs = pink && pink.closest('svg'), mach = src.querySelector('svg.machine');
        if (defs) {
          const dc = document.importNode(defs, true);
          dc.querySelectorAll('#P, #P2, #T').forEach((f) => f.remove());   // déjà définis par le gabarit commun
          mz.appendChild(dc);
        }
        if (mach) mz.appendChild(document.importNode(mach, true));
      }
      // cartes de projets (dans l'ordre de la guirlande), réduites pour la largeur du téléphone,
      // chacune avec sa pince rose, accrochées à la guirlande de l'ordinateur tournée à la verticale
      const cards = frag.querySelector('#m-cards');
      if (cards) {
        const garl = accueil.querySelector('.grow1 > div > svg');
        if (garl) {
          const g = document.importNode(garl, true);
          g.removeAttribute('style'); g.setAttribute('viewBox', '0 0 3550 120'); g.setAttribute('preserveAspectRatio', 'xMinYMid meet');
          const gw = document.createElement('div'); gw.className = 'mgarl'; gw.setAttribute('aria-hidden', 'true');
          gw.appendChild(g); cards.appendChild(gw);   // taille et rotation réglées par js/mobile.js selon la hauteur des cartes
        }
        const swings = accueil.querySelectorAll('.swing');
        const blocs = swings.length ? [...swings] : [...accueil.querySelectorAll('button.hcard')];
        blocs.forEach((sw) => {
          const b = sw.matches('button') ? sw : sw.querySelector('button.hcard');
          if (!b) return;
          const c = document.importNode(b, true);
          c.style.position = 'relative'; c.style.left = '0'; c.style.top = '0';
          const box = document.createElement('div'); box.className = 'mcard';
          const inner = document.createElement('div'); inner.className = 'mcardin';
          inner.appendChild(c);
          const pin = sw.querySelector && sw.querySelector('svg.pin');
          if (pin) {   // la pince, au milieu du haut de la carte (là où passe la guirlande)
            const p = document.importNode(pin.parentElement, true);
            p.classList.add('mpin'); p.style.left = '264px'; p.style.top = '-88px';
            inner.appendChild(p);
          }
          box.appendChild(inner); cards.appendChild(box);
        });
      }
      // objets de l'étagère des curiosités, en tuiles avec leur nom en dessous
      const objs = frag.querySelector('#m-objs');
      if (objs) curio.querySelectorAll('button[class*="cobj"]').forEach((b) => {
        const o = document.importNode(b, true);
        const w = parseFloat(o.style.width) || 160, h = parseFloat(o.style.height) || 160;
        o.style.position = 'relative'; o.style.left = '0'; o.style.top = '0';
        o.classList.remove('bignb');
        const tile = document.createElement('div'); tile.className = 'mtile';
        const stage = document.createElement('div'); stage.className = 'mstage';
        stage.style.setProperty('--k', Math.min(200 / w, 170 / h, 1.4).toFixed(3));
        stage.style.width = w + 'px'; stage.style.height = h + 'px';
        stage.appendChild(o); tile.appendChild(stage);
        const n = b.nextElementSibling;
        const lab = document.createElement('span'); lab.className = 'mlab';
        lab.innerHTML = (n && n.classList.contains('cname') ? n.innerHTML : (b.getAttribute('aria-label') || '')).replace(/<br\s*\/?>/gi, ' ');
        // le scotch prend la couleur du nom (vert, rouge, rose, bleu…), en version claire
        if (n && n.style.color) tile.style.setProperty('--tc', 'color-mix(in srgb, ' + n.style.color + ' 45%, #FBF8F1)');
        tile.appendChild(lab); objs.appendChild(tile);
      });
    });
  });
})();

/* carnet sur téléphone (pages l'une sous l'autre) : quand on tourne la page, on remonte en haut de la nouvelle double page */
(function () {
  document.addEventListener('click', function (e) {
    if (document.body.getAttribute('data-page') !== 'mobile') return;
    const t = e.target && e.target.closest ? e.target : null;
    const bg = t && t.closest('.bgclose');
    if (!bg || !bg.querySelector('.bkpage') || t.closest('.xstitch') || t.closest('img')) return;
    if (!t.closest('button, .bkpage')) return;
    setTimeout(function () { bg.scrollTo({ top: 0, behavior: 'smooth' }); }, 60);
  });
})();

/* moodboards en pile (fiche La Grandette) : flèches, petits points, ou glisser du doigt */
(function () {
  function montrer(pile, k) {
    const figs = Array.prototype.slice.call(pile.querySelectorAll('.gpst>.gmood')), n = figs.length;
    if (!n) return;
    k = ((k % n) + n) % n;
    figs.forEach(function (f, i) { f.setAttribute('data-p', String((i - k + n) % n)); });
    pile.querySelectorAll('.gpdots>span').forEach(function (d, i) { d.classList.toggle('on', i === k); });
  }
  function actuel(pile) {
    const figs = Array.prototype.slice.call(pile.querySelectorAll('.gpst>.gmood'));
    return Math.max(0, figs.findIndex(function (f) { return f.getAttribute('data-p') === '0'; }));
  }
  document.addEventListener('click', function (e) {
    const b = e.target && e.target.closest ? e.target.closest('.gpb, .gpdots>span') : null;
    const pile = b && b.closest('.gpile');
    if (!pile) return;
    e.preventDefault();
    if (b.classList.contains('gpnext')) montrer(pile, actuel(pile) + 1);
    else if (b.classList.contains('gpprev')) montrer(pile, actuel(pile) - 1);
    else montrer(pile, Array.prototype.indexOf.call(b.parentNode.children, b));
  });
  let x0 = null, pileT = null;
  document.addEventListener('touchstart', function (e) {
    pileT = e.target && e.target.closest ? e.target.closest('.gpile') : null;
    x0 = pileT ? e.touches[0].clientX : null;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!pileT || x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) montrer(pileT, actuel(pileT) + (dx < 0 ? 1 : -1));
    pileT = null; x0 = null;
  }, { passive: true });
})();

/* Téléphone seulement : chaque groupe d'images des fiches devient un slide
   (on glisse du doigt, ou flèches déchirées + petits points en dessous).
   Les groupes imbriqués (.gal qui contient des .gal3) sont aplatis en CSS : chaque image = une slide. */
(function () {
  const SEL = '.psheet .gal, .psheet .gal2, .psheet .gal3, .psheet .gmob, .psheet .capg';
  const PLAT = '.gal2,.gal3';
  function fleche(d) {
    return '<svg viewBox="0 0 50 50" aria-hidden="true"><g filter="url(#P2)"><rect x="6" y="8" width="38" height="34" rx="7" fill="#F5F0E7"></rect></g><path d="' + d + '" fill="none" stroke="#1C1B1A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  }
  const POINT = '<span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6 L12.4 3.4 L15.6 2.6 L16.4 6 L18.6 8.6 L17 11.4 L17.8 14.8 L14.4 15.6 L12 18.4 L9.2 16.8 L5.8 17.6 L4.8 14.2 L1.8 12 L3.6 9.2 L2.6 5.8 L6 4.8 Z"></path></svg></span>';
  function slides(g) {
    const r = [];
    Array.prototype.forEach.call(g.children, function (c) {
      if (c.matches(PLAT)) Array.prototype.push.apply(r, c.children); else r.push(c);
    });
    return r;
  }
  function pad(g) { return parseFloat(getComputedStyle(g).paddingLeft) || 0; }
  function actuel(g) {
    const it = slides(g), x = g.scrollLeft + pad(g);
    let k = 0, best = Infinity;
    it.forEach(function (e, i) { const d = Math.abs(e.offsetLeft - x); if (d < best) { best = d; k = i; } });
    return k;
  }
  function points(g) {
    const c = g.nextElementSibling;
    if (!c || !c.classList.contains('mslc')) return;
    const k = actuel(g);
    c.querySelectorAll('.gpdots>span').forEach(function (d, i) { d.classList.toggle('on', i === k); });
  }
  function aller(g, k) {
    const it = slides(g), n = it.length;
    if (!n) return;
    k = ((k % n) + n) % n;
    g.scrollTo({ left: it[k].offsetLeft - pad(g), behavior: 'smooth' });
  }
  function preparer() {
    if (document.body.getAttribute('data-page') !== 'mobile') return;
    document.querySelectorAll(SEL).forEach(function (g) {
      if (g.classList.contains('msl') || g.closest('.gpile, .gdessrow')) return;
      if (g.parentElement && g.parentElement.closest('.msl')) return;
      const n = slides(g).length;
      if (n < 2) return;
      g.classList.add('msl');
      const vieux = g.nextElementSibling;
      if (vieux && vieux.classList.contains('mslc')) vieux.remove();
      const c = document.createElement('div');
      c.className = 'mslc';
      c.innerHTML = '<button type="button" class="plain tarr mslb msprev" aria-label="image précédente">' + fleche('M29 15 L19 25 L29 35') + '</button>' +
        '<div class="gpdots" aria-hidden="true">' + new Array(n + 1).join(POINT) + '</div>' +
        '<button type="button" class="plain tarr mslb msnext" aria-label="image suivante">' + fleche('M21 15 L31 25 L21 35') + '</button>';
      c.querySelector('.gpdots>span').classList.add('on');
      g.after(c);
      let t = null;
      g.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { points(g); }, 60); }, { passive: true });
    });
  }
  document.addEventListener('click', function (e) {
    const b = e.target && e.target.closest ? e.target.closest('.mslb, .mslc .gpdots>span') : null;
    if (!b) return;
    const c = b.closest('.mslc'), g = c && c.previousElementSibling;
    if (!g || !g.classList.contains('msl')) return;
    e.preventDefault();
    if (b.classList.contains('msnext')) aller(g, actuel(g) + 1);
    else if (b.classList.contains('msprev')) aller(g, actuel(g) - 1);
    else aller(g, Array.prototype.indexOf.call(b.parentNode.children, b));
  });
  let attente = null;
  function plusTard() { clearTimeout(attente); attente = setTimeout(preparer, 80); }
  function demarrer() {
    preparer();
    new MutationObserver(plusTard).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
