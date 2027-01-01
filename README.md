# Galerie des Parfums – رواق العطور : boutique de parfums (Angular + Spring Boot)

Boutique en ligne de parfums pour le Maroc, en français et en arabe, avec paiement à la livraison
et un espace d'administration.

## Ce que fait la v1

**Boutique (FR / AR, affichage de droite à gauche en arabe)**
- Accueil, catalogue filtrable par label (un seul à la fois, combinable avec le sexe et « Décante », ex. Homme + Parfums de niche) avec recherche, fiche produit avec notes olfactives
- « Maisons de parfums » dans le menu (`/maisons`) : les maisons qui ont des parfums visibles, puis une page par maison
  (ex. `/maisons/dior`) avec les mêmes filtres que la boutique
- « Generic » dans le menu (`/generic`) : le client choisit un pack (nombre de parfums, contenance, prix), puis ses parfums,
  avec un filtre par marque ; il peut mélanger les marques et répéter un parfum
- Panier conservé dans le navigateur, indication « plus que X DH pour l'échantillon offert »
- Commande en paiement à la livraison : 15 DH à Fès, 35 DH ailleurs, échantillon offert dès 400 DH
- Codes promo à la commande, bouton WhatsApp flottant et sur chaque fiche produit, FAQ
- SEO : titre et description par page, un seul H1, textes alternatifs, données structurées
  (Product, FAQPage, Store)

**Administration** (`/admin`), en français et en arabe (même bouton de langue que la boutique)
- Connexion sécurisée : mot de passe haché en BCrypt, jeton de session aléatoire valable 8 h,
  blocage 15 min après 5 échecs
- Commandes : liste, changement de statut, appel ou message WhatsApp au client en un clic
- Produits : ajout, modification, masquage, suppression, envoi de photo (JPG, PNG, WEBP, 5 Mo max)
- Maisons de parfum : liste de 174 maisons connues (créateurs, niche, orientales), aussi fournie dans `maisons-connues.txt`, import d'une liste
  (une maison par ligne, « Nom;Pays », collée ou depuis un fichier .txt/.csv), ajout, modification.
  Les maisons sont toujours triées de la plus utilisée (nombre de produits) à la moins utilisée,
  dans l'admin, dans la fiche produit et dans le filtre de la boutique.
- Labels : ajout, renommage FR / AR, ordre d'affichage ; un parfum peut en porter plusieurs.
  Le sexe (Homme, Femme, Unisexe) est obligatoire et se choisit dans une liste déroulante
- Décantes : case à cocher sur la fiche produit, capacités 5, 10 et 20 ml avec un prix chacune ;
  elles ne diminuent pas le stock, qui compte les flacons entiers
- Packs Generic : nombre de parfums, contenance (la même pour tout le pack), prix ; un pack peut être masqué ou affiché depuis la liste
- Parfums Generic : ajout d'un parfum avec seulement sa marque, son nom et son sexe (il n'apparaît ni dans les produits
  ni en boutique), et cases à cocher pour choisir les parfums du catalogue disponibles dans les packs.
  Les 656 parfums du catalogue papier 12/2026 (`parfums-generic.txt`) sont importés une seule fois, au démarrage.
  Un parfum masqué dans la boutique reste proposé dans les packs s'il est coché ; les packs ne diminuent pas le stock
- Promos : codes en % ou en DH, minimum d'achat, dates, nombre d'utilisations max.
  Pour une promo sur un seul produit, remplir « Ancien prix » dans sa fiche.

Les prix, la réduction et les frais de livraison sont toujours recalculés par le serveur.

## Lancer en local

Prérequis : Java 21, Maven, Node.js 20+.

```bash
# 1. API (http://localhost:8080), base H2 créée dans backend/data/ avec des produits de démo
cd backend
mvn spring-boot:run

# 2. Site (http://localhost:4200), dans un autre terminal
cd frontend
npm install
npm start
```

Admin en local : http://localhost:4200/admin, identifiant `admin`, mot de passe `admin-local-2026`.
Code promo de démo : `BIENVENUE10` (10 % dès 200 DH).

## Réglages de la boutique

Dans `backend/src/main/resources/application.yml`, section `shop` :
ville locale, frais de livraison, seuil de l'échantillon offert, numéro WhatsApp
(format international sans +, ex. `212612345678`), délai de livraison.

## Mise en production

Variables d'environnement à définir :

| Variable | Rôle |
|---|---|
| `SPRING_PROFILES_ACTIVE=prod` | active PostgreSQL |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | ex. `jdbc:postgresql://localhost:5432/parfumerie` |
| `ADMIN_USERNAME` | identifiant admin |
| `ADMIN_PASSWORD_HASH` | hash BCrypt du mot de passe (le mot de passe en clair est refusé en prod) |
| `CORS_ORIGINS` | adresse du site, ex. `https://www.votre-domaine.ma` |
| `UPLOAD_DIR` | dossier des photos produits |

Générer un hash BCrypt : `htpasswd -bnBC 12 "" 'VotreMotDePasse' | tr -d ':\n' | sed 's/$2y/$2a/'`

Build : `cd backend && mvn package` donne `target/backend-0.1.0.jar` ;
`cd frontend && npm run build` donne `dist/frontend/browser/` à servir avec Nginx,
en redirigeant `/api` et `/uploads` vers l'API et toutes les autres URL vers `index.html`.
Le site doit être servi en HTTPS.

Les données de démo ne sont insérées que si la base est vide. La liste des maisons est importée une fois,
si aucune maison n'existe, et l'ancienne « marque » texte des produits est reprise automatiquement en maison.
De même, l'ancienne catégorie et le genre des produits sont convertis en labels au premier démarrage.

## Tests

`cd backend && mvn test` : catalogue, commande avec promo et livraison à Fès,
packs Generic, validation du téléphone, protection de l'admin et connexion.

## Structure

```
backend/   Spring Boot 3.4, Java 21, JPA (H2 en local, PostgreSQL en prod), Spring Security
  model/     Product, Label, GenericPack, Promo, CustomerOrder, OrderItem
  service/   OrderService (calcul du total), PromoService
  web/       ShopController (public), AdminController, AdminGenericController, AuthController, UploadController
frontend/  Angular 18 (composants standalone, signals)
  core/      API, panier, traductions FR/AR, connexion admin, SEO
  pages/     accueil, boutique, fiche produit, panier, commande, FAQ, admin/
```

## Prochaines étapes possibles

Quiz « trouve ton parfum », avis clients, notification WhatsApp ou e-mail à chaque commande,
sitemap.xml, rendu côté serveur (Angular SSR) pour un meilleur référencement.
