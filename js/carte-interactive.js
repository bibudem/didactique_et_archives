/* carte-interactive.js — habillage de la carte interactive du scénario 3 (9 décembre 2026).
   La carte (donnees/carte-interactive/index.html, exportation qgis2web) s'ouvre dans un cadre, sur le même site : la page y
   ajoute ses styles et sa légende, sans modifier ses fichiers. Elle lit les objets que la carte expose : map (carte Leaflet),
   overlaysTree (arbre des couches, avec leurs libellés et leurs légendes), zoomControl, et les commandes « Sources » et
   échelle.
   - Toutes les commandes de la carte en une rangée, en bas à gauche, à droite du menu du coin de la page : + et −,
     « Réinitialiser la vue » (le Québec au complet, 11 décembre 2026), « Sources », « Couches ». Rien d'autre à toucher
     ailleurs (l'échelle, en bas à droite, se lit seulement).
   - Légende par parties (dévoilement progressif) : « Couches » ajoute les thèmes à la rangée (la pastille compte les
     couches affichées); un thème ouvre, au-dessus de la rangée, ses couches à cocher; une couche cochée ajoute ses classes,
     en colonnes. Le panneau prend la place de son contenu, sans dépasser le tiers du bas de l'écran; un X, en haut à
     droite, le ferme.
   - « Décocher toutes les couches », à droite des thèmes, dès qu'une couche est cochée : toutes les couches de tous les
     thèmes sont décochées (remise à zéro); le fond de carte reste. Pictogramme seul, celui des couches barré (11 décembre
     2026, à la demande de l'équipe : la flèche circulaire et le libellé « Réinitialiser » se confondaient avec
     « Réinitialiser la vue »).
   - Thème sombre de la page; le fond de carte (OpenStreetMap) n'est pas une couche à cocher.
   - Légendes en colonnes (10 décembre 2026) : une entrée par rangée, qu'elle vienne d'un tableau (classes) ou d'une liste
     (villages des orthophotos et de l'imagerie historique); chaque légende garde sa largeur. */
(function () {
  'use strict';
  const Mur = window.Mur = window.Mur || {};

  /* Mesures en unités du bouton (--b) : la légende conserve ses proportions au mur (boutons de 114 px) comme en 16:9 (42 px) */
  const CSS = `
:root { --gris:#272727; --texte:#f1f1f1; --discret:#aaaaaa; --filet:#3a3a3a; --lien:#3ea6ff; --fond-bouton:rgba(39,39,39,0.94); --bande:calc(100vh / 3); }
.leaflet-container, .mur-barre, .mur-panneau { font-family: "Segoe UI", Roboto, Inter, "Helvetica Neue", Arial, sans-serif; }
.leaflet-control-layers { display: none !important; }
.leaflet-bottom.leaflet-right .leaflet-control-scale { margin: 0 var(--marge) var(--marge) 0 !important; }
.leaflet-control-scale-line { background: rgba(15,15,15,.75) !important; color: var(--texte) !important; border-color: var(--texte) !important; }
.mur-barre { position: absolute; z-index: 1000; left: var(--gauche); bottom: var(--marge); display: flex; align-items: center; gap: calc(var(--b) * .2); }
.mur-barre .leaflet-control { margin: 0 !important; float: none !important; clear: none !important; }
.mur-barre .leaflet-bar { display: flex; border: 0 !important; border-radius: calc(var(--b) * .2) !important; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,.5) !important; }
.mur-barre .leaflet-bar a { width: var(--b) !important; height: var(--b) !important; line-height: var(--b) !important; font-size: calc(var(--b) * .62) !important;
  display: flex !important; align-items: center; justify-content: center;
  background: var(--fond-bouton) !important; color: var(--texte) !important; border: 0 !important; border-right: 1px solid var(--filet) !important; border-radius: 0 !important; }
.mur-barre .leaflet-bar a svg { width: calc(var(--b) * .55); height: calc(var(--b) * .55); }
.mur-barre .leaflet-bar a:last-child { border-right: 0 !important; }
.mur-bouton, .mur-barre .bouton-sources { display: flex; align-items: center; gap: calc(var(--b) * .2); height: var(--b) !important; padding: 0 calc(var(--b) * .33) !important;
  border: 0 !important; border-radius: calc(var(--b) * .2) !important; background: var(--fond-bouton) !important; color: var(--texte) !important;
  font: 500 calc(var(--b) * .38)/1 "Segoe UI", Roboto, Inter, Arial, sans-serif !important; box-shadow: 0 2px 10px rgba(0,0,0,.5) !important; cursor: pointer; white-space: nowrap; touch-action: manipulation; }
.mur-bouton svg { width: calc(var(--b) * .55); height: calc(var(--b) * .55); }   /* pictogrammes : 55 % du bouton, au trait de 2, comme ceux de la page */
.mur-bouton[aria-pressed="true"] { background: var(--texte) !important; color: #0f0f0f !important; }
.mur-question, .mur-icone { width: var(--b); padding: 0 !important; justify-content: center; }
.mur-couches-btn .fermer, .mur-couches-btn[aria-expanded="true"] .ouvrir { display: none; }
.mur-couches-btn[aria-expanded="true"] .fermer { display: block; }
.mur-question[aria-pressed] { background: var(--fond-bouton) !important; color: var(--texte) !important; }
.mur-themes { display: flex; gap: calc(var(--b) * .2); }
.mur-themes[hidden], .mur-panneau[hidden], .mur-compte[hidden] { display: none; }
.mur-compte { min-width: calc(var(--b) * .52); height: calc(var(--b) * .52); padding: 0 calc(var(--b) * .14); border-radius: calc(var(--b) * .26); background: var(--lien); color: #0f0f0f;
  font-size: calc(var(--b) * .31); display: inline-grid; place-items: center; }
.mur-panneau { position: absolute; z-index: 1000; left: var(--gauche); bottom: calc(var(--marge) + var(--b) + var(--b) * .2); width: max-content;
  max-width: calc(100% - var(--gauche) - var(--marge)); max-height: calc(var(--bande) - 2 * var(--marge) - var(--b) - var(--b) * .2);
  display: flex; gap: calc(var(--b) * .43); align-items: flex-start; padding: calc(var(--b) * .14) calc(var(--b) * .33) calc(var(--b) * .2);
  background: var(--gris); color: var(--texte); border-radius: calc(var(--b) * .2); box-shadow: 0 4px 18px rgba(0,0,0,.6); overflow: auto; }
.mur-couches { display: flex; flex-direction: column; flex: none; }
.mur-couches label { display: flex; align-items: center; gap: calc(var(--b) * .24); min-height: calc(var(--b) * 1.05); padding-right: calc(var(--b) * .2);
  font-size: calc(var(--b) * .38); cursor: pointer; touch-action: manipulation; }
.mur-couches input { width: calc(var(--b) * .52); height: calc(var(--b) * .52); margin: 0; flex: none; accent-color: var(--lien); }
.mur-panneau .icone-legende { display: inline-grid; place-items: center; min-width: calc(var(--b) * .57); height: calc(var(--b) * .57); padding: 2px; border-radius: 4px; background: #e9e9e9; flex: none; }
.mur-panneau .icone-legende img { display: block; max-height: calc(var(--b) * .48); }
.mur-classes { display: flex; gap: calc(var(--b) * .52); padding-left: calc(var(--b) * .43); border-left: 1px solid var(--filet); }
.mur-classes:empty { display: none; }
.mur-bloc h3 { margin: calc(var(--b) * .19) 0 calc(var(--b) * .1); height: calc(var(--b) * .43); line-height: calc(var(--b) * .43); font-size: calc(var(--b) * .31);
  font-weight: 600; color: var(--discret); letter-spacing: .04em; text-transform: uppercase; }
.mur-bloc { flex: none; }   /* chaque légende garde sa largeur; le panneau défile s'il le faut (une légende ne s'écrase plus à côté des autres) */
.mur-bloc h3 { white-space: nowrap; }
.mur-bloc table { display: block; border-collapse: collapse; }
.mur-entrees { display: grid; grid-auto-flow: column; grid-template-rows: repeat(var(--rangs, 10), calc(var(--b) * .52)); column-gap: calc(var(--b) * .52); }
.mur-entree { display: flex; align-items: center; gap: calc(var(--b) * .12); height: calc(var(--b) * .52); white-space: nowrap; font-size: calc(var(--b) * .33); color: var(--texte); }
.mur-entree a { color: var(--texte) !important; text-decoration: underline; text-decoration-color: var(--discret); text-underline-offset: .15em; }   /* toucher le village : la carte s'y rend */
.mur-entree .mur-precision { color: var(--discret); }
.mur-bloc tbody { display: grid; grid-auto-flow: column; grid-template-rows: repeat(var(--rangs, 10), calc(var(--b) * .52)); column-gap: calc(var(--b) * .52); }
.mur-bloc tr { display: flex; align-items: center; gap: calc(var(--b) * .19); height: calc(var(--b) * .52); white-space: nowrap; font-size: calc(var(--b) * .33); }
.mur-bloc td { padding: 0; }
.mur-bloc td img, .mur-bloc td svg { display: block; max-height: calc(var(--b) * .45); background: #e9e9e9; border-radius: 3px; padding: 1px; }
.mur-bloc a { color: var(--lien); }
.mur-fermer { flex: none; align-self: flex-start; display: grid; place-items: center; width: calc(var(--b) * .8); height: calc(var(--b) * .8);
  margin: calc(var(--b) * .06) calc(var(--b) * -.2) 0 calc(var(--b) * -.1); padding: 0; border: 0; border-radius: 50%; background: none; color: var(--texte); cursor: pointer; touch-action: manipulation; }
.mur-fermer:hover, .mur-fermer:active { background: var(--filet); }
.mur-fermer svg { width: calc(var(--b) * .55); height: calc(var(--b) * .55); }
.mur-bouton[hidden] { display: none !important; }
`;

  function element(doc, tag, classe, html) {
    const e = doc.createElement(tag);
    if (classe) e.className = classe;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // La carte expose map et overlaysTree une fois son script exécuté : attendre au plus 10 secondes
  function attendre(w, fin) {
    let n = 0;
    const essai = () => {
      if (w.map && w.overlaysTree && w.L) fin();
      else if (++n < 100) setTimeout(essai, 100);
      else console.warn('Carte interactive : map ou overlaysTree introuvable; la carte conserve ses propres commandes.');
    };
    essai();
  }

  /* cadre : l'iframe de la carte; coin : le menu du coin de la page (sa place et sa taille règlent celles de la rangée) */
  function habiller(cadre, coin) {
    let w, doc;
    try { w = cadre.contentWindow; doc = cadre.contentDocument; } catch (e) { return; }   // autre site : rien à faire
    if (!w || !doc || doc.getElementById('mur-styles')) return;
    attendre(w, () => construire(w, doc, coin));
  }

  function construire(w, doc, coin) {
    const L = w.L, map = w.map;
    // mesures prises sur le menu du coin (pixels de la page, comme ceux du cadre)
    const bouton = coin ? coin.querySelector('#btn-coin') : null;
    const b = bouton ? bouton.offsetWidth : 42;
    const marge = coin ? parseFloat(getComputedStyle(coin).bottom) || 12 : 12;
    const gauche = (coin ? coin.offsetLeft : 4) + b + Math.round(b * 0.2);
    const st = doc.createElement('style');
    st.id = 'mur-styles';
    // fond des boutons : celui que la page donne aux boutons sur la carte (css/mur.css, --fond-bouton-carte), le même que le menu du coin
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond-bouton-carte').trim();
    st.textContent = CSS + `:root { --b: ${b}px; --marge: ${marge}px; --gauche: ${gauche}px;${fond ? ` --fond-bouton: ${fond};` : ''} }`;
    doc.head.appendChild(st);

    const mc = map.getContainer();
    // échelle : en bas à droite (elle se lit seulement)
    const echelle = doc.querySelector('.leaflet-control-scale');
    const basDroite = doc.querySelector('.leaflet-bottom.leaflet-right');
    if (echelle && basDroite) basDroite.appendChild(echelle);
    // rangée : zoom, Sources, Couches, puis les thèmes
    const barre = element(doc, 'div', 'mur-barre');
    barre.setAttribute('role', 'toolbar');
    barre.setAttribute('aria-label', 'Commandes de la carte');
    /* Titre et question (10 décembre 2026) : la boîte du titre et de la question, par-dessus la carte, glisse vers la gauche
       et laisse toute la place à la carte; un second toucher la ramène. Bouton à bascule à pictogramme seul, sombre comme les
       autres (aria-pressed : la boîte est affichée; son nom pour les lecteurs d'écran ne change pas); dans la rangée du bas */
    const scene = document.getElementById('scene');
    if (scene) {
      const question = element(doc, 'button', 'mur-bouton mur-question',
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9.5 4.5v15"/></svg>');
      question.type = 'button';
      question.setAttribute('aria-label', 'Titre et question');   // pictogramme seul, sombre comme les autres (10 décembre 2026)
      question.title = 'Afficher ou masquer le titre et la question';
      const maj = () => question.setAttribute('aria-pressed', scene.classList.contains('titre-masque') ? 'false' : 'true');
      question.addEventListener('click', () => { scene.classList.toggle('titre-masque'); maj(); });
      maj();
      barre.appendChild(question);
    }
    if (w.zoomControl && w.zoomControl.getContainer) {
      const zc = w.zoomControl.getContainer();
      /* « + » et « − » : dessinés (comme les autres pictogrammes du site) plutôt qu'en caractères, que la police plaçait trop
         bas dans leur case (10 décembre 2026); libellés en français */
      [['.leaflet-control-zoom-in', 'M12 5v14M5 12h14', 'Zoom avant'], ['.leaflet-control-zoom-out', 'M5 12h14', 'Zoom arrière']].forEach(([sel, d, nom]) => {
        const a = zc.querySelector(sel);
        if (!a) return;
        a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="' + d + '"/></svg>';
        a.title = nom;
        a.setAttribute('aria-label', nom);
      });
      /* Vue de départ (11 décembre 2026, à la demande de l'équipe) : après « + » et « − », un bouton ramène la carte à sa vue
         d'ouverture, le Québec au complet. Même pictogramme et même nom que « Réinitialiser la vue » des commandes de l'objet
         de départ (index.html); pas de maison, qui est déjà « Accueil » au menu du coin. Les bornes sont celles que la carte se
         donne à l'ouverture (L.map(...).fitBounds([[sud, ouest], [nord, est]]) dans son index.html), lues dans sa source pour
         suivre ses changements; à défaut, la vue prise à l'habillage, juste après l'ouverture. */
      let bornes = null;
      for (const s of doc.scripts) {
        const m = /L\.map\([\s\S]*?\)\s*\.fitBounds\(\s*(\[\s*\[[^\]]*\]\s*,\s*\[[^\]]*\]\s*\])/.exec(s.textContent);
        if (m) { try { bornes = JSON.parse(m[1]); } catch (e) { bornes = null; } break; }
      }
      const depart = { centre: map.getCenter(), zoom: map.getZoom() };
      const vue = element(doc, 'a', 'mur-vue-depart',
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.6h-4.6"/></svg>');
      vue.href = '#';
      vue.setAttribute('role', 'button');
      vue.title = 'Réinitialiser la vue';
      vue.setAttribute('aria-label', 'Réinitialiser la vue');
      /* Le déplacement part d'une minuterie de la carte, avec une fonction de la carte (bind) : sans animation (mouvement réduit,
         ou écart de zoom de plus de 4), Leaflet termine la vue sur-le-champ, et leaflet-hash écrit alors la vue dans l'adresse
         (location.replace('#z/lat/lng')); appelé depuis un script de la page, ce « # » se lirait par rapport à l'adresse de la
         page, et le cadre chargerait la page elle-même (essai du 11 décembre 2026) */
      vue.addEventListener('click', ev => {
        ev.preventDefault();
        const options = { animate: !(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) };
        w.setTimeout(bornes ? map.fitBounds.bind(map, bornes, options) : map.setView.bind(map, depart.centre, depart.zoom, options), 0);
      });
      zc.appendChild(vue);
      barre.appendChild(zc);
    }
    const sources = doc.querySelector('.bouton-sources');
    if (sources) barre.appendChild(sources.closest('.leaflet-control') || sources);
    /* Couches : pictogramme seul (10 décembre 2026, à la demande de l'équipe) : les couches quand les thèmes sont cachés, un X
       quand ils sont affichés; le nom ne change pas (« Couches », aria-expanded dit si les thèmes sont affichés) */
    const btn = element(doc, 'button', 'mur-bouton mur-icone mur-couches-btn',
      '<svg class="ouvrir" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 13 10 5 10-5"/><path d="m2 17.5 10 5 10-5" opacity=".6"/></svg>' +
      '<svg class="fermer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Couches');
    btn.title = 'Couches';
    btn.setAttribute('aria-expanded', 'false');
    const themes = element(doc, 'div', 'mur-themes');
    themes.hidden = true;
    /* pictogramme des couches, barré : toutes les couches retirées (convention : « layers_clear » de Material Symbols) */
    const reinit = element(doc, 'button', 'mur-bouton mur-icone mur-reinitialiser',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 13 10 5 10-5"/><path d="M3 3l18 18"/></svg>');
    reinit.type = 'button';
    reinit.hidden = true;
    reinit.setAttribute('aria-label', 'Décocher toutes les couches');
    reinit.title = 'Décocher toutes les couches';
    barre.append(btn, themes, reinit);
    mc.appendChild(barre);
    const panneau = element(doc, 'div', 'mur-panneau');
    panneau.hidden = true;
    mc.appendChild(panneau);
    [barre, panneau].forEach(e => { L.DomEvent.disableClickPropagation(e); L.DomEvent.disableScrollPropagation(e); });

    const html = h => { const d = doc.createElement('div'); d.innerHTML = h; return [...d.childNodes]; };
    const texte = h => { const d = doc.createElement('div'); d.innerHTML = h; return d.textContent.trim(); };
    const compter = g => (g.children || []).filter(c => c.layer && map.hasLayer(c.layer)).length;
    const boutons = [];
    let choisi = null;
    // toutes les couches des thèmes (pour « Décocher toutes les couches » : remise à zéro), sans le fond de carte (10 décembre
    // 2026 : il était compris, et le bouton le retirait aussi, d'où une carte toute blanche)
    const couchesThemes = [];
    for (const g of w.overlaysTree) {
      if (/fond de carte/i.test(texte(g.label))) continue;
      for (const c of g.children || []) if (c.layer) couchesThemes.push(c.layer);
    }
    const majComptes = () => {
      boutons.forEach(([x, g]) => { const k = compter(g); const s = x.querySelector('.mur-compte'); s.textContent = k; s.hidden = !k; });
      reinit.hidden = themes.hidden || !couchesThemes.some(l => map.hasLayer(l));
    };
    // rangées des classes : la hauteur que laisse le panneau, en rangées de 0,52 bouton
    const rangs = () => {
      const max = parseFloat(w.getComputedStyle(panneau).maxHeight) || 280;
      panneau.style.setProperty('--rangs', Math.max(4, Math.floor((max - b * 0.34 - b * 0.72) / (b * 0.52))));
    };
    const afficher = () => {
      panneau.textContent = '';
      panneau.hidden = !choisi;
      if (!choisi) return;
      const couches = element(doc, 'div', 'mur-couches');
      const classes = element(doc, 'div', 'mur-classes');
      for (const c of choisi.children || []) {
        if (!c.layer) continue;
        const lab = doc.createElement('label');
        const cb = doc.createElement('input');
        cb.type = 'checkbox';
        cb.checked = map.hasLayer(c.layer);
        lab.append(cb, ...html(c.label));
        couches.appendChild(lab);
        if (cb.checked && (c.children || []).length) {
          const bloc = element(doc, 'div', 'mur-bloc');
          const h = doc.createElement('h3');
          h.textContent = texte(c.label);
          bloc.appendChild(h);
          /* une entrée par rangée, en colonnes, comme les classes en tableau (10 décembre 2026, à la demande de l'équipe) : les
             villages des orthophotos et de l'imagerie historique (lien vers le village, puis l'année) se lisaient en un seul
             paragraphe, en petits caractères; ils prennent l'aspect des photos obliques */
          const entrees = element(doc, 'div', 'mur-entrees');
          c.children.forEach(s => {
            const n = html(s.label).filter(x => x.nodeType === 1 || x.textContent.trim());
            if (n.length === 1 && n[0].nodeName === 'TABLE') { bloc.appendChild(n[0]); return; }
            const r = element(doc, 'div', 'mur-entree');
            n.forEach(x => r.appendChild(x.nodeType === 3 ? Object.assign(doc.createElement('span'), { className: 'mur-precision', textContent: x.textContent }) : x));
            entrees.appendChild(r);
          });
          if (entrees.childNodes.length) bloc.appendChild(entrees);
          classes.appendChild(bloc);
        }
        cb.addEventListener('change', () => { if (cb.checked) map.addLayer(c.layer); else map.removeLayer(c.layer); majComptes(); afficher(); });
      }
      const fermer = element(doc, 'button', 'mur-fermer',
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>');
      fermer.type = 'button';
      fermer.setAttribute('aria-label', 'Fermer le panneau');
      fermer.addEventListener('click', () => { choisi = null; boutons.forEach(([y]) => y.setAttribute('aria-pressed', 'false')); afficher(); });
      panneau.append(couches, classes, fermer);
      rangs();
    };
    reinit.addEventListener('click', () => {
      couchesThemes.forEach(l => { if (map.hasLayer(l)) map.removeLayer(l); });
      majComptes();
      afficher();
    });
    for (const g of w.overlaysTree) {
      const nom = texte(g.label);
      if (/fond de carte/i.test(nom)) continue;   // OpenStreetMap : toujours affiché
      const x = element(doc, 'button', 'mur-bouton', '<span></span><span class="mur-compte" hidden></span>');
      x.type = 'button';
      x.setAttribute('aria-pressed', 'false');
      x.firstChild.textContent = nom;
      x.addEventListener('click', () => {
        choisi = choisi === g ? null : g;
        boutons.forEach(([y, h]) => y.setAttribute('aria-pressed', String(h === choisi)));
        afficher();
      });
      boutons.push([x, g]);
      themes.appendChild(x);
    }
    majComptes();
    btn.addEventListener('click', () => {
      themes.hidden = !themes.hidden;
      btn.setAttribute('aria-expanded', String(!themes.hidden));
      if (themes.hidden) { choisi = null; boutons.forEach(([y]) => y.setAttribute('aria-pressed', 'false')); afficher(); }
      majComptes();
    });
  }

  Mur.carteInteractive = { habiller };
})();
