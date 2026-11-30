# Carte « Photo de <pose> » (photo proposée)

Story 11. Une proposition de photo, dans deux listes : la **file de validation** (story 4, `carte-proposition.md`) et **« Mes propositions »** (story 5, `carte-ma-proposition.md`). Elle reprend leur conteneur, leur ligne « Proposée … », leur zone de décision, leur statut (`statut-proposition.md`) et leurs comptes rendus (`compte-rendu-decision.md`) ; ce document n'en décrit que les différences. Écran : `../ecrans/11-proposer-une-photo.md`. Maquette : `../maquettes/11-proposer-une-photo.html`.

Tokens nouveaux : `sizes.photoReviewMaxHeight` (320, file) et `sizes.photoFollowUpMaxHeight` (240, « Mes propositions »). Aucune couleur nouvelle.

## L'aperçu

Même règle que la photo principale d'une pose (`galerie-photos.md`) : la photo est **entière** (`object-fit: contain`), sur le **passe-partout** `photoMat`, rayon `radius.md` ; le cadre prend toute la largeur de la carte ; la photo est plafonnée en hauteur et centrée, le passe-partout remplit les côtés (portrait, ou paysage plafonné sur grand écran). Seul le plafond change :

| Liste | Plafond | Pourquoi | Interaction |
|---|---|---|---|
| File de validation | `sizes.photoReviewMaxHeight` (320) | assez grand pour juger la pose d'un coup d'œil ; la décision reste visible sur un portable | **bouton d'agrandissement** (toute la photo), pastille loupe 44 px en bas à droite, `cursor: zoom-in` : exactement `.pose-photo__enlarge` + `.pose-photo__zoom` de la story 10 |
| Mes propositions | `sizes.photoFollowUpMaxHeight` (240) | un rappel de *quelle* photo, pas un lieu pour la juger : le statut reste la première chose lue | **aucune** (ni bouton, ni loupe, ni curseur) |

À 320 px de fenêtre, la carte offre ≈ 254 px utiles : un paysage 4:3 fait ≈ 190 px de haut dans les deux listes (sous les plafonds) ; un portrait 2:3 est plafonné (240 ou 320), centré.

- **Aperçu qui ne se charge pas** : le cadre `photoMat` garde une hauteur de `sizes.control` × 2 au moins (padding `spacing.md`), icône `photo` `iconLarge` en `textMuted` (5,7 / 6,1:1 sur `photoMat`) et « Photo indisponible. » en `text` `size.sm` (libellé existant) ; dans la file, le bouton d'agrandissement n'est pas proposé.
- **Pas d'aperçu** (refusée, acceptée puis retirée de la pose) : **aucun cadre**, aucune place réservée ; la phrase du statut le dit.
- Focus de l'aperçu (file) : anneau `focus` 3 px décalé de 2 px autour du cadre, rayon `radius.md`. Survol : pastille `surfaceHover`, contour `text`. Pressé : pastille `divider`.

## Ordre dans la carte

| # | File de validation | Mes propositions |
|---|---|---|
| 1 | `h2` « Photo de Bird » | `h2` « Photo de Throne » |
| 2 | « Proposée par **alice@example.org** le 2 décembre 2026 » | « Proposée le 2 décembre 2026 » |
| 3 | aperçu (320, agrandissable) | statut + conséquence (`statut-proposition.md`) |
| 4 | « Photo : Léa Martin » (`size.sm`, `textMuted`, marge haute `spacing.xs`, comme sous une photo de pose) | ajustements, message, motif (`carte-ma-proposition.md`) ; liens et phrase de contact (acceptée) |
| 5 | `dl` « Texte alternatif » : valeur, ou « Aucun » | séparateur, aperçu (240), « Photo : Léa Martin » |
| 6 | **la place qui reste** (`p`, `textMuted`) | `dl` « Texte alternatif » : valeur, ou « Aucun » |
| 7 | zone de décision (pointillés) | zone du retrait (en attente seulement, pointillés) |

`dl` « Texte alternatif » : une rangée, terme `size.sm` `semibold` `text`, valeur `size.md` `text` dessous (`overflow-wrap: anywhere`, 200 caractères ≈ 6 lignes à 320 px) ; « Aucun » en `textMuted` (ce n'est pas une valeur saisie). Pas de rangée « Crédit » : le crédit est présenté comme sur la page de la pose, sous la photo.

## File de validation : la place qui reste et les décisions

| Situation | Phrase (`textMuted`, `size.sm`) | Décisions |
|---|---|---|
| 0 photo | « Bird n'a pas encore de photo : celle-ci deviendra sa photo principale. » | les trois (`carte-proposition.md`) |
| 1 à 4 photos | « Bird a 3 photos sur 5. » (`tabular-nums`) | les trois |
| 5 photos | aucune phrase ici : le message va dans la zone de décision | voir ci-dessous |

**Pose à 5 photos** : la zone de décision commence par un texte (pas une alerte : c'est un état durable, pas un incident), `size.md`, `text` : « Bird a déjà 5 photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition. » ; puis la rangée : **« Gérer les photos de Bird »** (lien-bouton secondaire, `lien-bouton.md`, vers `/poses/:id#autres-photos`) et **« Refuser »** (secondaire). Ni boutons désactivés, ni place réservée. Ordre : gérer, puis refuser (de « garder une chance » à « non »).

**5 photos atteintes à l'acceptation** : `alerte-formulaire.md` variante **information** en tête de la zone : « Bird a atteint 5 photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition. » ; la carte passe ensuite à la présentation « 5 photos » ci-dessus.

**Ajuster avant de publier** : zone d'ajustement de `carte-proposition.md` avec deux champs (`champ.md`) : « Texte alternatif (facultatif) » (zone de texte, compteur dès 180 / 200, aide de la story 10 puis « Proposé : Bird vue de face » ou « Proposé : aucun ») et « Crédit » (compteur dès 90 / 100, « Proposé : Lea Martin »). L'aperçu et le crédit restent affichés au-dessus du formulaire (on ajuste en regardant la photo) ; la `dl` et la phrase de la place qui reste sont masquées pendant l'ajustement. Récapitulatif (`recapitulatif-ajustements.md`) : « Crédit ~~Lea Martin~~ → Léa Martin », « Texte alternatif ~~Photo de Folded Leaf~~ → aucun » (« aucun » en `semibold`, comme une valeur retenue).

**Refuser** : zone de refus de `carte-proposition.md`, aide « Le contributeur verra ce motif. La photo sera supprimée. 500 caractères au maximum. » (`textMuted`). Rien en `danger` : la suppression est dite, pas criée.

**Comptes rendus** (`compte-rendu-decision.md`) : acceptée, variante succès, « La photo de Bird est publiée. » + « Elle est présentée sur la page de Bird, après ses autres photos. » ou « Elle devient la photo principale de Bird et sa vignette dans le catalogue. » ; refusée, variante information, « La photo de Bird est refusée. » + « Le contributeur verra ton motif. La photo est supprimée. ». Une acceptation met à jour la phrase « Bird a 3 photos sur 5. » des autres cartes de la même pose.

**Agrandissement** : `dialogue-agrandissement.md` à une seule photo, titre « Photo proposée de Bird », crédit, « Fermer » ; ni navigation, ni « Signaler cette photo ».

## Mes propositions : statuts

`statut-proposition.md`, mêmes icônes, mêmes tons ; conséquences propres aux photos :

| Statut | Icône / ton | Conséquence | Puis | Aperçu |
|---|---|---|---|---|
| En attente de validation | horloge, `textMuted` | « Elle sera présentée sur la page de Throne une fois acceptée. » | zone du retrait | oui |
| Acceptée le … (ou avec ajustements) | succès, `success` | « Elle est présentée sur la page de Throne. » | récapitulatif et message s'il y en a ; « Voir la page de Throne » ; phrase de contact | oui |
| Acceptée, retirée de la pose depuis | succès, `success` | « Elle a été retirée de la page de Throne depuis. » | récapitulatif s'il y en a | **non** |
| Refusée le … | information, `info` | « Elle n'est pas présentée sur la page de Throne. » puis « La photo a été supprimée après le refus. » (deuxième `p` de conséquence) | « Motif du refus » | **non** |
| Publiée directement | succès | « Elle est présentée sur la page de Throne. » | — | oui |

- **« Voir la page de Throne »** : lien texte `primary` souligné, `semibold`, cible 44 px (`inline-flex`, `min-block-size: touchTarget`), largeur du contenu ; 7,1:1 / 8,2:1 sur `surface`.
- **Phrase de contact** : « Pour la faire retirer de la page de Throne, écris à contact@acrofunjam.fr. », `size.sm`, `textMuted` ; l'adresse est un lien `mailto:` `primary` souligné dans la phrase (exception « en ligne » du critère 2.5.8) ; `overflow-wrap: anywhere`.

## Mes propositions : retrait

Zone sous l'aperçu et la `dl`, séparée par les **pointillés** `divider` (comme la zone de décision de la file) :

- Repos : « Retirer ma proposition » (secondaire, 48 px ; pleine largeur sous 40em, largeur du contenu au-delà ; nom accessible « Retirer ma proposition de photo de Throne »).
- Confirmation sur place, qui **remplace** le bouton (`.form-confirm` de la story 10 : fond **`background`** dans la carte `surface`, rayon `radius.md`, padding `spacing.md`, écart `spacing.md`) : question « Retirer ta proposition de photo de Throne ? » (`semibold`, `text`, reçoit le focus), texte « La photo sera supprimée et ne sera plus proposée aux validateurs. » (`size.sm`, `textMuted`, 6,3 / 7,9:1 sur `background`), puis **« Retirer ma proposition »** et **« Garder ma proposition »**, deux secondaires de poids égal (`bouton.md`, « Choix de poids égal »), empilés sous 22em de zone, en ligne au-delà. Aucun rouge.
- En cours : « Retrait… » (`aria-disabled`, mêmes couleurs) ; « Garder ma proposition » reste affiché.
- Réseau absent : `alerte-formulaire.md` erreur **dans la zone**, au-dessus des deux boutons : « Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie. » ; la confirmation reste ouverte.
- Déjà traitée : `alerte-formulaire.md` information, en tête de la zone de décision de la carte : « Cette proposition a déjà été traitée : elle ne peut plus être retirée. » ; la zone du retrait disparaît, le statut est rafraîchi.
- Fait : la carte est **remplacée** par un compte rendu (`compte-rendu-decision.md`), variante **information** (le retrait est mené à bien, mais rien n'est publié : pas de coche verte), titre « Ta proposition de photo de Throne est retirée. », focus sur le titre.

## Contrastes (tous des couples déjà vérifiés par `contrast.test.ts`)

| Couple | Aube | Nuit |
|---|---|---|
| `textMuted` (crédit, place qui reste, « Aucun ») sur `surface` | 7,0:1 | 7,3:1 |
| `text` (maximum, texte alternatif) sur `surface` | 16,2:1 | 14,4:1 |
| `primary` (lien, adresse) sur `surface` | 7,1:1 | 8,2:1 |
| `textMuted` sur `background` (texte de la confirmation) | 6,3:1 | 7,9:1 |
| `text` / `textMuted` sur `photoMat` (photo indisponible) | 13,2 / 5,7:1 | 12,0 / 6,1:1 |
| `border` (pastille loupe, boutons) sur `surface` | 3,4:1 | 3,4:1 |

Rien ne repose sur la couleur : statut écrit + forme d'icône ; maximum écrit ; refus jamais en `danger`.

## Couleurs forcées, mouvement

Cadre de l'aperçu, pastille loupe, zone de confirmation : contour `CanvasText` ; liens `LinkText`. Aucune animation.

## Mobile (React Native)

Hors périmètre de la story 11.
