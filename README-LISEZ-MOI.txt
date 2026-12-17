WANTED STYLE - SITE COMPLET v68
================================
Version live: v68 (17/12/2026)
Site: https://wanted-style.pages.dev/

CONTENU
- index.html : page publique du site (catalogue 89 produits, commande, suivi, FAQ)
- admin.html : dashboard admin (servi uniquement sur /admin apres connexion)
- _worker.js : backend Cloudflare Pages (API commandes, comptes, avis, analytics, AI)
- _routes.json, robots.txt, sitemap.xml
- assets/ : toutes les photos/videos utilisees par le site live (470 fichiers)

MODIFIER DANS VS CODE
1. Decompresse le zip.
2. Ouvre le dossier dans VS Code.
3. Modifie index.html / admin.html / _worker.js selon le besoin.
Ne renomme pas les fichiers assets sans mettre a jour les chemins dans index.html.

REDEPLOYER SUR CLOUDFLARE PAGES
- Projet: wanted-style
- Uploader le contenu du dossier (index.html a la racine du zip, pas un dossier parent).
- Bindings necessaires: D1 "DB" (base wanted-style-db) + Workers AI "AI".

IMPORTANT
- Les commandes, comptes clients, avis et statistiques sont dans la base D1 Cloudflare,
  ils ne sont pas dans ce zip. Ce zip = code + photos du site live.
- Les photos LOT 2/3/4 generees mais pas encore integrees au site ne sont pas incluses.
