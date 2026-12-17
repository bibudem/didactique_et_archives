# Mur de visualisation : Didactique et archives patrimoniales

Outil pédagogique sous la forme d'une page web statique et interactive qui présente des objets patrimoniaux des Premiers Peuples sur le mur de visualisation du laboratoire : 27 écrans de 1 280 × 720 px, en 9 colonnes et 3 rangées, soit 11 520 × 2 160 px. La page s'affiche aussi sur un écran 16:9.

Projet de la Faculté des sciences de l'éducation, en collaboration avec les bibliothèques de l'Université de Montréal.

## Fonctionnement

Une personne choisit un scénario, puis construit un parcours en touchant des images. Chaque image porte de un à trois éléments; chaque élément mène à une autre image liée par le geste, l'objet, le lieu ou l'usage.

| Zone | Écrans | Contenu |
| --- | --- | --- |
| Titre et question | Colonnes 1 et 2, rangées 1 et 2 (16:9 : 440 px à gauche) | Titre et question du scénario |
| Objet | Colonnes 3 à 6, rangées 1 et 2 (16:9 : 928 × 928 px au centre) | Un seul objet : l'objet de départ (vidéo ou photo 360); l'image choisie s'ouvre par-dessus, l'objet de départ restant visible, assombri. Au départ, l'objet de départ prend aussi la zone de la notice (colonnes 3 à 9; 16:9 : 1 448 × 928 px; 13 décembre 2026) : au mur, sa taille ne change pas (la hauteur le limite), il est centré sur ces colonnes |
| Notice | Colonnes 7 à 9, rangées 1 et 2 (16:9 : 520 px à droite) | Notice de l'image choisie, tirée de l'EDSR : dans la même carte que l'image, à sa droite (la carte et son voile couvrent alors cette zone); au départ, couverte par l'objet de départ |
| Bas | Colonnes 1 à 9, rangée 3 (16:9 : bande de 120 px) | Menu du coin et ligne des moments, sur son propre fond; tableau blanc |

| État | Déclencheur | Effet |
| --- | --- | --- |
| Ouverture | Ouverture de la page | Vidéo d'ouverture; le titre du thème, puis son titre en inuktitut s'il est rempli |
| Accueil | Fin de la vidéo, « Accueil », ou inactivité | Trois portes : une image par scénario, son nom court en haut (texte blanc sur un dégradé sombre), sa question en dessous, avec le pictogramme de son type d'entrée : « Mobilité et subsistance », « Le traîneau jouet » et « Organisation et territoire » (16 décembre 2026 : plus de scénario 4). Une entrée `"a_venir": true` de `donnees/scenarios.json` réserve la place d'un scénario à venir (image grisée, « À venir » en diagonale, sans lien) |
| Scénario | Toucher une porte | Vidéo ou objet de départ (photo 360) au centre, puis, par-dessus, l'image choisie; au scénario 3, la carte interactive sur toute la page, avec le titre et la question en haut à gauche |
| Tableau blanc | « Tableau blanc » | Salle Excalidraw, dans une fenêtre à part |
| Plein écran | Icône de plein écran | Image, modèle 3D ou vidéo au premier plan, avec zoom |

Principes du parcours (option A, « un objet à la fois », 10 décembre 2026) :

- un seul objet au centre : l'objet de départ. Une image choisie s'ouvre par-dessus, sur un voile du même gris que le fond (15 décembre 2026; auparavant, il laissait voir l'objet de départ); elle sort de sa vignette, sur la ligne des moments, et y retourne en se refermant. Le X en haut à droite de la carte, un toucher sur le voile, Échap ou sa vignette en surbrillance la referment; la boîte du titre et de la question reste. Son plein écran est en haut à droite de son image, comme celui de l'objet de départ (15 décembre 2026, à la demande de l'équipe; auparavant, au bout de sa légende). Plus de cartes étalées ni de flèches;
- l'arbre des décisions (15 décembre 2026, à la demande de l'équipe; la constellation revient, sous cette forme) : dans la colonne de gauche, sous la question, l'objet de départ en haut, puis chaque source ouverte, reliée par un trait plein à l'image d'où on l'a ouverte : le chemin pris et ses embranchements, rien d'autre (les choix non pris se découvrent sur les images; 15 décembre 2026, à la demande de l'équipe : auparavant, un point gris par choix, puis une pastille qui en donnait le nombre). Le chemin en cours est en blanc, la source ouverte cerclée de blanc. Toucher une source la rouvre, avec le chemin qui y mène; toucher l'objet de départ, ou la source ouverte, y ramène; L'arbre garde toute la séance; une même source peut y paraître sous deux images;
- l'image paraît d'abord seule, 5 secondes (comptées dès qu'elle est chargée), puis ses points et la main (13 décembre 2026, à la demande de l'équipe; en mode édition, tout de suite); de même pour l'objet de départ, à son arrivée et à chaque retour d'une source (15 décembre 2026); toucher l'image pendant ces 5 secondes fait paraître ses points aussitôt (15 décembre 2026, à la demande de l'équipe);
- un point toujours visible à chaque détail de l'image : blanc cerclé de noir, puis d'un fin halo blanc, lisible sur une gravure pâle comme sur une photo sombre (au moins 3:1, WCAG 1.4.11); il pulse doucement 3 secondes à l'ouverture de l'image et devient noir, coché, une fois l'image où il mène vue. Toucher un détail ouvre, à côté, la vignette ronde de l'image où il mène, avec le nom du détail; toucher la vignette pose cette image au centre. Un seul choix ouvert à la fois. Une zone sans source liée (droits à confirmer, par exemple) n'apparaît pas; en mode édition, la vignette reste sur son endroit;
- ligne des moments d'une vidéo de départ (scénario 1; 17 décembre 2026, à la demande de l'équipe : les moments doivent paraître liés à la vidéo) : une ligne du temps de la largeur de la vidéo, juste dessous, sans filet entre les deux; chaque moment à son temps dans l'extrait (`video_extrait`), deux moments au même temps côte à côte; la partie lue en blanc; un moment à venir est un repère sur la ligne, et sa vignette paraît quand la vidéo l'atteint; la barre de progression du bas de la vidéo, en double, est cachée. Objet de départ (scénario 2) : les zones découvertes, comme avant;
- au bout du chemin (aucun élément vers une source pas encore dans le chemin), la pastille « Fin » : sur l'image, à la place de la main; sur une carte sans image (vidéo, texte, modèle 3D), sous son contenu (17 décembre 2026, à la demande de l'équipe);
- rien en filigrane sur les cartes : la légende donne le titre court, puis le crédit court, en texte discret;
- la notice est intégrée à la carte, à droite de l'image (un seul cadre, un seul X) : une seule surface gris foncé, un contour clair (3,5:1 contre le voile) et une ombre; l'image en passe-partout, alignée sur le haut de la notice, un filet entre les deux; le voile autour, du même gris que le fond (15 décembre 2026; auparavant, noir à 75 %). Elle reprend la notice de l'EDSR au complet, en couches : en tête, comme un cartel de musée, le titre court, le titre complet, puis l'auteur, la date et les droits; ensuite les notes pédagogique et de contextualisation, si elles sont remplies; un pictogramme (i) fait paraître le reste de la notice (13 décembre 2026; sans note, il paraît d'emblée); ce (i) est en haut à droite de l'image, à gauche du plein écran, comme celui de l'objet de départ (15 décembre 2026, à la demande de l'équipe; auparavant, sous les notes); sur une carte sans image (texte, vidéo), dans le coin de son contenu : toutes les autres entrées du manifeste, dans leur ordre, en trois groupes (Identification, Contenu, Droits et provenance), l'étiquette au-dessus de sa valeur; enfin les mots-clés (ceux de `objets.json` et de l'EDSR, sans doublons). Ne s'affichent pas : les champs internes `coll_uuid` et `comm_uuid`, le lien permanent, les noms de fichiers de numérisation (« No image », « Source »), les champs « à venir » encore vides et toute valeur déjà affichée par un champ précédent (ex. « Note(s) », « Vue » ou « Fonds » repris de la description, « Sous-collection » identique à « Collection »; 13 décembre 2026). La vérification des notices (`?notices=1`) affiche tout, « à venir » et lien permanent compris;
- une image ne revient jamais deux fois dans le même fil;
- au bas, la ligne des moments (gabarit : « Moments » de la vidéo de départ, « Zones » de l'objet de départ) : une vignette ronde par source de niveau 1, son nom en dessous (le titre court, sans sa référence entre parenthèses, qui est dans la notice). Scénario 1 : sur une ligne du temps; un moment n'apparaît qu'une fois son timecode atteint : au temps de la vidéo si son lecteur le donne; sinon (lecteur de l'ONF), au fil d'une minuterie qui part à l'arrivée et ne compte que pendant que la vidéo est affichée (à terme, une vidéo du répertoire GitHub, horodatée). Scénario 2 : les zones de l'objet de départ, chacune une fois sa vignette touchée dans l'image, dans l'ordre de la découverte. Toucher une vignette ouvre sa source au centre, avec sa notice; sa vignette est en surbrillance; la toucher de nouveau, ou « Réduire » sur la carte, ramène l'objet de départ. Plus de fil des images vues;
- pictogrammes : un seul style partout, au trait, de la couleur du texte, à 55 % de leur bouton; les commandes du tableau blanc aussi (pictogramme et infobulle, sans libellé);
- boutons : une seule taille pour tous les boutons ronds (menu du coin, plein écran, X, zoom, notice, tableau blanc, carte interactive) : 52 px en 16:9, 141 px au mur (15 décembre 2026, à la demande de l'équipe : un peu plus gros; auparavant, 42 et 114 px). Les points des images gardent leur taille;
- deux gris (15 décembre 2026, à la demande de l'équipe; auparavant, quatre zones, chacune son fond) : un seul fond (#1c1c1c) pour tout l'écran, y compris autour de l'image de départ et sous une source ouverte (le voile, du même gris, cache l'objet de départ); la carte d'une source, seule surface plus claire (#262626); la bande du bas, séparée par un filet;
- le lecteur de l'ONF, pris en charge mais employé par aucun scénario depuis le 16 décembre 2026, conserve seul son titre, son logo et ses commandes (aucune source en filigrane ni plein écran de la page par-dessus); il ne permet pas le démarrage automatique : le film part au toucher de son bouton de lecture;
- après 3 minutes sans toucher dans un scénario, un avertissement de 10 secondes, qu'un toucher annule, puis l'accueil (durées à valider sur place; `?inactivite=` en secondes). Pas pendant la vidéo de départ, le tableau blanc, le plein écran ni le mode édition.

Scénarios : la structure suit le gabarit des sources des scénarios; pour tester la maquette, le contenu est à titre indicatif, avec des objets du domaine public ou dont l'utilisation est autorisée; les textes pédagogiques indicatifs de donnees/objets.json ne s'affichent plus (10 décembre 2026). Au scénario 1 (16 décembre 2026, « Cadre 1 » du tableau de l'équipe « Scénario par objet »; il remplace le parcours d'essai dans les gravures de Parry et les illustrations de Peary, et le scénario 4 « La chasse », tiré le 13 décembre d'une version antérieure du même tableau), la vidéo « Sur le territoire en traîneau » (extrait de 13:40 à 21:16 de la capsule « Des objets spécifiques 3 », sur Vimeo), ses quatre moments et leurs sources : le traîneau et l'attelage, la motoneige et l'avion, les campements et l'iglou, la chasse au phoque et au caribou; sur le site public, cette vidéo, les deux autres extraits Vimeo et une vidéo YouTube, à titre temporaire (voir « Vidéos de tiers »), les photos de la Collection ethnographique (23.5 et 23.3 en haute résolution, 2 400 × 1 600 px, 16 décembre 2026; le couteau 43.10, la pelle 5.2, la lampe 23.43.2 et le kayak 23.47.1, en deux images, en basse résolution, 17 décembre 2026), les gravures de Parry et une photo de Camille Laverdière, par IIIF; les autres sources (œuvres d'autres institutions, extraits de livre, modèles Sketchfab) sont des cartes « Source à venir »; au scénario 2 (13 décembre 2026, tableau de l'équipe « Scénario par objet »), le traîneau jouet en mandibule de caribou (40.1, Collection ethnographique) comme objet de départ, en photo fixe zoomable, avec au minimum toutes les zones et tous les traits du tableau, plus les liens tirés des fiches (14 décembre 2026, à la demande de l'équipe); sur le site public, ses sources du domaine public ou autorisées : photos de la Collection ethnographique, photos de Camille Laverdière par leur manifeste IIIF des Collections spéciales (13 décembre 2026), gravure de Parry, plus deux vidéos YouTube, une vidéo TikTok et quatre extraits Vimeo, à titre temporaire (voir « Vidéos de tiers »); les autres (extraits de livres, œuvres d'autres institutions, modèle Sketchfab) sont des cartes « Source à venir » (la maquette, plus bas, les a toutes); au scénario 3, la carte interactive.

Les scénarios 1 et 2 agissent de la même façon : au départ, l'objet de départ (la vidéo au scénario 1, la photo du traîneau jouet au scénario 2) est au centre. Ses zones (les « points cliquables » du gabarit) agissent comme les détails des cartes : un point toujours visible, coché une fois sa source vue, et la main invite à toucher; toucher une zone ouvre la vignette de sa source, avec son libellé. Quand une source le remplace, la vidéo de départ continue de jouer (16 décembre 2026, à la demande de l'équipe : elle est longue); elle se met en pause devant une source vidéo, pour éviter deux sons en même temps, et reprend devant une autre source ou au retour à l'objet de départ. Le lecteur de l'ONF, qui ne se pilote pas de l'extérieur, est rechargé sans lecture automatique. Au départ, un pictogramme (i) ouvre la carte de l'objet de départ, avec sa notice (textes de l'équipe compris), comme une source; le X la referme (14 décembre 2026). Ce (i) est un bouton comme les autres, en haut à droite de l'image, à gauche du plein écran, au même endroit que celui des cartes; sur une vidéo de départ, dans son coin (15 décembre 2026, à la demande de l'équipe; auparavant, au début de la ligne des moments, à la taille des vignettes). Au retour d'une source, l'objet de départ revient à sa vue d'origine, sans le zoom sur le point touché (15 décembre 2026). Sur l'image de départ, la source en filigrane est en bas à droite et le plein écran en haut à droite, sur les coins de l'image (et non de sa zone, qu'elle ne remplit pas toujours), comme sur les cartes; la barre de zoom (zoom avant, zoom arrière, réinitialiser) reste centrée sur le bas de l'image (15 décembre 2026, à la demande de l'équipe). Objet : celui de l'entrée; vidéo : l'objet `notice_depart` de `scenario-N.json` (scénario 1); sans fiche, pas de pictogramme.

Vidéos insérées : la source en filigrane et le plein écran de la vidéo prennent une bande sous le lecteur. La vidéo d'ouverture démarre avec le son si le navigateur le permet; sinon, sans le son, et « Activer le son » (haut-parleur barré, à gauche de la pause) ou un toucher sur la vidéo le rend. Sans un geste de la personne, Chrome peut refuser le son ([politique de lecture automatique](https://developer.chrome.com/blog/autoplay)); au mur, un navigateur géré peut l'autoriser pour le site (par exemple, la stratégie [AutoplayAllowlist](https://learn.microsoft.com/en-ie/deployedge/microsoft-edge-browser-policies/autoplayallowlist) de Microsoft Edge).

Carte interactive (scénario 3) : pendant ses 5 premières secondes, une invite montre les gestes (une main glisse pour déplacer, deux doigts s'écartent pour zoomer); elle disparaît au premier toucher. Le bouton au pictogramme de panneau, au début de la rangée, fait glisser vers la gauche la boîte du titre et de la question, pour laisser toute la place à la carte; un second toucher la ramène. Après « + » et « − », « Réinitialiser la vue » (même pictogramme que pour l'objet de départ) ramène la carte à sa vue d'ouverture, le Québec au complet : les bornes que la carte se donne dans son index.html. Le 11 décembre 2026, avec l'accord de l'équipe et après une sauvegarde du dossier de la carte (hors du répertoire, sur le poste de développement), deux tailles ont été changées dans `donnees/carte-interactive/index.html` : les pastilles jaunes des grappes d'écoles grandissent selon le nombre d'écoles (30 px pour 1 ou 2, 41 px pour 1 000, au lieu de 22, 28 ou 34 px), et les symboles ponctuels grandissent avec le zoom, en continu, selon une même unité : de 14 px pour le Québec au complet (zoom 5) à 24 px au zoom 13, puis fixe (+1,25 px par niveau, bien moins vite que la carte, qui double à chaque niveau). Le point d'une communauté en a le diamètre (au lieu d'un rayon fixe de 4 px), l'avion la taille, l'école 85 % (au lieu de paliers de 7, 11 et 16 px pour l'école, de 10, 13 et 18 px pour l'avion). Chaque point de communauté a une zone de toucher invisible d'au moins 24 px (WCAG 2.2, critère 2.5.8), et les icônes, une marge de 6 px. Le bouton des couches (pictogramme seul; un X quand ils sont affichés) ajoute les thèmes à la rangée; un thème ouvre ses couches à cocher dans un panneau, que le X, en haut à droite, ferme. Chaque couche cochée y ajoute sa légende, une entrée par rangée, en colonnes, et chaque légende conserve sa largeur : classes en tableau, comme les années des photos obliques, ou villages des orthophotos et de l'imagerie historique (toucher un village y mène la carte; l'année et la source, en texte discret). Le bouton « Décocher toutes les couches » (pictogramme seul : celui des couches, barré) s'affiche à droite des thèmes dès qu'une couche est cochée (déjà le cas à l'ouverture de la carte) : toutes les couches de tous les thèmes sont décochées; le fond de carte reste.

## Utilisation

| Contexte | Ouverture |
| --- | --- |
| Mur | <https://bibudem.github.io/didactique_et_archives/>, dans le navigateur du poste maître, en plein écran |
| Écran 16:9 | Même adresse, avec `?ecran=16x9` |
| Copie locale | `python3 -m http.server` à la racine, puis `http://localhost:8000` |

Paramètres d'adresse :

| Paramètre | Effet |
| --- | --- |
| `?ecran=16x9` | Disposition pour un écran 16:9 (1 920 × 1 080 px) |
| `?texte=44` | Taille de base du texte, en pixels (44 au mur, 16 en 16:9 par défaut) |
| `?echelle=0.5` | Échelle fixe, avec défilement |
| `?grille=1` | Jonctions des écrans du mur |
| `?eviter=3-4` | Aucun contenu important sur les colonnes 3 et 4, rangées 1 et 2 |
| `?scenario=2` | Ouverture directe du scénario 1, 2 ou 3 |
| `?ouverture=0` | Ouverture sans la vidéo d'ouverture |
| `?inactivite=180` | Délai avant le retour à l'accueil, en secondes (180 par défaut) |
| `?parcours=1` | Enregistrement du parcours de l'appareil |
| `?equipe=2` | Nom de l'équipe ou de l'appareil, inscrit dans le parcours |
| `?notices=1` | Vérification de toutes les notices |
| `?edition=1` | Mode édition des parcours |
| `#salle=<identifiant>,<clé>` | Salle Excalidraw de la classe |

### Trois appareils

Chaque équipe ouvre son scénario sur son propre appareil, par exemple `index.html?ecran=16x9&scenario=1&parcours=1&equipe=1`; les trois écrans s'affichent côte à côte au mur. `trois-ecrans.html` simule cette disposition dans un seul navigateur.

Sur des tablettes ou des cellulaires, sans passer par le site en ligne (par exemple pour la maquette, rangée dans `_maquettes/`, que git ignore) : un portable sert le dossier sur le réseau local avec `python3 outils/serveur.py` (par défaut `_maquettes/`, port 8000; il affiche l'adresse à ouvrir), et chaque appareil ouvre `http://<adresse du portable>:8000/maquette-16x9.html`. Contrairement à `python3 -m http.server`, ce serveur accepte les requêtes partielles (en-tête Range), sans lesquelles Safari, sur iPad et sur iPhone, ne lit pas une vidéo servie comme fichier (Apple, *Safari Web Content Guide* : « HTTP servers hosting media files for iOS must support byte-range requests »), et il n'affiche plus d'erreur quand un appareil coupe la connexion. Dans la maquette, les vidéos YouTube passent par le lecteur de YouTube, comme sur le site public (15 décembre 2026, à la demande de l'équipe; du 14 au 15 décembre, elles étaient des fichiers placés à côté d'elle, dans `_maquettes/`). Le lecteur de YouTube joue quand la maquette est servie; ouverte comme fichier, YouTube peut la refuser (erreur 153), la page n'ayant pas d'adresse web. Testé le 14 décembre 2026 avec un cellulaire, sur le réseau sans fil de l'Université : les appareils s'y joignent, et la vidéo d'ouverture (YouTube) joue, avec le son. Le portable doit rester allumé et sur le même réseau; son adresse peut changer d'une connexion à l'autre. Ctrl+C arrête le serveur.

Sur ces appareils (14 décembre 2026) : ni « glisser pour rafraîchir » ni zoom de la page entière au pincement (le zoom des images reste). Si le navigateur recharge quand même la page (manque de mémoire, retour d'une autre application), elle revient au scénario, à la carte ouverte, avec sa notice (17 décembre 2026), et aux zones découvertes : l'adresse les garde (`?scenario=`, `?carte=`, `?vus=`, et l'arbre des décisions : `?arbre=`, `?chemin=`), sans nouvelle entrée dans l'historique; l'accueil les efface. Le retour à l'accueil après 3 minutes sans toucher reste (`?inactivite=` pour l'allonger). Pour ménager la mémoire, les images se dessinent à la taille réellement affichée (densité de l'écran × échelle de la page), et la page réduite ne déborde plus de l'écran (sinon, le navigateur d'un cellulaire élargissait la zone d'affichage à 1 920 px); au mur, rien ne change. Le journal du parcours (`?parcours=1`) note le type d'ouverture de la page (navigation, rechargement ou retour), pour comprendre un retour imprévu à l'accueil.

### Parcours enregistré

Avec `?parcours=1`, la page note chaque geste et son heure dans le navigateur de l'appareil (`localStorage`). « Parcours », dans le menu du coin, le télécharge en CSV, pour l'enseignant, ou en JSON, pour l'analyse. Aucune donnée ne quitte l'appareil, et `?equipe=` ne prend qu'un nom d'équipe, jamais un nom de personne.

### Mode édition

`?edition=1` permet de bâtir les parcours sans modifier les fichiers à la main : ajout d'images des Collections spéciales, placement des éléments, vérification des chemins et exportation des fichiers de `donnees/`. Mode d'emploi : [`guides/mode-edition.md`](guides/mode-edition.md).

## Données

| Fichier | Contenu |
| --- | --- |
| `donnees/objets.json` | Objets : identifiant (lien permanent), manifeste IIIF ou image du site, vues de la photo 360 (`vues_360`), titre court, date ou époque (`date`), texte pédagogique (`texte_pedagogique`; `texte_indicatif: true` : rédigé pour la maquette), contextualisation, thèmes, mots-clés, matériaux et dimensions (`materiaux`, `dimensions`), crédits court et complet (le crédit court s'affiche dans la légende de la carte; la notice affichée vient de l'EDSR, avec les mots-clés du fichier et ceux de l'EDSR), zone de la vignette ronde (`vignette_region` : x,y,largeur,hauteur en pixels de l'image IIIF; sans elle, l'image entière) |
| `donnees/scenarios.json` | Thème (titre de la vidéo d'ouverture et de l'accueil, dans sa bande blanche) et son titre en inuktitut (`theme_inuktitut`), phrase d'accueil (`accueil.texte`), ordre des portes de l'accueil (ordre de la liste; une entrée `"a_venir": true` réserve la place d'un scénario à venir), nom court de chaque scénario, en haut de son image à l'accueil et dans la bande blanche du titre du scénario (`titre_court`; sans lui, le titre du scénario), vidéo d'ouverture (moment d'apparition du titre, `titre_apres`, 10 s; durée, `titre_duree`, 0 : il reste jusqu'à la fin; et du titre en inuktitut, `titre_inuktitut_apres`; vide : avec le titre) et liste des trois scénarios |
| `donnees/scenario-N.json` | Parcours d'un scénario : entrée (`video`, `modele3d`, `image`, `photo360` ou `carte-interactive`), moments de la vidéo (`moments` : `objet`, `timecode` en secondes depuis le début de l'extrait, `libelle`; tirés du tableau de l'équipe, ou produits à partir d'un fichier d'horodatage par `python3 outils/horodatage_vers_webvtt.py <fichier.xlsx> --donnees donnees`), zones de l'objet de départ (`points`), image de départ, éléments de chaque image (`x`, `y`, `libelle`, `vers`), question, sous-question (`sous_question`, sous la question, en texte discret; 17 décembre 2026); vidéo Vimeo (13 décembre 2026) : `video` = `https://vimeo.com/ID/CODE` (CODE : le code `h=` d'une vidéo non répertoriée) et `video_extrait` (`debut`, `fin`, en secondes); vidéo absente : les moments restent, tous visibles |
| `donnees/carte-interactive/` | Carte interactive du scénario 3 (exportation qgis2web), avec ses propres bibliothèques; affichée dans un cadre, où la page ajoute ses styles et sa légende sans modifier aucun de ses fichiers |

Les notices sont lues dans les manifestes IIIF (API Présentation 2.x) des Collections spéciales. Seuls les objets du domaine public ou dont l'utilisation est autorisée apparaissent dans `donnees/`; les vidéos sont seulement insérées par le lecteur de leur service, à titre temporaire, à des fins pédagogiques (voir « Vidéos de tiers »). Les médias des scénarios ne font pas partie du répertoire GitHub.

### Vidéo horodatée d'un scénario

Le lecteur de Vimeo donne son temps (API postMessage) : au scénario 1, les moments suivent le vrai temps de l'extrait, comme avec YouTube (13 décembre 2026). Un film de l'ONF ne donne pas son temps : une minuterie des moments part à l'arrivée. Pour une vidéo déposée dans ce répertoire GitHub :

1. déposer le fichier dans `medias/` (MP4, H.264 et AAC) et inscrire son chemin dans le champ `video` de `donnees/scenario-N.json`;
2. remplir la feuille « Horodatage » du gabarit (vidéo `scenario-N`, début, identifiant de l'objet);
3. lancer `python3 outils/horodatage_vers_webvtt.py <fichier.xlsx> --donnees donnees` : le champ `moments` est remplacé.

La vidéo démarre alors à l'arrivée dans le scénario et chaque vignette apparaît à son temps (essai du 10 décembre 2026 avec une vidéo d'essai locale).

L'accueil s'ajuste au nombre de portes (trois ou quatre). Avec quatre, en 16:9, quatre colonnes égales; au mur, chaque porte occupe deux colonnes d'écrans à partir de la colonne 1, pour que la question commence au bord gauche d'un écran et ne soit jamais coupée par une jonction; la 9e colonne reste libre. Le scénario à venir prendra la place réservée : remplacer son entrée de `scenarios.json` par celle du scénario.

## Structure

```
index.html          page du mur et de l'écran 16:9
trois-ecrans.html   trois pages 16:9 côte à côte
css/mur.css         grille des écrans, zones et états
js/                 états, objet au centre et fil, notices IIIF, vidéo, photo 360, carte interactive, tableau blanc, édition, parcours
lib/                OpenSeadragon, model-viewer et leurs licences
donnees/            objets, scénarios et carte interactive
medias/             photos des sources des scénarios 1 et 2, images de l'accueil, gabarit d'horodatage (Excel)
guides/             guides d'utilisation
outils/             gabarit du tableau blanc; horodatage (Excel) vers WebVTT et vers les moments des scénarios; assemblage de la maquette autonome
```

### Cartes sans image

Depuis le 13 décembre 2026, une source peut être autre chose qu'une image (`type` dans `donnees/objets.json`) :

| Type | Carte | Données |
| --- | --- | --- |
| `texte` | extrait d'ouvrage, un à la fois, en gros caractères, sa référence en dessous; des points pour passer au suivant | `extraits` : liste de textes |
| `video` | lecteur YouTube ou Vimeo, seulement l'extrait, lu au toucher de son bouton de lecture; lecteur TikTok, toute la vidéo, dans une carte verticale (9:16) | `video` : `service` (`youtube`, `vimeo` ou `tiktok`), `id`, `debut` et `fin` en secondes (YouTube et Vimeo); `h` : code d'une vidéo Vimeo non répertoriée; maquette seulement (14 décembre 2026) : `service` `fichier`, `fichier` (copie locale placée à côté de la maquette), `debut`, `fin` |
| `sketchfab` | modèle 3D en ligne, manipulable dans la carte | `sketchfab` : identifiant du modèle |
| `a_venir` | « Source à venir » : source dont la diffusion sur le site public n'est pas encore autorisée | aucune |

Source à plusieurs images (16 décembre 2026, tableau de l'équipe : cinq dessins présentés comme une seule source qu'on fait défiler) : `images` (liste de fichiers; `null` : image à venir) à la place de `image`. Des points, au bas de l'image, passent d'une image à l'autre; un élément porte `image` (rang de l'image où il se trouve), sinon il est sur toutes les images. La source a une seule notice.

Sans image où poser des détails, leurs éléments (sans `x` ni `y`) deviennent des vignettes rondes sous le contenu; la notice est intégrée à la carte, comme pour une image. Les textes de l'équipe (`texte_pedagogique`, `contextualisation`, `credit`, `epoque`) s'affichent dans la notice, sauf ceux rédigés pour tester la maquette (`texte_indicatif: true`). `epoque` : l'époque représentée, la partie après « / » du champ « Date de la source / époque représentée » des fiches (14 décembre 2026). Notice de l'EDSR : les notes de l'équipe remplacent les notes vides du manifeste; s'y ajoutent l'époque représentée et, si le manifeste n'a pas de source, le crédit complet de la fiche (14 décembre 2026). Le mode édition ne modifie pas encore les éléments de ces cartes.

## Maquette autonome (hors GitHub)

Pour montrer les scénarios complets sans diffuser de sources non autorisées, la maquette est un seul fichier HTML qui ne va jamais dans le répertoire GitHub (13 décembre 2026, à la demande de l'équipe). Elle se fait en parallèle du site : même code, plus des « compléments » rangés dans un dossier à côté du répertoire, `../maquette_didactique/` (données et images non autorisées, mêmes chemins que le site).

```
python3 outils/assembler.py --complements ../maquette_didactique              # mur (16:3)
python3 outils/assembler.py --complements ../maquette_didactique --ecran 16x9 # écran 16:9
```

Les fichiers `maquette-16x3.html` et `maquette-16x9.html` s'écrivent dans le dossier des compléments, jamais dans le répertoire (l'outil le refuse). Ils s'ouvrent sans serveur; une connexion Internet reste nécessaire pour les images IIIF et les lecteurs YouTube, Vimeo et Sketchfab. Ouverte en fichier local, une page n'envoie pas d'en-tête Referer, et YouTube refuse la lecture (erreur 153, voir `js/video.js`) : pour les vidéos YouTube, ouvrir la maquette par un serveur local (`python3 -m http.server 8000` dans le dossier des compléments, puis `http://localhost:8000/maquette-16x9.html`). La carte interactive y est celle du site public, sans l'habillage du mur.

## Hébergement

Site statique, sans traitement côté serveur, publié par GitHub Pages à partir de la branche `main`, à <https://bibudem.github.io/didactique_et_archives/>. L'hébergement par les bibliothèques de l'Université de Montréal, à partir de ce répertoire GitHub, est prévu. La page lit aussi :

- les manifestes et les images IIIF des Collections spéciales (`collections-speciales.bib.umontreal.ca`, `cantaloupe.bib.umontreal.ca`);
- la salle Excalidraw (`excalidraw.com`);
- les lecteurs de YouTube (vidéo d'ouverture, une source du scénario 1, deux sources du scénario 2), de Vimeo (extraits de la capsule « Des objets spécifiques 3 », scénarios 1 et 2) et de TikTok (une source du scénario 2, lecteur officiel, carte verticale; 13 décembre 2026), insérés sans copie hébergée (`youtube.com`, `player.vimeo.com`, `tiktok.com`; voir « Vidéos de tiers »); dans la maquette seulement, celui de Sketchfab (`sketchfab.com`);
- les fonds et les services de la carte interactive du scénario 3, nommés par son bouton « Sources ».

GitHub Pages fait conserver chaque fichier 10 minutes par le navigateur (`Cache-Control: max-age=600`). Pour qu'un rechargement ordinaire montre aussitôt une mise à jour publiée, `index.html` donne un numéro de version aux styles et aux scripts (`?v=`), à changer à chaque mise à jour; les fichiers de données sont revalidés à chaque lecture. Une page ouverte avant ce changement se met à jour par un rechargement forcé (Chrome : Cmd+Maj+R; Safari : Cmd+Option+R) ou après 10 minutes.

## Licence

Le code est sous licence MIT ([`LICENSE`](LICENSE)).

La licence ne s'applique pas aux contenus des collections (images, notices, manifestes), lus en ligne et soumis aux droits de leurs détenteurs, ni aux bibliothèques de `lib/`, qui conservent leur propre licence.

### Vidéos de tiers

Ces vidéos ne sont pas hébergées dans ce répertoire GitHub : le site les insère par le lecteur de leur service, à titre temporaire et à des fins pédagogiques, en s'appuyant sur l'article 29.5 de la *Loi sur le droit d'auteur* (L.R.C. 1985, ch. C-42), selon la décision de l'équipe du 13 décembre 2026. Cet article vise les représentations faites dans les locaux d'un établissement d'enseignement, à des fins pédagogiques et sans but lucratif, devant un auditoire formé principalement d'élèves et d'enseignants (ministère de l'Éducation et de l'Enseignement supérieur du Québec, *Les exceptions à la Loi sur le droit d'auteur en milieu scolaire*, juin 2016). Chaque vidéo porte son crédit dans sa notice; les autorisations des détenteurs restent à confirmer.

| Vidéo | Détenteur | Service | Usage |
|---|---|---|---|
| *Ivakkak: the Return of the Inuit Dog* (2020) | tigris sakda | YouTube | Vidéo d'ouverture |
| *#TheMoment competitors set off on Nunavut's week-long dog sled quest* (2025) | CBC News: The National | YouTube | Scénario 1 (16 décembre 2026, tableau de l'équipe) |
| *Canadian government apologizes for past slaughter of Inuit sled dogs* (2024) | CBC News: The National | YouTube | Scénario 2 |
| *Repatriation: Why cultural items are returning to their original home* (2025) | CBC Kids News | YouTube | Scénario 2 |
| Reportage sur Sophia Johnston, adolescente inuk de Rankin Inlet (CBC Radio, *Unreserved*, 2026) | CBC News | TikTok | Scénario 2 (13 décembre 2026, à la demande de l'équipe) |
| *Des objets spécifiques 3*, capsule des rencontres au cœur de la Collection ethnographique (sept extraits) | La Boîte Rouge VIF | Vimeo (vidéo non répertoriée) | Scénario 1 (entrée et deux extraits) et scénario 2 (quatre extraits) |

## Crédits

- OpenSeadragon 4.1.1, licence BSD à 3 clauses.
- model-viewer 4.4.0, licence Apache 2.0.
- Vidéo d'ouverture, temporaire, insérée par le lecteur de YouTube à des fins pédagogiques : tigris sakda (2020), *Ivakkak: the Return of the Inuit Dog*.
- Objet de départ du scénario 2 : modèle de traîneau (toy dog sled), Netsilingmiut, Kugaaruk (Pelly Bay), recueilli par Asen Balikci; Collection ethnographique, Université de Montréal, 40.1. Crédits des autres sources du scénario dans leurs notices.
- Carte interactive du scénario 3 : Les bibliothèques de l'Université de Montréal (2026), avec QGIS et qgis2web; sources des couches dans la carte (bouton « Sources »); composants et licences dans [`LICENSE`](LICENSE).
- Thème et scénarios : proposition d'Alice Billoux (2026).
