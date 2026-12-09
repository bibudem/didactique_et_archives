/* entree.js — entrée d'un scénario par un modèle 3D, une image ou une photo 360, dans la zone du bas.
   Logique commune :
   - en bas, l'entrée guide le parcours (la vidéo reste gérée par js/video.js);
   - toucher un point de l'entrée, ou le bouton de sa zone dans la rangée du bas (js/etat.js), pose sur la pile du parcours
     la carte de l'objet qui y est lié (js/pile.js);
   - la ligne du temps du bas suit le fil des choix (js/pile.js).
   Photo 360 (9 décembre 2026) : les vues d'un objet prises tout autour (« vues_360 » dans donnees/objets.json); glisser le
   doigt à l'horizontale fait tourner l'objet, d'une vue à la suivante, en fondu. Deux vues (face et dos) suffisent pour la
   maquette; une série prise sur un plateau tournant (24 à 36 vues) donne une rotation continue, sans autre changement.
   Chaque point a sa vue (« vue », 0 pour la première) et sa place sur l'image de cette vue (x, y, en fraction); il ne
   s'affiche que sur sa vue, numéroté comme son bouton dans la rangée du bas, quand « Éléments » est activé. */
(function () {
  'use strict';
  const Mur = window.Mur = window.Mur || {};
  const ORBITE_DEPART = '-45deg 80deg 85%';   // vue de face, un peu rapprochée : le modèle remplit mieux sa zone
  const N = { el: {}, rappels: {}, def: null, modele: null, osd: null, tour: null, atteints: new Set() };

  function init(o) { N.el = o.elements; N.rappels = o.rappels; }   // elements : { hote }

  /* def : { type: 'modele3d' | 'image' | 'photo360', src, vues (photo 360), titre,
           points: [{ objet, libelle, position, normale } | { objet, libelle, x, y } | { objet, libelle } (photo 360 : bouton seulement)] } */
  function charger(def) {
    vider();
    if (!def) return;
    N.def = def;
    N.el.hote.hidden = false;
    if (def.type === 'modele3d') chargerModele(def);
    else if (def.type === 'photo360') chargerTour(def);
    else chargerImage(def);
  }

  function vider() {
    if (N.modele) { N.modele.remove(); N.modele = null; }
    if (N.osd) { N.osd.destroy(); N.osd = null; }
    N.tour = null;
    N.tourDiv = null;
    N.el.hote.textContent = '';
    N.el.hote.hidden = true;
    N.def = null;
    N.atteints = new Set();
  }

  /* Point de l'entrée : vignette ronde de l'objet où il mène (9 décembre 2026, à la place du numéro); le numéro reste
     seulement si l'objet n'a pas d'image */
  function pastille(i, classe) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.dataset.indice = i;
    const p = N.def.points[i];
    if (p.objet && Mur.pile && Mur.pile.poserVignette && N.rappels.objets) Mur.pile.poserVignette(b, p.objet, N.rappels.objets());
    else b.textContent = String(i + 1);
    b.setAttribute('aria-label', 'Repère ' + (i + 1) + (p.libelle ? ' : ' + p.libelle : ''));
    return b;
  }

  // Points du modèle (hotspots de model-viewer), refaits sans recharger le modèle (mode édition : ajout, retrait, déplacement)
  function poserPoints(mv, points) {
    mv.querySelectorAll('.point-entree').forEach(b => b.remove());
    (points || []).forEach((p, i) => {
      const b = pastille(i, 'point-entree');
      b.slot = 'hotspot-' + (i + 1);
      b.dataset.position = p.position;
      b.dataset.normal = p.normale;
      b.addEventListener('click', () => activer(i));
      mv.appendChild(b);
    });
  }
  function points(liste) {
    if (!N.def) return;
    N.def.points = liste;
    if (N.modele) poserPoints(N.modele, liste);
  }

  function chargerModele(def) {
    const mv = document.createElement('model-viewer');
    mv.setAttribute('src', def.src);
    mv.setAttribute('alt', 'Modèle 3D : ' + (def.titre || ''));
    mv.setAttribute('camera-controls', '');
    mv.setAttribute('touch-action', 'none');
    mv.setAttribute('interaction-prompt', 'none');
    mv.setAttribute('camera-orbit', ORBITE_DEPART);
    mv.setAttribute('shadow-intensity', '1');
    poserPoints(mv, def.points);   // points du modèle (hotspots de model-viewer)
    N.el.hote.appendChild(mv);
    N.modele = mv;
  }

  function chargerImage(def) {
    const div = document.createElement('div');
    div.className = 'entree-image';
    N.el.hote.appendChild(div);
    const v = Mur.visionneuse.ouvrirImage(div, def.src, { visibilityRatio: 0.9 });
    v.addOnceHandler('open', () => {
      const item = v.world.getItemAt(0);
      const t = item.getContentSize();
      (def.points || []).forEach((p, i) => {   // lieux de la photographie (superpositions d'OpenSeadragon)
        if (p.x == null) return;
        const b = pastille(i, 'point-entree');
        v.addOverlay({ element: b, location: item.imageToViewportCoordinates(p.x * t.x, p.y * t.y), placement: window.OpenSeadragon.Placement.CENTER, checkResize: false });
        new window.OpenSeadragon.MouseTracker({ element: b, clickHandler: () => activer(i) });
      });
    });
    N.osd = v;
  }

  /* Photo 360 : les vues empilées; la position (0 à n, en boucle) vient du glissement du doigt : une largeur de l'entrée
     fait un tour complet. Entre deux vues, la suivante apparaît en fondu. Une invite (« Glisser pour faire tourner »)
     reste jusqu'au premier glissement. */
  function chargerTour(def) {
    const vues = (def.vues || []).filter(Boolean);
    const points = [];   // [bouton, point] : points de la photo 360, placés sur l'image de leur vue
    const div = document.createElement('div');
    div.className = 'entree-tour';
    div.setAttribute('role', 'img');
    div.setAttribute('aria-label', 'Photo 360 : ' + (def.titre || '') + (vues.length > 1 ? '. Glisser à l\'horizontale pour faire tourner l\'objet.' : ''));
    const imgs = vues.map((src, i) => {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.src = src;
      img.style.opacity = i === 0 ? '1' : '0';
      div.appendChild(img);
      return img;
    });
    N.el.hote.appendChild(div);
    (def.points || []).forEach((p, i) => {
      if (p.x == null || !p.objet) return;
      const b = pastille(i, 'point-entree point-tour');
      b.addEventListener('click', e => { e.stopPropagation(); activer(i); });
      b.addEventListener('pointerdown', e => e.stopPropagation());   // toucher un point ne fait pas tourner l'objet
      div.appendChild(b);
      points.push([b, p]);
    });
    // place d'un point : l'image est contenue dans son cadre (object-fit: contain), selon object-position
    const placer = () => {
      const img = imgs[0];
      if (!img || !img.naturalWidth) return;
      const cs = getComputedStyle(img);
      const L = img.clientWidth, H = img.clientHeight, k = Math.min(L / img.naturalWidth, H / img.naturalHeight);
      const l = img.naturalWidth * k, h = img.naturalHeight * k;
      const [px, py] = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const x0 = img.offsetLeft + (L - l) * (isNaN(px) ? 0.5 : px), y0 = img.offsetTop + (H - h) * (isNaN(py) ? 0.5 : py);
      points.forEach(([b, p]) => { b.style.left = (x0 + p.x * l) + 'px'; b.style.top = (y0 + p.y * h) + 'px'; });
    };
    if (imgs[0]) imgs[0].addEventListener('load', placer);
    if (window.ResizeObserver) new ResizeObserver(placer).observe(div);
    const vueVisible = v => points.forEach(([b, p]) => b.classList.toggle('vue-active', v != null && (p.vue || 0) === v));
    vueVisible(0);
    N.tourDiv = div;
    /* points cachés tant qu'on n'a pas touché l'objet (9 décembre 2026) : la main animée, comme sur les cartes de la pile,
       indique qu'il se touche (css/mur.css) */
    if (points.length && Mur.pile && Mur.pile.MAIN) {
      const main = document.createElement('span');
      main.className = 'main-toucher';
      main.innerHTML = Mur.pile.MAIN;
      div.appendChild(main);
    }
    /* toucher l'objet : ses points s'affichent et restent; touché sans glisser alors qu'il est réduit, il revient en grand
       (js/etat.js). Un seul jeu de points à la fois : ceux de l'image au premier plan */
    let x0 = null;
    div.addEventListener('pointerdown', e => { x0 = e.clientX; });
    div.addEventListener('pointerup', e => {
      if (x0 == null) return;
      const tape = Math.abs(e.clientX - x0) <= 8;
      x0 = null;
      if (tape && N.rappels.toucher) N.rappels.toucher();
      montrer();
    });
    if (vues.length < 2) return;
    const invite = document.createElement('span');
    invite.className = 'tour-invite';
    invite.innerHTML = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M4.5 12a7.5 3.5 0 0 0 15 0"/><path d="M16.5 14.6 19.5 12l-3.6-1.2"/><path d="M12 4.5v4M10 6.5h4" opacity=".6"/></svg><span>Glisser pour faire tourner</span>';
    div.appendChild(invite);
    const T = N.tour = { p: 0, depart: null, x0: 0 };
    const n = vues.length;
    const afficher = () => {
      const p = ((T.p % n) + n) % n, a = Math.floor(p), f = p - a, b = (a + 1) % n;
      imgs.forEach((img, i) => { img.style.opacity = i === a ? String(1 - f) : i === b ? String(f) : '0'; });
    };
    div.addEventListener('pointerdown', e => {
      T.depart = T.p; T.x0 = e.clientX;
      div.setPointerCapture(e.pointerId);
      div.classList.add('tourne');
      vueVisible(null);   // pendant la rotation, aucun point
    });
    div.addEventListener('pointermove', e => {
      if (T.depart == null) return;
      const largeur = div.getBoundingClientRect().width || 1;
      T.p = T.depart - (e.clientX - T.x0) / largeur * n;   // glisser vers la gauche : l'objet tourne vers la gauche
      afficher();
      if (Math.abs(e.clientX - T.x0) > 8) invite.classList.add('cachee');
    });
    const fin = () => {
      if (T.depart == null) return;
      T.depart = null;
      div.classList.remove('tourne');
      T.p = Math.round(T.p);   // la vue la plus proche, nette
      afficher();
      vueVisible(((T.p % n) + n) % n);
    };
    div.addEventListener('pointerup', fin);
    div.addEventListener('pointercancel', fin);
  }

  // Photo 360 : après un premier toucher, les points de la vue s'affichent et restent (9 décembre 2026)
  function montrer() {
    if (N.tourDiv) N.tourDiv.classList.add('montre');
  }

  // Point touché : l'entrée se centre sur le point, et la carte de l'objet lié se pose sur la pile du parcours
  function activer(i) {
    const p = N.def && N.def.points[i];
    if (!p || !p.objet) return;
    N.atteints.add(i);
    document.querySelectorAll('#bas .point-entree').forEach(b => {
      if (N.atteints.has(Number(b.dataset.indice))) b.classList.add('atteinte');
    });
    if (N.modele && p.position) {
      N.modele.cameraTarget = p.position;
      N.modele.cameraOrbit = '-45deg 75deg 40%';
    }
    if (N.osd && p.x != null) {
      const item = N.osd.world.getItemAt(0);
      if (item) {
        const t = item.getContentSize();
        N.osd.viewport.panTo(item.imageToViewportCoordinates(p.x * t.x, p.y * t.y));
        N.osd.viewport.zoomTo(2.2);
      }
    }
    if (N.rappels.repere) N.rappels.repere(p.objet, p.libelle);
  }

  // Zoom avant et arrière de l'entrée (barre sous l'entrée, comme en plein écran) : modèle 3D (méthode zoom de
  // model-viewer 4.4.0, un cran de molette par pas) ou image (OpenSeadragon)
  function zoomer(facteur) {
    if (N.modele && N.modele.zoom) N.modele.zoom(facteur > 1 ? 12 : -12);
    if (N.osd) { N.osd.viewport.zoomBy(facteur); N.osd.viewport.applyConstraints(); }
  }

  // « Réinitialiser » l'entrée : vue de départ
  function reinitialiser() {
    if (N.modele) { N.modele.cameraTarget = 'auto auto auto'; N.modele.cameraOrbit = ORBITE_DEPART; }
    if (N.osd) N.osd.viewport.goHome();
  }

  Mur.entree = { init, charger, vider, activer, reinitialiser, zoomer, points, montrer, get modele() { return N.modele; }, get active() { return !!N.def; }, get def() { return N.def; } };
})();
