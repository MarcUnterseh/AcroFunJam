# 0042. Propositions de photos : stockage privé, transfert au catalogue et plafonds

- Statut : accepté (2026-11-27)
- Date : 2026-11-27
- Complète et amende : [0039](0039-photos-des-poses-stockage-diffusion-et-traitement.md) ; s'appuie sur [0022](0022-decider-d-une-proposition.md), [0027](0027-file-de-validation-et-mes-propositions-heterogenes.md)

## Contexte
La story 11 « Proposer des photos d'une pose » (decouverte.md, P1 à P26, validée le 2026-11-27) laisse tout utilisateur connecté proposer une photo d'une pose publiée. Un validateur l'accepte (au besoin en corrigeant le texte alternatif et le crédit) ou la refuse avec un motif ; le contributeur la retire tant qu'elle attend. Les questions techniques Q318 à Q320 et Q327 sont tranchées ici.

Forces en présence :
- AcroFunJam héberge désormais des fichiers de tiers non vérifiés : risques de contenu illicite, de fichiers piégés (bombes de décompression) et d'abus de stockage ;
- une photo en attente ne doit être vue que de son contributeur et des validateurs (Q318) ; refusée ou retirée, elle disparaît aussitôt (Q319, Q321) ;
- la confirmation des droits portée par une photo publiée est celle du contributeur (Q320), alors que `RightsConfirmation.ConfirmedBy` est un `CatalogManagerId` ;
- le Catalogue reste maître du maximum de 5 photos, de l'ordre et de la photo principale ; Contribution ne doit pas connaître ses clés de stockage (`poses/…`) ;
- le traitement Magick.NET (ADR 0039) est synchrone et dure 1 à 2 s ; il ne doit pas être refait à l'acceptation.

## Options envisagées
1. **Stocker la photo proposée telle quelle et la traiter à l'acceptation** : aucun traitement pour une photo refusée ; mais le validateur verrait des métadonnées (position GPS) et une photo non redressée (P7), et un fichier non réencodé circulerait.
2. **Traiter dès la réception, ranger les tailles sous un préfixe privé, les transférer au catalogue à l'acceptation** : le validateur voit exactement ce qui sera publié ; un seul traitement.
3. Comme 2, mais **copie S3 côté serveur** de `proposals/` vers `poses/` : évite de relire les octets ; couple Contribution aux clés du Catalogue.

Pour la confirmation des droits : (a) un second type de confirmation propre à Contribution ; (b) `RightsConfirmation` au noyau partagé avec un compte neutre.

## Décision
**Option 2, et (b).**
- **Traitement générique** : `IPhotoProcessor`, `PhotoProbe`, `PhotoRendition(s)`, `RenderedPhoto` et `PhotoSources` passent dans `AcroFunJam.Application.Photos`, module générique hors contexte (autorisé par `BoundedContextIsolationTests`). Un seul adaptateur Magick.NET, mêmes limites (pixels, mémoire), même réencodage sans métadonnées, original jamais gardé. Pas d'antivirus : le réencodage élimine tout contenu caché.
- **Confirmation des droits** : `RightsConfirmation` va au noyau partagé ; `ConfirmedBy` devient un `ConfirmingAccountId` obtenu par `CatalogManagerId.AsConfirmingAccount()` ou `ContributorId.AsConfirmingAccount()`. Colonne et codes inchangés.
- **Stockage privé** : port `IProposedPhotoStorage` propre à Contribution, préfixe `proposals/{proposalId}/{taille}.webp` dans le même seau privé. Lecture par `GET /contribution/pose-photo-proposals/{id}/photo/{taille}`, anonyme au routage ; l'agrégat décide (`IsPhotoVisibleTo`) ; sinon `contribution.proposal-not-found` (404), même pour un visiteur. En-têtes `Cache-Control: private, no-store` et `X-Content-Type-Options: nosniff`.
- **Transfert à l'acceptation** : Contribution lit les tailles, les passe à `ICatalogPublisher.PublishPhoto` ; le Catalogue (commande `PublishPosePhoto`, nouvelle surcharge `PosePhotos.Add` avec `SourceProposalId`) les range sous un `PhotoId` neuf, sans nouveau traitement. Contribution supprime `proposals/{id}/` **après** la validation de la transaction, au mieux ; les restes orphelins sont couverts par le nettoyage de l'ADR 0039, étendu à `proposals/`.
- **Suppression** : au refus et au retrait, après la validation de la transaction.
- **Plafonds** : 10 propositions de photo en attente par contributeur ; 20 envois par compte et par heure glissante, tenus par un journal `contribution.photo_sendings` (un envoi retiré compte encore ; journal purgé au-delà d'une heure). Règles dans `PhotoProposalLimits` (domaine), revérifiées sous la réservation ; le handler les consulte avant le traitement pour refuser tôt. Seul un envoi **reçu** (proposition enregistrée) est inscrit au journal : un envoi irrecevable, refusé au traitement ou sous la réservation, ne compte pas dans les 20 (décision produit).
- **Concurrence du traitement** : le nombre d'envois traités en même temps n'est pas borné par les plafonds (un envoi irrecevable n'y compte pas) mais par un limiteur de concurrence de l'Api, politique `photo-proposals` sur `POST /contribution/pose-photo-proposals` : 4 envois à la fois pour toute l'Api, sans file d'attente, 503 au-delà (comme `video-uploads`, ADR 0041). Il borne la mémoire du traitement d'images.
- **Verrous (amende 0039)** : la soumission prend `photo-proposals:<contributeur>` **puis** `pose-photos:<pose>` dans une seule réservation (publication directe d'un validateur) ; l'acceptation ne prend que `pose-photos:<pose>`. `pose-photos` est toujours pris en dernier : pas de cycle. La phrase de l'ADR 0039 « jamais pris avec un autre verrou » ne vaut plus.
- **Contrat HTTP** :
  - `POST /contribution/pose-photo-proposals` (multipart `poseId`, `file`, `altText`, `credit`, `rightsConfirmed`) → 201 ;
  - `GET /contribution/pose-photo-proposals/pending-count` → `{count, max}` (UX-61) ;
  - `DELETE /contribution/pose-photo-proposals/{id}` → 204 ;
  - `POST …/{id}/acceptance` `{altText?, credit?, message?}` (`""` retire le texte alternatif) et `POST …/{id}/rejection` `{reason}` ;
  - `kind: "pose-photo-proposal"` dans la file et dans « Mes propositions » ;
  - erreurs nouvelles : `contribution.pose-photo-limit-reached` (409), `contribution.pending-photo-proposals-limit-reached` (409), `contribution.photo-sending-ceiling-reached` (429), `contribution.proposed-photo-missing` (409, à l'acceptation, quand les fichiers de la proposition sont introuvables : le validateur peut la refuser) ; 503 quand le limiteur de concurrence est plein.
- Même limite du corps des requêtes que l'ajout direct (story 10).

## Conséquences
- Le validateur juge exactement la photo qui sera publiée, sans métadonnées ; aucun retraitement à l'acceptation.
- Des fichiers orphelins sont possibles si la suppression échoue après la transaction : le nettoyage doit couvrir `proposals/`.
- Les photos en attente sont stockées chez Cloudflare, hors juridiction UE tant que Q276 n'est pas réglée : la politique de confidentialité le dit (P24).
- Le seau des photos n'est pas sauvegardé à part ; la sauvegarde hebdomadaire des fichiers (ADR 0041) le couvre.
- À surveiller : la taille de la file (aucune expiration, Q332) et le nombre de refus pour abus (pas de suspension de compte).
