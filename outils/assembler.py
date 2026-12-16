#!/usr/bin/env python3
"""Produit la maquette autonome : un seul fichier HTML, à ouvrir sans serveur web, qui ne va pas dans le répertoire GitHub.

Usage (depuis la racine du répertoire) :
    python3 outils/assembler.py --complements ../maquette_didactique [--ecran 16x9] [sortie.html]

Rétabli le 13 décembre 2026, à la demande de l'équipe (retiré le 8 décembre au profit de GitHub Pages) : la maquette
montre les scénarios complets, y compris les sources que le site public n'a pas le droit de diffuser. Deux versions en
parallèle :
- le site web (index.html et les fichiers du répertoire GitHub) : seulement les sources du domaine public ou autorisées;
- la maquette : le site, plus les « compléments », un dossier hors du répertoire GitHub qui reprend la même structure :
    donnees/objets.json          objets ajoutés au site, ou qui remplacent ceux du site (même identifiant);
    donnees/scenarios.json       si présent : se fusionne à celui du site (chaque scénario, par identifiant, reçoit les
                                 champs donnés; un scénario absent du site s'ajoute);
    donnees/scenario-N.json      si présent : remplace celui du site;
    medias/...                   images et autres fichiers que ces objets désignent (chemins relatifs au dossier).
Sortie par défaut : maquette-16x3.html (mur, 16:3), ou maquette-16x9.html avec --ecran 16x9, dans le dossier des
compléments, jamais dans le répertoire GitHub.
Le fichier intègre la feuille de style, les scripts, les bibliothèques de lib/, les fichiers de donnees/, les pistes
WebVTT, les vidéos et les images locales (en adresses data:). Une vidéo désignée par un nom de fichier seul (ex. kywyyiiMjOA.mp4)
n'est pas intégrée : elle se place à côté de la maquette, servie par outils/serveur.py (14 décembre 2026). Les manifestes et les images de l'EDSR restent lus par IIIF,
et les vidéos YouTube, Vimeo, TikTok et Sketchfab par leurs lecteurs : une connexion Internet est nécessaire. La carte
interactive (scénario 3) s'ouvre depuis le site public, sans l'habillage du mur (une page d'un autre site ne se modifie pas).
Python 3 seulement, sans module externe.
"""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
CARTE_EN_LIGNE = "https://bibudem.github.io/didactique_et_archives/donnees/carte-interactive/index.html"
COMPLEMENTS = None   # dossier des compléments (Path), fixé par main()


def trouver(chemin):
    """Fichier d'un chemin relatif : d'abord dans les compléments, puis dans le répertoire."""
    chemin = chemin.split("?")[0]
    if COMPLEMENTS and (COMPLEMENTS / chemin).is_file():
        return COMPLEMENTS / chemin
    if (RACINE / chemin).is_file():
        return RACINE / chemin
    return None


def lire(chemin):
    f = trouver(chemin)
    if not f:
        raise FileNotFoundError(chemin)
    return f.read_text(encoding="utf-8")


def sur(texte):
    """Rend des données JSON sûres dans un élément <script>."""
    return texte.replace("</", "<\\/")


def sur_script(texte):
    """Rend un script sûr dans un élément <script> : seule la séquence </script est neutralisée."""
    return re.sub(r"</(script)", r"<\\/\1", texte, flags=re.I)


def data_uri(chemin, type_defaut):
    f = trouver(chemin)
    type_ = mimetypes.guess_type(str(f))[0] or type_defaut
    return f"data:{type_};base64," + base64.b64encode(f.read_bytes()).decode("ascii")


def objets_fusionnes():
    """Objets du site, puis ceux des compléments (ajoutés, ou à la place de ceux du site qui ont le même identifiant)."""
    objets = json.loads((RACINE / "donnees/objets.json").read_text(encoding="utf-8"))
    f = COMPLEMENTS / "donnees/objets.json" if COMPLEMENTS else None
    if f and f.is_file():
        index = {o["id"]: i for i, o in enumerate(objets)}
        for o in json.loads(f.read_text(encoding="utf-8")):
            if o["id"] in index:
                objets[index[o["id"]]] = o
            else:
                objets.append(o)
    return objets


def scenarios_fusionnes():
    """scenarios.json du site, avec les champs que les compléments donnent pour chaque scénario (même identifiant)."""
    scenarios = json.loads((RACINE / "donnees/scenarios.json").read_text(encoding="utf-8"))
    f = COMPLEMENTS / "donnees/scenarios.json" if COMPLEMENTS else None
    if f and f.is_file():
        ajout = json.loads(f.read_text(encoding="utf-8"))
        liste = scenarios.setdefault("scenarios", [])
        index = {sc.get("id"): sc for sc in liste}
        for sc in ajout.pop("scenarios", []):
            if sc.get("id") in index:
                index[sc["id"]].update(sc)
            else:
                liste.append(sc)
        scenarios.update(ajout)
    return scenarios


def assembler(ecran):
    """Page autonome (texte HTML) : 16:3, ou 16:9 avec ecran="16x9"."""
    page = lire("index.html")
    integre = {}
    scenarios = scenarios_fusionnes()
    integre["donnees/scenarios.json"] = scenarios
    objets = objets_fusionnes()
    integre["donnees/objets.json"] = objets
    # fichiers que désignent les objets : image, vignette, modèle 3D, vues de la photo 360, images d'une source à plusieurs
    # images (16 décembre 2026)
    for o in objets:
        chemins = [o.get(c) for c in ("image", "vignette", "modele3d")] + list(o.get("vues_360") or []) + list(o.get("images") or [])
        for c in filter(None, chemins):
            if c.startswith(("http://", "https://")):
                continue
            if trouver(c):
                integre[c] = data_uri(c, "model/gltf-binary" if c.endswith(".glb") else "image/jpeg")
            else:
                print(f"avertissement : {c} absent (objet {o['id']}), non intégré", file=sys.stderr)
    medias = []
    intro = scenarios.get("ouverture") or {}
    medias.append(intro.get("video"))
    textes = [intro.get("sous_titres")]
    for sc in scenarios.get("scenarios", []):
        if sc.get("fichier"):
            s = json.loads(lire(sc["fichier"]))
            ent = s.get("entree") or {}
            if isinstance(ent, dict) and ent.get("type") == "carte-interactive":
                ent["page"] = CARTE_EN_LIGNE   # la carte du site public (son dossier pèse 45 Mo)
            integre[sc["fichier"]] = s
            medias.append(s.get("video"))
            textes += [s.get("sous_titres"), s.get("horodatage")]
        img = sc.get("image")
        if img and not img.startswith(("http://", "https://")) and trouver(img):
            integre[img] = data_uri(img, "image/jpeg")
    for t in filter(None, textes):
        if trouver(t):
            integre[t] = lire(t)
    for m in filter(None, medias):
        if m.startswith(("http://", "https://")):   # vidéo en ligne (YouTube, ONF) : lue par le réseau, non intégrée
            continue
        if not trouver(m):
            if "/" not in m:   # vidéo à côté de la maquette (14 décembre 2026) : lue par outils/serveur.py, non intégrée
                print(f"vidéo à côté de la maquette : {m} (à placer dans le même dossier)")
            else:
                print(f"avertissement : {m} absent, non intégré", file=sys.stderr)
            continue
        integre[m] = data_uri(m, "video/mp4")

    # feuilles de style
    page, n = re.subn(r'<link rel="stylesheet" href="([^"]+)">',
                      lambda m: "<style>\n" + lire(m.group(1)) + "\n</style>", page)
    assert n >= 1, "feuille de style introuvable dans index.html"
    # scripts, précédés des fichiers intégrés
    scripts = re.findall(r'<script src="([^"]+)"></script>', page)
    assert scripts, "scripts introuvables dans index.html"
    bloc = "<script>window.MUR_INTEGRE = " + sur(json.dumps(integre, ensure_ascii=False)) + ";"
    if ecran:
        bloc += " window.MUR_ECRAN = " + json.dumps(ecran) + ";"
    bloc += "</script>\n"
    for s in scripts:
        bloc += "<script>/* " + s.split("?")[0] + " */\n" + sur_script(lire(s)) + "\n</script>\n"
    debut = page.index('<script src="' + scripts[0] + '">')
    fin = page.index("</script>", page.index('<script src="' + scripts[-1] + '">')) + len("</script>")
    page = page[:debut] + bloc + page[fin:]
    page = page.replace("<title>", "<title>[maquette" + (", 16:9" if ecran else "") + "] ", 1)
    return page


def main():
    global COMPLEMENTS
    args = sys.argv[1:]
    if "--complements" not in args:
        sys.exit("--complements <dossier> : dossier des compléments, hors du répertoire GitHub (voir l'en-tête)")
    i = args.index("--complements")
    COMPLEMENTS = Path(args[i + 1]).expanduser().resolve()
    del args[i:i + 2]
    if RACINE in COMPLEMENTS.parents or COMPLEMENTS == RACINE:
        sys.exit("le dossier des compléments doit être hors du répertoire GitHub")
    ecran = None
    if "--ecran" in args:
        i = args.index("--ecran")
        ecran = args[i + 1] if i + 1 < len(args) else None
        if ecran != "16x9":
            sys.exit("--ecran : seule la valeur 16x9 est prévue")
        del args[i:i + 2]
    sortie = Path(args[0]) if args else COMPLEMENTS / ("maquette-16x9.html" if ecran else "maquette-16x3.html")
    if RACINE in sortie.resolve().parents:
        sys.exit("la maquette ne s'écrit pas dans le répertoire GitHub")
    sortie.write_text(assembler(ecran), encoding="utf-8")
    print(f"{sortie} : {sortie.stat().st_size / 1e6:.1f} Mo")


if __name__ == "__main__":
    main()
