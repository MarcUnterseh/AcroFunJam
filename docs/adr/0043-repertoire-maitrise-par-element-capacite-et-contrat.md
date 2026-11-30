# 0043. Répertoire : maîtrise par élément, capacité dédiée, effacement en cascade et contrat HTTP

- Statut : accepté (2026-11-30)
- Date : 2026-11-30
- S'appuie sur : [0021](0021-couche-presentation-du-front-partage.md) (libellés partagés) ; contexte Répertoire de `docs/domain/context-map.md`

## Contexte
La story 15 « Déclarer ce que je maîtrise » (decouverte.md, M1 à M16, validée le 2026-11-30) laisse toute personne connectée déclarer qu'elle sait faire, en base et en flyer, une pose ou une transition publiée, et retirer cette déclaration. À l'écran on dit « Je sais faire » ; le modèle dit « maîtrise ». Le répertoire est privé (M13), sans limite (Q353), sans implication entre une transition et ses poses (M5). Le contexte Répertoire figure dans la carte des contextes mais n'existe pas encore dans le code.

Forces : aucune règle ne relie plusieurs éléments ; l'utilisateur coche vite plusieurs cases, parfois deux rôles d'un même élément ; le bouton de suggestion (M15) déclare deux poses d'un coup ; la suppression d'un compte doit effacer son répertoire (Q348) ; le Catalogue reste maître de ce qui est publié et des noms.

## Options envisagées
1. **Un agrégat `Repertoire` par pratiquant** : une seule écriture par personne ; mais il grossit sans borne, et des cases sans rapport se gênent (concurrence) sans invariant à protéger.
2. **Un agrégat `Mastery` par (pratiquant, élément)**, portant ses rôles ; `Repertoire` devient un modèle de lecture.
3. Une ligne par (pratiquant, élément, rôle) : encore plus fin, mais l'élément « quitte le répertoire » quand il n'a plus aucun rôle, notion qui se lit par élément.

Capacité : (a) simple authentification ; (b) réutiliser `Propose` ; (c) capacité dédiée.

## Décision
**Option 2 et capacité dédiée (c).**
- **Contexte Répertoire** créé dans toutes les couches (`/new-bounded-context Repertoire`).
- **Agrégat `Mastery`** identifié par `MasteryId(PractitionerId, CatalogItem)` ; `PracticeRole` (base, flyer) ; `Declare` / `Withdraw` idempotents (sans événement quand rien ne change, date d'origine gardée) ; `MasteryDeclared`, `MasteryWithdrawalRecorded`. À revoir si un invariant entre plusieurs éléments apparaît.
- **Capacité `KeepRepertoire`** (policy `CanKeepRepertoire`, code `keep-repertoire`) accordée dès le rôle utilisateur : `ApiSecurityTests` n'admet que des policies de capacité, la policy détecte le compte supprimé, et retirer un jour le droit de proposer ne doit pas priver quelqu'un de son répertoire. `PractitionerId` vient toujours de la session.
- **Stockage** : `repertoire.masteries(practitioner_id, item_kind, item_id, base_declared_at, flyer_declared_at)`, clé primaire sur les trois premières colonnes, `CHECK` « au moins un rôle », clé étrangère vers `identity.users` **en cascade**, posée en SQL dans la migration (la configuration EF du Répertoire ne référence aucun type d'Identité) ; aucune clé étrangère vers `catalog`. Une maîtrise sans rôle est supprimée.
- **Concurrence** : verrou consultatif `mastery:<pratiquant>:<kind>:<id>` autour de « relire, décider, enregistrer », jamais pris avec un autre verrou.
- **Lecture du Catalogue** : nouvelle query `GetPublishedItems(poseIds, transitionIds)` (noms actuels, poses d'une transition), lue par le port `IPublishedCatalogItems` et l'adaptateur `CatalogPublishedItems` ; un élément absent n'est pas publié ; une panne reste une erreur.
- **Ordre du répertoire** : `TransitionName.CatalogOrder` extrait au noyau partagé (refactor de `LinkedTransitionsOrder` et `TagCarriers`).
- **Contrat HTTP** :
  - `GET /repertoire` → 200 `{ poses: [{id, name, practiceRoles}], transitions: [{id, name|null, fromPose, toPose, practiceRoles}] }`, ordre du répertoire, sans date, `Cache-Control: private, no-store` ;
  - `PUT` (déclarer) / `DELETE` (retirer) `/repertoire/poses/{poseId}/practice-roles/{role}` et `/repertoire/transitions/{transitionId}/practice-roles/{role}`, sans corps, 204, idempotents ;
  - erreurs : 400 `repertoire.unknown-practice-role` ; 404 `repertoire.pose-not-found` / `repertoire.transition-not-found` (déclaration seulement) ; 401 visiteur ou `identity.account-deleted`.
- **Site** : la page d'une pose et le catalogue restent anonymes ; le site charge `GET /repertoire` à part. La suggestion des poses (M15) est calculée dans `core/domain/repertoire` (`posesToSuggest`), sans règle côté API.

## Conséquences
- Écritures fines et indépendantes : cocher vite ne produit pas de conflit ; la suggestion déclare deux maîtrises distinctes.
- La suppression manuelle d'un compte efface son répertoire sans étape de plus ; la politique de confidentialité et « Accéder à ses données » (`docs/deploiement.md`) doivent le citer.
- Le retrait ou la fusion d'éléments du catalogue (pas encore faits) devront passer par des événements pour retirer ou reporter les maîtrises (Q341) ; en attendant, un élément non publié est simplement écarté à la lecture.
- Modèle volontairement mince (domaine supporting) : veiller à ce qu'aucune règle ne glisse dans les handlers ou les endpoints.
- **Limites acceptées** (revue du 2026-11-30) :
  - un compte supprimé **entre** la policy (qui l'a encore trouvé) et l'`INSERT` fait échouer la clé étrangère vers `identity.users` : la requête répond 500, sans rien enregistrer. La fenêtre est de quelques millisecondes et la suppression d'un compte est manuelle et rare ; la requête suivante répond 401 `identity.account-deleted`. Accepté ;
  - `EfPublishedItemsReader` lit les poses puis les transitions dans **une transaction à lui** (instantané cohérent) seulement quand aucune transaction n'est déjà ouverte sur le contexte ; appelé dans une transaction ouverte par l'appelant, il en suit le niveau d'isolation, sans garantie d'instantané. Aucun appelant n'ouvre de transaction aujourd'hui.
- Le `Down` de la migration `AddRepertoireMasteries` supprime la table puis le schéma `repertoire`.
- Un refus 403 faute de `KeepRepertoire` (aucun rôle ne l'a aujourd'hui) a son propre message : « Il faut être connecté pour tenir un répertoire. »
