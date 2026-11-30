# Écrans de la story 11 « Proposer des photos d'une pose »

**Statut : proposition du 2026-11-27**, à valider par le porteur du produit. Direction « Soleil et Lune » ([ADR 0031](../../adr/0031-direction-visuelle-soleil-et-lune.md), `../principes.md`). Scénarios `@web` (en `@wip`) : `specs/features/contribution/proposer-une-photo-d-une-pose.feature`, `valider-une-photo-proposee.feature`, et la règle « signaler » de `specs/features/catalogue/consulter-les-photos-des-poses.feature`. Décisions : `docs/domain/decouverte.md`, « Story 11 » (P19, P22, P23, P25, UX-60 à UX-71). Maquette statique (clair / sombre, 320 px et grand écran) : `../maquettes/11-proposer-une-photo.html`.

Composants : `carte-photo-proposee.md` (nouveau : les deux cartes, l'aperçu, le retrait) ; repris sans changement : `champ-photo.md`, `case-confirmation.md`, `barre-progression.md`, `panneau-succes.md`, `panneau-sans-flow.md` (structure du bloc d'arrêt), `repli-descriptions-etiquettes.md` (rendu du repli), `alerte-formulaire.md`, `compte-rendu-decision.md`, `statut-proposition.md` ; complété : `dialogue-agrandissement.md` (lien « Signaler cette photo »).

## Choix visuels structurants

1. **Proposer une photo ressemble à ajouter une photo.** La page reprend celle de la story 10 (même colonne de 640 px, mêmes champs, même aperçu, même barre de progression) ; ce qui change est du **texte** : l'introduction, le repli de la charte, la phrase d'usage. Aucune couleur ni forme nouvelle : le contributeur n'apprend rien de neuf.
2. **La charte est à portée, pas en travers.** Un repli fermé « Ce qu'un validateur vérifie », juste sous l'introduction et avant le champ Photo : on le lit *avant* de choisir sa photo, et il ne pousse pas le formulaire sous la ligne de flottaison une fois lu. Contenu en liste numérotée, début de chaque point en gras : on la parcourt en 5 secondes.
3. **Ce que devient la photo se lit avant de cocher.** La phrase d'usage est posée **au-dessus** de la case des droits, en `text` `size.sm` (pas en `textMuted` : c'est un engagement, pas une aide), dans le même groupe que la case.
4. **Une limite n'est pas une erreur.** Les blocages à l'arrivée (10 en attente, pose à 5 photos) sont un **panneau d'arrêt** neutre (`panneau-sans-flow.md` : `surface`, icône information) à la place du formulaire ; les limites découvertes à l'envoi (5 atteintes, plafond d'envois) sont des alertes **information**. Le `danger` reste aux champs invalides et au réseau.
5. **Deux tailles d'aperçu, deux usages** : 320 px pour juger (file, agrandissable), 240 px pour reconnaître (« Mes propositions », inerte). Toujours entières, sur le passe-partout.
6. **Retirer, refuser, signaler : jamais en rouge.** Boutons secondaires, confirmation sur place, lien `primary`.

## Tokens

| Token | Valeur | Rôle |
|---|---|---|
| `sizes.photoReviewMaxHeight` (nouveau) | 320 | plafond de l'aperçu dans la file de validation |
| `sizes.photoFollowUpMaxHeight` (nouveau) | 240 | plafond de l'aperçu dans « Mes propositions » |

`photoMaxHeight` (560) ne convient pas : c'est la photo en entier d'une page, et une carte de file à 560 px pousse les décisions hors de l'écran d'un portable. Aucune couleur nouvelle. Variables CSS : `--afj-size-photo-review-max-height`, `--afj-size-photo-follow-up-max-height` (produites par `toCssVariables`).

## 1. Page d'une pose : l'invitation

Dans `.pose-page__actions`, **troisième** lien, après « Proposer une transition depuis Throne » (primaire) et « Proposer une modification » (secondaire) : **« Proposer une photo »**, lien-bouton **secondaire** (`lien-bouton.md`), icône **plus** avant le texte, 48 px ; nom accessible « Proposer une photo de Throne » (texte masqué « de Throne » après le libellé visible).

```
320 px                                     Grand écran (en ligne, flex-wrap, écart md)
[ Proposer une transition depuis Throne ]  [Proposer une transition depuis Throne] [Proposer une modification] [+ Proposer une photo]
[      Proposer une modification       ]
[        + Proposer une photo          ]
```

Pleine largeur et empilés sous 40em (écart `spacing.sm`) ; en ligne au-delà (largeur du contenu ; les trois font ≈ 330 + 230 + 200 px : sur deux rangées sous ≈ 830 px de corps, attendu). Pose à 5 photos, visiteur, validateur : le lien n'existe pas (aucune place réservée, aucune phrase). Le seul primaire de la page reste « Proposer une transition ».

## 2. Page « Proposer une photo de Throne » (`/poses/:id/proposer-une-photo`)

Mise en page de la story 10, § 3 : colonne `formWideMaxWidth` (640) ; fond de page sous 40em ; panneau `surface` (contour `divider`, rayon `lg`, padding `xl`) au-delà. Écart entre blocs `spacing.lg`.

```
320 px, nominal                               
‹ Throne                                      lien-retour
Proposer une photo de Throne                  h1 (focus à l'arrivée)
Un validateur vérifiera ta photo avant        introduction, textMuted, 2 p
qu'elle soit présentée sur la page de Throne. (écart spacing.xs entre les deux)
Tous les champs sont obligatoires, sauf le
texte alternatif.
                                              spacing.md
▸ Ce qu'un validateur vérifie ⌄               repli fermé, summary 44 px, primary
                                              spacing.lg
Photo                                         champ-photo.md (inchangé)
JPEG, PNG, WebP ou HEIC, au moins…
[ (▣) Choisir une photo ]
Texte alternatif (facultatif)                 champ.md, compteur 0 / 200
[                          ]
Décris la pose…
Crédit                                        champ.md, compteur 0 / 100
[                          ]
Le nom de la personne…
┌──────────────────────────┐
│ Si elle est acceptée,    │                  phrase d'usage, size.sm, text,
│ AcroFunJam présente la   │                  fond surfaceHover, radius.sm,
│ photo… écris à           │                  padding sm md (rattachée à la case)
│ contact@acrofunjam.fr.   │
└──────────────────────────┘
┌──────────────────────────┐                  spacing.sm
│ ☐ Je confirme que…       │                  case-confirmation.md
└──────────────────────────┘
AcroFunJam garde ta confirmation…             aide existante
[     Proposer la photo      ]                primaire, pleine largeur < 40em
[          Annuler           ]                secondaire
```

### Le repli « Ce qu'un validateur vérifie »

Rendu de `repli-descriptions-etiquettes.md` : `details` natif, `summary` 44 px `size.sm` `semibold` `primary` + chevron (retourné quand ouvert) ; contenu sur **`surfaceHover`**, rayon `radius.sm`, padding `spacing.md`, marge haute `spacing.xs`. Fermé par défaut. Contenu : une **liste numérotée** (`ol`, puces natives, padding gauche `spacing.lg`, écart `spacing.sm`), `size.sm`, `text` (13,5 / 12,6:1 sur `surfaceHover`), début de chaque point en `strong` (`semibold`). Texte (acroyoga-expert, 2026-11-27) :

1. **La bonne pose, tenue** : ni l'entrée ni la sortie. Une variante se propose sur la page de sa propre pose.
2. **La base et le flyer en entier**, avec les prises et le sol bien visibles, sur une photo nette (de profil si possible).
3. **Une base et un flyer.** Un spotter peut être là s'il ne cache pas les prises.
4. **Personne d'autre de reconnaissable**, et aucune personne mineure reconnaissable. Recadre ta photo avant de l'envoyer.
5. **Une pratique sûre** : un sol adapté, pas de mise en scène risquée, des vêtements qui ne découvrent rien, même tête en bas.
6. **Tout le monde est d'accord** : la base, le flyer et l'auteur de la photo. Une photo de festival ou trouvée en ligne n'est pas libre pour autant.

Position : avant le champ Photo, pour qu'on la lise avant de choisir. Sur grand écran, le repli reste dans la colonne (pas de colonne latérale : une seule lecture, de haut en bas).

### Phrase d'usage et case des droits

Un groupe (`div.confirm`, écart `spacing.sm`) : la phrase d'usage **d'abord**, en `p` `size.sm` `text` sur fond `surfaceHover`, rayon `radius.sm`, padding `spacing.sm spacing.md` (une zone intérieure, comme le contenu du repli : on la distingue de l'aide en `textMuted`) ; l'adresse est un lien `mailto:` `primary` souligné (5,9 / 7,1:1 sur `surfaceHover`) ; puis la tuile de la case (`case-confirmation.md`), puis l'aide existante. La phrase est liée à la case par `aria-describedby` (avec l'aide).

### Pendant l'envoi, abandon, erreurs de champ

Story 10 sans changement visuel : « Envoi de la photo… », barre de progression, « Annuler l'envoi » ; abandon « Abandonner cette photo ? Ta saisie sera perdue. » / « Abandonner » / « Continuer la proposition » (deux secondaires de poids égal).

### Blocages à l'arrivée : le panneau d'arrêt

À la place de **l'introduction, du repli et du formulaire** (le lien retour et le `h1` restent) : `panneau-sans-flow.md` sans changement de tokens (`surface`, contour `divider`, `radius.lg`, padding `lg` puis `xl` ≥ 40em, icône information `iconLarge` `info`). Sur grand écran, la page n'est **pas** en panneau `surface` : le panneau d'arrêt est la seule carte.

```
‹ Throne
Proposer une photo de Throne
┌──────────────────────────────┐
│ (i)                          │   icône info 32 px
│ Tu as déjà 10 photos en      │   h2, Unbounded 500, size.lg
│ attente de validation, le    │
│ maximum.                     │
│ Attends qu'un validateur en  │   p, size.md, text
│ traite une, ou retire l'une  │
│ d'elles depuis tes           │
│ propositions.                │
│ [   Voir mes propositions  ] │   lien-bouton secondaire
└──────────────────────────────┘
```

| Cas | Titre (`h2`) | Texte | Action |
|---|---|---|---|
| 10 photos en attente | « Tu as déjà 10 photos en attente de validation, le maximum. » | « Attends qu'un validateur en traite une, ou retire l'une d'elles depuis tes propositions. » | « Voir mes propositions » |
| Pose à 5 photos | « Throne a déjà 5 photos, le maximum : il n'est plus possible d'en proposer. » | aucun | « Revenir à Throne » |

Action secondaire (rien à pousser), pleine largeur sous 40em. Le `h1` prend le focus à l'arrivée ; le titre du panneau suit dans l'ordre de lecture.

### Limites et incidents à l'envoi

`alerte-formulaire.md` en tête du formulaire, focus sur l'alerte (`role="alert"`), saisie gardée :

| Cas | Variante | Texte | Action |
|---|---|---|---|
| 5 photos atteintes pendant la saisie | **information** | « Throne a atteint 5 photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée. » | lien « Revenir à Throne » (`text` souligné, `semibold`) ; « Proposer la photo » est retiré (pas grisé) |
| Plafond d'envois | **information** | « Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure. » | aucune |
| Session expirée | information (existante) | texte existant | « Se connecter » ; photo à choisir de nouveau, **case décochée** (UX-70) |
| Injoignable | erreur (existante) | texte existant | « Réessayer » |

### Confirmation

`panneau-succes.md`, variante transition (story 7) : `successSurface`, éclat de soleil, titre « Merci, ta photo de Throne est envoyée. » (focus), texte « Elle sera présentée sur la page de Throne une fois acceptée par un validateur. » ; puis, hors du panneau, **trois liens-boutons secondaires de même poids** : « Voir mes propositions », « Proposer une autre photo de Throne » (absent si la pose a 5 photos), « Revenir à Throne ». Empilés pleine largeur sous 40em ; en ligne, `flex-wrap`, au-delà (≈ 220 + 330 + 200 px : deux rangées dans 640 px, attendu).

### Grand écran

Panneau de 640 px centré ; repli, phrase d'usage et case dans la colonne ; actions en ligne. Rien d'autre ne change.

## 3. « Mes propositions » : la carte « Photo de Throne »

`carte-photo-proposee.md`, colonne « Mes propositions ». Introduction **et** état vide : « Les poses, les modifications, les transitions et les photos que tu proposes apparaissent ici, avec ce qu'elles deviennent. »

```
320 px, en attente                        Acceptée et publiée (extrait)
┌──────────────────────────────┐          (✓) Acceptée le 4 décembre 2026
│ Photo de Throne              │  h2          Elle est présentée sur la page
│ Proposée le 2 décembre 2026  │              de Throne.
│ (◷) En attente de validation │  statut  Voir la page de Throne          lien 44 px
│     Elle sera présentée sur  │          Pour la faire retirer de la page
│     la page de Throne une    │          de Throne, écris à
│     fois acceptée.           │          contact@acrofunjam.fr.          textMuted
│ ──────────────────────────── │          ───────────────
│ ┌──────────────────────────┐ │          [aperçu 240]
│ │▒▒▒▒▒▒┌──────┐▒▒▒▒▒▒▒▒▒▒▒▒│ │  aperçu ≤ 240, inerte
│ │▒▒▒▒▒▒│ 2:3  │▒▒▒▒▒▒▒▒▒▒▒▒│ │
│ │▒▒▒▒▒▒└──────┘▒▒▒▒▒▒▒▒▒▒▒▒│ │          Refusée : (i) Refusée le …
│ └──────────────────────────┘ │          Elle n'est pas présentée…
│ Photo : Léa Martin           │          La photo a été supprimée après
│ Texte alternatif             │          le refus.
│ Throne vu de profil          │          Motif du refus
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │          Cette photo montre High Bird…
│ [ Retirer ma proposition   ] │          (pas d'aperçu, pas de cadre)
└──────────────────────────────┘
```

Grand écran : même carte dans la colonne de 640 px ; l'aperçu prend la largeur de la carte, la photo est plafonnée à 240 px et centrée sur le passe-partout ; boutons du retrait en largeur du contenu.

## 4. File de validation : la carte « Photo de Bird »

`carte-photo-proposee.md`, colonne « file ». Introduction de la file : « Vérifie chaque proposition de pose, de modification, de transition ou de photo : accepte-la, ajuste-la avant de l'accepter ou refuse-la. »

```
320 px, Bird a 3 photos                   Bird a 5 photos
┌──────────────────────────────┐          ┌──────────────────────────────┐
│ Photo de Bird                │          │ Photo de Bird                │
│ Proposée par alice@example.  │          │ Proposée par alice@…         │
│ org le 2 décembre 2026       │          │ [aperçu]                     │
│ ┌──────────────────────────┐ │          │ Photo : Léa Martin           │
│ │▒▒▒▒┌──────────┐▒▒▒▒▒▒▒▒▒▒│ │ ≤ 320    │ Texte alternatif             │
│ │▒▒▒▒│   3:4    │▒▒▒▒▒▒▒▒▒▒│ │          │ Aucun                        │
│ │▒▒▒▒│          │▒▒▒▒▒▒▒(🔍)│ │ loupe    │ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │
│ └──────────────────────────┘ │          │ Bird a déjà 5 photos, le     │
│ Photo : Léa Martin           │          │ maximum : pour accepter      │
│ Texte alternatif             │          │ celle-ci, retire d'abord une │
│ Bird vue de face             │          │ photo de la pose. Sinon,     │
│ Bird a 3 photos sur 5.       │ textMuted│ refuse la proposition.       │
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │          │ [ Gérer les photos de Bird ] │
│ [   Accepter et publier    ] │          │ [         Refuser          ] │
│ [ Ajuster avant de publier ] │          └──────────────────────────────┘
│ [         Refuser          ] │
└──────────────────────────────┘
```

Grand écran : colonne de 640 px (inchangée) ; l'aperçu prend la largeur de la carte, plafonné à 320 px ; décisions en ligne. Comptes rendus, ajustements, refus : `carte-photo-proposee.md`.

## 5. Agrandissement : « Signaler cette photo »

Complément de `dialogue-agrandissement.md` (page d'une pose seulement ; jamais dans la file). Dans le pied, après le crédit :

```
320 px                                    Grand écran (pied en ligne)
Photo : Hugo Bernard                      Photo : Hugo Bernard   Signaler cette photo   [‹ Photo précédente] [Photo suivante ›]
Signaler cette photo                      (flex: 1)              Par e-mail à contact@…
Par e-mail à contact@acrofunjam.fr
[ ‹ Photo précédente         ]
[         Photo suivante ›   ]
```

- Bloc `div.photo-viewer__report` (grille, écart 0) : lien `a href="mailto:…"` « Signaler cette photo », `primary` souligné, `semibold`, `size.sm`, `inline-flex`, `min-block-size: touchTarget` ; puis « Par e-mail à contact@acrofunjam.fr » en `size.sm` `textMuted`, adresse sélectionnable (`user-select: text`, `overflow-wrap: anywhere`). Aucune icône, jamais `danger`.
- Contrastes sur `surface` : `primary` 7,1 / 8,2:1 ; `textMuted` 7,0 / 7,3:1.
- Grand écran : entre le crédit (`flex: 1`) et la navigation, aligné en haut avec le crédit ; passe à la ligne avec `flex-wrap` si la place manque.
- Survol : `primaryHover`, soulignement 2 px ; focus : anneau `focus`, rayon `radius.sm` ; pressé : `primaryActive`. `forced-colors` : `LinkText`.

## Accessibilité visuelle

| Couple | Aube | Nuit |
|---|---|---|
| `text` (phrase d'usage, charte) sur `surfaceHover` | 13,5:1 | 12,6:1 |
| `primary` (adresse, résumé du repli) sur `surfaceHover` / `surface` | 5,9 / 7,1:1 | 7,1 / 8,2:1 |
| `text` (titre du panneau d'arrêt) sur `surface` ; icône `info` | 16,2:1 ; 5,7:1 | 14,4:1 ; 9,1:1 |
| `text` sur `infoSurface` (alertes information) | 13,9:1 | ≥ 11:1 (existant) |
| `textMuted` (introduction, place qui reste) sur `background` / `surface` | 6,3 / 7,0:1 | 7,9 / 7,3:1 |

Rien ne repose sur la couleur : limites écrites, statuts écrits avec icône de forme distincte, `ol` numérotée pour la charte.

## Check-list visuelle pour l'implémentation

- `AddPhotoPage` en variante « proposer » : même composant, mêmes classes ; nouvelles classes proposées `.photo-charter` (`details`, rendu `.tag-meanings`), `.photo-usage` (phrase d'usage), `.stop-panel` (ou réutiliser la classe du panneau « aucun flow »).
- Cartes : `.proposal-card--photo`, `.proposal-photo` (cadre), `.proposal-photo--review` (`max-block-size: var(--afj-size-photo-review-max-height)` sur l'image), `.proposal-photo--follow-up` (`--afj-size-photo-follow-up-max-height`), `.proposal-card__room` (place qui reste), `.proposal-card__maximum`, `.my-proposal__withdraw` (zone du retrait), `.my-proposal__contact`.
- Dialogue : `.photo-viewer__report`.
- 320 px et zoom 400 % : adresse e-mail et « Proposer une autre photo de Throne » passent à la ligne, aucun défilement horizontal.
- Aucune animation nouvelle.

## Questions

1. **Phrase d'usage sur fond `surfaceHover`** (recommandé) plutôt qu'en simple texte : elle se détache de l'aide et se lit comme un engagement ; à valider.
2. **Compte rendu du retrait en variante information** (recommandé) plutôt que succès : rien n'est publié, pas de coche verte.
3. **Repli de la charte fermé par défaut** (recommandé) : ouvert, il pousse le champ Photo sous la ligne de flottaison à 320 px (≈ 420 px de texte).
4. **Icône plus sur « Proposer une photo »** : les deux autres actions n'en ont pas ; je la garde pour l'aligner sur « Ajouter une photo » du validateur (même geste). Sans icône si l'on préfère un groupe homogène.
