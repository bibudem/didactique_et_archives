# Mur de visualisation : Didactique et archives patrimoniales

Page web statique qui présente des objets des collections patrimoniales de l'Université de Montréal sur le mur de visualisation du laboratoire : 27 écrans de 1 280 × 720 px, en 9 colonnes et 3 rangées, soit 11 520 × 2 160 px. La page s'affiche aussi sur un écran 16:9.

Projet de la Faculté des sciences de l'éducation, en collaboration avec les Bibliothèques de l'Université de Montréal.

## Fonctionnement

Une personne choisit un scénario, puis construit un parcours en touchant des images. Chaque image porte de un à trois éléments; chaque élément mène à une autre image liée par le geste, l'objet, le lieu ou l'usage.

| Zone | Écrans | Contenu |
| --- | --- | --- |
| Parcours | Colonnes 1 à 6, rangées 1 et 2 | Pile de cartes du parcours; titre et question du scénario |
| Notice | Colonnes 7 à 9, rangées 1 et 2 | Notice de l'objet, en deux niveaux : texte pédagogique, puis « Source »; sans image, déjà sur la pile ou dans l'entrée |
| Bas | Colonnes 1 à 9, rangée 3 | Vidéo ou entrée du scénario, rangée de commandes, ligne du temps des choix, tableau blanc |

| État | Déclencheur | Effet |
| --- | --- | --- |
| Ouverture | Ouverture de la page | Vidéo d'ouverture, puis le thème |
| Accueil | Fin de la vidéo, ou « Accueil » | Les trois scénarios |
| Scénario | Toucher un scénario | Vidéo ou objet de départ (photo 360), puis la pile de cartes; au scénario 3, la carte interactive sur toute la page |
| Tableau blanc | « Tableau blanc » | Salle Excalidraw, dans une fenêtre à part |
| Plein écran | Icône de plein écran | Image, modèle 3D ou vidéo au premier plan, avec zoom |

Principes du parcours :

- les commandes sont regroupées en bas à gauche, dans une rangée à droite du menu du coin : flèches de la pile, plein écran, « Source » de la notice; l'enseignant n'a pas à se déplacer;
- chaque zone d'une image est une vignette ronde, sans numéro, qui montre l'objet où elle mène; la toucher pose l'image liée sur la pile. Les vignettes sont rangées en colonne sur le côté droit de l'image, dans l'ordre de hauteur de leur endroit; un trait fin relie chacune à un petit point posé sur l'endroit qu'elle désigne (en mode édition, la vignette reste sur son endroit). Une zone sans source liée (droits à confirmer, par exemple) n'apparaît pas;
- les vignettes de la carte du dessus s'affichent au premier toucher de l'image (avant, une main animée indique qu'elle se touche), puis restent;
- la notice de la carte du dessus s'ouvre au premier toucher, puis d'elle-même à chaque choix. Elle est courte : le titre court et le texte pédagogique, puis, avec « Source », la contextualisation et la référence complète, dont le permalien mène à la notice des Collections spéciales; le tableau de la notice et les mots-clés ne s'affichent plus;
- « Source » est activé par défaut et le reste d'une image à l'autre; le désactiver dégage la notice;
- une image ne revient jamais deux fois dans le même fil;
- les flèches de la pile ramènent aux cartes précédentes; un nouveau choix remplace les cartes qui suivaient;
- la ligne du temps (constellation) reste vide jusqu'au premier choix; ensuite, elle montre le fil des choix, en vignettes sans numéro, et les chemins non choisis des cartes précédentes; jamais les choix à venir, qui se découvrent sur l'image.

Scénarios : la structure suit le gabarit des sources des scénarios; pour essayer la maquette, le contenu est à titre indicatif, avec des objets du domaine public ou dont l'utilisation est autorisée, et des textes pédagogiques marqués « Texte indicatif ». Au scénario 1, un parcours dans les gravures de Parry (1824) et les illustrations de Peary (1894); au scénario 2, une photo 360 (poupée 5.25, Collection ethnographique) comme objet de départ, puis un parcours qui commence par les traîneaux de Parry (1824); au scénario 3, la carte interactive.

Les scénarios 1 et 2 agissent de la même façon : au départ, l'objet de départ (la vidéo au scénario 1, la photo 360 au scénario 2) s'affiche en grand, par-dessus le reste, sans point ni vignette. Le X, à gauche de la rangée, le ferme : il reprend sa place en bas à gauche, et la pile prend la place, avec sa carte de départ. Touché alors qu'il est réduit, il revient en grand. Le lecteur de l'ONF est une page d'un autre site : la page repère son toucher à la perte de son propre focus.

Vidéos insérées : le lecteur de l'ONF garde son titre et ses commandes; la rangée et la source en filigrane prennent une bande sous le lecteur. La vidéo d'ouverture démarre avec le son si le navigateur le permet; sinon, sans le son, et « Activer le son » (haut-parleur barré, à gauche de la pause) ou un toucher sur la vidéo le rend. Sans un geste de la personne, Chrome peut refuser le son ([politique de lecture automatique](https://developer.chrome.com/blog/autoplay)); au mur, un navigateur géré peut l'autoriser pour le site (par exemple, la stratégie [AutoplayAllowlist](https://learn.microsoft.com/en-ie/deployedge/microsoft-edge-browser-policies/autoplayallowlist) de Microsoft Edge).

Carte interactive (scénario 3) : « Couches » ajoute les thèmes à la rangée; un thème ouvre ses couches à cocher dans un panneau, que le X, en haut à droite, ferme. « Réinitialiser » s'affiche dès qu'une couche est cochée (déjà le cas à l'ouverture de la carte) : toutes les couches de tous les thèmes sont décochées; le fond de carte reste.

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
| `?parcours=1` | Enregistrement du parcours de l'appareil |
| `?equipe=2` | Nom de l'équipe ou de l'appareil, inscrit dans le parcours |
| `?notices=1` | Vérification de toutes les notices |
| `?edition=1` | Mode édition des parcours |
| `#salle=<identifiant>,<clé>` | Salle Excalidraw de la classe |

### Trois appareils

Chaque équipe ouvre son scénario sur son propre appareil, par exemple `index.html?ecran=16x9&scenario=1&parcours=1&equipe=1`; les trois écrans s'affichent côte à côte au mur. `trois-ecrans.html` simule cette disposition dans un seul navigateur.

### Parcours enregistré

Avec `?parcours=1`, la page note chaque geste et son heure dans le navigateur de l'appareil (`localStorage`). « Parcours », dans le menu du coin, le télécharge en CSV, pour l'enseignant, ou en JSON, pour l'analyse. Aucune donnée ne quitte l'appareil, et `?equipe=` ne prend qu'un nom d'équipe, jamais un nom de personne.

### Mode édition

`?edition=1` permet de bâtir les parcours sans modifier les fichiers à la main : ajout d'images des Collections spéciales, placement des éléments, vérification des chemins et exportation des fichiers de `donnees/`. Mode d'emploi : [`guides/mode-edition.md`](guides/mode-edition.md).

## Données

| Fichier | Contenu |
| --- | --- |
| `donnees/objets.json` | Objets : identifiant (lien permanent), manifeste IIIF ou image du site, vues de la photo 360 (`vues_360`), titre court, texte pédagogique (`texte_pedagogique`), contextualisation, thèmes, mots-clés, crédits |
| `donnees/scenarios.json` | Thème, vidéo d'ouverture et liste des trois scénarios |
| `donnees/scenario-N.json` | Parcours d'un scénario : entrée (`video`, `modele3d`, `image`, `photo360` ou `carte-interactive`), zones de l'objet de départ (`points`), image de départ, éléments de chaque image (`x`, `y`, `libelle`, `vers`), question |
| `donnees/carte-interactive/` | Carte interactive du scénario 3 (exportation qgis2web), avec ses propres bibliothèques; affichée dans un cadre, où la page ajoute ses styles et sa légende sans modifier aucun de ses fichiers |

Les notices sont lues dans les manifestes IIIF (API Présentation 2.x) des Collections spéciales. Seuls les objets du domaine public ou dont l'utilisation est autorisée apparaissent dans `donnees/`; les deux vidéos (ouverture et scénario 1) sont seulement insérées par le lecteur de leur site, à titre temporaire, à des fins pédagogiques (*Loi sur le droit d'auteur*, art. 29.5). Les médias des scénarios ne font pas partie du répertoire GitHub.

## Structure

```
index.html          page du mur et de l'écran 16:9
trois-ecrans.html   trois pages 16:9 côte à côte
css/mur.css         grille des écrans, zones et états
js/                 états, rangée de commandes, pile de cartes, notices IIIF, vidéo, photo 360, carte interactive, tableau blanc, édition, parcours
lib/                OpenSeadragon, model-viewer et leurs licences
donnees/            objets, scénarios et carte interactive
medias/             pistes WebVTT de test, photos de l'objet de départ du scénario 2, images de l'accueil
guides/             guides d'utilisation
outils/             gabarit du tableau blanc, conversion WebVTT
```

## Hébergement

Site statique, sans traitement côté serveur, publié par GitHub Pages à partir de la branche `main`, à <https://bibudem.github.io/didactique_et_archives/>. L'hébergement par les Bibliothèques de l'Université de Montréal, à partir de ce répertoire GitHub, est prévu. La page lit aussi :

- les manifestes et les images IIIF des Collections spéciales (`collections-speciales.bib.umontreal.ca`, `cantaloupe.bib.umontreal.ca`);
- la salle Excalidraw (`excalidraw.com`);
- le lecteur de YouTube, pour la vidéo d'ouverture, et celui de l'ONF, pour le film du scénario 1, insérés sans copie hébergée (`youtube.com`, `nfb.ca`);
- les fonds et les services de la carte interactive du scénario 3, nommés par son bouton « Sources ».

## Licence

Le code est sous licence MIT ([`LICENSE`](LICENSE)).

La licence ne s'applique pas aux contenus des collections (images, notices, manifestes), lus en ligne et soumis aux droits de leurs détenteurs, ni aux bibliothèques de `lib/`, qui conservent leur propre licence.

## Crédits

- OpenSeadragon 4.1.1, licence BSD à 3 clauses.
- model-viewer 4.4.0, licence Apache 2.0.
- Vidéo d'ouverture, temporaire, insérée par le lecteur de YouTube à des fins pédagogiques : tigris sakda (2020), *Ivakkak: the Return of the Inuit Dog*.
- Film du scénario 1, temporaire, inséré par le lecteur de l'ONF à des fins pédagogiques : Office national du film du Canada, *Qimmiq: Canada's Arctic Dog*.
- Objet de départ indicatif du scénario 2 : poupée, Netsilingmiut, Kugaaruk (Pelly Bay), recueillie par Asen Balikci; Collection ethnographique, Université de Montréal, 5.25.
- Carte interactive du scénario 3 : Les bibliothèques de l'Université de Montréal (2026), avec QGIS et qgis2web; sources des couches dans la carte (bouton « Sources »); composants et licences dans [`LICENSE`](LICENSE).
- Thème et scénarios : proposition d'Alice Billoux (2026).
