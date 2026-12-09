# Mur de visualisation : Didactique et archives patrimoniales

Page web statique qui présente des objets des collections patrimoniales de l'Université de Montréal sur le mur de visualisation du laboratoire : 27 écrans de 1 280 × 720 px, en 9 colonnes et 3 rangées, soit 11 520 × 2 160 px. La page s'affiche aussi sur un écran 16:9.

Projet de la Faculté des sciences de l'éducation, en collaboration avec les Bibliothèques de l'Université de Montréal.

## Fonctionnement

Une personne choisit un scénario, puis construit un parcours en touchant des images. Chaque image porte de un à trois éléments; chaque élément mène à une autre image liée par le geste, l'objet, le lieu ou l'usage.

| Zone | Écrans | Contenu |
| --- | --- | --- |
| Parcours | Colonnes 1 à 6, rangées 1 et 2 | Pile de cartes du parcours; titre et question du scénario |
| Notice | Colonnes 7 à 9, rangées 1 et 2 | Image et description de l'objet, lues dans son manifeste IIIF |
| Bas | Colonnes 1 à 9, rangée 3 | Vidéo ou entrée du scénario, ligne du temps des choix, tableau blanc |

| État | Déclencheur | Effet |
| --- | --- | --- |
| Ouverture | Ouverture de la page | Vidéo d'ouverture, puis le thème |
| Accueil | Fin de la vidéo, ou « Accueil » | Les trois scénarios |
| Scénario | Toucher un scénario | Vidéo ou entrée du scénario, puis la pile de cartes; au scénario 3, la carte interactive sur toute la page |
| Tableau blanc | « Tableau blanc » | Salle Excalidraw, dans une fenêtre à part |
| Plein écran | Icône de plein écran | Image, modèle 3D ou vidéo au premier plan, avec zoom |

Principes du parcours :

- toucher une image ouvre sa notice et affiche ses éléments; toucher un élément pose l'image liée sur la pile;
- une image ne revient jamais deux fois dans le même fil;
- les flèches de la pile ramènent aux cartes précédentes; un nouveau choix remplace les cartes qui suivaient;
- la ligne du temps montre le fil des choix et les chemins possibles.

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
| `donnees/objets.json` | Objets : identifiant (lien permanent), manifeste IIIF, titre court, thèmes, mots-clés, crédits |
| `donnees/scenarios.json` | Thème, vidéo d'ouverture et liste des trois scénarios |
| `donnees/scenario-N.json` | Parcours d'un scénario : image de départ, éléments de chaque image (`x`, `y`, `libelle`, `vers`), entrée, question |
| `donnees/carte-interactive/` | Carte interactive du scénario 3 (exportation qgis2web), affichée telle quelle dans un cadre |

Les notices sont lues dans les manifestes IIIF (API Présentation 2.x) des Collections spéciales. Seuls les objets du domaine public ou dont l'utilisation est autorisée apparaissent dans `donnees/`. Les médias des scénarios ne font pas partie du répertoire GitHub.

## Structure

```
index.html          page du mur et de l'écran 16:9
trois-ecrans.html   trois pages 16:9 côte à côte
css/mur.css         grille des écrans, zones et états
js/                 états, pile de cartes, notices IIIF, vidéo, carte comparative, tableau blanc, édition, parcours
lib/                OpenSeadragon, model-viewer, Leaflet et leurs licences
donnees/            objets, scénarios et carte interactive
medias/             pistes WebVTT de test, image de l'accueil du scénario 3
guides/             guides d'utilisation
outils/             gabarit du tableau blanc, conversion WebVTT
```

## Hébergement

Site statique, sans traitement côté serveur, publié par GitHub Pages à partir de la branche `main`, à <https://bibudem.github.io/didactique_et_archives/>. L'hébergement par les Bibliothèques de l'Université de Montréal, à partir de ce répertoire GitHub, est prévu. La page lit aussi :

- les manifestes et les images IIIF des Collections spéciales (`collections-speciales.bib.umontreal.ca`, `cantaloupe.bib.umontreal.ca`);
- la salle Excalidraw (`excalidraw.com`);
- les tuiles d'OpenStreetMap, pour la carte comparative du scénario 2;
- les fonds et les services de la carte interactive du scénario 3, nommés par son bouton « Sources ».

## Licence

Le code est sous licence MIT ([`LICENSE`](LICENSE)).

La licence ne s'applique pas aux contenus des collections (images, notices, manifestes), lus en ligne et soumis aux droits de leurs détenteurs, ni aux bibliothèques de `lib/`, qui conservent leur propre licence.

## Crédits

- OpenSeadragon 4.1.1, licence BSD à 3 clauses.
- model-viewer 4.4.0, licence Apache 2.0.
- Leaflet 1.9.4, licence BSD à 2 clauses.
- Tuiles de la carte comparative : © les contributeurs d'OpenStreetMap, données sous licence ODbL.
- Coordonnées des lieux : Base de données toponymiques du Canada, Ressources naturelles Canada.
- Carte interactive du scénario 3 : Les bibliothèques de l'Université de Montréal (2026), avec QGIS et qgis2web; sources des couches dans la carte (bouton « Sources »); composants et licences dans [`LICENSE`](LICENSE).
- Thème et scénarios : proposition d'Alice Billoux (2026).
