/* pile.js — zone « Parcours thématique » d'un scénario : l'image au centre, et le fil des images vues, au bas.
   Option A, « un objet à la fois » (10 décembre 2026) :
   - au centre, un seul objet : l'objet de départ (vidéo ou photo 360, js/etat.js et js/entree.js), puis l'image choisie,
     la plus grande possible dans la zone;
   - chaque image a de 1 à 3 zones; aucune marque au repos (la main invite à toucher); toucher une zone ouvre la vignette
     de l'image où elle mène; toucher la vignette pose cette image au centre;
   - au bas, le fil : une vignette par image vue, la courante en surbrillance; toucher une vignette y revient; un nouveau
     choix remplace les images qui suivaient. Plus de cartes étalées, de flèches ni de constellation;
   - la notice de l'image au centre s'ouvre dans la zone de droite (js/etat.js);
   - une image ne revient jamais dans le fil : une zone qui mène à une image déjà dans le fil n'est pas affichée; une
     zone de l'objet de départ qui y mène ramène à elle.
   Données : « parcours » de donnees/scenario-N.json :
     { "depart": <id d'objet> | null, "cartes": { <id>: [ { "x": 0–1, "y": 0–1, "libelle": "…", "vers": <id> } ] } }
   x et y : position de l'élément, en fraction de la largeur et de la hauteur de l'image.
   Cartes sans image (13 décembre 2026, à la demande de l'équipe) : « type » d'un objet de donnees/objets.json :
     "texte"     extrait d'ouvrage : « extraits » (liste de textes), un à la fois, des points pour passer au suivant;
     "video"     YouTube ou Vimeo : « video » { "service": "youtube" | "vimeo", "id", "debut", "fin" } (secondes) :
                 seulement l'extrait, lu au toucher du bouton de lecture du lecteur; TikTok (13 décembre 2026) : { "service": "tiktok",
                 "id" }, toute la vidéo, dans une carte verticale (9:16);
                 maquette seulement (14 décembre 2026) : { "service": "fichier", "fichier", "debut", "fin" }, une copie
                 locale, placée à côté de la maquette;
     "sketchfab" modèle 3D en ligne : « sketchfab » (identifiant du modèle), manipulable dans la carte;
     "a_venir"   source pas encore diffusable sur le site public (droits à confirmer) : « Source à venir », sans titre ni
                 crédit; ses éléments mènent quand même aux sources suivantes (la maquette, elle, a la source complète).
   Sans image où poser des détails, leurs éléments (sans x ni y) deviennent des vignettes rondes sous le contenu.
   Source à plusieurs images, qu'on fait défiler (16 décembre 2026, tableau de l'équipe : cinq dessins présentés comme une
   seule source) : « images » (liste de fichiers; null : image à venir) à la place de « image »; des points, au bas de
   l'image, passent d'une image à l'autre; un élément porte « image » (rang de l'image où il se trouve), sinon il est
   sur toutes les images. Une seule notice pour la source.
   Arbre des décisions (15 décembre 2026, à la demande de l'équipe) : la constellation revient, dans la colonne de gauche,
   sous la question (rendreArbre, plus bas). */
(function () {
  'use strict';
  const Mur = window.Mur = window.Mur || {};
  const P = { el: {}, rappels: {}, objets: new Map(), cartes: {}, hist: [], i: -1, titre: '', jeton: 0, cache: new Map(), vignettes: new Map(), vus: new Set(), graine: 0, places: [],
              apparition: { cle: null, t: null } };
  const DELAI_POINTS = 5000;   // l'image seule, sans ses points, pendant 5 secondes (13 décembre 2026, à la demande de l'équipe)
  const CRANS = 8;   // la ligne du temps compte au moins 8 places : les pastilles ne s'entassent pas au début
  // main qui touche (index tendu, deux arcs), sur l'image de la carte du dessus : invite à la toucher; cachée pendant que
  // les éléments sont affichés
  const MAIN = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path class="arcs" d="M6.3 6.6a5 5 0 0 1 8.4-3.1M8.6 7.6a2.6 2.6 0 0 1 4-2.2"/>'
    + '<path d="M10.6 13.4V7.7a1.3 1.3 0 0 1 2.6 0v5.1l3.6.5a2 2 0 0 1 1.7 2.2l-.6 4.2a2 2 0 0 1-2 1.7h-4.6a2 2 0 0 1-1.6-.8l-3.1-4.1a1.3 1.3 0 0 1 2-1.6Z"/></svg>';
  const SVG = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">';

  // Parcours (?parcours=1, js/parcours.js) : cartes posées et reprises dans le fil; rien en mode édition
  function noter(evenement, d) { if (Mur.parcours && !P.edition) Mur.parcours.noter(evenement, d); }

  function init(o) {
    P.el = o.elements;
    P.rappels = o.rappels;
    P.adresse = o.adresse;
    P.el.precedente.addEventListener('click', () => aller(P.i - 1));
    P.el.suivante.addEventListener('click', () => aller(P.i + 1));
    // source ouverte par-dessus l'objet de départ : toucher le voile, autour de la carte, la referme (css/mur.css)
    P.el.pile.addEventListener('click', e => { if (e.target === P.el.pile && ouverte()) fermer(); });
    if (window.ResizeObserver) {
      new ResizeObserver(() => { disposer(); }).observe(P.el.pile);
      if (P.el.arbre) new ResizeObserver(() => rendreArbre()).observe(P.el.arbre);
      new ResizeObserver(() => disposerIntitules(P.el.pastilles)).observe(P.el.ligne);
      // la rangée de commandes (js/etat.js) change de largeur : la constellation l'évite
      const rangee = document.getElementById('rangee');
      if (rangee) new ResizeObserver(() => disposerIntitules(P.el.pastilles)).observe(rangee);
    }
  }

  function libelle(id) {
    const o = P.objets.get(id);
    return o ? (o.titre_court || o.titre || id) : id;
  }

  /* o : { objets (Map), titre (du scénario), parcours, vide (texte quand la pile est vide),
           objetDepart : { id, titre, court, vignette (lien permanent ou fichier), type, zones (l'objet a des zones), moments ([{ objet, timecode, libelle }] : la ligne des moments) } (option A) }
     Option A, « un objet à la fois » (10 décembre 2026) : un seul objet au centre. Avec un objet de départ (vidéo ou photo
     360), le parcours commence sur lui (indice -1); son fil commence par sa vignette. Sans zones (vidéo), « Suite » pose
     l'image de départ du parcours. En mode édition, l'image de départ est posée d'emblée, comme avant. */
  function charger(o) {
    P.objets = o.objets;
    P.vus = new Set();   // cartes déjà touchées : leurs éléments restent affichés
    P.titre = o.titre || '';
    P.cartes = (o.parcours && o.parcours.cartes) || {};
    P.vide = o.vide || '';
    P.main = o.main !== false;   // main sur l'image du dessus
    P.objetDepart = o.objetDepart || null;
    P.temps = null;
    P.decouverts = new Set();   // zones de l'objet de départ déjà ouvertes : leur vignette est sur la ligne des moments
    P.ouverts = new Set();   // images déjà ouvertes : le point qui y mène est coché (css/mur.css)
    P.arbre = new Map();   // arbre des décisions : chemins ouverts depuis l'objet de départ (clé : les objets, joints par « > »)
    P.galerie = new Map();   // source à plusieurs images : rang de l'image affichée
    P.nouveau = null;
    P.hist = [];
    P.i = -1;
    tirerDisposition();   // nouveau parcours : nouvelle disposition de la pile en désordre
    const depart = o.parcours && o.parcours.depart;
    P.suite = depart && P.objets.has(depart) ? depart : null;
    if (P.suite && (!P.objetDepart || P.edition)) { P.hist.push({ id: depart, libelle: null }); P.i = 0; }
    rendre(true);
  }

  function vider() {
    P.hist = []; P.i = -1; P.titre = ''; P.jeton++;
    P.objetDepart = null; P.suite = null;
    P.arbre = new Map();
    if (P.el.arbre) { P.el.arbre.textContent = ''; P.el.arbre.hidden = true; }
    ramenerNotice();
    P.el.pile.textContent = '';
    P.el.pastilles.textContent = '';
    if (P.el.fil) P.el.fil.textContent = '';
    P.el.progression.style.width = '0';
    P.el.precedente.hidden = P.el.suivante.hidden = true;
    P.el.vide.hidden = true;
  }

  // Élément touché (sur une carte, sur le modèle 3D de l'entrée ou dans la notice) : sa carte se pose sur la pile
  function choisir(vers, texte) {
    if (!P.objets.has(vers)) { console.warn('Carte inconnue :', vers); return; }
    if (P.rappels.choix) P.rappels.choix(vers);   // une zone est choisie : l'entrée agrandie reprend sa taille (js/etat.js)
    const deja = P.hist.slice(0, P.i + 1).findIndex(h => h.id === vers);
    if (deja >= 0) { aller(deja); return; }   // image déjà dans le fil : on y revient, sans la reposer une deuxième fois
    P.animer = P.i < 0;   // depuis l'objet de départ : la carte sort de sa vignette (rendre)
    if (P.ouverts) P.ouverts.add(vers);
    noterArbre(P.hist.slice(0, P.i + 1).map(h => h.id).concat(vers));   // arbre des décisions : la source, sous l'image d'où elle s'ouvre
    P.hist = P.hist.slice(0, P.i + 1);   // comme dans un navigateur : un nouveau choix remplace les cartes suivantes
    P.hist.push({ id: vers, libelle: texte || null });
    P.i = P.hist.length - 1;
    noter('carte posée', { objet: vers, titre: libelle(vers), detail: texte || '' });
    rendre(true);
  }

  // Éléments d'une carte, sans ceux qui mènent à une image déjà dans le fil (jusqu'à la carte k)
  function elements(id, k) {
    if (P.edition) return (P.cartes[id] || []).slice(0, 3);   // mode édition (js/edition.js) : tous les éléments, même sans lien
    const vus = new Set(P.hist.slice(0, k + 1).map(h => h.id));
    const r = rangImage(P.objets.get(id));   // source à plusieurs images : les éléments de l'image affichée
    // sans les éléments qui mènent à un objet de l'EDSR dont l'image n'est pas encore traitée ("image_edsr" dans objets.json)
    return (P.cartes[id] || []).filter(z => z.vers && !vus.has(z.vers) && !(P.objets.get(z.vers) || {}).image_edsr
      && (r == null || z.image == null || z.image === r)).slice(0, 3);
  }
  // source à plusieurs images (« images ») : rang de l'image affichée, ou null; image affichée (fichier, ou null : à venir)
  function rangImage(o) { return o && Array.isArray(o.images) && o.images.length ? Math.min((P.galerie && P.galerie.get(o.id)) || 0, o.images.length - 1) : null; }
  function imageDe(o) { const r = rangImage(o); return r == null ? o.image : o.images[r]; }

  // nom d'une vignette : le titre court sans sa référence finale entre parenthèses (« Traîneaux (Parry, 1824) » → « Traîneaux »);
  // la référence est dans la notice, qui s'ouvre au toucher (10 décembre 2026, à la demande de l'équipe)
  function nomVignette(id) {
    const t = libelle(id), court = t.replace(/\s*\([^()]*\)\s*$/, '');
    return court || t;
  }

  // ligne du temps : la largeur et la place horizontale de la vidéo, mesurées dans la page (mur, 16:9, échelle de la page)
  function alignerFil() {
    const f = P.el.fil, v = document.getElementById('video-bloc');
    if (!f) return;
    if (!f.classList.contains('chrono') || !v || !f.offsetParent) { f.style.left = f.style.width = ''; return; }
    const scene = f.closest('#scene');
    const k = scene && scene.offsetWidth ? scene.getBoundingClientRect().width / scene.offsetWidth : 1;
    const a = v.getBoundingClientRect(), p = f.offsetParent.getBoundingClientRect();
    if (!a.width) return;
    f.style.left = ((a.left - p.left) / k).toFixed(1) + 'px';
    f.style.width = (a.width / k).toFixed(1) + 'px';
  }
  function avancerFil() {
    const f = P.el.fil, d = P.objetDepart;
    if (!f || !f.classList.contains('chrono') || !d || !d.duree) return;
    f.style.setProperty('--avance', (100 * Math.min(1, Math.max(0, (P.temps || 0) / d.duree))).toFixed(2) + '%');
  }
  window.addEventListener('resize', () => requestAnimationFrame(alignerFil));
  // temps de la vidéo de départ (secondes), si son lecteur le donne : les moments à venir restent cachés (js/etat.js)
  function temps(t) {
    P.temps = t;
    if (!P.el.fil) return;
    avancerFil();
    P.el.fil.querySelectorAll('.fil-element[data-timecode]').forEach(b => b.classList.toggle('a-venir', t != null && t < Number(b.dataset.timecode)));
  }

  /* Zone de l'objet de départ ouverte (vignette touchée dans l'image, js/entree.js) : sa vignette apparaît sur la ligne des
     moments, à la suite des précédentes (10 décembre 2026, à la demande de l'équipe). Le rendu suit, par choisir(). */
  function decouvrir(id) {
    if (!P.decouverts || P.decouverts.has(id)) return;
    P.decouverts.add(id);
    P.nouveau = id;
  }

  // k : indice dans le fil; -1 : l'objet de départ (option A)
  function aller(k) {
    if (k < (P.objetDepart ? -1 : 0) || k >= P.hist.length || k === P.i) return;
    P.animer = P.i < 0 && k >= 0;
    P.i = k;
    if (k < 0) noter('objet de départ repris', { objet: P.objetDepart.id || '', titre: P.objetDepart.titre || '' });
    else noter('carte reprise', { objet: P.hist[k].id, titre: libelle(P.hist[k].id) });
    rendre(false);
  }

  // ---------- Cartes ----------
  function element(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }

  /* Image d'un objet : fichier du répertoire GitHub (objets conservés dans le répertoire GitHub du site), ou image IIIF de la première toile */
  function sourceImage(o) {
    if (Array.isArray(o.images)) { const f = imageDe(o); return Promise.resolve(f ? P.adresse(f) : null); }
    if (o.image) return Promise.resolve(P.adresse(o.image));
    if (!o.manifeste) return Promise.resolve(null);
    if (P.cache.has(o.id)) return P.cache.get(o.id);
    const hauteur = P.el.pile.closest('.e169') ? 900 : 1600;
    const p = Mur.iiif.lire(o.manifeste).then(m => { const svc = Mur.iiif.service(m); return svc ? Mur.iiif.vignette(svc, hauteur) : null; });
    P.cache.set(o.id, p);
    return p;
  }

  /* Vignette ronde d'un objet (9 décembre 2026) : à la place du numéro, le point d'un élément montre
     l'objet où il mène; la même vignette marque ce choix dans la constellation. Image locale telle quelle, sinon image
     réduite du service IIIF (240 px de haut). objets : ceux du scénario (l'entrée se charge avant la pile). */
  // vignette d'une carte sans image (13 décembre 2026) : le pictogramme de son type, blanc sur gris foncé
  const PICTOS = {
    texte: '<path d="M10 11H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5c0 2.5-1.5 4-4 5"/><path d="M19 11h-4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5c0 2.5-1.5 4-4 5"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    sketchfab: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
    a_venir: '<circle cx="12" cy="12" r="8" stroke-dasharray="2.5 3"/>'
  };
  function picto(type) {
    return PICTOS[type] ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#2b2b2b"/>'
      + '<g transform="translate(12 12)" fill="none" stroke="#f1f1f1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + PICTOS[type] + '</g></svg>') : null;
  }
  function sansImage(o) { return !!o && !!PICTOS[o.type]; }
  function vignette(id, objets) {
    const o = (objets || P.objets).get(id);
    if (!o) return Promise.resolve(null);
    if (o.vignette) return Promise.resolve(P.adresse(o.vignette));
    if (sansImage(o)) return Promise.resolve(picto(o.type));
    if (Array.isArray(o.images)) { const f = o.images.find(Boolean); return Promise.resolve(f ? P.adresse(f) : null); }   // la première image reçue
    if (o.image) return Promise.resolve(P.adresse(o.image));
    if (!o.manifeste) return Promise.resolve(null);
    if (!P.vignettes.has(id)) {
      P.vignettes.set(id, Mur.iiif.lire(o.manifeste)
        .then(m => { const svc = Mur.iiif.service(m); return svc ? Mur.iiif.vignette(svc, 240, o.vignette_region) : null; })   // recadrée sur le sujet, s'il y a lieu
        .catch(() => null));
    }
    return P.vignettes.get(id);
  }
  function poserVignette(conteneur, id, objets) {
    vignette(id, objets).then(src => {
      if (!src) return;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.onload = () => conteneur.classList.add('avec-vignette');
      img.src = src;
      conteneur.appendChild(img);
    });
  }

  function creerCarte(k, nouvelle) {
    const h = P.hist[k];
    const o = P.objets.get(h.id) || { id: h.id, titre: h.id };
    const carte = element('figure', 'carte-pile' + (nouvelle ? ' arrive' : ''));
    carte.dataset.indice = k;
    const cadre = element('div', 'carte-image');
    const img = new Image();
    img.alt = o.titre || '';
    img.decoding = 'async';
    const attente = element('p', 'carte-attente', 'Chargement de l\'image…');
    cadre.append(attente);
    const legende = element('figcaption', 'carte-legende');
    legende.appendChild(element('span', 'carte-titre', libelle(h.id)));
    /* crédit court dans la légende, après le titre court, en texte discret (10 décembre 2026, réalignement sur le
       gabarit : son « crédit court » allait en filigrane; l'image reste intacte) */
    if (o.credit_court) legende.appendChild(element('span', 'carte-credit', o.credit_court));
    const actions = element('span', 'carte-actions');
    const agrandir = element('button', 'icone seule carte-agrandir');
    agrandir.type = 'button';
    agrandir.innerHTML = SVG + '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    agrandir.setAttribute('aria-label', 'Afficher en plein écran');   // libellés des boutons : un verbe d'abord (17 décembre 2026)
    agrandir.title = 'Afficher en plein écran';
    agrandir.addEventListener('click', e => { e.stopPropagation(); P.rappels.agrandir(h.id); });
    /* plein écran dans le coin de l'image, en haut à droite, comme sur l'objet de départ (15 décembre 2026, à la demande de
       l'équipe; auparavant, au bout de la légende, sous l'image) */
    if (!sansImage(o)) cadre.append(agrandir);   // texte, vidéo, 3D : le plein écran est celui du lecteur, s'il y en a un
    legende.appendChild(actions);
    /* Notice intégrée (proposition A, 10 décembre 2026, à la demande de l'équipe) : l'image et sa notice dans la même carte,
       l'image à gauche, la notice à droite (rendre y place #bloc-description); la légende ne garde que le plein écran,
       le titre et le crédit étant en tête de la notice */
    if (noticeIntegree()) {
      carte.classList.add('avec-notice');
      const visuel = element('div', 'carte-visuel');
      visuel.append(cadre, legende);
      carte.append(visuel, element('div', 'carte-notice'));
    } else carte.append(cadre, legende);
    /* X de fermeture (proposition A, 10 décembre 2026, à la demande de l'équipe; remplace « Réduire ») : le même X que le
       plein écran, pictogramme seul, en haut à droite de la carte, là où on attend la sortie d'une superposition (Nielsen
       Norman Group, « User Control and Freedom »); la source retourne dans sa vignette et l'objet de départ revient */
    if (P.objetDepart && !P.edition) {
      const retour = element('button', 'icone seule carte-retour');
      retour.type = 'button';
      retour.innerHTML = SVG + '<path d="M6 6 18 18M18 6 6 18"/></svg>';
      retour.setAttribute('aria-label', 'Fermer : retour à l\'objet de départ');
      retour.title = 'Fermer';
      retour.addEventListener('click', e => { e.stopPropagation(); fermer(); });
      carte.appendChild(retour);
    }
    // éléments à toucher (zones), sans ceux qui mènent à une image déjà dans le fil
    const zones = elements(h.id, k);
    const suivante = P.hist[k + 1];
    /* Détails de l'image (10 décembre 2026, à la demande de l'équipe) : un point toujours visible à chaque détail (proposition
       A : double contour, pulsation de 3 secondes à l'ouverture, coché une fois l'image vue; css/mur.css). Toucher un détail
       ouvre, à côté, la vignette de l'image où il mène, avec le nom du détail; toucher la vignette pose cette image sur la
       pile. Un seul choix ouvert à la fois. En mode édition, la vignette reste sur son endroit. */
    let reperesMinuterie = null;
    const reperer = () => {
      cadre.classList.add('reperes');
      clearTimeout(reperesMinuterie);
      reperesMinuterie = setTimeout(() => cadre.classList.remove('reperes'), 2000);
    };
    const fermerChoix = () => cadre.querySelectorAll('.detail.ouvert').forEach(x => {
      x.classList.remove('ouvert');
      x.querySelector('.detail-point').setAttribute('aria-expanded', 'false');
    });
    if (sansImage(o)) {
      const suites = element('div', 'carte-suites');
      zones.forEach((z, j) => {
        const b = element('button', 'carte-suite' + (vu(z.vers) ? ' vu' : '') + (suivante && suivante.id === z.vers ? ' choisie' : ''));
        b.type = 'button';
        const v = element('span', 'zone-point');
        poserVignette(v, z.vers);
        b.append(v, element('span', 'carte-suite-libelle', z.libelle));
        b.setAttribute('aria-label', z.libelle + ' : ' + (z.vers ? libelle(z.vers) : 'sans lien') + (vu(z.vers) ? ' (déjà vu)' : ''));
        b.addEventListener('click', e => {
          e.stopPropagation();
          if (P.i !== k) return;
          if (P.edition) { if (P.rappels.editionElement) P.rappels.editionElement(h.id, j); return; }
          choisir(z.vers, z.libelle);
        });
        suites.appendChild(b);
      });
      /* au bout du chemin, sur une carte sans image (vidéo, texte, modèle 3D) : la même pastille « Fin », à la place des
         éléments (17 décembre 2026, à la demande de l'équipe : rien n'indiquait la fin) */
      if (!zones.length && P.main && !P.edition && k === P.i && !(P.objetDepart && h.id === P.objetDepart.id)) suites.appendChild(element('span', 'fin-chemin', 'Fin'));
      if (suites.childNodes.length) (carte.querySelector('.carte-visuel') || carte).insertBefore(suites, legende);
    }
    zones.forEach((z, j) => {
      if (sansImage(o)) return;
      // mode édition, source à plusieurs images : seulement les éléments de l'image affichée (j reste le rang dans la liste)
      if (P.edition && rangImage(o) != null && z.image != null && z.image !== rangImage(o)) return;
      if (!P.edition) {
        const d = element('div', 'detail' + (z.x > 0.6 ? ' a-gauche' : ''));   // près du bord droit : la vignette s'ouvre à gauche
        d.style.left = (100 * z.x) + '%';
        d.style.top = (100 * z.y) + '%';
        if (suivante && suivante.id === z.vers) d.classList.add('choisie');
        if (vu(z.vers)) d.classList.add('vu');   // image déjà ouverte : point coché
        const point = element('button', 'detail-point');
        point.type = 'button';
        point.setAttribute('aria-label', z.libelle + (vu(z.vers) ? ' (déjà vu)' : '') + ' : afficher le choix');
        point.setAttribute('aria-expanded', 'false');
        const choix = element('button', 'detail-choix');
        choix.type = 'button';
        const v = element('span', 'zone-point');   // vignette ronde de l'image où mène le détail
        poserVignette(v, z.vers);
        choix.append(v, element('span', 'detail-libelle', z.libelle));
        choix.setAttribute('aria-label', z.libelle + ' : ' + (z.vers ? libelle(z.vers) : 'sans lien'));
        point.addEventListener('click', e => {
          e.stopPropagation();
          if (P.i !== k) return;
          P.rappels.notice(h.id);   // toucher un détail, c'est aussi toucher l'image : sa notice s'ouvre
          const ouvrir = !d.classList.contains('ouvert');
          fermerChoix();
          d.classList.toggle('ouvert', ouvrir);
          point.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
          montrer();
        });
        choix.addEventListener('click', e => { e.stopPropagation(); if (P.i === k) choisir(z.vers, z.libelle); });
        d.append(point, choix);
        cadre.appendChild(d);
        return;
      }
      const b = element('button', 'zone');
      b.type = 'button';
      b.style.left = (100 * z.x) + '%';
      b.style.top = (100 * z.y) + '%';
      if (z.x > 0.7) b.classList.add('a-gauche');   // étiquette à gauche du point, près du bord droit
      const pt = element('span', 'zone-point');   // vignette ronde de l'objet où mène l'élément (la même que dans la constellation)
      poserVignette(pt, z.vers);
      b.appendChild(pt);
      b.appendChild(element('span', 'zone-etiquette', z.libelle));
      b.setAttribute('aria-label', z.libelle + ' : ' + (z.vers ? libelle(z.vers) : 'sans lien'));
      if (suivante && suivante.id === z.vers) b.classList.add('choisie');   // élément qui a mené à la carte suivante
      b.dataset.index = j;
      if (P.edition) { b.classList.toggle('sans-lien', !z.vers); b.classList.toggle('selection', P.selection === j && P.i === k); }
      b.addEventListener('click', e => {
        e.stopPropagation();
        if (P.i !== k) return;
        if (P.edition) { if (P.rappels.editionElement) P.rappels.editionElement(h.id, j); return; }   // mode édition : choisir l'élément
        choisir(z.vers, z.libelle);
      });
      cadre.appendChild(b);
    });
    /* rien sur l'image avant son premier toucher (9 décembre 2026); la main animée indique qu'elle se touche. Toucher
       l'image (ou Entrée, au clavier) ouvre sa notice dans la zone de droite et affiche les points des détails; ils restent
       ensuite, même quand on revient à cette carte. */
    cadre.tabIndex = 0;
    cadre.setAttribute('role', 'button');
    // bout du chemin (scénarios 1 et 3); pas sur la carte de l'objet de départ, ouverte pour sa notice (14 décembre 2026)
    const fin = P.main && !P.edition && k === P.i && !zones.length && !sansImage(o) && !(P.objetDepart && h.id === P.objetDepart.id);
    cadre.setAttribute('aria-label', sansImage(o) ? 'Afficher la notice : ' + libelle(h.id)
      : (zones.length ? 'Afficher la notice et les éléments de l\'image : ' : 'Afficher la notice de l\'image : ') + libelle(h.id) + (fin ? ' (fin du chemin)' : ''));
    cadre.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === cadre) { e.preventDefault(); cadre.click(); } });
    cadre.addEventListener('click', e => {
      if (P.i !== k) return;
      if (P.edition && sansImage(o)) return;   // carte sans image : ses éléments se modifient dans le panneau
      if (P.edition) {   // mode édition : un clic sur l'image ajoute un élément à cet endroit (position en fraction de l'image)
        const r = cadre.getBoundingClientRect();
        if (P.rappels.editionImage && e.clientX) P.rappels.editionImage(h.id, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        return;
      }
      // toucher l'image pendant ses 5 secondes seule : ses points et la main paraissent aussitôt (15 décembre 2026, à la demande de l'équipe)
      if (cadre.classList.contains('points-differes')) {
        cadre.classList.remove('points-differes');
        if (P.apparition.cle === cle) P.apparition.t = -DELAI_POINTS;   // le délai est écoulé : un nouveau rendu ne les cache plus
      }
      P.rappels.notice(h.id);
      fermerChoix();
      if (zones.length) { montrer(); reperer(); }
    });
    function montrer() {
      cadre.classList.add('etiquettes');
      P.vus.add(h.id);
    }
    if (P.vus.has(h.id)) cadre.classList.add('etiquettes');
    /* la main seulement s'il y a des éléments à montrer : au bout d'un chemin (éléments qui mènent tous à des images déjà
       dans le fil, ou aucun élément), plus de main (13 novembre 2026; auparavant, elle restait et le toucher ne montrait rien) */
    if (P.main && !P.edition && k === P.i && zones.length && !sansImage(o)) {
      const main = element('span', 'main-toucher');
      main.innerHTML = MAIN;
      cadre.appendChild(main);
    }
    // au bout du chemin, à la place de la main : « Fin », au même endroit (13 novembre 2026, à la demande de l'équipe)
    if (fin) cadre.appendChild(element('span', 'fin-chemin', 'Fin'));
    /* L'image seule d'abord (13 décembre 2026, à la demande de l'équipe) : à l'ouverture d'une carte, ses points et la main
       paraissent 5 secondes après l'image (comptées dès qu'elle est chargée), ou dès qu'on touche l'image (15 décembre 2026);
       en mode édition, tout de suite */
    const cle = h.id + ':' + k;
    const differer = k === P.i && !P.edition && zones.length > 0 && !sansImage(o) && P.apparition.cle === cle
      && (P.apparition.t == null || performance.now() - P.apparition.t < DELAI_POINTS);
    const montrerPoints = () => cadre.classList.remove('points-differes');
    const lancerDelai = () => {
      if (P.apparition.cle !== cle) return;
      if (P.apparition.t == null) P.apparition.t = performance.now();
      setTimeout(montrerPoints, Math.max(0, DELAI_POINTS - (performance.now() - P.apparition.t)));
    };
    if (differer) { cadre.classList.add('points-differes'); if (P.apparition.t != null) lancerDelai(); }
    // plus de source en filigrane sur la carte (10 décembre 2026, capture annotée) : crédit court dans la légende, crédit complet dans la notice
    if (sansImage(o)) { contenu(o, cadre, carte); attente.remove(); return carte; }
    // source à plusieurs images : un point par image, au bas de l'image (comme les extraits d'une carte de texte)
    if (Array.isArray(o.images) && o.images.length > 1) {
      const r = rangImage(o), points = element('div', 'galerie-points');
      o.images.forEach((f, j) => {
        const b = element('button', 'galerie-point');
        b.type = 'button';
        b.setAttribute('aria-label', 'Image ' + (j + 1) + ' sur ' + o.images.length);
        if (j === r) b.setAttribute('aria-current', 'true');
        b.addEventListener('click', e => {
          e.stopPropagation();
          if (P.i !== k || j === r) return;
          P.galerie.set(o.id, j);
          noter('image de la source', { objet: o.id, titre: libelle(o.id), detail: 'image ' + (j + 1) });
          rendre(false);
        });
        points.appendChild(b);
      });
      cadre.appendChild(points);
    }
    const jeton = P.jeton;
    sourceImage(o).then(src => {
      if (jeton !== P.jeton) return;
      if (!src) { attente.textContent = 'Image à venir'; montrerPoints(); return; }
      img.onload = () => { attente.remove(); cadre.prepend(img); carte.dataset.l = img.naturalWidth; carte.dataset.h = img.naturalHeight; disposer(); if (differer) lancerDelai(); };
      img.onerror = () => { attente.textContent = 'Image non ouverte'; montrerPoints(); };
      img.src = src;
    }).catch(() => { attente.textContent = 'Image non ouverte'; montrerPoints(); });
    return carte;
  }

  /* Contenu d'une carte sans image (13 décembre 2026) : proportions fixes (texte 4:3, vidéo et 3D 16:9) pour disposer() */
  const PROPORTIONS = { texte: [4, 3], video: [16, 9], sketchfab: [16, 9], a_venir: [16, 9] };
  function contenu(o, cadre, carte) {
    const [l, h] = o.type === 'video' && (o.video || {}).service === 'tiktok' ? [9, 16] : PROPORTIONS[o.type];   // TikTok : vidéo verticale
    carte.dataset.l = l * 100;
    carte.dataset.h = h * 100;
    cadre.classList.add('carte-' + o.type);
    if (o.type === 'texte') { cadre.appendChild(blocTexte(o)); return; }
    if (o.type === 'a_venir') { cadre.appendChild(element('p', 'carte-attente', 'Source à venir')); return; }
    /* fichier vidéo à côté de la maquette (14 décembre 2026, maquette seulement : copie locale d'une vidéo YouTube, lue
       sans le lecteur du service) : { "service": "fichier", "fichier", "debut", "fin" }; l'extrait par un fragment #t= */
    const vf = o.video || {};
    if (o.type === 'video' && vf.service === 'fichier' && vf.fichier) {
      const v = document.createElement('video');
      v.controls = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.setAttribute('aria-label', 'Vidéo : ' + (o.titre_court || o.titre || ''));
      const debut = Math.max(0, Number(vf.debut) || 0), fin = vf.fin != null ? Number(vf.fin) : null;
      v.src = (Mur.adresse ? Mur.adresse(vf.fichier) : vf.fichier) + (debut || fin ? '#t=' + debut + (fin ? ',' + fin : '') : '');
      cadre.appendChild(v);
      return;
    }
    const adresse = lecteur(o);
    if (!adresse) { cadre.appendChild(element('p', 'carte-attente', o.type === 'video' ? 'Vidéo à venir' : 'Modèle 3D à venir')); return; }
    const f = document.createElement('iframe');
    f.title = (o.type === 'video' ? 'Vidéo : ' : 'Modèle 3D : ') + (o.titre_court || o.titre || '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');   // YouTube refuse la lecture sans référent
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; xr-spatial-tracking');
    f.setAttribute('allowfullscreen', '');
    f.src = adresse;
    cadre.appendChild(f);
    const v = o.video || {};
    if (v.service === 'vimeo' && v.fin != null) bornerVimeo(f, Number(v.debut) || 0, Number(v.fin));
  }
  // adresse du lecteur : YouTube (début et fin de l'extrait), Vimeo (début; la fin, par bornerVimeo), Sketchfab
  function lecteur(o) {
    if (o.type === 'sketchfab' && o.sketchfab) return 'https://sketchfab.com/models/' + encodeURIComponent(o.sketchfab) + '/embed?autostart=0&ui_theme=dark&dnt=1';
    const v = o.video || {};
    if (!v.id) return null;
    const debut = Math.max(0, Math.floor(Number(v.debut) || 0)), fin = v.fin != null ? Math.ceil(Number(v.fin)) : null;
    if (v.service === 'youtube') {
      const p = new URLSearchParams({ rel: 0, playsinline: 1, iv_load_policy: 3, start: debut });
      if (fin) p.set('end', fin);
      return 'https://www.youtube.com/embed/' + encodeURIComponent(v.id) + '?' + p;
    }
    // vidéo Vimeo non répertoriée : son code h= vient en premier (help.vimeo.com, article 12426470858001)
    if (v.service === 'vimeo') return 'https://player.vimeo.com/video/' + encodeURIComponent(v.id) + '?' + (v.h ? 'h=' + encodeURIComponent(v.h) + '&' : '') + 'title=0&byline=0&portrait=0&dnt=1#t=' + debut + 's';
    // lecteur officiel de TikTok (developers.tiktok.com/doc/embed-player) : sans lecture automatique (défaut); rel=0 : à la
    // fin, des vidéos du même compte plutôt que des vidéos recommandées
    if (v.service === 'tiktok') return 'https://www.tiktok.com/player/v1/' + encodeURIComponent(v.id) + '?rel=0';
    return null;
  }
  /* fin d'un extrait Vimeo : le lecteur n'a pas de paramètre de fin; on écoute son temps (API postMessage du lecteur, sans
     bibliothèque) et, à la fin de l'extrait, il s'arrête et revient au début de l'extrait */
  function bornerVimeo(f, debut, fin) {
    const ecoute = e => {
      if (!f.isConnected) { window.removeEventListener('message', ecoute); return; }
      if (e.source !== f.contentWindow || e.origin !== 'https://player.vimeo.com') return;
      let d;
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d) return;
      const envoyer = (method, value) => f.contentWindow.postMessage(JSON.stringify(value == null ? { method } : { method, value }), e.origin);
      if (d.event === 'ready') envoyer('addEventListener', 'timeupdate');
      else if (d.event === 'timeupdate' && d.data && d.data.seconds >= fin) { envoyer('pause'); envoyer('setCurrentTime', debut); }
    };
    window.addEventListener('message', ecoute);
  }
  /* Extrait d'ouvrage : un extrait à la fois, en gros caractères, sa référence en dessous (la parenthèse finale, après le
     guillemet fermant); des points pour passer d'un extrait à l'autre; le texte défile s'il ne tient pas */
  function blocTexte(o) {
    const extraits = (o.extraits || []).filter(Boolean);
    const bloc = element('div', 'texte-bloc');
    const q = element('blockquote', 'texte-extrait');
    q.tabIndex = 0;   // défilement au clavier
    bloc.appendChild(q);
    let points = null;
    const montrer = j => {
      const t = extraits[j] || '', m = t.match(/^([\s\S]*»)\s*(\([^()]*\))\s*$/);
      q.textContent = m ? m[1] : t;
      if (m) q.appendChild(element('cite', null, m[2]));
      q.scrollTop = 0;
      if (points) [...points.children].forEach((b, i) => b.setAttribute('aria-current', i === j ? 'true' : 'false'));
    };
    if (extraits.length > 1) {
      points = element('div', 'texte-points');
      extraits.forEach((x, j) => {
        const b = element('button', 'texte-point');
        b.type = 'button';
        b.setAttribute('aria-label', 'Extrait ' + (j + 1) + ' sur ' + extraits.length);
        b.addEventListener('click', e => { e.stopPropagation(); montrer(j); });
        points.appendChild(b);
      });
      bloc.appendChild(points);
    }
    montrer(0);
    return bloc;
  }

  const ETALEES = 5, ECHELLE_DESSOUS = 0.75, ANGLE = 12, PLACES = [-1, 1, -0.6, 0.6, -0.8];   // cartes précédentes visibles; leur taille et leur angle maximal (degrés); places de base
  // pseudo-hasard stable pendant un parcours (une carte conserve sa place), tiré de nouveau à chaque parcours (P.graine)
  function hasard(n) { const x = Math.sin((n + P.graine) * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  /* Disposition d'un parcours : les cinq places de base, dans un ordre tiré au hasard, du côté gauche ou droit (au hasard),
     à une distance du bord qui varie un peu; cinq cartes qui se suivent dans le fil occupent toujours cinq places différentes */
  function tirerDisposition() {
    P.graine = Math.floor(Math.random() * 100000);
    const signe = hasard(0.5) < 0.5 ? -1 : 1;
    const places = PLACES.map((p, j) => signe * Math.sign(p) * Math.min(1, Math.abs(p) * (0.85 + 0.3 * hasard(10 + j))));
    for (let j = places.length - 1; j > 0; j--) { const r = Math.floor(hasard(20 + j) * (j + 1)); [places[j], places[r]] = [places[r], places[j]]; }
    P.places = places;
  }

  function rendre(nouvelle) {
    P.jeton++;
    const pile = P.el.pile;
    ramenerNotice();   // la notice retourne à sa place avant que les cartes disparaissent
    pile.textContent = '';
    P.el.vide.hidden = P.hist.length > 0 || !P.vide;   // texte seulement s'il y en a un (« Parcours à venir. »)
    P.el.vide.textContent = P.vide;
    // nouvelle carte au-dessus : le délai de ses points repart (DELAI_POINTS)
    const cle = P.i >= 0 && P.hist[P.i] ? P.hist[P.i].id + ':' + P.i : null;
    if (cle !== P.apparition.cle) P.apparition = { cle, t: null };
    if (P.i >= 0) {
      /* option A (10 décembre 2026) : la carte du dessus seule; on revient en arrière par le fil (avant : jusqu'à cinq cartes
         précédentes s'étalaient en désordre autour de la carte du dessus) */
      for (let k = P.i; k <= P.i; k++) {
        const c = creerCarte(k, nouvelle && k === P.i && P.i > 0);
        c.dataset.rang = P.i - k;   // 0 : dessus; 1 à 5 : dessous
        if (k !== P.i) {
          [...c.children].forEach(e => { e.inert = true; });   // ni notice ni éléments : seule la carte entière se touche
          c.setAttribute('role', 'button');
          c.tabIndex = 0;
          c.setAttribute('aria-label', 'Revenir à la carte : ' + libelle(P.hist[k].id));
          c.addEventListener('click', () => aller(k));
          c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aller(k); } });
        }
        pile.appendChild(c);
      }
    }
    P.el.precedente.hidden = P.el.suivante.hidden = true;   // option A : plus de flèches; le fil ramène aux images vues
    const place = pile.querySelector('.carte-pile[data-rang="0"] .carte-notice'), bloc = document.getElementById('bloc-description');
    if (place && bloc) place.appendChild(bloc);   // notice intégrée : dans la carte du dessus (js/etat.js la remplit)
    disposer();
    rendreFil();
    rendreArbre();
    if (P.rappels.depart) P.rappels.depart(!!P.objetDepart && P.i < 0);   // objet de départ au centre, ou non (js/etat.js)
    if (P.rappels.carte && P.i >= 0) P.rappels.carte(P.hist[P.i].id);
    document.dispatchEvent(new CustomEvent('mur:carte'));   // mode édition : le panneau suit la carte du dessus
    if (P.animer && P.i >= 0) {
      const carte = pile.querySelector('.carte-pile[data-rang="0"]'), cible = vignetteDuFil(P.hist[P.i].id);
      if (carte && cible && !mouvementReduit()) carte.animate(trajet(carte, cible), { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
    }
    P.animer = false;
  }

  /* Source ouverte par-dessus l'objet de départ (proposition A, 10 décembre 2026) : la carte sort de sa vignette, sur la
     ligne des moments, et y retourne en se refermant (le mouvement montre d'où elle vient et où elle va). Sans mouvement si
     le système demande de réduire les animations. */
  function ouverte() { return !!P.objetDepart && !P.edition && P.i >= 0; }
  // image déjà ouverte (depuis un détail, une zone de l'objet de départ ou la ligne des moments)
  function vu(id) { return !!id && ((P.ouverts && P.ouverts.has(id)) || (P.decouverts && P.decouverts.has(id))); }
  // notice intégrée à la carte : avec un objet de départ, dans la disposition « un objet à la fois », hors mode édition
  function noticeIntegree() { return !!P.objetDepart && !P.edition && !!P.el.pile.closest('.un-objet') && !!document.getElementById('bloc-description'); }
  function ramenerNotice() {
    const bloc = document.getElementById('bloc-description'), maison = document.getElementById('visualisation');
    if (bloc && maison && P.el.pile.contains(bloc)) maison.appendChild(bloc);
  }
  function mouvementReduit() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function vignetteDuFil(id) {
    const b = P.el.fil && [...P.el.fil.querySelectorAll('.fil-element')].find(e => e.dataset.objet === id);
    return b ? b.querySelector('.fil-vignette') : null;
  }
  // images clés : de la vignette (centre et taille) à la carte à sa place; la scène peut être mise à l'échelle (mur, portable)
  function trajet(carte, cible) {
    const scene = carte.closest('#scene');
    const k = scene && scene.offsetWidth ? scene.getBoundingClientRect().width / scene.offsetWidth : 1;
    const a = carte.getBoundingClientRect(), b = cible.getBoundingClientRect();
    if (!a.width || !b.width) return [{}, {}];
    const dx = (b.x + b.width / 2 - a.x - a.width / 2) / k, dy = (b.y + b.height / 2 - a.y - a.height / 2) / k;
    const e = Math.max(0.04, Math.min(b.width / a.width, b.height / a.height));
    return [{ transform: 'translate(-50%, -50%) translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px) scale(' + e.toFixed(3) + ')', opacity: 0.2 },
            { transform: 'translate(-50%, -50%)', opacity: 1 }];
  }
  // fermer la source : « Retour », le voile, Échap (js/etat.js) ou sa vignette en surbrillance; le focus revient à la vignette
  function fermer() {
    if (!ouverte() || P.fermeture) return;
    const id = P.hist[P.i].id;
    const fin = () => {
      P.fermeture = false;
      P.el.pile.classList.remove('fermeture');
      aller(-1);
      const v = vignetteDuFil(id);
      if (v && v.parentElement) v.parentElement.focus({ preventScroll: true });
    };
    const carte = P.el.pile.querySelector('.carte-pile[data-rang="0"]'), cible = vignetteDuFil(id);
    if (!carte || !cible || mouvementReduit()) { fin(); return; }
    P.fermeture = true;
    P.el.pile.classList.add('fermeture');   // le voile s'efface pendant que la carte rentre dans sa vignette
    const anim = carte.animate(trajet(carte, cible).reverse(), { duration: 260, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
    anim.onfinish = anim.oncancel = fin;
  }

  /* Taille des cartes : l'image la plus grande possible dans la zone, sous la place de la légende et des flèches */
  function disposer() {
    const pile = P.el.pile;
    const W = pile.clientWidth, H = pile.clientHeight;
    if (!W || !H) return;
    const cs = getComputedStyle(pile);
    const fleche = P.el.precedente.offsetWidth || P.el.suivante.offsetWidth || 42;   // taille des boutons (css/mur.css, --bouton)
    const decalage = parseFloat(cs.getPropertyValue('--decalage')) || 40;
    const reduction = parseFloat(cs.getPropertyValue('--pile-echelle')) || 1;   // carte du dessus plus petite que la zone (css/mur.css)
    let dessus = null;
    pile.querySelectorAll('.carte-pile').forEach(c => {
      // notice intégrée : sa colonne (--notice-largeur, css/mur.css) se réserve à droite de l'image; la légende est sur l'image
      const N = c.classList.contains('avec-notice') ? (parseFloat(cs.getPropertyValue('--notice-largeur')) || 440) : 0;
      const legende = c.querySelector('.carte-legende');
      const lh = legende && !N ? legende.offsetHeight : 0;
      // vignettes sous le contenu : mesurées sur la largeur offerte (elles passent à la ligne selon la largeur)
      const suites = c.querySelector('.carte-suites'), visuelS = suites && c.querySelector('.carte-visuel');
      if (visuelS) visuelS.style.width = Math.max(0, W - 2 * decalage - N) + 'px';
      const sh = suites ? suites.offsetHeight : 0;
      const l = Number(c.dataset.l) || 3, h = Number(c.dataset.h) || 2;
      // option A : plus de flèches; rien à réserver de part et d'autre de la carte
      const cote = P.el.precedente.hidden || P.el.precedente.closest('#rangee') ? decalage : fleche + decalage;
      const maxL = W - 2 * cote - N, maxH = H - lh - sh - 2 * decalage;
      const s = Math.min(maxL / l, maxH / h) * reduction;
      const cadre = c.querySelector('.carte-image');
      cadre.style.width = c.style.width = Math.max(0, l * s) + 'px';   // la carte a la largeur de son image : un long titre se raccourcit (…)
      cadre.style.height = Math.max(0, h * s) + 'px';
      if (N) {   // la carte : l'image en passe-partout (marge M) et la notice; toute la hauteur offerte, pour la notice
        const M = parseFloat(cs.getPropertyValue('--passe-partout')) || 0;
        const hc = (maxH + sh) * reduction;
        const tailles = hs => { const t = Math.max(0, Math.min((maxL * reduction - 2 * M) / l, (hc - 2 * M - hs) / h)); return [t, Math.max(l * t + 2 * M, hc * 0.5)]; };
        let [s2, lv] = tailles(sh);
        const visuel = c.querySelector('.carte-visuel');
        if (visuel) visuel.style.width = lv + 'px';
        /* vignettes sous le contenu (carte de texte ou de vidéo) : mesurées de nouveau à la largeur finale de la colonne, où elles
           peuvent passer à la ligne (15 décembre 2026 : la dernière était coupée par le bas de la carte) */
        for (let n = 0, hs = sh; suites && visuel && n < 3; n++) {
          const h2 = suites.offsetHeight;
          if (Math.abs(h2 - hs) < 1) break;
          hs = h2;
          [s2, lv] = tailles(hs);
          visuel.style.width = lv + 'px';
        }
        cadre.style.width = (l * s2) + 'px';
        cadre.style.height = (h * s2) + 'px';
        c.style.width = (lv + N) + 'px';
        c.style.height = hc + 'px';
      } else c.style.height = '';
      if (c.dataset.rang === '0') dessus = c;
    });
    // cartes précédentes : en désordre, de part et d'autre de la carte du dessus; chacune conserve sa place (selon son rang
    // dans le fil) et chevauche plus ou moins la carte du dessus, sans sortir de la zone
    pile.querySelectorAll('.carte-pile:not([data-rang="0"])').forEach(c => {
      const k = Number(c.dataset.indice), e = ECHELLE_DESSOUS;
      const lc = c.offsetWidth * e, hc = c.offsetHeight * e;
      // cinq places, de part et d'autre : au bord de la zone, à mi-chemin, puis entre les deux (fraction de la distance au bord);
      // cinq cartes qui se suivent dans le fil prennent toujours cinq places différentes
      const place = (P.places.length ? P.places : PLACES)[k % PLACES.length];
      const loin = Math.max(0, W / 2 - lc / 2 - decalage - hc * 0.1);   // marge pour les coins de la carte inclinée
      const dx = Math.max(-loin, Math.min(loin, (place + (hasard(3 * k + 1) - 0.5) * 0.24) * loin));
      const dy = (hasard(3 * k + 2) - 0.5) * Math.max(decalage * 2, H - hc);
      const angle = (hasard(3 * k + 3) - 0.5) * 2 * ANGLE;
      c.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px)) rotate(' + angle.toFixed(1) + 'deg) scale(' + e + ')';
    });
    // flèches : dans la rangée du bas (css/mur.css, #rangee, depuis le 9 décembre 2026); sinon, de part et d'autre de la carte
    if (dessus && !P.el.precedente.closest('#rangee')) {
      const cadre = dessus.querySelector('.carte-image');
      const legende = dessus.querySelector('.carte-legende');
      const lc = cadre.offsetWidth, hc = cadre.offsetHeight + (legende ? legende.offsetHeight : 0);
      const x0 = pile.offsetLeft + (W - lc) / 2, y = pile.offsetTop + (H - hc) / 2 + cadre.offsetHeight / 2;
      P.el.precedente.style.left = (x0 - fleche - decalage / 2) + 'px';
      P.el.suivante.style.left = (x0 + lc + decalage / 2) + 'px';
      P.el.precedente.style.top = P.el.suivante.style.top = (y - fleche / 2) + 'px';
    }
  }

  // ---------- Fil des choix (ligne du temps), en constellation ----------
  /* Le fil des choix se dessine comme une constellation (11 novembre 2026) : une étoile (pastille) par carte, de gauche à droite
     dans l'ordre des choix, à une hauteur tirée au hasard (stable pendant le parcours : P.graine), reliées par un trait.
     Autour de chaque étoile, semées dans l'espace libre de sa colonne, ses possibilités en gris : les chemins non choisis et,
     pour la dernière carte, les choix à venir. La constellation se complète à chaque choix. Mesures en pixels de la page. */
  function position(k) { return 100 * (k + 0.5) / Math.max(CRANS, P.hist.length); }

  /* Fil (option A, 10 décembre 2026; remplace la constellation, qui reste seulement si la page n'a pas de #fil) : au bas,
     une vignette ronde par image vue, dans l'ordre; l'objet de départ en premier, avec le pictogramme de son type;
     l'image au centre en surbrillance; toucher une vignette y revient. Les choix à venir n'y paraissent jamais. Au
     départ d'une vidéo sans zones, « Suite » pose l'image de départ du parcours. */
  function rendreFil() {
    const f = P.el.fil;
    if (f) {
      P.el.pastilles.textContent = '';
      P.el.progression.style.width = '0';
      f.textContent = '';
      /* Ligne des moments (10 décembre 2026, à la demande de l'équipe; gabarit : « Moments » de la vidéo de départ,
         « Zones » de l'objet de départ) : dans la bande du bas, une vignette ronde par source de niveau 1, avec son nom
         (titre court). Vidéo : sur une ligne du temps; un moment qui a un timecode n'apparaît qu'une fois ce temps atteint,
         selon le temps de son lecteur ou, à défaut (lecteur de l'ONF), d'une minuterie (js/etat.js). Objet : ses zones;
         une zone n'apparaît qu'une fois sa vignette touchée dans l'image, dans l'ordre de la découverte (en mode
         édition, toutes sont affichées).
         Toucher une vignette ouvre sa source au centre, avec sa notice; la vignette de la source ouverte est en
         surbrillance; la toucher de nouveau réduit la source et ramène l'objet de départ. */
      const d = P.objetDepart;
      let moments = ((d && d.moments) || []).filter(m => P.objets.has(m.objet));
      if (d && d.zones && !P.edition) moments = [...P.decouverts].map(id => moments.find(m => m.objet === id)).filter(Boolean);
      const racine = P.i >= 0 && P.hist[0] ? P.hist[0].id : null;
      const nouveau = P.nouveau;
      P.nouveau = null;   // le fondu d'arrivée ne joue qu'une fois
      f.classList.toggle('temps', !!d && d.type === 'video');
      /* ligne du temps de la vidéo (17 décembre 2026, à la demande de l'équipe, proposition A : les moments doivent paraître
         liés à la vidéo) : la ligne a la largeur de la vidéo, juste dessous; chaque moment est posé à son temps dans l'extrait;
         un moment à venir y est un repère, sa vignette paraît quand la vidéo l'atteint; la ligne se remplit avec la lecture */
      const chrono = !!d && d.type === 'video' && d.duree > 0 && !P.edition;
      f.classList.toggle('chrono', chrono);
      const memeTemps = {};
      moments.forEach(m => {
        const avenir = m.timecode != null && P.temps != null && P.temps < m.timecode;
        const b = element('button', 'fil-element' + (m.objet === racine ? ' courante' : '') + (avenir ? ' a-venir' : '') + (m.objet === nouveau ? ' nouveau' : ''));
        b.type = 'button';
        b.dataset.objet = m.objet;
        if (m.timecode != null) b.dataset.timecode = m.timecode;
        if (chrono) {   // à son temps; deux moments au même temps : côte à côte
          const k = memeTemps[m.timecode] = (memeTemps[m.timecode] || 0) + 1;
          b.style.left = 'calc(' + (100 * Math.min(1, Math.max(0, (m.timecode || 0) / d.duree))).toFixed(2) + '% + ' + (k - 1) + ' * var(--fil-libelle))';
        }
        b.setAttribute('aria-label', nomVignette(m.objet));
        if (m.objet === racine) b.setAttribute('aria-current', 'step');
        const v = element('span', 'fil-vignette');
        poserVignette(v, m.objet);
        b.append(v, element('span', 'fil-libelle', nomVignette(m.objet)));
        b.addEventListener('click', () => {
          if (m.objet === racine) { fermer(); return; }   // sa vignette en surbrillance : la source s'y referme, retour à l'objet de départ
          P.i = -1;
          choisir(m.objet, m.libelle || 'Moment');
        });
        f.appendChild(b);
      });
      alignerFil();
      avancerFil();
      return;
    }
    const c = P.el.pastilles;
    c.textContent = '';
    const n = P.hist.length;
    const developpe = n > 1 || (n === 1 && P.hist[0].libelle);   // rien ne se développe avant le premier choix
    P.el.progression.style.width = developpe ? position(P.i) + '%' : '0';
    if (!developpe) return;   // constellation vide tant qu'aucun choix n'est fait (9 décembre 2026), même avec une carte de départ
    P.hist.forEach((h, k) => {
      // étoile : vignette ronde de sa carte, sans numéro (9 décembre 2026); le numéro reste seulement si l'image manque
      const b = element('button', 'pastille atteinte' + (k === P.i ? ' courante' : ''));
      b.appendChild(element('span', 'numero', String(k + 1)));
      poserVignette(b, h.id);
      b.type = 'button';
      b.dataset.indice = k;
      b.setAttribute('aria-label', 'Carte ' + (k + 1) + ' : ' + libelle(h.id) + (h.libelle ? ' (élément : ' + h.libelle + ')' : ''));
      if (k === P.i) b.setAttribute('aria-current', 'step');
      b.addEventListener('click', () => aller(k));
      c.appendChild(b);
      const t = intitule(c, k, libelle(h.id), () => aller(k));
      t.classList.add('atteinte');
      if (k === P.i) t.classList.add('courante');
    });
    disposerIntitules(c);
  }

  // Intitulé d'une étoile : le titre de sa carte, collé à l'étoile, du côté où il y a le plus de place
  function intitule(conteneur, i, texte, action) {
    const t = element('button', 'intitule');
    t.type = 'button';
    t.dataset.indice = i;
    t.appendChild(element('span', 'texte', texte));
    t.setAttribute('aria-hidden', 'true');   // la pastille porte déjà l'information
    t.tabIndex = -1;
    t.addEventListener('click', action);
    conteneur.appendChild(t);
    return t;
  }

  const NS = 'http://www.w3.org/2000/svg';
  function borner(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function chevauche(a, b, m) { return a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m; }
  // un segment [(x1, y1), (x2, y2)] traverse-t-il le rectangle? (découpage de Liang-Barsky)
  function traverse(g, o) {
    let t0 = 0, t1 = 1;
    const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
    for (const [p, q] of [[-dx, g.x1 - o.x0], [dx, o.x1 - g.x1], [-dy, g.y1 - o.y0], [dy, o.y1 - g.y1]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  }
  function trait(svg, classe, x1, y1, x2, y2) {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    l.setAttribute('class', classe);
    svg.appendChild(l);
    return l;
  }

  /* Disposition de la constellation. Chaque carte a sa colonne (au moins 8 colonnes : CRANS); son étoile y prend une hauteur
     tirée au hasard, en alternance plutôt haut et plutôt bas; son intitulé se colle à l'étoile, vers le centre; ses
     possibilités se placent au hasard dans le reste de la colonne, sans chevaucher ce qui est déjà placé. La dernière carte
     sème ses choix à venir aussi dans l'espace libre à sa droite. */
  function disposerIntitules(conteneur) {
    const ligne = conteneur.parentElement;
    const W = ligne.clientWidth, H = ligne.clientHeight;
    conteneur.querySelectorAll('.branche').forEach(b => b.remove());
    let svg = conteneur.querySelector('svg.traits-intitules');
    const n = P.hist.length;
    if (!W || !H || !n || !conteneur.querySelector('.pastille')) { if (svg) svg.remove(); return; }   // rien avant le premier choix
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'traits-intitules');
      svg.setAttribute('aria-hidden', 'true');
      conteneur.prepend(svg);
    }
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.textContent = '';
    const corps = parseFloat(getComputedStyle(conteneur).fontSize) || 16;
    const pastilles = Array.from(conteneur.querySelectorAll('.pastille'));
    const intitules = Array.from(conteneur.querySelectorAll('.intitule'));
    const d = pastilles[0] ? pastilles[0].offsetWidth : 2 * corps, r = d / 2;
    const s = W / Math.max(CRANS, n);   // largeur d'une colonne
    const m = Math.max(4, corps * 0.35);   // marge entre deux éléments
    // Obstacle : la pile de cartes, qui descend dans la rangée du bas au mur et chevauche le modèle 3D en 16:9
    // (boîte de la pile, prolongée de 6 % de sa hauteur pour les cartes inclinées qui en dépassent)
    const obstacles = [];
    const pile = P.el.pile, lr = ligne.getBoundingClientRect(), ech = lr.width / W || 1;
    if (pile && pile.querySelector('.carte-pile')) {
      const pr = pile.getBoundingClientRect();
      const o = { x0: (pr.left - lr.left) / ech, x1: (pr.right - lr.left) / ech, y0: -1e6, y1: (pr.bottom - lr.top) / ech + pile.clientHeight * 0.06 };
      if (pr.width && o.y1 > 0 && o.x1 > 0 && o.x0 < W) obstacles.push(o);
    }
    // Obstacle du bas : la rangée de commandes (9 décembre 2026), qui peut s'allonger sous la constellation
    const rangee = document.getElementById('rangee');
    if (rangee && !rangee.hidden && rangee.offsetParent) {
      const rr = rangee.getBoundingClientRect();
      const o = { x0: (rr.left - lr.left) / ech - m, x1: (rr.right - lr.left) / ech + m, y0: (rr.top - lr.top) / ech - m, y1: 1e6, bas: true };
      if (rr.width && o.x1 > 0 && o.x0 < W && o.y0 < H) obstacles.push(o);
    }
    const occupe = obstacles.slice();

    // 1. Étoiles : une par colonne, en alternance plutôt haut et plutôt bas, au hasard, sous la pile s'il y a lieu
    const etoiles = P.hist.map((h, k) => {
      const x = borner(s * (k + 0.5) + (hasard(340 + k) - 0.5) * 0.16 * s, r + m, W - r - m);
      let yMin = r + m, yMax = H - r - m;
      obstacles.forEach(o => {
        if (!(x + r > o.x0 && x - r < o.x1)) return;
        if (o.bas) yMax = Math.min(yMax, o.y0 - r - m); else yMin = Math.max(yMin, o.y1 + r + m);
      });
      const sens = (k % 2 ? -1 : 1) * (hasard(300 + k) < 0.2 ? -1 : 1);
      const milieu = (yMin + yMax) / 2, demi = Math.max(0, (yMax - yMin) / 2);
      const y = yMin >= yMax ? yMax : borner(milieu + sens * (0.3 + 0.6 * hasard(320 + k)) * demi, yMin, yMax);
      return { x, y, milieu };
    });
    etoiles.forEach((e, k) => {
      pastilles[k].style.left = e.x + 'px';
      pastilles[k].style.top = e.y + 'px';
      e.rect = { x0: e.x - r, x1: e.x + r, y0: e.y - r, y1: e.y + r };
      occupe.push(e.rect);
    });

    // 2. Le fil : un trait d'une étoile à la suivante, clair jusqu'à la carte du dessus
    const segments = [];
    for (let k = 1; k < n; k++) {
      const a = etoiles[k - 1], b = etoiles[k];
      trait(svg, 'trait-fil' + (k <= P.i ? ' atteint' : ''), a.x, a.y, b.x, b.y);
      segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
    // place libre : dans la zone, sans chevaucher ce qui est placé; « strict » : aucun trait ne la traverse non plus
    const dedans = (rect) => rect.y0 >= 0 && rect.y1 <= H && rect.x0 >= 0 && rect.x1 <= W && !occupe.some(o => chevauche(o, rect, m / 2));
    const libre = (rect, strict) => dedans(rect) && (!strict || !segments.some(g => traverse(g, rect)));

    // 3. Intitulés : collés à leur étoile, de préférence du côté opposé à ses voisines (le fil ne les traverse pas)
    const largeurIntitule = Math.min(s * 0.84, 22 * corps);
    intitules.forEach((t, k) => {
      const e = etoiles[k];
      t.style.width = largeurIntitule + 'px';
      t.style.bottom = '';
      const h = t.offsetHeight;
      const voisines = [etoiles[k - 1], etoiles[k + 1]].filter(Boolean);
      const versLeHaut = voisines.length ? voisines.reduce((a, v) => a + v.y, 0) / voisines.length < e.y : e.y > e.milieu;
      const cotes = versLeHaut ? ['bas', 'haut'] : ['haut', 'bas'];   // les voisines sont plus haut : l'intitulé va dessous
      let rect = null;
      for (const strict of [true, false]) for (const cote of cotes) for (const dy of [0, 0.6]) for (const dx of [0, -0.22, 0.22, -0.4, 0.4, -0.6, 0.6]) {
        if (rect && rect.ok) break;
        const x = borner(e.x + dx * s, largeurIntitule / 2, W - largeurIntitule / 2);
        const y0 = cote === 'haut' ? e.y - r - m - h - dy * h : e.y + r + m + dy * h;
        const essai = { x0: x - largeurIntitule / 2, x1: x + largeurIntitule / 2, y0, y1: y0 + h, x };
        if (!rect) rect = essai;
        if (libre(essai, strict)) rect = Object.assign(essai, { ok: true });
      }
      t.style.left = rect.x + 'px';
      t.style.top = rect.y0 + 'px';
      occupe.push(rect);
    });

    // 4. Possibilités de chaque étoile : semées au hasard dans sa colonne (et, pour la dernière, dans l'espace à sa droite)
    const dansLeFil = new Set(P.hist.map(h => h.id));   // une image ne revient jamais dans le fil : elle n'est pas proposée
    const point = (b) => { const p = b.querySelector('.point'); return p ? p.offsetHeight : corps; };
    for (let k = 0; k < n; k++) {
      const suite = k === n - 1;   // dernière carte du fil : ses possibilités sont les choix à venir
      /* jamais les choix à venir (9 décembre 2026) : ni ceux de la dernière carte, ni ceux de la carte du dessus; ils se
         découvrent sur l'image. Restent les chemins non choisis des cartes précédentes. */
      if (suite || k === P.i) continue;
      const autres = elements(P.hist[k].id, k).filter(z => z.vers && !dansLeFil.has(z.vers));
      if (!autres.length) continue;
      const e = etoiles[k];
      // zone de recherche : sa colonne d'abord, puis de plus en plus large (l'espace libre des colonnes voisines)
      const zones = [[0.5, suite ? 1.6 : 0.5], [0.9, suite ? 2 : 0.9], [1.4, suite ? 2.4 : 1.4]].map(([g, dr]) => [Math.max(0, e.x - g * s), Math.min(W, e.x + dr * s)]);
      const largeur = Math.min(s * 0.92, 15 * corps);
      autres.forEach((z, j) => {
        const b = element('button', 'branche' + (suite ? ' suite' : ''));
        b.type = 'button';
        b.style.width = largeur + 'px';
        const pt = element('span', 'point');
        b.append(pt, element('span', 'texte', libelle(z.vers)));
        b.setAttribute('aria-label', (suite ? 'Choix possible depuis la carte ' : 'Autre chemin depuis la carte ') + (k + 1) + ' : ' + libelle(z.vers) + ' (élément : ' + z.libelle + ')');
        b.addEventListener('click', () => { P.i = k; choisir(z.vers, z.libelle); });
        conteneur.appendChild(b);
        let choisi = null;
        for (const strict of [true, false]) for (const [z0, [cx0, cx1]] of zones.entries()) for (const uneLigne of [false, true]) {
          if (choisi) break;
          b.classList.toggle('une-ligne', uneLigne);
          const hb = b.offsetHeight, p = point(b);
          for (let t = 0; t < 48 && !choisi; t++) {
            const u = hasard(500 + k * 97 + j * 31 + t * 7.3 + z0 * 13.7 + (uneLigne ? 3.1 : 0)), v = hasard(700 + k * 89 + j * 37 + t * 5.9 + z0 * 11.3 + (uneLigne ? 1.7 : 0));
            const cx = cx0 + largeur / 2 + u * Math.max(0, cx1 - cx0 - largeur);
            const cy = p / 2 + m + v * (H - p - 2 * m);
            const haut = cy < e.y;   // l'intitulé vers l'extérieur : au-dessus d'un point plus haut que son étoile, dessous sinon
            const y0 = haut ? cy + p / 2 - hb : cy - p / 2;
            const rect = { x0: cx - largeur / 2, x1: cx + largeur / 2, y0, y1: y0 + hb };
            if (Math.hypot(cx - e.x, cy - e.y) < r + p) continue;
            if (!libre(rect, strict)) continue;
            // le trait pointillé de l'étoile au point ne traverse ni un intitulé ni une autre possibilité
            const dx = cx - e.x, dy = cy - e.y, l = Math.hypot(dx, dy) || 1;
            const lien = { x1: e.x + dx / l * (r + 2), y1: e.y + dy / l * (r + 2), x2: cx - dx / l * (p / 2 + 2), y2: cy - dy / l * (p / 2 + 2) };
            if (strict && occupe.some(o => o !== e.rect && o.y0 > -1e5 && traverse(lien, o))) continue;
            choisi = { cx, cy, haut, rect, p, lien };
          }
        }
        if (!choisi) {   // aucune place libre : sous l'étoile, quitte à chevaucher
          b.classList.add('une-ligne');
          const hb = b.offsetHeight, p = point(b), cx = e.x, cy = borner(e.y + r + m + p / 2 + j * (hb + m), p / 2, H - p / 2);
          choisi = { cx, cy, haut: false, rect: { x0: cx - largeur / 2, x1: cx + largeur / 2, y0: cy - p / 2, y1: cy - p / 2 + hb }, p };
        }
        b.classList.toggle('haut', choisi.haut);
        b.style.left = choisi.cx + 'px';
        b.style.top = choisi.rect.y0 + 'px';
        occupe.push(choisi.rect);
        if (choisi.lien) segments.push(choisi.lien);   // les possibilités suivantes évitent aussi ce trait
        // trait pointillé de l'étoile au point de la possibilité
        const dx = choisi.cx - e.x, dy = choisi.cy - e.y, l = Math.hypot(dx, dy) || 1;
        trait(svg, 'trait-branche' + (suite ? ' suite' : ''), e.x + dx / l * r, e.y + dy / l * r, choisi.cx - dx / l * choisi.p / 2, choisi.cy - dy / l * choisi.p / 2);
      });
    }
  }

  // ---------- Arbre des décisions ----------
  /* Arbre des décisions (15 décembre 2026, à la demande de l'équipe : la constellation revient, sous une forme qui respecte le
     scénario de l'équipe) : dans la colonne de gauche, sous la question, l'objet de départ en haut; sous chaque image, les
     sources ouvertes depuis elle, reliées par un trait plein : le chemin pris et ses embranchements, rien d'autre (15 décembre
     2026, à la demande de l'équipe : plus de choix non pris, qui se découvrent sur les images; auparavant, un point gris par
     choix, puis une pastille qui en donnait le nombre). Le chemin en cours est en blanc, la source ouverte cerclée de blanc.
     Toucher une source la rouvre, avec le chemin qui y mène (la source ouverte : retour à l'objet de départ); toucher l'objet
     de départ y ramène. L'arbre
     garde toute la séance; une même source peut y paraître sous deux images. Hors mode édition, avec un objet de départ,
     dans la disposition « un objet à la fois ». Reprise après un rechargement : ?arbre et ?chemin (js/etat.js). */
  function cleChemin(ids) { return ids.join('>'); }
  function noterArbre(ids) {
    const d = P.objetDepart;
    if (!P.arbre || !d || P.edition || !ids.length || ids[0] === d.id || ids[0] === d.notice) return;   // la notice de l'objet de départ n'est pas un choix
    for (let n = 1; n <= ids.length; n++) { const c = ids.slice(0, n), k = cleChemin(c); if (!P.arbre.has(k)) P.arbre.set(k, c); }
  }
  function cheminCourant() { return P.i >= 0 ? P.hist.slice(0, P.i + 1).map(h => h.id) : []; }
  // choix offerts par une image (ou, chemin vide, par l'objet de départ : ses zones ou ses moments), dans leur ordre
  function choixDe(ids) {
    if (!ids.length) return [...new Set(((P.objetDepart && P.objetDepart.moments) || []).map(m => m.objet).filter(id => P.objets.has(id)))];
    const vus = new Set(ids);   // comme elements() : rien vers une image déjà dans ce chemin
    return [...new Set((P.cartes[ids[ids.length - 1]] || []).filter(z => z.vers && !vus.has(z.vers) && !(P.objets.get(z.vers) || {}).image_edsr).slice(0, 3).map(z => z.vers))];
  }
  // rouvrir une image de l'arbre, avec le chemin qui y mène; chemin vide : l'objet de départ
  function allerChemin(ids) {
    if (!ids.length) { if (ouverte()) fermer(); return; }
    if (cleChemin(cheminCourant()) === cleChemin(ids)) return;
    const vers = ids[ids.length - 1];
    if (P.rappels.choix) P.rappels.choix(vers);
    P.animer = P.i < 0;
    P.hist = ids.map(id => ({ id, libelle: null }));
    P.i = ids.length - 1;
    noter('carte reprise', { objet: vers, titre: libelle(vers), detail: 'arbre' });
    rendre(false);
  }
  function rendreArbre() {
    const a = P.el.arbre;
    if (!a) return;
    a.textContent = '';
    const d = P.objetDepart;
    a.hidden = !d || !!P.edition || !a.closest('.un-objet');
    if (a.hidden) return;
    const W = a.clientWidth, H = a.clientHeight;
    if (!W || !H) return;
    // 1. l'arbre : chaque image et ses sources ouvertes, dans l'ordre de ses choix
    const enfantsDe = new Map();
    P.arbre.forEach(ids => { const k = cleChemin(ids.slice(0, -1)); if (!enfantsDe.has(k)) enfantsDe.set(k, []); enfantsDe.get(k).push(ids); });
    let profondeur = 0;
    const construire = (ids) => {
      profondeur = Math.max(profondeur, ids.length);
      const ouverts = enfantsDe.get(cleChemin(ids)) || [], choix = choixDe(ids);
      const ouvert = c => ouverts.some(x => x[x.length - 1] === c);
      const enfants = choix.filter(ouvert).map(c => construire(ouverts.find(x => x[x.length - 1] === c)));
      ouverts.forEach(o => { if (!choix.includes(o[o.length - 1])) enfants.push(construire(o)); });
      return { ids, enfants, p: ids.length };
    };
    const racine = construire([]);
    // 2. largeurs (une source : 1) et places, de gauche à droite
    const largeur = n => (n.l = Math.max(1, n.enfants.reduce((s, e) => s + largeur(e), 0)));
    largeur(racine);
    const placer = (n, x0) => {
      if (!n.enfants.length) { n.x = x0 + n.l / 2; return; }
      let x = x0 + (n.l - n.enfants.reduce((s, e) => s + e.l, 0)) / 2;
      n.enfants.forEach(e => { placer(e, x); x += e.l; });
      n.x = (n.enfants[0].x + n.enfants[n.enfants.length - 1].x) / 2;
    };
    placer(racine, 0);
    // 3. tailles : les sources au plus 70 % des vignettes de la ligne des moments (--fil), plus petites si l'arbre grandit
    const fil = parseFloat(getComputedStyle(a).getPropertyValue('--fil')) || 72;
    let t = Math.min(fil * 0.7, (W / racine.l) * 0.9);
    let pas = profondeur ? Math.min(t * 2.6, (H - t * 1.3) / profondeur) : 0;
    if (profondeur && pas < t * 1.4) { t = Math.max(fil * 0.2, (H / (profondeur + 1)) / 1.5); pas = (H - t * 1.3) / profondeur; }
    const u = Math.min(W / racine.l, t * 2.2), ox = (W - u * racine.l) / 2;
    const tr = t * 1.25, trait = Math.max(1.5, t * 0.045);
    const X = n => ox + n.x * u, Y = n => tr / 2 + 2 + n.p * pas;
    // 4. dessin : les traits, puis les sources
    const NSvg = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NSvg, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    a.appendChild(svg);
    const cc = cheminCourant();
    const courant = cc.length && (cc[0] === d.id || cc[0] === d.notice) ? '' : cleChemin(cc);   // notice de l'objet de départ : l'objet de départ
    const surChemin = ids => ids.length && (courant === cleChemin(ids) || courant.startsWith(cleChemin(ids) + '>'));
    const ligne = (n, e) => {
      const l = document.createElementNS(NSvg, 'line');
      l.setAttribute('x1', X(n)); l.setAttribute('y1', Y(n)); l.setAttribute('x2', X(e)); l.setAttribute('y2', Y(e));
      l.setAttribute('class', 'arbre-trait' + (surChemin(e.ids) ? ' chemin' : ''));
      l.setAttribute('stroke-width', surChemin(e.ids) ? trait * 1.6 : trait);
      svg.appendChild(l);
    };
    const parcourir = (n, f) => { f(n); (n.enfants || []).forEach(e => parcourir(e, f)); };
    parcourir(racine, n => (n.enfants || []).forEach(e => ligne(n, e)));
    parcourir(racine, n => {
      const b = element('button', 'arbre-noeud');
      b.type = 'button';
      b.style.left = X(n) + 'px';
      b.style.top = Y(n) + 'px';
      {
        const r = !n.ids.length, id = r ? null : n.ids[n.ids.length - 1], dt = r ? tr : t;
        b.style.width = b.style.height = dt + 'px';
        b.style.borderWidth = Math.max(2, dt * 0.06) + 'px';
        const ici = courant === cleChemin(n.ids);
        if (ici) { b.classList.add('courante'); b.setAttribute('aria-current', 'step'); }
        else if (surChemin(n.ids)) b.classList.add('chemin');
        if (r) {
          b.classList.add('arbre-racine');
          if (d.vignette && P.objets.has(d.vignette)) poserVignette(b, d.vignette);
          else if (d.src) { const img = new Image(); img.alt = ''; img.src = d.src; b.appendChild(img); }
          else if (d.icone) b.innerHTML = d.icone;
          b.setAttribute('aria-label', 'Objet de départ : ' + (d.titre || ''));
          b.addEventListener('click', () => allerChemin([]));
        } else {
          poserVignette(b, id);
          b.setAttribute('aria-label', libelle(id) + (ici ? ' (source ouverte : retour à l\'objet de départ)' : ''));
          b.addEventListener('click', () => { if (ici) fermer(); else allerChemin(n.ids); });
        }
      }
      a.appendChild(b);
    });
  }
  // reprise (js/etat.js) : les chemins de l'arbre et le chemin en cours
  function restaurer(chemins, chemin) {
    (chemins || []).forEach(ids => { noterArbre(ids); ids.forEach(id => P.ouverts && P.ouverts.add(id)); });
    if (chemin && chemin.length) { P.hist = chemin.map(id => ({ id, libelle: null })); P.i = chemin.length - 1; }
    rendre(false);
  }

  /* Mode édition (js/edition.js) : tous les éléments visibles, même ceux qui mènent à une image déjà dans le fil;
     un clic sur l'image ou sur un point est rapporté au panneau d'édition au lieu d'ouvrir la notice ou de suivre le lien. */
  function edition(o) {
    P.edition = !!o;
    if (o) Object.assign(P.rappels, o);
  }
  // nouvelles données du parcours (cartes, image du dessus) sans repartir à zéro : le fil des choix est conservé
  function rafraichir(cartes, selection) {
    if (cartes) P.cartes = cartes;
    P.selection = selection == null ? null : selection;
    rendre(false);
  }

  Mur.pile = {
    init, charger, vider, choisir, aller, temps, decouvrir, ouverte, fermer, vu, libelle, edition, rafraichir, vignette, poserVignette, sansImage, MAIN, restaurer,
    // arbre des décisions (reprise, js/etat.js) : ses chemins les plus longs (les autres s'en déduisent) et le chemin en cours
    get arbre() { const c = [...(P.arbre || new Map()).values()]; return c.filter(x => !c.some(y => y.length > x.length && cleChemin(y).startsWith(cleChemin(x) + '>'))); },
    get chemin() { return cheminCourant(); },
    get fil() { return P.hist.map(h => h.id); },
    get indice() { return P.i; },
    get choix() { return P.hist.filter(h => h.libelle).length; },   // cartes posées par un choix (la carte de départ n'en est pas une)
    liens: id => { const k = P.hist.findIndex((h, j) => j <= P.i && h.id === id); return elements(id, k >= 0 ? k : P.i); },
    get courante() { return P.i >= 0 ? P.hist[P.i].id : null; },
    rangImage: id => rangImage(P.objets && P.objets.get(id)),   // source à plusieurs images (js/edition.js, js/etat.js)
    imageDe: id => { const o = P.objets && P.objets.get(id); return o ? imageDe(o) : null; },
    get decouverts() { return P.decouverts ? [...P.decouverts] : []; },   // zones de l'objet de départ découvertes (reprise, js/etat.js)
    get auDepart() { return !!P.objetDepart && P.i < 0; }
  };
})();
