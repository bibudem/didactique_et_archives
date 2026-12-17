/* etat.js — états A à D de la page et transitions (conception détaillée, section 5.3).
   A · page d'accueil   B · scénario choisi   C · tableau blanc restauré   D · affichage plein écran
   Avant l'accueil, une seule fois, à l'ouverture de la page : la vidéo d'ouverture en plein écran (js/ouverture.js).
   Vidéo : pause à l'ouverture du tableau blanc et de l'affichage plein écran, sans reprise automatique.
   « Accueil » : nouveau départ (pile vidée); l'accueil n'a plus de vidéo, et la vidéo d'ouverture ne repart pas. */
(function () {
  'use strict';
  const Mur = window.Mur = window.Mur || {};
  const $ = id => document.getElementById(id);
  const scene = $('scene');

  const E = { vue: 'A', base: 'A', avantPlein: null, scenarios: null, scenario: null, objets: new Map(),
              viewer: null, viewerPlein: null, courant: null, jeton: 0 };

  // ---------- Paramètres d'adresse (README.md) ----------
  const params = new URLSearchParams(window.MUR_PARAMS != null ? window.MUR_PARAMS : location.search);
  function nombre(nom, defaut, min, max) {
    const v = parseFloat(params.get(nom));
    return isFinite(v) ? Math.max(min, Math.min(max, v)) : defaut;
  }
  /* Écran : le mur (11 520 × 2 160 px, 27 écrans) ou un écran 16:9 (1 920 × 1 080 px), pour présenter
     la maquette sur un ordinateur ou un projecteur : ?ecran=16x9. */
  const E169 = (params.get('ecran') || window.MUR_ECRAN || '') === '16x9';
  const LARGEUR = E169 ? 1920 : 11520, HAUTEUR = E169 ? 1080 : 2160;
  const TEXTE = E169 ? nombre('texte', 16, 10, 40) : nombre('texte', 44, 24, 72);   // taille de base du texte, en px
  const ECHELLE = nombre('echelle', 0, 0.05, 1);    // 0 : automatique (page entière dans la fenêtre)
  const GRILLE = params.get('grille') === '1';      // jonctions des écrans, pour l'aperçu
  const EVITER = params.get('eviter') === '3-4';    // écrans hors service : colonnes 3 et 4, rangées 1 et 2 (mur seulement)
  const COTE = E169 && params.get('edition') === '1';   // mode édition en 16:9 : panneau à droite de la page (js/edition.js)
  /* Trois appareils, trois scénarios (13 novembre 2026) : ?scenario=N ouvre aussitôt le scénario N, sans la vidéo d'ouverture;
     chaque appareil diffuse son écran sur un tiers du mur (3 840 × 2 160 px, soit le format 16:9 : ?ecran=16x9). */
  const SCENARIO = parseInt(params.get('scenario'), 10);
  // Parcours (?parcours=1, js/parcours.js) : chaque geste noté avec l'heure, dans ce navigateur
  const noter = (evenement, d) => { if (Mur.parcours) Mur.parcours.noter(evenement, d); };

  // ---------- Fichiers : lus sur le site, ou intégrés dans la version autonome ----------
  function integre(chemin) { return window.MUR_INTEGRE ? window.MUR_INTEGRE[chemin] : undefined; }
  /* cache « no-cache » : le navigateur revalide chaque fichier de données auprès du site (réponse 304, légère, s'il n'a pas
     changé) au lieu de le reprendre de son cache pendant 10 minutes (GitHub Pages : max-age=600); 10 décembre 2026 */
  async function lireJSON(chemin) {
    const i = integre(chemin);
    if (i !== undefined) return JSON.parse(JSON.stringify(i));
    const r = await fetch(chemin, { cache: 'no-cache' });
    if (!r.ok) throw new Error(chemin + ' : HTTP ' + r.status);
    return r.json();
  }
  async function lireTexte(chemin) {
    if (!chemin) return null;
    const i = integre(chemin);
    if (i !== undefined) return i;
    const r = await fetch(chemin, { cache: 'no-cache' });
    if (!r.ok) throw new Error(chemin + ' : HTTP ' + r.status);
    return r.text();
  }
  /* Vidéo intégrée (version autonome) : l'adresse data: (le fichier en base64) devient une adresse blob:, une seule fois.
     Sur le Mac, l'image de la vidéo d'ouverture (45,6 Mo, intégrée en data:) se figeait alors que la lecture continuait
     (signalé le soir du 12 novembre 2026; même symptôme au début d'un scénario le 10 novembre 2026, js/video.js).
     Cause non confirmée : la longue adresse data: est l'hypothèse retenue; l'adresse blob: évite au navigateur de relire
     le texte base64, et la surveillance de js/video.js relance l'affichage s'il se fige encore. */
  const blobs = {};
  function versBlob(uri) {
    try {
      const virgule = uri.indexOf(',');
      const type = uri.slice(5, uri.indexOf(';')) || 'video/mp4';
      const binaire = atob(uri.slice(virgule + 1));
      const octets = new Uint8Array(binaire.length);
      for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
      return URL.createObjectURL(new Blob([octets], { type }));
    } catch (e) { console.warn('Vidéo intégrée : adresse blob impossible :', e.message); return uri; }
  }
  function adresse(chemin) {
    if (!chemin) return null;
    if (blobs[chemin]) return blobs[chemin];
    const i = integre(chemin);
    if (typeof i === 'string' && /^data:video\//.test(i)) return (blobs[chemin] = versBlob(i));
    return i || chemin;
  }
  // adresse de secours d'une vidéo intégrée : directement l'adresse data:, si le navigateur refuse l'adresse blob:
  function secours(chemin) { const i = chemin ? integre(chemin) : null; return typeof i === 'string' && blobs[chemin] && blobs[chemin] !== i ? i : null; }
  Mur.adresse = adresse;

  // ---------- Échelle : 1 au mur (11 520 × 2 160 px); réduite pour l'aperçu sur un ordinateur ----------
  function ajusterEchelle() {
    const auto = !ECHELLE;
    const cote = COTE ? Math.round(Math.min(480, Math.max(340, window.innerWidth * 0.3))) : 0;   // largeur du panneau d'édition
    document.body.style.setProperty('--edition-largeur', cote + 'px');
    const largeur = window.innerWidth - cote;
    const k = auto ? Math.min(E169 ? 4 : 1, largeur / LARGEUR, window.innerHeight / HAUTEUR) : ECHELLE;   // 16:9 : peut aussi agrandir
    const l = LARGEUR * k, h = HAUTEUR * k;
    scene.style.transform = k === 1 ? '' : 'scale(' + k + ')';
    scene.style.left = auto ? Math.max(0, (largeur - l) / 2) + 'px' : '0';
    scene.style.top = auto ? Math.max(0, (window.innerHeight - h) / 2) + 'px' : '0';
    document.body.classList.toggle('defilement', !auto);
    $('cadre').style.width = auto ? '' : l + 'px';
    $('cadre').style.height = auto ? '' : h + 'px';
    Mur.visionneuse.echelle(scene, k);
  }

  // ---------- États ----------
  function appliquer() {
    scene.dataset.etat = E.vue;
    scene.dataset.base = E.base;
    majConsignes();
    majRangee();
  }

  function choisirScenario(sc) {
    const s = sc && sc.donnees;
    if (!s) return;
    E.scenario = Object.assign({ numero: sc.numero }, s);
    // départ : l'objet de l'entrée, ou l'image de départ du fil, pour le CSV du parcours (14 novembre 2026)
    const depart = (s.entree && s.entree.objet) || (s.parcours && s.parcours.depart) || '';
    const od = depart && E.objets.get(depart);
    noter('scénario choisi', { scenario: sc.numero, titre: s.titre, objet: depart, detail: od ? (od.titre_court || od.titre || '') : '' });
    reduireVideo();
    boiteAGauche(false);   // le titre seul, à droite, jusqu'à ce que l'entrée prenne sa taille
    fermerObjet();
    scene.classList.remove('un-objet', 'au-depart');
    E.base = 'B';
    if (E.vue !== 'C') E.vue = 'B';
    appliquer();
    // zone de droite, dans un scénario : son titre seul (à l'accueil : le thème seul); question du thème et sous-question
    // retirées le 12 novembre 2026
    // bande blanche du titre : le nom court du scénario, le même qu'à l'accueil, pour qu'on reconnaisse où on est (« titre_court »,
    // scenarios.json; 10 décembre 2026, à la demande de l'équipe); sans nom court, le titre du scénario
    const nom = sc.titre_court || s.titre;
    $('theme').textContent = insecables(nom);   // pas de « : » en début de ligne
    // la même boîte, à gauche, inversée, quand la notice prend la zone de droite (css/mur.css)
    $('carre-gauche').querySelector('.titre').textContent = insecables(nom);
    $('carre-gauche').querySelector('.question').textContent = insecables(s.question || '');
    // sous-question du scénario (« sous_question », scenario-N.json), sous la question, plus petite (17 décembre 2026, à la demande de l'équipe)
    if (s.sous_question) $('carre-gauche').querySelector('.question').appendChild(element('span', 'sous-question', insecables(s.sous_question)));
    $('question-scenario').textContent = insecables(s.question || '');   // dans le carré, sous le titre (soir du 12 novembre 2026); \n : saut de ligne (css/mur.css)
    ajusterCarre();
    fermerCarteInteractive();
    if (s.entree && s.entree.type === 'carte-interactive') {   // carte interactive (scénario 3) : seule, sur toute la page
      sansEntree();
      $('bas').dataset.entree = scene.dataset.entree = 'carte-interactive';
      Mur.video.charger({ libelle: s.titre_entree || 'Carte interactive', src: null, absente: '' });
      Mur.pile.charger({ objets: E.objets, titre: s.titre, parcours: null, vide: '', main: false });
      ouvrirCarteInteractive(s.entree.page);
      E.videoScenario = false;
      boiteAGauche(true);
      relancerInactivite();
      document.dispatchEvent(new CustomEvent('mur:scenario'));
      return;
    }
    /* Option A, « un objet à la fois » (10 décembre 2026) : à gauche, le titre et la question; au centre, un seul objet,
       d'abord l'objet de départ (vidéo ou photo 360), puis l'image choisie (js/pile.js); à droite, la notice de l'image
       au centre; au bas, le fil des images vues. Plus de X, de flèches ni de constellation; la vidéo et la photo 360
       suivent les mêmes règles. */
    scene.classList.add('un-objet');
    const ent = s.entree && E.objets.get(s.entree.objet);
    const parcours = s.parcours || null;
    let vide = parcours ? '' : 'Parcours à venir.';
    if (ent) {
      // nom de l'entrée : titre_entree (scenario-N.json), sinon le titre de l'objet
      Mur.video.charger({ libelle: s.titre_entree || ent.titre, src: null, absente: '' });
      Mur.filigrane.bas.poser({ court: s.credit_court, complet: s.credit });   // source en filigrane sur l'entrée
      $('bas').dataset.entree = scene.dataset.entree = s.entree.type;   // modèle 3D, photo 360 : plus de place (css/mur.css)
      /* zones de l'objet (10 décembre 2026, réalignement sur le gabarit) : invisibles au repos, comme les détails des
         cartes; en mode édition, des vignettes rondes toujours visibles (js/entree.js) */
      const edition = scene.classList.contains('edition');
      if (s.entree.type === 'photo360') {   // photo 360 (js/entree.js) : les vues de l'objet
        E.entree = { image: adresse(ent.image), champs: champsLocaux(ent) };
        Mur.entree.charger({ type: 'photo360', vues: (ent.vues_360 || [ent.image]).map(adresse), titre: ent.titre, points: s.points || [], edition });
      } else {
        E.entree = { modele: ent.modele3d ? adresse(ent.modele3d) : null, image: ent.modele3d ? null : adresse(ent.image), champs: champsLocaux(ent) };
        Mur.entree.charger({ type: s.entree.type, src: E.entree.modele || E.entree.image, titre: ent.titre, points: s.points || [], edition });
      }
      $('entree-commandes').hidden = s.entree.type === 'photo360';   // photo 360 : on la fait tourner du doigt; ni zoom ni plein écran
      $('btn-plein-entree').hidden = s.entree.type === 'photo360';   // plein écran : dans le coin de l'image (15 décembre 2026)
      if (parcours && !parcours.depart) vide = '';   // pile vide au départ : chaque zone de l'entrée pose sa carte
    } else {
      sansEntree();
      // entrée à venir : vidéo absente, ou modèle 3D ou photographie pas encore choisis (entree.objet = null)
      const nom = !s.entree ? 'Vidéo' : s.entree.type === 'modele3d' ? 'Modèle 3D' : s.entree.type === 'photo360' ? 'Photo 360' : 'Photographie';
      // libellé : le nom de la vidéo (titre_video)
      // la vidéo du scénario joue en boucle : elle continue de jouer, réduite (soir du 12 novembre 2026)
      const extrait = s.video_extrait || {};   // extrait d'une vidéo Vimeo : { debut, fin } en secondes (13 décembre 2026)
      E.videoSuspendue = false;
      E.sourceVideo = { libelle: s.titre_video || nom, src: adresse(s.video), secours: secours(s.video), repeter: true, sousTitres: s.textes.sousTitres,
                        credit: s.credit, creditCourt: s.credit_court, absente: nom + ' du scénario : à venir', debut: extrait.debut, fin: extrait.fin };
      Mur.video.charger(E.sourceVideo);
      if (E.vue === 'B' && s.video) Mur.video.lecture();   // la vidéo du scénario démarre aussitôt, au centre
    }
    E.videoScenario = false;   // option A : la vidéo de départ est au centre; elle n'a plus à revenir en grand
    // objet de départ, au début du fil : sa vignette (l'objet, sinon l'image du scénario à l'accueil) et le pictogramme de son type
    const typeDepart = ent ? s.entree.type : 'video';
    // vidéo à venir (site public) : ses moments restent sur la ligne des moments, tous visibles (13 décembre 2026)
    const objetDepart = ent || s.video || (s.moments || []).some(m => m && m.objet)
      ? { id: ent ? ent.id : 'video', titre: ent ? (ent.titre_court || ent.titre) : (s.titre_video || 'Vidéo'),
          court: ent ? (ent.titre_court || ent.titre) : 'Vidéo',
          vignette: ent ? ent.id : sc.image, src: !ent && sc.image && !/^\d+(\.\d+)*\/\d+$/.test(sc.image) ? adresse(sc.image) : null,
          zones: !!ent && (s.points || []).some(p => p.objet), icone: iconeEntree(typeDepart), type: typeDepart,
          // durée de l'extrait (secondes) : les moments se placent à leur temps, sous la vidéo (17 décembre 2026)
          duree: !ent && s.video_extrait && s.video_extrait.fin > s.video_extrait.debut ? s.video_extrait.fin - s.video_extrait.debut : null,
          notice: ent ? ent.id : (s.notice_depart || null),   // sa notice (pictogramme (i)) : pas un choix de l'arbre des décisions (js/pile.js)
          // ligne des moments (bande du bas) : les moments de la vidéo (« moments », scenario-N.json : objet et timecode en
          // secondes), sinon les zones de l'objet de départ (« points » qui mènent à une source)
          moments: ent ? (s.points || []).filter(p => p.objet).map(p => ({ objet: p.objet, libelle: p.libelle || null, timecode: null }))
                       : (s.moments || []).filter(m => m && m.objet).map(m => ({ objet: m.objet, libelle: m.libelle || null, timecode: m.timecode != null ? Number(m.timecode) : null })) }
      : null;
    Mur.pile.charger({ objets: E.objets, titre: s.titre, parcours, vide, main: true, objetDepart });
    /* Notice de l'objet de départ (14 décembre 2026, à la demande de l'équipe) : le pictogramme (i), dans la bande du bas, ouvre
       sa carte (l'image ou la vidéo, avec sa notice), comme une source; le X la referme et ramène l'objet de départ. Objet : celui de
       l'entrée; vidéo : l'objet « notice_depart » de scenario-N.json, s'il y en a un */
    E.noticeDepart = ent ? ent.id : (s.notice_depart && E.objets.has(s.notice_depart) ? s.notice_depart : null);
    $('btn-notice-depart').hidden = !E.noticeDepart;
    /* Moments à timecode : ils apparaissent au fil de la vidéo, si son lecteur donne le temps (YouTube, fichier, Vimeo depuis le
       13 décembre 2026); sinon (lecteur de l'ONF), au fil
       d'une minuterie qui part à l'arrivée et ne compte que pendant que l'objet de départ est affiché : elle s'arrête quand
       une source s'ouvre et reprend quand on la réduit (10 décembre 2026, à la demande de l'équipe) */
    clearInterval(E.minuterieMoments);
    const lecteur = Mur.video.element;
    const aTemps = !!objetDepart && (!!ent || !!s.video) && objetDepart.moments.some(m => m.timecode != null);
    if (!ent && aTemps && lecteur && (!lecteur.integre || lecteur.temps) && lecteur.addEventListener) {
      const ceScenario = E.scenario;
      Mur.pile.temps(lecteur.currentTime || 0);
      lecteur.addEventListener('timeupdate', () => { if (E.scenario === ceScenario) Mur.pile.temps(lecteur.currentTime); });
    } else if (aTemps) {
      const ceScenario = E.scenario, fin = Math.max(...objetDepart.moments.map(m => m.timecode || 0));
      let t = 0, avant = performance.now();
      Mur.pile.temps(0);
      E.minuterieMoments = setInterval(() => {
        const maintenant = performance.now(), dt = (maintenant - avant) / 1000;
        avant = maintenant;
        if (E.scenario !== ceScenario) { clearInterval(E.minuterieMoments); return; }
        if (!scene.classList.contains('au-depart') || E.vue !== 'B') return;
        t += dt;
        Mur.pile.temps(t);
        if (t > fin) clearInterval(E.minuterieMoments);
      }, 250);
    }
    boiteAGauche(true);   // option A : le titre et la question, toujours à gauche
    relancerInactivite();
    majRangee();
    document.dispatchEvent(new CustomEvent('mur:scenario'));   // mode édition (js/edition.js)
    memoriser(true);   // reprise après un rechargement
  }

  // un seul jeu de points à la fois : ceux de l'image au premier plan (l'objet en grand, sinon la carte du dessus; css/mur.css)
  function agrandirEntree() { scene.classList.add('entree-grande'); boiteAGauche(false); majRangee(); }
  function reduireEntree() {
    if (!scene.classList.contains('entree-grande')) return;
    scene.classList.remove('entree-grande');
    if (E.base === 'B') boiteAGauche(true);
    majRangee();
    noter('objet réduit');
  }

  function sansEntree() {
    Mur.entree.vider();
    scene.classList.remove('entree-grande');
    E.entree = null;
    $('bas').dataset.entree = scene.dataset.entree = 'video';
    $('entree-commandes').hidden = true;
    $('btn-plein-entree').hidden = true;
  }

  /* Carte interactive (8 décembre 2026) : la page de la carte (exportation qgis2web, même site) s'ouvre dans un cadre qui
     couvre toute la page; ses fichiers ne sont pas modifiés : la page y ajoute ses styles et sa légende (9 décembre 2026).
     Le menu du coin reste par-dessus (css/mur.css).
     Chaque ouverture recharge la carte : chaque équipe part de la vue de départ. */
  function ouvrirCarteInteractive(page) {
    const sec = $('carte-interactive');
    scene.classList.remove('titre-masque');   // la boîte du titre et de la question revient à chaque ouverture
    const cadre = sec.querySelector('iframe');
    // commandes de la carte regroupées en bas à gauche, à droite du menu du coin, et légende par thème (js/carte-interactive.js)
    cadre.addEventListener('load', () => {
      if (Mur.carteInteractive) Mur.carteInteractive.habiller(cadre, $('coin'));
      try { cadre.contentWindow.document.addEventListener('pointerdown', () => { cacherInviteCarte(); if (E.base === 'B') relancerInactivite(); }, true); } catch (e) { /* autre site */ }
      montrerInviteCarte(sec);
    }, { once: true });
    cadre.src = page;
    sec.hidden = false;
  }
  /* Invite de la carte (10 décembre 2026) : pendant ses 5 premières secondes, une main glisse, puis deux doigts s'écartent,
     avec « Glisser pour déplacer · Écarter deux doigts pour zoomer ». Elle ne bloque pas la carte et disparaît au premier
     toucher; sans animation si le système la réduit (css/mur.css) */
  const INVITE_CARTE = 5000;
  function montrerInviteCarte(sec) {
    let inv = sec.querySelector('.carte-invite');
    if (!inv) {
      inv = element('div', 'carte-invite');
      inv.setAttribute('aria-hidden', 'true');
      const geste = element('span', 'geste');
      const main = element('span', 'main');
      main.innerHTML = Mur.pile && Mur.pile.MAIN ? Mur.pile.MAIN : '';
      geste.append(main, element('span', 'doigt g'), element('span', 'doigt d'));
      inv.append(geste, element('span', 'invite-texte', 'Glisser pour déplacer · Écarter deux doigts pour zoomer'));
      sec.appendChild(inv);
    }
    inv.classList.remove('visible');
    void inv.offsetWidth;   // relance les animations
    inv.classList.add('visible');
    clearTimeout(E.inviteCarte);
    E.inviteCarte = setTimeout(cacherInviteCarte, INVITE_CARTE);
  }
  function cacherInviteCarte() {
    clearTimeout(E.inviteCarte);
    const inv = document.querySelector('#carte-interactive .carte-invite');
    if (inv) inv.classList.remove('visible');
  }
  function fermerCarteInteractive() {
    cacherInviteCarte();
    const sec = $('carte-interactive');
    if (sec.hidden) return;
    sec.hidden = true;
    scene.classList.remove('titre-masque');
    sec.querySelector('iframe').removeAttribute('src');
  }

  /* Scénario entré par une vidéo : à l'ouverture, la vidéo s'affiche deux fois plus grande (au mur, 2 × 2 écrans; en 16:9,
     1 280 × 720 px), par-dessus le parcours et la ligne du temps, et y reste jusqu'au premier choix d'une zone (9 décembre
     2026, comme l'objet de départ; auparavant, 20 secondes, ou un toucher ailleurs dans la page). La pile n'apparaît
     qu'ensuite (css/mur.css). */
  /* Objet de départ, vidéo ou photo 360 (9 décembre 2026) : en grand, par-dessus le reste, au départ du scénario; aucune
     marque au repos sur l'objet, seulement la main (ses zones apparaissent au toucher, 10 décembre 2026; js/entree.js); le
     X de la rangée le ferme : il reprend sa place, en bas à gauche, et la pile, avec sa carte de départ, prend la place.
     Touché alors qu'il est réduit, il revient en grand. Le lecteur de l'ONF est une page d'un autre site : son toucher se
     repère à la perte du focus de la page. */
  function toucherVideo() {
    if (!E.videoScenario || E.base !== 'B' || scene.classList.contains('edition')) return;
    if (!scene.classList.contains('video-grande')) { agrandirVideo(); noter('vidéo agrandie'); }
  }
  function fermerObjetDepart() {
    reduireEntree();
    reduireVideo();
    majRangee();
  }

  /* Option A (10 décembre 2026) : l'objet de départ revient au centre (fil, ou début du scénario), ou le quitte pour une
     image. Au départ, aucune notice (la notice suit la première image choisie, 9 décembre 2026) : à droite, les consignes
     de la fiche, s'il y en a.
     Vidéo de départ (16 décembre 2026, à la demande de l'équipe : elle est longue) : elle continue de jouer pendant qu'on
     regarde les sources; elle se met en pause devant une source vidéo (deux sons en même temps), et reprend devant une
     autre source ou au retour à l'objet de départ. Le lecteur de l'ONF ne se pilote pas de l'extérieur : devant une
     source vidéo, il est rechargé (sans lecture automatique). Auparavant, quitter la vidéo l'arrêtait. */
  function auDepart(oui) {
    const avant = scene.classList.contains('au-depart');
    scene.classList.toggle('au-depart', oui);
    if (oui) memoriser(true);
    if (oui) {
      fermerObjet();
      if (!avant) reprendreVideo();
      // retour d'une source (15 décembre 2026, à la demande de l'équipe) : l'objet de départ revient à sa vue d'origine, sans le
      // zoom sur le point touché
      if (!avant && Mur.entree && Mur.entree.active) Mur.entree.reinitialiser(true);
      // et ses zones repartent après 5 secondes, comme à son arrivée (15 décembre 2026, à la demande de l'équipe)
      if (!avant && Mur.entree && Mur.entree.active) Mur.entree.differer();
    } else {
      const o = Mur.pile.courante ? E.objets.get(Mur.pile.courante) : null;
      if (o && o.type === 'video') arreterVideo();
      else reprendreVideo();
    }
  }
  function arreterVideo() {
    const v = Mur.video.element;
    if (!v || !E.sourceVideo || E.videoSuspendue) return;
    if (v.integre && !v.pilotable) { Mur.video.charger(E.sourceVideo); return; }   // ONF : rechargé
    if (v.paused) return;   // déjà en pause (par la personne) : elle le reste au retour
    E.videoSuspendue = true;
    Mur.video.pause();
  }
  function reprendreVideo() {
    const v = Mur.video.element;
    if (!E.videoSuspendue) return;
    E.videoSuspendue = false;
    if (v && E.sourceVideo && E.vue === 'B') Mur.video.lecture();
  }

  /* Pictogramme du type d'entrée (le même sur la porte de l'accueil et au début du fil) : lecture pour une vidéo; cube en
     perspective pour un modèle 3D; cadre avec montagnes et soleil pour une image; flèche qui tourne pour une photo 360;
     carte pliée pour la carte interactive (dessinés pour le projet) */
  function iconeEntree(type) {
    // tous au trait (10 décembre 2026), comme les autres pictogrammes du site; photo 360 : un axe et une orbite fléchée
    const svg = d => '<svg viewBox="0 0 24 24" focusable="false">' + d + '</svg>';
    if (type === 'carte-interactive') return svg('<path d="M3 6.5 9 4l6 2.5 6-2.5v13.5L15 20l-6-2.5L3 20Z"/><path d="M9 4v13.5M15 6.5V20"/>');
    if (type === 'photo360') return svg('<path d="M12 4.5v9"/><path d="M3.5 13c0-2.3 3.8-4.2 8.5-4.2s8.5 1.9 8.5 4.2-3.8 4.2-8.5 4.2c-1.6 0-3.1-.2-4.4-.6"/><path d="M9.3 14.6 7 16.6l2.6 1.5"/>');
    if (type === 'modele3d') return svg('<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>');
    if (type === 'image') return svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9.5" r="1.5"/>');
    return svg('<path d="M8 5.5v13l10.5-6.5Z"/>');
  }

  /* Retour à l'accueil après inactivité (10 décembre 2026, interface commune) : dans un scénario, après INACTIVITE secondes
     sans toucher, un avertissement de AVERTIR secondes, qu'un toucher annule, puis l'accueil. Durées à valider sur place
     (?inactivite=180, en secondes). Pas pendant la vidéo de départ (on la regarde sans toucher), le tableau blanc, le plein
     écran, l'ouverture ni le mode édition. Un toucher dans un lecteur ou dans la carte (cadres) compte aussi. */
  const INACTIVITE = nombre('inactivite', 180, 15, 3600), AVERTIR = 10;
  const I = { minuterie: null, compte: null, reste: 0 };
  function inactiviteSuspendue() {
    return E.base !== 'B' || E.vue !== 'B' || scene.classList.contains('edition') || scene.classList.contains('video-plein')
      || (Mur.ouverture && Mur.ouverture.active) || (scene.classList.contains('au-depart') && !E.entree && !!E.sourceVideo && !!E.sourceVideo.src);
  }
  function relancerInactivite() {
    clearTimeout(I.minuterie);
    if (I.compte) annulerAvertissement();
    I.minuterie = setTimeout(avertir, INACTIVITE * 1000);
  }
  function avertir() {
    if (inactiviteSuspendue()) { relancerInactivite(); return; }
    const a = $('avertissement');
    I.reste = AVERTIR;
    $('avertissement-texte').textContent = 'Retour à l\'accueil dans ' + I.reste + ' secondes';
    a.hidden = false;
    noter('avertissement d\'inactivité');
    I.compte = setInterval(() => {
      I.reste--;
      if (I.reste > 0) { $('avertissement-texte').textContent = 'Retour à l\'accueil dans ' + I.reste + (I.reste > 1 ? ' secondes' : ' seconde'); return; }
      annulerAvertissement();
      noter('retour à l\'accueil après inactivité');
      allerAccueil();
    }, 1000);
  }
  function annulerAvertissement() {
    clearInterval(I.compte);
    I.compte = null;
    $('avertissement').hidden = true;
  }

  function agrandirVideo() {
    clearTimeout(E.minuterieVideo);
    if (scene.classList.contains('edition')) return;   // mode édition (js/edition.js) : la pile reste visible
    scene.classList.add('video-grande');
    majRangee();
  }
  function reduireVideo() {
    clearTimeout(E.minuterieVideo);
    E.minuterieVideo = null;
    const grande = scene.classList.contains('video-grande');
    scene.classList.remove('video-grande');
    if (grande && E.base === 'B') boiteAGauche(true);   // la vidéo, réduite, continue de jouer; le titre et la question passent à gauche
    if (grande) { majRangee(); noter('vidéo réduite'); }
  }

  /* Titre et question du scénario (soir du 12 novembre 2026) : d'abord le titre seul, à droite, dans le carré; dès que l'entrée
     a pris sa taille (vidéo réduite après ses 20 secondes en grand, ou aussitôt sans vidéo agrandie), la boîte passe à
     gauche, avec la question, et y reste (css/mur.css, data-gauche). */
  function boiteAGauche(oui) {
    scene.dataset.gauche = oui ? 'oui' : 'non';
    if (oui) ajuster($('carre-gauche'));
  }

  /* Vidéo en plein écran, en tout temps (icône en bas à droite de la vidéo) : la vidéo couvre tout le mur, ou tout
     l'écran 16:9, et continue de jouer; la même icône, ou Échap, la ramène à sa place. */
  function videoPleinEcran(oui) {
    if (oui) reduireVideo();
    if (scene.classList.contains('video-plein') !== !!oui) noter(oui ? 'vidéo en plein écran' : 'vidéo : plein écran quitté');
    scene.classList.toggle('video-plein', !!oui);
    majRangee();
    const b = $('btn-plein-video');
    const nom = oui ? 'Quitter le plein écran' : 'Vidéo en plein écran';
    b.setAttribute('aria-label', nom);
    b.title = nom;
    b.setAttribute('aria-pressed', oui ? 'true' : 'false');
  }

  /* Textes de l'équipe (gabarit des sources : « Texte pédagogique », « Contextualisation de la source », « Crédit complet ») :
     affichés dans la notice (13 décembre 2026), sauf ceux rédigés pour tester la maquette (texte_indicatif: true, retirés
     le 10 décembre 2026) */
  function champsLocaux(o) {
    const equipe = !o.texte_indicatif;
    return { titre: o.titre, createur: liste(o.createur), collectivite: liste(o.collectivite), date: liste(o.date), epoque: liste(o.epoque), description: liste(o.description), dimensions: liste(o.dimensions),
             source: liste(o.source || (equipe ? o.credit : null)), droits: liste(o.droits), lien: liste(o.lien), licence: liste(o.licence),
             note_pedagogique: liste(o.note_pedagogique || (equipe ? o.texte_pedagogique : null)), note_contextualisation: liste(equipe ? o.contextualisation : null) };
  }
  // Objet de l'EDSR : la notice vient du manifeste; les notes de l'équipe s'y ajoutent quand le manifeste n'en a pas (13 décembre 2026);
  // depuis le 14 décembre 2026, aussi l'époque représentée et le crédit complet de la fiche de l'équipe (remplirDescription)
  function notesEquipe(o, ch) {
    const loc = champsLocaux(o);
    if (!valeur(ch.note_pedagogique)) ch.note_pedagogique = loc.note_pedagogique;
    if (!valeur(ch.note_contextualisation)) ch.note_contextualisation = loc.note_contextualisation;
    ch.epoque = loc.epoque;
    ch.source_equipe = liste(o.texte_indicatif ? null : o.credit);
    return ch;
  }

  function allerAccueil() {
    if (E.base === 'B') noter('accueil');
    memoriser(false);
    reduireVideo();
    videoPleinEcran(false);
    fermerObjet();
    fermerCarteInteractive();
    sansEntree();
    Mur.pile.vider();
    scene.classList.remove('un-objet', 'au-depart');
    E.sourceVideo = null;
    E.videoSuspendue = false;
    clearTimeout(I.minuterie);
    clearInterval(E.minuterieMoments);
    annulerAvertissement();
    E.scenario = null;
    $('theme').textContent = '«\u00a0' + E.scenarios.theme + '\u00a0»';
    E.base = 'A';
    if (E.vue !== 'C') E.vue = 'A';
    boiteAGauche(false);
    viderVideo();
    appliquer();
    document.dispatchEvent(new CustomEvent('mur:scenario'));
  }

  function revenirAuScenario() {
    fermerObjet();
    appliquer();
  }

  // Image d'une carte touchée : sa notice s'ouvre dans la zone de droite
  function ouvrirObjet(id) {
    if (E.base !== 'B') return;
    afficherObjet(id);
  }

  // Le tableau blanc s'ouvre dans une fenêtre à part, posée sur sa zone (js/tableau-blanc.js)
  function afficherTableau() { noter('tableau blanc ouvert'); reduireVideo(); videoPleinEcran(false); Mur.video.pause(); E.vue = 'C'; appliquer(); Mur.tableauBlanc.ouvrir(); }
  function reduireTableau() { if (E.vue === 'C') noter('tableau blanc réduit'); Mur.tableauBlanc.fermer(); E.vue = E.base; appliquer(); }   // la vidéo réapparaît, en pause

  // Affichage plein écran de l'objet choisi (zone des notices) ou de l'entrée du scénario (zone du bas)
  // source : 'entree', 'objet', ou { image | service | modele, champs } (carte du parcours)
  function ouvrirPlein(source) {
    const c = source === 'entree' ? E.entree : source === 'objet' ? E.courant : source;
    if (!c || !(c.service || c.modele || c.image)) return;
    noter('plein écran', { objet: source === 'objet' ? E.courant.id : source === 'entree' ? ((E.scenario && E.scenario.entree && E.scenario.entree.objet) || '') : (c.id || ''),
                           titre: c.champs && c.champs.titre });
    reduireVideo();
    videoPleinEcran(false);
    Mur.video.pause();
    Mur.tableauBlanc.fermer();   // la fenêtre du tableau blanc couvrirait l'affichage plein écran
    E.avantPlein = E.vue;
    E.vue = 'D';
    appliquer();
    remplirEncadre(c.champs);
    if (c.modele) E.modelePlein = creerModele($('visionneuse-plein'), c.modele, c.champs.titre);
    else if (c.image) E.viewerPlein = Mur.visionneuse.ouvrirImage($('visionneuse-plein'), c.image, { visibilityRatio: 0.8 });
    else E.viewerPlein = Mur.visionneuse.ouvrir($('visionneuse-plein'), c.service, { visibilityRatio: 0.8 });
  }

  function fermerPlein() {
    if (E.vue === 'D') noter('plein écran fermé');
    if (E.viewerPlein) { E.viewerPlein.destroy(); E.viewerPlein = null; }
    if (E.modelePlein) { E.modelePlein.remove(); E.modelePlein = null; }
    E.vue = E.avantPlein || E.base;
    E.avantPlein = null;
    appliquer();
    if (E.vue === 'C') Mur.tableauBlanc.ouvrir();   // retour à l'état C : la fenêtre revient
  }

  // Carte du parcours : son image en plein écran (fichier du répertoire GitHub, modèle 3D ou image IIIF de la première toile)
  async function agrandirCarte(id) {
    const o = E.objets.get(id);
    if (!o || E.base !== 'B') return;
    const img = Array.isArray(o.images) ? Mur.pile.imageDe(id) : o.image;   // source à plusieurs images : l'image affichée
    if (Array.isArray(o.images) && !img) return;
    if (img) return ouvrirPlein({ id, image: adresse(img), champs: o.notice === false ? { titre: o.titre, sansNotice: true } : champsLocaux(o) });
    if (o.modele3d) return ouvrirPlein({ id, modele: adresse(o.modele3d), champs: champsLocaux(o) });
    if (!o.manifeste) return;
    try {
      const m = await Mur.iiif.lire(o.manifeste);
      const ch = notesEquipe(o, Mur.iiif.champs(m));
      if (!ch.titre || ch.titre.includes('\uFFFD')) ch.titre = o.titre;   // « � » : accents perdus dans l'EDSR
      const svc = Mur.iiif.service(m);
      if (svc) ouvrirPlein({ id, service: svc, champs: ch });
    } catch (err) { console.error('Manifeste illisible (' + o.manifeste + ') :', err); }
  }

  /* Zoom avant et arrière (barre du plein écran) : image (OpenSeadragon) ou modèle 3D (méthode zoom de model-viewer 4.4.0,
     dans lib/model-viewer-umd.min.js : chaque pas équivaut à un cran de molette) */
  const PAS_MODELE = 12;
  function zoomer(facteur) {
    if (E.modelePlein) { if (E.modelePlein.zoom) E.modelePlein.zoom(facteur > 1 ? PAS_MODELE : -PAS_MODELE); return; }
    const viewer = E.viewerPlein;
    if (!viewer) return;
    viewer.viewport.zoomBy(facteur);
    viewer.viewport.applyConstraints();
  }

  function reinitialiserVue() {
    if (E.viewerPlein) E.viewerPlein.viewport.goHome();
    if (E.modelePlein) reinitialiserModele(E.modelePlein);
  }

  /* Modèle 3D (glTF binaire, .glb) dans une visionneuse 3D : model-viewer 4.4.0 (lib/model-viewer-umd.min.js).
     Faire défiler un doigt : tourner autour du modèle; agrandir/réduire : deux doigts. */
  const ORBITE = '-45deg 80deg 105%';   // vue de face, comme la vignette du scénario 2
  function creerModele(conteneur, src, titre) {
    if (!window.customElements || !customElements.get('model-viewer')) { messageImage('Visionneuse 3D non chargée (lib/model-viewer-umd.min.js).'); return null; }
    const mv = document.createElement('model-viewer');
    mv.setAttribute('src', src);
    mv.setAttribute('alt', 'Modèle 3D : ' + (titre || ''));
    mv.setAttribute('camera-controls', '');
    mv.setAttribute('touch-action', 'none');
    mv.setAttribute('interaction-prompt', 'none');
    mv.setAttribute('camera-orbit', ORBITE);
    mv.setAttribute('shadow-intensity', '1');
    conteneur.appendChild(mv);
    return mv;
  }
  function reinitialiserModele(mv) {
    mv.cameraOrbit = ORBITE;
    mv.cameraTarget = 'auto auto auto';
    mv.fieldOfView = 'auto';
    if (mv.jumpCameraToGoal) mv.jumpCameraToGoal();
  }

  // ---------- Zone « Visualisation et description de l'objet » ----------
  /* Image de la notice : aperçu fixe, sans commandes (l'image s'explore en plein écran, depuis sa carte). Depuis le
     9 décembre 2026, la notice n'a plus d'image (déjà sur la pile ou dans l'entrée; css/mur.css) : sans aperçu affiché,
     aucune visionneuse n'est créée. */
  const APERCU = { mouseNavEnabled: false };
  const apercu = () => !!$('objet-image').offsetParent;
  function detruireViewer() {
    if (E.viewer) { E.viewer.destroy(); E.viewer = null; }
    if (E.modele) { E.modele.remove(); E.modele = null; }
  }

  function fermerObjet() {
    E.jeton++;
    detruireViewer();
    E.courant = null;
    scene.dataset.objet = 'non';
    majRangee();
  }

  function messageImage(texte) {
    const m = $('message-image');
    m.hidden = !texte;
    m.textContent = texte || '';
  }

  async function afficherObjet(id) {
    const o = E.objets.get(id);
    if (!o) return;
    const jeton = ++E.jeton;
    if (!E.courant || E.courant.id !== id) noter('notice ouverte', { objet: id, titre: o.titre });   // pas deux fois la même notice de suite
    scene.dataset.objet = 'oui';
    ajuster($('carre-gauche'));   // titre et question du scénario, à gauche, dans la boîte inversée
    E.courant = { id, service: null, champs: { titre: o.titre } };
    remplirDescription(id, E.courant.champs, 'lecture');
    document.querySelectorAll('#visualisation .defile').forEach(d => { d.scrollTop = 0; });   // nouvelle notice : en haut
    majRangee();
    detruireViewer();
    // source en filigrane sur l'image ou le modèle 3D, si objets.json donne un crédit (objet conservé dans le répertoire GitHub du site)
    Mur.filigrane.objet.poser(o.credit || o.credit_court ? { court: o.credit_court, complet: o.credit } : null);
    if (Mur.pile.sansImage && Mur.pile.sansImage(o)) {   // texte, vidéo, modèle 3D en ligne (13 décembre 2026) : la notice seule
      const ch = champsLocaux(o);
      E.courant = { id, service: null, champs: ch };
      remplirDescription(id, ch);
      niveaux(o, ch);
      messageImage(null);
      return;
    }
    /* image conservée dans le répertoire GitHub du site : métadonnées dans donnees/objets.json. Aussi : source à plusieurs
       images (l'image affichée), et objet du site dont la photo est à venir (16 décembre 2026 : sa notice, sans image) */
    const img = Array.isArray(o.images) ? Mur.pile.imageDe(id) : o.image;
    if (o.depot === 'site' && (img || Array.isArray(o.images) || !o.manifeste) && !o.modele3d) {
      const ch = champsLocaux(o);
      const src = img ? adresse(img) : null;
      E.courant = { id, service: null, image: src, champs: o.notice === false ? { titre: ch.titre, sansNotice: true } : ch };
      remplirDescription(id, ch, o.notice === false ? 'sans-notice' : undefined);   // "notice": false (objets.json) : titre seul
      if (o.notice !== false) niveaux(o, ch);
      if (!apercu()) return;
      if (!src) { messageImage('Image à venir'); return; }
      messageImage('Chargement de l\'image…');
      E.viewer = Mur.visionneuse.ouvrirImage($('visionneuse'), src, APERCU);
      E.viewer.addOnceHandler('open', () => { if (jeton === E.jeton) messageImage(null); });
      E.viewer.addOnceHandler('open-failed', () => { if (jeton === E.jeton) messageImage('Image non ouverte : ' + img); });
      return;
    }
    if (o.modele3d) {   // objet conservé dans le répertoire GitHub du site : métadonnées dans donnees/objets.json
      const ch = champsLocaux(o);
      const src = adresse(o.modele3d);
      E.courant = { id, service: null, modele: src, champs: ch };
      remplirDescription(id, ch);
      niveaux(o, ch);
      if (!apercu()) return;
      messageImage('Chargement du modèle 3D…');
      E.modele = creerModele($('visionneuse'), src, o.titre);
      if (E.modele) {
        E.modele.addEventListener('load', () => { if (jeton === E.jeton) messageImage(null); }, { once: true });
        E.modele.addEventListener('error', () => { if (jeton === E.jeton) messageImage('Modèle 3D non ouvert : ' + o.modele3d); }, { once: true });
      }
      return;
    }
    messageImage('Lecture du manifeste…');
    try {
      const m = await Mur.iiif.lire(o.manifeste);
      if (jeton !== E.jeton) return;
      const ch = notesEquipe(o, Mur.iiif.champs(m));
      if (!ch.titre || ch.titre.includes('\uFFFD')) ch.titre = o.titre;   // « � » : accents perdus dans l'EDSR
      const svc = Mur.iiif.service(m);
      E.courant = { id, service: svc, champs: ch };
      remplirDescription(id, ch);
      niveaux(o, ch);
      if (!apercu()) return;
      if (!svc) { messageImage('Aucune image dans le manifeste.'); return; }
      E.viewer = Mur.visionneuse.ouvrir($('visionneuse'), svc, APERCU);
      E.viewer.addOnceHandler('open', () => { if (jeton === E.jeton) messageImage(null); });
      E.viewer.addOnceHandler('open-failed', ev => { if (jeton === E.jeton) messageImage('Image non ouverte : ' + (ev.message || 'erreur du service d\'image')); });
    } catch (e) {
      if (jeton !== E.jeton) return;
      remplirDescription(id, { titre: o.titre }, 'erreur', e.message);
      messageImage('Lecture du manifeste impossible.');
      console.error('Manifeste illisible (' + o.manifeste + ') :', e);
    }
  }

  function element(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte != null) el.textContent = texte;
    return el;
  }

  function valeur(liste) { return liste && liste.length ? liste.join(' · ') : null; }
  // Référence bibliographique : texte échappé; *titre* en italique (style APA)
  /* Référence (style APA) : *titre* en italique; [texte](https://…) devient un hyperlien, pour ne pas afficher l'adresse complète */
  function reference(t) {
    return String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  Mur.reference = reference;
  function liste(v) { return v == null || v === '' ? [] : (Array.isArray(v) ? v : [v]); }

  /* champs du manifeste jamais affichés dans les notices (10 décembre 2026, à la demande de l'équipe) : le champ interne
     de l'EDSR, le lien permanent et les noms de fichiers de numérisation (« No image », « Source »), sans utilité pour les
     lecteurs (la vérification des notices, ?notices=1, conserve le lien permanent) */
  const CHAMPS_INTERNES = ['coll_uuid', 'comm_uuid', 'Permalien', 'dc.identifier.uri', 'No image', 'Source'];   // comm_uuid : 13 décembre 2026
  /* Notice en couches (10 décembre 2026, à la demande de l'équipe; V&A, « Gallery Text at the V&A : A Ten Point Guide » :
     l'essentiel d'abord, puis les détails) :
     1. en-tête, comme un cartel de musée : le titre court, le titre complet, puis l'auteur, la date et les droits sur une ligne;
     2. les notes pédagogique et de contextualisation, si elles sont remplies;
     3. la notice complète de l'EDSR, dans l'ordre du manifeste, en trois groupes : Identification, Contenu, Droits et
        provenance (une étiquette inconnue va dans Contenu); l'étiquette au-dessus de sa valeur;
     4. les mots-clés (niveaux()).
     Masqués au mur : les champs « à venir » tant qu'ils sont vides, et « Note(s) » quand la description le contient déjà.
     La vérification des notices (?notices=1, cible) les affiche tous, « à venir » compris. */
  const GROUPES = [
    ['Identification', ['Titre', 'Autre titre', 'Auteur(s)', 'Auteur', 'Créateur', 'Collectivité', 'Éditeur', 'Date de création', 'Date', 'Langue', 'Description matérielle', 'Dimensions']],
    ['Contenu', ['Description', 'Note(s)', 'Sujet(s)', 'Thème', 'Regroupement']],
    ['Droits et provenance', ['Droits', 'Licence', 'Collection', 'Notice', 'Source']],
  ];
  const NOTES = ['Note pédagogique', 'Note de contextualisation'];
  // pictogramme (i) de la notice d'une carte : dans le coin de l'image de la carte du dessus (remplirDescription)
  function poserBascule() {
    const b = E.bascule;
    if (!b) return;
    const cadre = document.querySelector('#pile .carte-pile[data-rang="0"] .carte-image');
    if (cadre && b.parentElement !== cadre) cadre.appendChild(b);
  }
  document.addEventListener('mur:carte', poserBascule);   // la carte est redessinée (js/pile.js)
  function remplirDescription(id, ch, etat, erreur, cible) {
    const d = cible || $('objet-description');
    const verification = !!cible;
    if (!verification && E.bascule) { E.bascule.remove(); E.bascule = null; }   // notice d'une autre source : son (i) part avec elle
    d.textContent = '';
    const court = Mur.pile && Mur.pile.libelle ? String(Mur.pile.libelle(id)).replace(/\s*\([^()]*\)\s*$/, '') : '';
    if (court && court !== (ch.titre || id)) d.appendChild(element('p', 'notice-court', court));
    d.appendChild(element('h3', 'titre', ch.titre || id));
    if (etat === 'lecture') { d.appendChild(element('p', 'etat-lecture', 'Lecture du manifeste IIIF…')); return; }
    if (etat === 'sans-notice') return;
    if (etat === 'erreur') {
      d.appendChild(element('p', 'etat-lecture erreur', 'Manifeste illisible : ' + erreur + '. Voir la console du navigateur.'));
      return;
    }
    // champs : [étiquette, valeur ou null], dans l'ordre du manifeste (EDSR) ou de donnees/objets.json
    const champs = [];
    if (ch.entrees && ch.entrees.length) {
      const ATTENTE = Mur.iiif.ATTENTE;
      // valeur déjà affichée par un champ précédent (ex. Description, puis Vue, Note(s), Fonds; Collection, puis Sous-collection) :
      // non répétée (13 décembre 2026, à la demande de l'équipe); la page de vérification montre tout
      const vues = new Set([ch.titre]);
      for (const e of ch.entrees) {
        if (e.etiquette === 'Mot-clé (s)' || e.etiquette === 'Mots-clés') continue;
        if (CHAMPS_INTERNES.includes(e.etiquette)) continue;   // champ interne, lien permanent ou nom de fichier : sans utilité pour le lecteur
        let vals = e.valeurs.filter(v => !ATTENTE.test(v)).map(v => v.replace(/^https?:\/\//, ''));
        if (!verification && vals.length) {
          const nouvelles = vals.filter(v => !vues.has(v.trim()));
          vals.forEach(v => vues.add(v.trim()));
          if (!nouvelles.length) continue;
          vals = nouvelles;
        }
        if (e.etiquette === 'Titre' && vals.join(' ') === ch.titre) continue;   // déjà en tête de la notice
        const nom = /^[a-zà-ÿ]+$/.test(e.etiquette) ? e.etiquette.charAt(0).toUpperCase() + e.etiquette.slice(1) : e.etiquette;   // « description » → « Description »; les autres étiquettes telles quelles
        // note vide dans le manifeste (« [placeholder] ») : celle de l'équipe, s'il y en a une (notesEquipe; 13 décembre 2026)
        const note = nom === 'Note pédagogique' ? valeur(ch.note_pedagogique) : nom === 'Note de contextualisation' ? valeur(ch.note_contextualisation) : null;
        champs.push([nom, vals.length ? vals.join(' · ') : note]);
      }
      if (!champs.some(c => c[0] === 'Note pédagogique')) champs.push(['Note pédagogique', valeur(ch.note_pedagogique)]);
      if (!champs.some(c => c[0] === 'Note de contextualisation') && valeur(ch.note_contextualisation)) champs.push(['Note de contextualisation', valeur(ch.note_contextualisation)]);
      // fiche de l'équipe (14 décembre 2026) : l'époque représentée et, si le manifeste n'a pas de source, le crédit complet
      if (valeur(ch.epoque)) champs.push(['Époque représentée', valeur(ch.epoque)]);
      if (valeur(ch.source_equipe) && !champs.some(c => c[0] === 'Source')) champs.push(['Source', valeur(ch.source_equipe)]);
    } else {
      champs.push(['Créateur', valeur(ch.createur)], ['Collectivité', valeur(ch.collectivite)], ['Date', valeur(ch.date)], ['Époque représentée', valeur(ch.epoque)],
        ['Autre titre', valeur(ch.autre_titre)], ['Description', valeur(ch.description)], ['Dimensions', valeur(ch.dimensions)],
        ['Source', valeur(ch.source)], ['Droits', valeur(ch.droits)], ['Note pédagogique', valeur(ch.note_pedagogique)],
        ['Licence', valeur(ch.licence)]);
      if (valeur(ch.note_contextualisation)) champs.push(['Note de contextualisation', valeur(ch.note_contextualisation)]);
    }
    const val = nom => { const c = champs.find(x => x[0] === nom); return c ? c[1] : null; };
    // « Note(s) » contenue dans la description : en double, masquée
    const desc = val('Description') || '';
    const doublon = nom => nom === 'Note(s)' && !verification && !!val('Note(s)') && val('Note(s)').split(' · ').every(n => desc.includes(n));
    // 1. cartel : auteur · date · droits (ces champs ne se répètent pas plus bas)
    const cartel = [['Auteur(s)', 'Auteur', 'Créateur', 'Collectivité'], ['Date de création', 'Date'], ['Droits']]
      .map(noms => noms.find(n => val(n))).filter(Boolean);
    if (cartel.length) d.appendChild(element('p', 'notice-cartel', cartel.map(val).join(' · ')));
    // 2. notes remplies, en paragraphes
    for (const n of NOTES) if (val(n)) d.appendChild(element('p', 'contexte', val(n)));
    /* Dans une carte, sous des notes : le reste de la notice (groupes et mots-clés) paraît au toucher d'un pictogramme,
       au bas du texte (13 décembre 2026, à la demande de l'équipe); sans note, la notice paraît d'emblée */
    let dest = d;
    if (!verification && d.closest('.carte-notice') && NOTES.some(n => val(n))) {
      const bascule = element('button', 'icone seule notice-bascule');
      bascule.type = 'button';
      bascule.innerHTML = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>';
      dest = element('div', 'notice-complete');
      dest.hidden = true;
      const etat = ouvert => {
        bascule.setAttribute('aria-expanded', String(ouvert));
        bascule.setAttribute('aria-label', ouvert ? 'Masquer la notice complète' : 'Afficher la notice complète');
        bascule.title = bascule.getAttribute('aria-label');
      };
      etat(false);
      bascule.addEventListener('click', e => {
        e.stopPropagation();   // dans le coin de l'image : ni repères ni notice de l'image
        dest.hidden = !dest.hidden;
        etat(!dest.hidden);
        const bloc = d.closest('.defilant'), k = bloc ? bloc.getBoundingClientRect().height / bloc.offsetHeight || 1 : 1;
        if (!dest.hidden) d.scrollTo({ top: d.scrollTop + (dest.getBoundingClientRect().top - d.getBoundingClientRect().top) / k - 8, behavior: 'smooth' });
        d.dispatchEvent(new Event('scroll'));   // repères de défilement (cache-bas, chevron)
      });
      d.append(dest);
      /* le pictogramme (i) : en haut à droite de l'image de la carte, à gauche du plein écran, comme sur l'objet de départ
         (15 décembre 2026, à la demande de l'équipe; auparavant, au bas du texte); il suit la carte du dessus (poserBascule) */
      E.bascule = bascule;
      poserBascule();
    }
    // 3. notice complète, par groupes
    const montrer = c => !cartel.includes(c[0]) && !doublon(c[0]) && (verification ? true : !!c[1]) && !(NOTES.includes(c[0]) && c[1]);
    const groupe = nom => { const g = GROUPES.find(x => x[1].includes(nom)); return g ? g[0] : 'Contenu'; };
    for (const [titre] of GROUPES) {
      const lignes = champs.filter(c => groupe(c[0]) === titre && montrer(c));
      if (!lignes.length) continue;
      dest.appendChild(element('h4', 'sous-titre', titre));
      const dl = element('dl');
      for (const [nom, v] of lignes) {
        dl.appendChild(element('dt', null, nom));
        dl.appendChild(element('dd', v ? null : 'a-venir', v || 'à venir'));
      }
      dest.appendChild(dl);
    }
  }

  /* Notice (10 décembre 2026, à la demande de l'équipe) : la notice de l'EDSR au complet, comme avant le 9 décembre :
     sous le titre, toutes les entrées du manifeste, dans leur ordre, avec leurs étiquettes (remplirDescription); puis les
     mots-clés, ceux de donnees/objets.json et ceux de l'EDSR, sans doublons. Objet hors IIIF : les champs de
     donnees/objets.json. Dans une carte, sous des notes, ce reste de la notice paraît au toucher du pictogramme (i)
     (13 décembre 2026, remplirDescription); ce qui dépasse défile. */
  function niveaux(o, ch) {
    const d = $('objet-description').querySelector('.notice-complete') || $('objet-description');   // avec le reste de la notice
    const mots = motsCles(o, ch);
    if (mots.length) {
      d.appendChild(element('h4', 'sous-titre', 'Mots-clés'));
      const ul = element('ul', 'mots');
      mots.forEach(m => ul.appendChild(element('li', null, m)));
      d.appendChild(ul);
    }
    alignerNotice();
  }
  function motsCles(o, ch) {
    const vus = new Set(), res = [];
    const edsr = ((ch && ch.entrees) || []).filter(e => e.etiquette === 'Mot-clé (s)' || e.etiquette === 'Mots-clés').flatMap(e => e.valeurs);
    for (const m of liste(o.mots_cles).concat(edsr)) {
      const cle = String(m).trim().toLocaleLowerCase('fr').replace(/[’']/g, "'");
      if (!cle || vus.has(cle) || Mur.iiif.ATTENTE.test(m)) continue;
      vus.add(cle);
      res.push(String(m).trim());
    }
    return res;
  }
  /* Notice alignée sur le haut de l'image de la carte du dessus (10 décembre 2026, capture annotée) */
  function alignerNotice() {
    const d = $('objet-description'), bloc = $('bloc-description');
    const img = document.querySelector('.carte-pile[data-rang="0"] .carte-image');
    if (!img || scene.dataset.objet !== 'oui' || !bloc.offsetHeight || bloc.closest('.carte-notice')) { d.style.paddingTop = ''; return; }   // notice intégrée : en haut de la carte
    const echelle = scene.getBoundingClientRect().width / scene.offsetWidth || 1;
    const ecart = (img.getBoundingClientRect().top - bloc.getBoundingClientRect().top) / echelle;
    d.style.paddingTop = ecart > 0 ? Math.round(ecart) + 'px' : '';
  }

  function vignette(id, conteneur, hauteur) {
    const o = E.objets.get(id);
    if (!o) return;
    if (o.vignette) {
      const img = new Image();
      img.alt = '';
      img.src = adresse(o.vignette);
      conteneur.textContent = '';
      conteneur.appendChild(img);
      return;
    }
    if (!o.manifeste) return;
    Mur.iiif.lire(o.manifeste).then(m => {
      const svc = Mur.iiif.service(m);
      if (!svc) return;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.src = Mur.iiif.vignette(svc, hauteur);
      conteneur.textContent = '';
      conteneur.appendChild(img);
    }).catch(() => {});
  }

  /* Rangée de commandes (9 décembre 2026) : en bas à gauche, à droite du menu du coin, toujours au même endroit; rien
     d'autre à toucher dans la page, à part les images et le fil des choix. Son contenu suit l'état :
     - flèches de la pile (cartes précédentes et suivantes), plein écran de la carte du dessus;
     - « Source » (deuxième niveau de la notice) et « Suite » (la suite de la notice, si elle dépasse). */
  function majRangee() {
    const r = $('rangee');
    if (!r) return;
    const s = E.scenario;
    const actif = E.base === 'B' && E.vue === 'B' && !!s && !(s.entree && s.entree.type === 'carte-interactive');
    r.hidden = !actif;
    if (!actif) return;
    /* boutons des zones et « Éléments » retirés (9 décembre 2026) : ils doublaient les points de
       l'image et la constellation. Les choix se font sur l'image (vignettes) ou dans la constellation (même vignette). */
    const grand = scene.classList.contains('entree-grande') || scene.classList.contains('video-grande');
    $('btn-fermer-objet').hidden = !grand || E.base !== 'B';   // objet de départ en grand : le X le ferme
    /* 10 décembre 2026 (capture annotée) : les boutons reviennent à leur place d'avant la rangée (flèches de part et d'autre
       de la pile, plein écran au bout de la légende de la carte, plein écran de la vidéo sur la vidéo); « Source » et
       « Suite » retirés. La rangée ne conserve que le X de l'objet de départ. */
  }

  function remplirEncadre(ch) {
    const d = $('plein-encadre');
    d.textContent = '';
    d.appendChild(element('p', 'titre', ch.titre));
    if (ch.sansNotice) return;   // objet sans notice : titre seul
    const lignes = [['Source', valeur(ch.source)], ['Date', valeur(ch.date)]];
    if (valeur(ch.createur)) lignes.unshift(['Créateur', valeur(ch.createur)]);
    if (valeur(ch.licence)) lignes.push(['Licence', valeur(ch.licence)]);
    else if (valeur(ch.droits)) lignes.push(['Droits', valeur(ch.droits)]);
    for (const [nom, v] of lignes) {
      const p = element('p');
      p.appendChild(element('strong', null, nom + ' : '));
      p.appendChild(element('span', v ? null : 'a-venir', v || 'à venir'));
      d.appendChild(p);
    }
  }

  // ---------- Zones « Parcours thématique » (état A) et « Vidéo/Tableau blanc » ----------
  /* Cartes de scénario, comme des vignettes de vidéos : image, bouton de lecture et durée, puis titre et
     métadonnées. Toucher la vignette choisit le scénario et lance sa vidéo. */
  /* Accueil, option A « trois portes » (10 décembre 2026) : trois grandes images, chacune nommée par la question de son
     scénario, en gros, avec le pictogramme de son type d'entrée (le même qu'au début du fil); ni « Scénario N » (repère
     interne), ni titre, ni crédit (il est dans la notice). Au-dessus, l'intitulé de l'accueil (scenarios.json). Toucher une
     porte ouvre le scénario. */
  function construireAccueil() {
    const acc = $('accueil');
    acc.textContent = '';
    // intitulé de l'accueil : le thème du mur (« theme ») dans la bande blanche du titre des scénarios, puis la phrase
    // d'accueil (« accueil.texte », scenarios.json); 10 décembre 2026, à la demande de l'équipe
    const intitule = E.scenarios.accueil || {};
    if (E.scenarios.theme || intitule.texte) {
      const tete = element('div', 'invitation');
      if (E.scenarios.theme) tete.appendChild(element('h1', 'invitation-titre', E.scenarios.theme));
      if (intitule.texte) tete.appendChild(element('p', 'invitation-texte', intitule.texte));
      acc.appendChild(tete);
    }
    const portes = E.scenarios.scenarios;
    acc.dataset.portes = portes.length;   // nombre de portes : la grille de l'accueil s'y ajuste (css/mur.css)
    acc.style.setProperty('--portes', portes.length);
    for (const sc of portes) {
      /* porte réservée à un scénario à venir (« a_venir », scenarios.json; 10 décembre 2026, à la demande de l'équipe) :
         une image grisée, la mention « À venir » en diagonale, sans lien; la place de la question reste vide, pour que
         les images s'alignent */
      if (sc.a_venir) {
        const carte = element('article', 'carte porte a-venir');
        const v = element('div', 'vignette-video a-decrire');
        v.setAttribute('role', 'img');
        v.setAttribute('aria-label', 'Scénario à venir');
        v.appendChild(element('span', 'image vide'));
        v.appendChild(element('span', 'mention-a-venir', 'À venir'));
        carte.appendChild(v);
        const infos = element('div', 'infos');
        const place = element('p', 'question-porte');
        place.setAttribute('aria-hidden', 'true');
        infos.appendChild(place);
        carte.appendChild(infos);
        acc.appendChild(carte);
        continue;
      }
      const carte = element('article', 'carte porte');
      const jouable = !!sc.donnees;
      const question = (jouable && sc.donnees.question) || sc.titre || sc.entree || ('Scénario ' + sc.numero);
      const v = element(jouable ? 'button' : 'div', 'vignette-video' + (jouable ? '' : ' a-decrire'));
      const typeEntree = jouable ? (sc.donnees.entree ? sc.donnees.entree.type : 'video') : null;
      if (jouable) {
        v.type = 'button';
        v.setAttribute('aria-label', 'Ouvrir : ' + (sc.titre_court ? sc.titre_court + '. ' : '') + question);
        v.addEventListener('click', () => choisirScenario(sc));
      }
      // image : lien permanent d'un objet (image IIIF de l'EDSR) ou fichier du répertoire GitHub (medias/…)
      const image = element('span', 'image' + (sc.image ? '' : ' sans-image'), sc.image ? '' : (jouable ? 'Image à venir' : 'Scénario à décrire'));
      if (sc.image && /^\d+(\.\d+)*\/\d+$/.test(sc.image)) vignette(sc.image, image, 900);
      else if (sc.image) {
        const img = new Image();
        img.alt = '';
        img.addEventListener('error', () => { img.remove(); image.classList.add('sans-image'); image.textContent = 'Image à venir'; }, { once: true });   // fichier absent
        img.src = adresse(sc.image);
        image.appendChild(img);
      }
      v.appendChild(image);
      /* nom court du scénario (« titre_court », scenarios.json), en haut de l'image, sur un dégradé sombre (10 décembre 2026,
         à la demande de l'équipe; css/mur.css) */
      if (sc.titre_court) v.appendChild(element('span', 'nom-porte', sc.titre_court));
      if (jouable) {
        const lecture = element('span', 'lecture' + (typeEntree === 'video' ? '' : ' modele'));
        lecture.setAttribute('aria-hidden', 'true');
        lecture.innerHTML = iconeEntree(typeEntree);
        v.append(lecture);   // le pictogramme dit le type d'entrée
      }
      carte.appendChild(v);
      const infos = element('div', 'infos');
      const h = element('h2', 'question-porte', insecables(question));
      if (jouable) h.addEventListener('click', () => choisirScenario(sc));   // la question se touche aussi
      infos.appendChild(h);
      if (!jouable) infos.appendChild(element('p', 'meta', 'À décrire'));
      carte.appendChild(infos);
      acc.appendChild(carte);
    }
    $('theme').textContent = '«\u00a0' + E.scenarios.theme + '\u00a0»';
  }

  /* Carré du titre du scénario : si la question, sous la boîte du titre, déborde du carré (au mur, le texte reste dans la
     colonne 8 : une longue question y prend beaucoup de lignes), sa taille diminue par pas de 6 %, jusqu'à ce qu'elle tienne */
  function ajusterCarre() { ajuster($('question')); }
  /* Même règle pour la boîte de gauche, plus basse (au mur, la rangée 1; en 16:9, au scénario 2, au-dessus de la carte) :
     la question diminue d'abord (jusqu'à 60 % de sa taille), puis le titre */
  function ajuster(boite) {
    const textes = [boite.querySelector('#question-scenario, .question'), boite.querySelector('#theme, .titre')].filter(Boolean);
    textes.forEach(e => { e.style.fontSize = ''; });
    // déborde : un texte dépasse la boîte, ou empiète sur plus de la moitié de sa marge du bas
    const deborde = () => {
      if (!boite.offsetParent) return false;
      const r = boite.getBoundingClientRect(), k = r.height / (boite.offsetHeight || 1);
      const marge = parseFloat(getComputedStyle(boite).paddingBottom) * k / 2;
      return boite.scrollHeight > boite.clientHeight + 1 || textes.some(e => e.textContent && e.getBoundingClientRect().bottom > r.bottom - marge + 1);
    };
    for (const e of textes) {
      const depart = parseFloat(getComputedStyle(e).fontSize);
      for (let n = 0; n < 12 && e.textContent && deborde() && parseFloat(getComputedStyle(e).fontSize) > depart * 0.6; n++) {
        e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * 0.94) + 'px';
      }
    }
  }

  // Typographie : espace insécable avant le deux-points (pas de « : » en début de ligne)
  /* pas de « : » en début de ligne; pas de coupure au trait d'union d'une inversion (« permettait-il », « a-t-elle ») :
     un gluon (U+2060) de chaque côté du trait d'union (10 décembre 2026) */
  function insecables(t) {
    // espace insécable avant « : », et espace fine insécable avant « ? », « ! » et « ; » (17 décembre 2026 : « ? » seul en début de ligne)
    return t == null ? t : String(t).replace(/ :/g, '\u00a0:').replace(/ ([?!;])/g, '\u202f$1')
      .replace(/(-t)?-(il|elle|ils|elles|on)(?![\p{L}-])/gu, m => m.replace(/-/g, '\u2060-\u2060'));
  }

  /* Accueil : plus de vidéo depuis le soir du 12 novembre 2026 (la vidéo d'introduction est devenue celle du scénario 3;
     la vidéo du scénario 3 est devenue la vidéo d'ouverture); la zone du bas n'a plus que le menu du coin */
  function viderVideo() { Mur.video.charger({ libelle: '', src: null, absente: '' }); }

  /* Ouverture (js/ouverture.js) : la vidéo d'ouverture en plein écran, une seule fois, à l'ouverture de la page; puis
     l'accueil. Ni en mode édition, ni avec ?notices=1, ni avec ?ouverture=0. */
  function ouvrir() {
    const o = E.scenarios && E.scenarios.ouverture;
    if (!o || !Mur.ouverture || params.get('ouverture') === '0' || params.get('edition') === '1' || params.get('notices') === '1') return;
    noter('vidéo d\'ouverture');
    const apres = o.titre_apres != null ? o.titre_apres : 20;
    // titre en inuktitut (gabarit : thème du mur et vidéo d'ouverture) : affiché seulement s'il est rempli
    Mur.ouverture.demarrer({ video: adresse(o.video), secours: secours(o.video), libelle: o.titre_video, titre: E.scenarios.theme,
                             credit: o.credit, creditCourt: o.credit_court,
                             titreApres: apres, titreDuree: o.titre_duree != null ? o.titre_duree : 15,
                             titreInuktitut: E.scenarios.theme_inuktitut || '',
                             titreInuktitutApres: o.titre_inuktitut_apres != null ? o.titre_inuktitut_apres : apres });
  }

  function majConsignes() {
    const c = (E.scenario && E.scenario.consignes) || (E.scenarios && E.scenarios.consignes);
    const p = $('texte-consignes');
    p.textContent = c || 'Consignes à rédiger.';
    p.classList.toggle('a-venir', !c);
  }

  /* Reprise après un rechargement (14 décembre 2026) : sur une tablette ou un cellulaire, le navigateur recharge parfois la page
     (glisser vers le bas, manque de mémoire, retour d'une autre application). L'adresse garde le scénario, la carte ouverte et
     les zones découvertes (?scenario=, ?carte=, ?vus=; history.replaceState, sans nouvelle entrée dans l'historique); au
     rechargement, la page y revient, sans la vidéo d'ouverture. L'accueil les efface. Pas en mode édition ni en vérification. */
  function memoriser(dansScenario) {
    if (!history.replaceState || location.protocol === 'blob:' || params.get('edition') === '1' || params.get('notices') === '1') return;
    const q = new URLSearchParams(location.search);
    ['scenario', 'carte', 'vus', 'arbre', 'chemin'].forEach(k => q.delete(k));
    if (dansScenario && E.scenario) {
      q.set('scenario', E.scenario.numero);
      q.set('ouverture', '0');
      if (Mur.pile.courante) q.set('carte', Mur.pile.courante);
      if (Mur.pile.decouverts.length) q.set('vus', Mur.pile.decouverts.join(','));
      // arbre des décisions (15 décembre 2026) : ses chemins (objets joints par « > », chemins séparés par « | ») et le chemin en cours
      if (Mur.pile.arbre.length) q.set('arbre', Mur.pile.arbre.map(c => c.join('>')).join('|'));
      if (Mur.pile.chemin.length > 1) q.set('chemin', Mur.pile.chemin.join('>'));
    }
    const s = q.toString();
    try { history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) { /* adresse non modifiable */ }
  }
  function reprendre() {
    const vus = (params.get('vus') || '').split(',').filter(id => E.objets.has(id));
    vus.forEach(id => Mur.pile.decouvrir(id));
    const carte = params.get('carte');
    const arbre = (params.get('arbre') || '').split('|').map(c => c.split('>').filter(id => E.objets.has(id))).filter(c => c.length);
    const chemin = (params.get('chemin') || '').split('>').filter(id => E.objets.has(id));
    if (arbre.length) Mur.pile.restaurer(arbre, chemin.length ? chemin : carte && E.objets.has(carte) ? [carte] : []);
    else if (carte && E.objets.has(carte)) Mur.pile.choisir(carte, 'Reprise');
    else if (vus.length) Mur.pile.rafraichir();
    memoriser(true);
  }

  function afficherMessage(texte) {
    const m = $('message');
    m.hidden = false;
    m.innerHTML = texte;
  }

  // ---------- Démarrage ----------
  async function demarrer() {
    scene.style.setProperty('--t', TEXTE + 'px');
    scene.classList.toggle('e169', E169);
    scene.classList.toggle('grille', GRILLE && !E169);
    scene.classList.toggle('eviter-3-4', EVITER && !E169);
    ajusterEchelle();
    window.addEventListener('resize', ajusterEchelle);
    window.addEventListener('resize', () => setTimeout(alignerNotice, 100));

    Mur.pile.init({
      elements: { pile: $('pile'), vide: $('pile-vide'), precedente: $('btn-precedente'), suivante: $('btn-suivante'),
                  ligne: $('ligne-temps'), progression: $('ligne-progression'), pastilles: $('pastilles'), fil: $('fil'), arbre: $('arbre') },
      adresse,
      // carte du dessus changée : la notice ouverte suit la carte
      // carte du dessus changée : sa notice s'ouvre (9 décembre 2026; auparavant, seulement si une notice était déjà ouverte)
      rappels: { notice: ouvrirObjet, agrandir: agrandirCarte, accueil: allerAccueil, scenario: revenirAuScenario,
                 choix: () => { reduireEntree(); reduireVideo(); },   // une zone est choisie : l'objet ou la vidéo de départ reprend sa taille
                 depart: auDepart,   // option A : l'objet de départ revient au centre, ou le quitte
                 /* carte du dessus : sa notice s'ouvre automatiquement, mais pas celle de la carte de départ (9 décembre 2026 : on
                    la croyait celle de la vidéo); elle s'ouvre quand on touche l'image ou qu'on choisit une première zone */
                 carte: id => {
                   memoriser(true);
                   /* source posée sur l'objet de départ (scénarios 1 et 2) : sa notice s'ouvre toujours, même après un rechargement ou un
                      retour par l'arbre des décisions (17 décembre 2026 : la notice restait vide) */
                   if (E.base === 'B' && (!E.courant || E.courant.id !== id) && (E.courant || (!scene.classList.contains('edition') && (Mur.pile.choix > 0 || Mur.pile.ouverte())))) afficherObjet(id);
                   majRangee();
                   setTimeout(alignerNotice, 700);   // la carte a pris sa place (animation d'arrivée)
                 } }
    });
    Mur.video.init({
      elements: { hote: $('video-hote'), absente: $('video-absente'), libelle: $('video-libelle'), bouton: $('btn-lecture'), progression: $('video-progression') }
    });
    Mur.tableauBlanc.init({
      onglet: E169,   // 16:9 : la salle s'ouvre dans un nouvel onglet; au mur : dans une fenêtre posée sur sa zone
      elements: { cadre: $('tableau-cadre'), message: $('tableau-message'), ramener: $('btn-ramener'), lien: $('salle-lien'),
                  formulaire: $('salle-formulaire'), champ: $('salle-champ'), erreur: $('salle-erreur'), oublier: $('btn-oublier') },
      rappels: { fermee: () => { if (E.vue === 'C') { noter('tableau blanc fermé'); E.vue = E.base; appliquer(); } } }   // fenêtre fermée à la main
    });
    // vidéo agrandie : un toucher ailleurs dans la page la ramène à sa taille (le toucher conserve son effet)
    // État C : après un toucher dans la page, la fenêtre du tableau blanc revient au premier plan (sauf dans les consignes)
    document.addEventListener('pointerup', e => {
      if (E.vue === 'C' && !e.target.closest('#consignes, #tableau')) setTimeout(Mur.tableauBlanc.premierPlan, 0);
    });
    /* Menu du coin (bas à gauche) : le bouton du coin déploie « Accueil » et « Tableau blanc »; le menu se replie après un
       choix, au toucher du bouton du coin, ou automatiquement après 8 secondes */
    const coin = { menu: $('coin-menu'), bouton: $('btn-coin'), minuterie: null };
    const replier = () => { clearTimeout(coin.minuterie); coin.menu.hidden = true; coin.bouton.setAttribute('aria-expanded', 'false'); scene.classList.remove('coin-ouvert'); };
    coin.bouton.addEventListener('click', () => {
      if (!coin.menu.hidden) { replier(); return; }
      coin.menu.hidden = false;
      coin.bouton.setAttribute('aria-expanded', 'true');
      scene.classList.add('coin-ouvert');
      coin.minuterie = setTimeout(replier, 8000);
    });
    $('btn-accueil').addEventListener('click', () => { replier(); allerAccueil(); });
    $('btn-tableau').addEventListener('click', () => { replier(); afficherTableau(); });
    $('btn-parcours').addEventListener('click', replier);   // le panneau « Parcours » s'ouvre (js/parcours.js)
    $('btn-reduire').addEventListener('click', reduireTableau);
    // vidéo de départ touchée (toucherVideo) : lecteur de la page (vidéo, voile de YouTube) ou lecteur de l'ONF (autre site)
    $('video-bloc').addEventListener('pointerdown', () => toucherVideo());
    $('btn-fermer-objet').addEventListener('click', () => { fermerObjetDepart(); noter('objet de départ fermé'); });
    // tablettes et cellulaires (14 décembre 2026) : pas de zoom de la page entière au pincement (Safari); le zoom des images reste
    document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
    $('btn-notice-depart').addEventListener('click', () => { if (E.noticeDepart && Mur.pile.auDepart) Mur.pile.choisir(E.noticeDepart, 'Notice'); });
    // inactivité : tout toucher, toute touche, ou un toucher dans un lecteur (la page perd le focus), relance l'attente
    ['pointerdown', 'keydown', 'wheel'].forEach(t => document.addEventListener(t, () => { if (E.base === 'B') relancerInactivite(); }, { capture: true, passive: true }));
    window.addEventListener('blur', () => { if (E.base === 'B') relancerInactivite(); });
    $('btn-rester').addEventListener('click', () => relancerInactivite());
    window.addEventListener('blur', () => setTimeout(() => {
      const f = document.activeElement;
      if (!f || f.tagName !== 'IFRAME' || !$('video-hote').contains(f)) return;
      toucherVideo();
      setTimeout(() => window.focus(), 60);   // le prochain toucher dans le lecteur se repère aussi
    }, 0));
    $('btn-centrer-entree').addEventListener('click', () => Mur.entree.reinitialiser());
    $('btn-zoom-plus-entree').addEventListener('click', () => Mur.entree.zoomer(1.5));
    $('btn-zoom-moins-entree').addEventListener('click', () => Mur.entree.zoomer(1 / 1.5));
    /* Notice : aucun texte coupé par le bord du bloc. Les lignes de texte (et les mots-clés, chacun d'un bloc) sont
       mesurées; un masque efface, à partir de la première ligne coupée, ce qui ne tient pas en entier (en bas, et en haut
       après un défilement). Quand il reste de la suite, « Suite » apparaît dans la rangée du bas (9 décembre 2026;
       auparavant, un chevron au bas du bloc); le toucher amène la première ligne cachée en haut du bloc. */
    const ENTIERS = 'li';   // mots-clés : jamais coupés entre deux lignes
    function lignes(d) {
      const res = [];
      d.querySelectorAll(ENTIERS).forEach(e => res.push(e.getBoundingClientRect()));
      const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && !n.parentElement.closest(ENTIERS) ? 1 : 3 });
      const r = document.createRange();
      for (let n = w.nextNode(); n; n = w.nextNode()) { r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.height) res.push(q); }
      return res;
    }
    document.querySelectorAll('.defilant').forEach(bloc => {
      const d = bloc.querySelector('.defile');
      const basBande = bloc.querySelector('.cache-bas'), hautBande = bloc.querySelector('.cache-haut');
      let premiereCachee = null;
      const maj = () => {
        const suite = d.scrollTop + d.clientHeight < d.scrollHeight - 2;
        bloc.classList.toggle('suite', suite);
        const r = bloc.getBoundingClientRect(), k = r.height / bloc.offsetHeight || 1;   // k : échelle de la page
        let coupeBas = Infinity, coupeHaut = -Infinity;
        for (const q of lignes(d)) {
          if (q.top < r.bottom - 0.5 && q.bottom > r.bottom + 0.5) coupeBas = Math.min(coupeBas, q.top);
          if (q.top < r.top - 0.5 && q.bottom > r.top + 0.5) coupeHaut = Math.max(coupeHaut, q.bottom);
        }
        premiereCachee = coupeBas < Infinity ? coupeBas : null;
        basBande.style.top = coupeBas < Infinity ? (coupeBas - r.top) / k + 'px' : '100%';
        hautBande.style.height = coupeHaut > -Infinity ? (coupeHaut - r.top) / k + 'px' : '0';
        // fond en dégradé : un masque efface les lignes coupées (css/mur.css, .defile)
        d.style.setProperty('--bas', coupeBas < Infinity ? (coupeBas - r.top) / k + 'px' : '100%');
        d.style.setProperty('--haut', coupeHaut > -Infinity ? (coupeHaut - r.top) / k + 'px' : '0px');
      };
      d.addEventListener('scroll', maj, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(maj).observe(d);
      new MutationObserver(maj).observe(d, { childList: true, subtree: true, characterData: true });
      // « v » : la première ligne cachée passe en haut du bloc (rien ne revient deux fois)
      bloc.querySelector('.defiler').addEventListener('click', () => {
        const r = bloc.getBoundingClientRect(), k = r.height / bloc.offsetHeight || 1;
        const haut = parseFloat(getComputedStyle(d).paddingTop) || 0;
        const cible = premiereCachee != null ? d.scrollTop + (premiereCachee - r.top) / k - haut : d.scrollTop + d.clientHeight;
        d.scrollTo({ top: Math.max(d.scrollTop + 1, cible), behavior: 'smooth' });
      });
    });
    $('btn-reduire-consignes').addEventListener('click', reduireTableau);
    $('btn-plein-entree').addEventListener('click', () => ouvrirPlein('entree'));
    $('btn-plein-video').addEventListener('click', () => videoPleinEcran(!scene.classList.contains('video-plein')));
    Mur.entree.init({ elements: { hote: $('entree-hote') },
                      // zone touchée dans l'image : sa vignette apparaît sur la ligne des moments, puis sa source s'ouvre
                      rappels: { repere: (id, libelle) => { if (E.base === 'B') { Mur.pile.decouvrir(id); Mur.pile.choisir(id, libelle); } },
                                 objets: () => E.objets,   // vignettes des points (js/pile.js)
                                 // objet réduit, touché sans glisser : il revient en grand, avec ses points; à droite, le titre et
                                 // la question du scénario, comme au départ (la notice de la carte du dessus se ferme)
                                 toucher: () => {
                                   if (scene.classList.contains('un-objet')) return;   // option A : l'objet de départ est déjà au centre
                                   if (E.base !== 'B' || !E.entree || scene.classList.contains('entree-grande') || scene.classList.contains('edition')) return;
                                   fermerObjet();
                                   agrandirEntree();
                                   noter('objet agrandi');
                                 } } });
    $('btn-fermer').addEventListener('click', fermerPlein);
    $('btn-reinitialiser').addEventListener('click', reinitialiserVue);
    $('btn-zoom-plus-plein').addEventListener('click', () => zoomer(1.5));
    $('btn-zoom-moins-plein').addEventListener('click', () => zoomer(1 / 1.5));
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (Mur.ouverture && Mur.ouverture.active) { Mur.ouverture.fermer(); return; }
      if (scene.classList.contains('video-plein')) videoPleinEcran(false);
      else if (E.vue === 'D') fermerPlein(); else if (E.vue === 'C') reduireTableau();
      else if (Mur.pile.ouverte()) Mur.pile.fermer();   // source par-dessus l'objet de départ : retour à l'objet (js/pile.js)
    });

    try {
      const [scenarios, objets] = await Promise.all([lireJSON('donnees/scenarios.json'), lireJSON('donnees/objets.json')]);
      E.scenarios = scenarios;
      E.objets = new Map(objets.map(o => [o.id, o]));
      for (const sc of scenarios.scenarios) {
        if (!sc.fichier) continue;
        const s = await lireJSON(sc.fichier);
        s.textes = { sousTitres: await lireTexte(s.sous_titres) };
        sc.donnees = s;
      }
      construireAccueil();
      viderVideo();
      appliquer();
      // type d'ouverture (14 décembre 2026, diagnostic sur les tablettes) : navigation, rechargement (reload) ou retour (back_forward)
      const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type || '';
      noter('page ouverte', { scenario: '', detail: (E169 ? '16:9' : 'mur') + (SCENARIO ? ', scénario ' + SCENARIO + ' demandé' : '') + (nav ? ', ' + nav : '') });
      const demande = SCENARIO ? scenarios.scenarios.find(x => x.numero === SCENARIO && x.donnees) : null;
      if (SCENARIO && !demande) console.warn('?scenario=' + SCENARIO + ' : scénario introuvable ou sans données; la page s\'ouvre normalement.');
      if (params.get('notices') === '1') afficherNotices();
      else if (demande && params.get('edition') !== '1') { choisirScenario(demande); reprendre(); }   // ?scenario=N : sans vidéo d'ouverture; reprise (?carte=, ?vus=)
      else ouvrir();
    } catch (e) {
      console.error(e);
      afficherMessage(location.protocol === 'file:'
        ? 'Ouverte comme fichier local, la page ne peut pas lire ses fichiers de données. Ouvrir plutôt <code>maquette-autonome.html</code>, ou servir le dossier avec <code>python3 -m http.server</code>, puis ouvrir <code>http://localhost:8000</code>.'
        : 'Lecture des données impossible : ' + e.message.replace(/[<>&]/g, '') + '.');
    }
  }

  /* ---------- Vérification des notices (?notices=1) ----------
     Toutes les notices, telles que la maquette les affiche (même fonction remplirDescription), avec les champs
     absents et le lien vers l'original. Les notices de l'EDSR sont lues en direct dans les manifestes IIIF. */
  async function champsNotice(o) {
    if (!o.manifeste) return o.notice === false ? { ch: { titre: o.titre }, etat: 'sans-notice' } : { ch: champsLocaux(o) };
    try {
      const m = await Mur.iiif.lire(o.manifeste);
      const ch = notesEquipe(o, Mur.iiif.champs(m));
      ch.sansImage = !Mur.iiif.service(m);
      const remplace = (ch.titre || '').includes('\uFFFD');
      if (!ch.titre || remplace) ch.titre = o.titre;
      return { ch, remplace };
    } catch (e) { return { ch: { titre: o.titre }, etat: 'erreur', erreur: e.message }; }
  }

  async function afficherNotices() {
    const vue = element('section');
    vue.id = 'notices';
    vue.setAttribute('aria-label', 'Vérification des notices');
    const tete = element('header');
    tete.appendChild(element('h1', null, 'Vérification des notices'));
    const resume = element('p', 'resume', 'Lecture des notices…');
    tete.appendChild(resume);
    const fermer = element('button', 'bouton', 'Fermer');
    fermer.type = 'button';
    fermer.addEventListener('click', () => vue.remove());
    tete.appendChild(fermer);
    vue.appendChild(tete);
    const liste = element('ol');
    vue.appendChild(liste);
    document.body.appendChild(vue);
    const objets = [...E.objets.values()];
    const resultats = await Promise.all(objets.map(champsNotice));
    const compte = {};
    objets.forEach((o, i) => {
      const { ch, etat, erreur, remplace } = resultats[i];
      const handle = /^\d+(\.\d+)*\/\d+$/.test(o.id);
      const lien = (ch.lien && ch.lien[0]) || (handle ? 'https://hdl.handle.net/' + o.id : null);
      const manque = [];
      if (etat === 'erreur') manque.push('manifeste illisible');
      else if (etat === 'sans-notice') manque.push('notice (titre seulement)');
      else {
        if (!valeur(ch.createur) && !valeur(ch.collectivite)) manque.push('créateur');
        if (!valeur(ch.date)) manque.push('date');
        if (!valeur(ch.description)) manque.push('description');
        if (!valeur(ch.source)) manque.push('source');
        if (!valeur(ch.licence) && !valeur(ch.droits)) manque.push('licence ou droits');
        if (!lien) manque.push("lien vers l'original");
        if (!valeur(ch.note_pedagogique)) manque.push('note pédagogique');
        if (o.manifeste && !valeur(ch.note_contextualisation)) manque.push('note de contextualisation');
        if (ch.sansImage) manque.push('image (aucune toile dans le manifeste)');
      }
      if (remplace || JSON.stringify(ch).includes('\uFFFD')) manque.push('accents illisibles (« � ») dans la notice reçue');
      manque.forEach(m => { compte[m] = (compte[m] || 0) + 1; });
      const li = element('li', manque.length ? 'a-verifier' : 'complete');
      const entete = element('div', 'entete');
      entete.appendChild(element('span', 'provenance', o.manifeste ? 'EDSR, notice lue dans le manifeste IIIF' : 'Fichier du site, notice dans donnees/objets.json'));
      entete.appendChild(element('code', null, o.id));
      if (lien) { const a = element('a', null, "Voir l'original"); a.href = lien; a.target = '_blank'; a.rel = 'noopener'; entete.appendChild(a); }
      if (o.manifeste) { const a = element('a', null, 'Manifeste'); a.href = o.manifeste; a.target = '_blank'; a.rel = 'noopener'; entete.appendChild(a); }
      li.appendChild(entete);
      const notice = element('div', 'notice');
      remplirDescription(o.id, ch, etat, erreur, notice);
      li.appendChild(notice);
      if (o.credit || o.credit_court) {
        const p = element('p', 'credit');
        p.innerHTML = '<strong>Crédit sous l\'image</strong> : ' + reference(o.credit || o.credit_court);
        li.appendChild(p);
      }
      li.appendChild(element('p', 'manque', manque.length ? 'À vérifier : ' + manque.join(', ') : 'Rien d\'absent'));
      liste.appendChild(li);
    });
    const lignes = Object.entries(compte).sort((a, b) => b[1] - a[1]).map(([m, n]) => m + ' : ' + n);
    resume.textContent = objets.length + ' objets. ' + (lignes.length ? 'Champs absents ou à vérifier — ' + lignes.join('; ') + '.' : 'Aucun champ absent.');
  }

  Mur.etat = { get vue() { return E.vue; }, get base() { return E.base; }, get visionneuses() { return { objet: E.viewer, plein: E.viewerPlein }; }, ouvrirObjet, allerAccueil, afficherTableau, reduireTableau, ouvrirPlein, fermerPlein,
                // mode édition (js/edition.js) : données chargées (scenarios.json, scénarios, objets) et scénario ouvert
                get scenarios() { return E.scenarios; }, get objets() { return E.objets; },
                get numero() { return E.scenario ? E.scenario.numero : null; },
                get donneesScenario() { const sc = E.scenario && E.scenarios.scenarios.find(x => x.numero === E.scenario.numero); return sc ? sc.donnees : null; },
                get entree() { return E.entree; }, reference, adresse, majRangee,
                ouvrirScenario: n => choisirScenario(E.scenarios.scenarios.find(x => x.numero === n)) };
  Mur.etat.pret = demarrer();
})();
