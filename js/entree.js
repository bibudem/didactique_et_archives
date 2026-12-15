/* entree.js — entrée d'un scénario par un modèle 3D, une image ou une photo 360, dans la zone du bas.
   Logique commune :
   - en bas, l'entrée guide le parcours (la vidéo reste gérée par js/video.js);
   - toucher un point de l'entrée, ou le bouton de sa zone dans la rangée du bas (js/etat.js), pose sur la pile du parcours
     la carte de l'objet qui y est lié (js/pile.js);
   - la ligne du temps du bas suit le fil des choix (js/pile.js).
   Photo 360 (9 décembre 2026) : les vues d'un objet prises tout autour (« vues_360 » dans donnees/objets.json); glisser le
   doigt à l'horizontale fait tourner l'objet, d'une vue à la suivante, en fondu. Deux vues (face et dos) suffisent pour la
   maquette; une série prise sur un plateau tournant (24 à 36 vues) donne une rotation continue, sans autre changement.
   Chaque point a sa vue (« vue », 0 pour la première) et sa place sur l'image de cette vue (x, y, en fraction); il n'agit
   que sur sa vue.
   Zones de l'objet de départ (10 décembre 2026, réalignement sur le gabarit : « les zones de la source de départ sont les
   points cliquables ») : comme les détails des cartes de la pile (js/pile.js), aucune marque au repos; la main invite à
   toucher. Toucher l'objet ailleurs montre 2 secondes de fins cercles aux zones; toucher une zone ouvre, à côté, la
   vignette de la source où elle mène, avec son libellé; toucher la vignette pose cette source sur la pile. En mode édition,
   les points conservent leur vignette ronde, toujours visible. Photo 360 et image; le modèle 3D conserve ses points visibles.
   L'objet seul d'abord (15 décembre 2026, à la demande de l'équipe; comme les cartes, js/pile.js) : ses zones et la main
   paraissent 5 secondes après l'image, à son arrivée et à chaque retour d'une source, ou dès qu'on touche l'objet; en mode
   édition, tout de suite.
   Coin de l'image (15 décembre 2026, à la demande de l'équipe) : la source en filigrane (en bas à droite) et le plein écran
   (en haut à droite) se placent sur les coins de l'image telle qu'elle paraît à sa vue de départ, et non sur ceux de sa
   zone : variables --media-haut, --media-droite et --media-bas de #video-bloc (css/mur.css). */
(function () {
  'use strict';
  const Mur = window.Mur = window.Mur || {};
  const ORBITE_DEPART = '-45deg 80deg 85%';   // vue de face, un peu rapprochée : le modèle remplit mieux sa zone
  const N = { el: {}, rappels: {}, def: null, modele: null, osd: null, tour: null, atteints: new Set() };
  const DELAI_POINTS = 5000;   // l'objet seul, sans ses zones, pendant 5 secondes (comme DELAI_POINTS de js/pile.js)

  function montrerZones() {
    clearTimeout(N.delai);
    if (N.el.hote) N.el.hote.classList.remove('points-differes');
  }
  // zones et main cachées 5 secondes (classe points-differes de l'hôte, css/mur.css); relancé à chaque appel
  function differer() {
    clearTimeout(N.delai);
    const hote = N.el.hote;
    if (!hote || !N.def || N.def.edition || !(N.def.points || []).some(p => p.objet)) { if (hote) hote.classList.remove('points-differes'); return; }
    hote.classList.add('points-differes');
    N.delai = setTimeout(() => hote.classList.remove('points-differes'), DELAI_POINTS);
  }

  /* coins de l'image à sa vue de départ (ajustée dans sa zone, centrée), en pixels depuis les bords de la zone; sans image
     (modèle 3D, photo 360) : les bords de la zone */
  function poserCoins(l, h) {
    const bloc = N.el.hote && N.el.hote.parentElement;
    if (!bloc) return;
    const W = N.el.hote.clientWidth, H = N.el.hote.clientHeight;
    let x = 0, y = 0;
    if (l && h && W && H) {
      const e = Math.min(W / l, H / h);
      x = Math.max(0, (W - l * e) / 2);
      y = Math.max(0, (H - h * e) / 2);
    }
    bloc.style.setProperty('--media-droite', x + 'px');
    bloc.style.setProperty('--media-haut', y + 'px');
    bloc.style.setProperty('--media-bas', y + 'px');
  }

  function init(o) {   // elements : { hote }
    N.el = o.elements; N.rappels = o.rappels;
    // toucher l'objet pendant ses 5 secondes seul : ses zones et la main paraissent aussitôt (15 décembre 2026, à la demande de l'équipe)
    if (N.el.hote) N.el.hote.addEventListener('click', montrerZones);
  }

  /* def : { type: 'modele3d' | 'image' | 'photo360', src, vues (photo 360), titre, edition (mode édition),
           points: [{ objet, libelle, position, normale } | { objet, libelle, x, y, vue }] } */
  function charger(def) {
    vider();
    if (!def) return;
    N.def = def;
    N.el.hote.hidden = false;
    poserCoins(0, 0);
    differer();   // l'image : relancé à son ouverture (chargerImage)
    if (def.type === 'modele3d') chargerModele(def);
    else if (def.type === 'photo360') chargerTour(def);
    else chargerImage(def);
  }

  function vider() {
    if (N.modele) { N.modele.remove(); N.modele = null; }
    if (N.osd) { N.osd.destroy(); N.osd = null; }
    N.tour = null;
    N.tourDiv = N.surface = null;
    clearTimeout(N.reperes);
    clearTimeout(N.delai);
    N.el.hote.classList.remove('points-differes');
    if (N.taille) { N.taille.disconnect(); N.taille = null; }
    poserCoins(0, 0);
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

  // Zone de l'objet de départ, hors mode édition : un point toujours visible (coché une fois la source vue) et, à côté, le choix (vignette et libellé)
  function bouton(classe) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    return b;
  }
  function fermerChoix(hote) {
    hote.querySelectorAll('.detail.ouvert').forEach(d => {
      d.classList.remove('ouvert');
      d.querySelector('.detail-point').setAttribute('aria-expanded', 'false');
    });
  }
  /* hote : élément qui reçoit les cercles (« reperes »); ecouter(element, action) : branche le toucher (clic ordinaire,
     ou MouseTracker d'OpenSeadragon pour une image) */
  function zone(i, hote, ecouter) {
    const p = N.def.points[i];
    const d = document.createElement('div');
    d.className = 'detail' + (p.x > 0.6 ? ' a-gauche' : '');   // près du bord droit : le choix s'ouvre à gauche
    d.dataset.indice = i;
    if (p.objet && Mur.pile && Mur.pile.vu && Mur.pile.vu(p.objet)) d.classList.add('vu');   // source déjà vue : point coché (css/mur.css)
    const point = bouton('detail-point');
    point.setAttribute('aria-label', (p.libelle || 'Zone ' + (i + 1)) + ' : afficher le choix');
    point.setAttribute('aria-expanded', 'false');
    const choix = bouton('detail-choix');
    const v = document.createElement('span');
    v.className = 'zone-point';   // vignette ronde de la source où mène la zone
    if (p.objet && Mur.pile && Mur.pile.poserVignette && N.rappels.objets) Mur.pile.poserVignette(v, p.objet, N.rappels.objets());
    const l = document.createElement('span');
    l.className = 'detail-libelle';
    l.textContent = p.libelle || '';
    choix.append(v, l);
    choix.setAttribute('aria-label', (p.libelle || 'Zone ' + (i + 1)) + ' : ouvrir la source');
    ecouter(point, () => {
      const ouvrir = !d.classList.contains('ouvert');
      fermerChoix(hote);
      d.classList.toggle('ouvert', ouvrir);
      point.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
      montrer();
    });
    ecouter(choix, () => { fermerChoix(hote); d.classList.add('vu'); activer(i); });
    d.append(point, choix);
    return d;
  }
  // Toucher l'objet ailleurs que sur une zone : de fins cercles 2 secondes aux zones, et le choix ouvert se ferme
  function reperer(hote) {
    fermerChoix(hote);
    if (!hote.querySelector('.detail')) return;
    hote.classList.add('reperes');
    clearTimeout(N.reperes);
    N.reperes = setTimeout(() => hote.classList.remove('reperes'), 2000);
  }
  function ajouterMain(hote) {
    if (!Mur.pile || !Mur.pile.MAIN) return;
    const main = document.createElement('span');
    main.className = 'main-toucher';
    main.innerHTML = Mur.pile.MAIN;
    hote.appendChild(main);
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
    N.surface = div;
    const OSD = window.OpenSeadragon;
    const v = Mur.visionneuse.ouvrirImage(div, def.src, { visibilityRatio: 0.9 });
    // un toucher sur une superposition passe par le MouseTracker d'OpenSeadragon
    const ecouter = (el, action) => new OSD.MouseTracker({ element: el, clickHandler: action });
    v.addOnceHandler('open', () => {
      const item = v.world.getItemAt(0);
      const t = item.getContentSize();
      differer();   // les 5 secondes comptent dès que l'image est là
      poserCoins(t.x, t.y);
      if (window.ResizeObserver) { N.taille = new ResizeObserver(() => poserCoins(t.x, t.y)); N.taille.observe(N.el.hote); }
      (def.points || []).forEach((p, i) => {   // lieux de la photographie (superpositions d'OpenSeadragon)
        if (p.x == null) return;
        const lieu = item.imageToViewportCoordinates(p.x * t.x, p.y * t.y);
        if (def.edition) {
          const b = pastille(i, 'point-entree');
          v.addOverlay({ element: b, location: lieu, placement: OSD.Placement.CENTER, checkResize: false });
          ecouter(b, () => activer(i));
          return;
        }
        const ancre = document.createElement('div');   // ancre sans taille, à l'endroit de la zone : la zone se centre dessus (css/mur.css)
        ancre.className = 'ancre-zone';
        ancre.appendChild(zone(i, div, ecouter));
        v.addOverlay({ element: ancre, location: lieu, placement: OSD.Placement.TOP_LEFT, checkResize: false });
      });
    });
    if (!def.edition) {
      if ((def.points || []).some(p => p.x != null)) ajouterMain(div);
      v.addHandler('canvas-click', e => {   // toucher l'image ailleurs que sur une zone
        const cible = e.originalEvent && e.originalEvent.target;
        if (!e.quick || (cible && cible.closest && cible.closest('.detail'))) return;
        montrerZones();   // pendant les 5 secondes : les zones paraissent aussitôt
        reperer(div);
        montrer();
      });
    }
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
    // toucher une zone ou son choix ne fait pas tourner l'objet
    const ecouter = (el, action) => {
      el.addEventListener('click', e => { e.stopPropagation(); action(); });
      el.addEventListener('pointerdown', e => e.stopPropagation());
    };
    (def.points || []).forEach((p, i) => {
      if (p.x == null || !p.objet) return;
      let b;
      if (def.edition) {   // mode édition : le point conserve sa vignette ronde, toujours visible
        b = pastille(i, 'point-entree point-tour');
        ecouter(b, () => activer(i));
      } else b = zone(i, div, ecouter);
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
    N.tourDiv = N.surface = div;
    // la main animée, comme sur les cartes de la pile, indique que l'objet se touche (css/mur.css)
    if (points.length) ajouterMain(div);
    /* toucher l'objet sans glisser : de fins cercles 2 secondes aux zones; réduit, il revient en grand (js/etat.js). Un
       seul jeu de zones à la fois : celles de l'image au premier plan */
    let x0 = null;
    div.addEventListener('pointerdown', e => { x0 = e.clientX; });
    div.addEventListener('pointerup', e => {
      if (x0 == null) return;
      const tape = Math.abs(e.clientX - x0) <= 8;
      x0 = null;
      if (tape && N.rappels.toucher) N.rappels.toucher();
      if (tape && !def.edition) reperer(div);
      montrer();
    });
    if (vues.length < 2) return;
    const invite = document.createElement('span');
    invite.className = 'tour-invite';
    invite.innerHTML = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M12 4.5v9"/><path d="M3.5 13c0-2.3 3.8-4.2 8.5-4.2s8.5 1.9 8.5 4.2-3.8 4.2-8.5 4.2c-1.6 0-3.1-.2-4.4-.6"/><path d="M9.3 14.6 7 16.6l2.6 1.5"/></svg><span>Glisser pour faire tourner</span>';   // même pictogramme 360 que l'accueil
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

  // Après un premier toucher de l'objet, la main se retire (en mode édition, les points restent affichés)
  function montrer() {
    if (N.surface) N.surface.classList.add('montre');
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

  // « Réinitialiser » l'entrée : vue de départ; immediat : sans animation (retour d'une source, js/etat.js)
  function reinitialiser(immediat) {
    if (N.modele) { N.modele.cameraTarget = 'auto auto auto'; N.modele.cameraOrbit = ORBITE_DEPART; }
    if (N.osd && N.osd.world.getItemCount()) N.osd.viewport.goHome(!!immediat);
  }

  Mur.entree = { init, charger, vider, activer, reinitialiser, zoomer, points, montrer, differer, get modele() { return N.modele; }, get active() { return !!N.def; }, get def() { return N.def; } };
})();
