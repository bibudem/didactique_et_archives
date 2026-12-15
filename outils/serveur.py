#!/usr/bin/env python3
"""Sert un dossier sur le réseau local, pour les tablettes et les cellulaires (14 décembre 2026).

Comme « python3 -m http.server », mais avec les requêtes partielles (en-tête Range) : Safari, sur iPad et sur iPhone, ne
lit une vidéo que si le serveur les accepte (« HTTP servers hosting media files for iOS must support byte-range requests »,
Apple, Safari Web Content Guide). Une connexion coupée par l'appareil (page rechargée) ne s'affiche plus en erreur.

Usage (depuis la racine du répertoire) :
    python3 outils/serveur.py                 le dossier _maquettes, port 8000
    python3 outils/serveur.py <dossier> [port]
Ctrl+C arrête le serveur. Tant qu'il tourne, le dossier est lisible par tout appareil du même réseau.
Python 3 seulement, sans module externe.
"""
import functools
import http.server
import os
import re
import socket
import sys
from pathlib import Path


class Gestionnaire(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"   # requêtes partielles et connexions maintenues, comme Safari les attend

    def send_head(self):
        plage = self.headers.get("Range")
        chemin = self.translate_path(self.path)
        if not plage or os.path.isdir(chemin):
            return super().send_head()
        try:
            f = open(chemin, "rb")
        except OSError:
            self.send_error(404, "Fichier introuvable")
            return None
        taille = os.fstat(f.fileno()).st_size
        m = re.fullmatch(r"bytes=(\d*)-(\d*)", plage.strip())
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                debut = int(m.group(1))
                fin = min(int(m.group(2)), taille - 1) if m.group(2) else taille - 1
            else:   # « bytes=-N » : les N derniers octets
                debut, fin = max(0, taille - int(m.group(2))), taille - 1
            if debut <= fin < taille:
                self.send_response(206)
                self.send_header("Content-Type", self.guess_type(chemin))
                self.send_header("Content-Range", f"bytes {debut}-{fin}/{taille}")
                self.send_header("Content-Length", str(fin - debut + 1))
                self.end_headers()
                f.seek(debut)
                self.reste = fin - debut + 1
                return f
        f.close()
        self.send_response(416)
        self.send_header("Content-Range", f"bytes */{taille}")
        self.send_header("Content-Length", "0")
        self.end_headers()
        return None

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def copyfile(self, source, sortie):
        reste, self.reste = getattr(self, "reste", None), None
        if reste is None:
            return super().copyfile(source, sortie)
        while reste > 0:
            bloc = source.read(min(1 << 16, reste))
            if not bloc:
                break
            sortie.write(bloc)
            reste -= len(bloc)

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass   # l'appareil a coupé la connexion (page rechargée, vidéo déplacée) : rien d'anormal


class Serveur(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        if isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError)):
            return
        super().handle_error(request, client_address)


def adresse_locale():
    """Adresse de l'ordinateur sur le réseau (aucun paquet n'est envoyé)."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "<adresse de l'ordinateur>"


if __name__ == "__main__":
    racine = Path(__file__).resolve().parent.parent
    dossier = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else racine / "_maquettes"
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
    if not dossier.is_dir():
        sys.exit(f"Dossier introuvable : {dossier}")
    serveur = Serveur(("0.0.0.0", port), functools.partial(Gestionnaire, directory=str(dossier)))
    pages = sorted(p.name for p in dossier.glob("*.html"))
    print(f"Dossier servi : {dossier}")
    for p in pages or [""]:
        print(f"Sur les appareils : http://{adresse_locale()}:{port}/{p}")
    print("Ctrl+C pour arrêter.")
    try:
        serveur.serve_forever()
    except KeyboardInterrupt:
        print("\nServeur arrêté.")
