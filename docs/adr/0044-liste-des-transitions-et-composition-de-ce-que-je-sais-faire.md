# 0044. Liste publique des transitions du catalogue et composition côté client de « Ce que je sais faire »

- Statut : accepté (2026-11-30)
- Date : 2026-11-30
- Complète : [0043](0043-repertoire-maitrise-par-element-capacite-et-contrat.md)

## Contexte
La story 15b « Mon répertoire » (decouverte.md, R1 à R13, validée le 2026-11-30) présente sur une seule page, `/je-sais-faire`, tout le catalogue publié avec les cases « Je sais faire » (en base / en flyer), une recherche par nom, deux vues et un compteur par rôle (Q366, Q367). Le site dispose déjà de `GET /catalog/poses` (avec la vignette) et de `GET /repertoire` (ADR 0043), mais aucune lecture ne liste toutes les transitions publiées : elles ne sont lisibles que pose par pose.

La carte des contextes interdit au Catalogue de lire le Répertoire ; le Répertoire ne lit le Catalogue que par sa couche anti-corruption, pour décrire ses propres éléments.

## Options envisagées
1. **`GET /catalog/transitions` publique, et composition sur le site** : une lecture du langage publié du Catalogue, identique pour tous ; le site joint catalogue et répertoire.
2. **`GET /repertoire/checklist` jointe côté serveur** : le Répertoire lirait tout le catalogue à chaque appel ; la réponse deviendrait privée et impossible à partager en cache ; couplage plus fort.
3. **Ouvrir la page de chaque pose** : N requêtes au chargement.

## Décision
**Option 1.**
- Lecture `ListPublishedTransitions` dans le Catalogue (port `IPublishedTransitionsReader`, adaptateur EF en une seule requête qui joint les deux poses sous leur nom actuel). Une proposition en attente n'est pas dans `catalog.transitions` : elle est exclue d'office.
- Ordre du catalogue extrait au noyau partagé, `TransitionCatalogOrder` (pose de départ, pose d'arrivée, puis nom, sans nom d'abord), utilisé aussi par `TagCarriers` et `LinkedTransitionsOrder`. Le site ne retrie jamais.
- **Contrat** : `GET /catalog/transitions`, anonyme → `200 { "transitions": [ { "id", "name": string|null, "fromPose": { "id", "name" }, "toPose": { "id", "name" }, "baseDifficulty", "flyerDifficulty" } ] }` ; catalogue vide : `transitions: []` ; une transition d'une pose vers elle-même une seule fois ; ni description, ni étiquettes, ni vidéos, ni vignette ; aucun `Cache-Control`, comme `GET /catalog/poses` ; pas d'erreur métier.
- **Composition côté client** dans des fonctions pures du front, sur des types structurels pour que `core/*/repertoire` n'importe pas `core/*/catalog` (la jonction reste dans `apps`) : liste par vue et recherche (`repertoireChecklist`, recherche normalisée sans casse, accents ni traits d'union), compteur par rôle (`countMasteries`), groupes « Depuis X ». La règle `bounded-contexts-isolated` de dependency-cruiser est étendue à `repertoire`.
- Le lien d'une transition vise l'ancre existante de la page de sa pose de départ, `#transition-depuis-<id>` (une transition d'une pose vers elle-même y apparaît deux fois) ; la page d'une pose donne le focus à la transition visée.
- Pas de pagination ni de virtualisation : trois lectures au chargement, une requête par case cochée.

## Conséquences
- Aucune nouvelle relation entre contextes ; le Répertoire ne change pas côté API.
- Le site invalide la clé `['catalog','transitions']` là où une transition est publiée ou acceptée.
- Au-delà de quelques centaines d'éléments, prévoir pagination, ETag ou `content-visibility` (UX-96).
- Les doublures de test de `CatalogGateway` prennent une méthode de plus.
