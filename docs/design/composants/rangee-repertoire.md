# Rangée de la page « Ce que je sais faire » (story 15b)

Une pose ou une transition par rangée, **sans carte** (UX-93) : des filets `divider` séparent les rangées, posées sur le fond de page. Écran : `../ecrans/15b-ce-que-je-sais-faire.md`. Maquette : `../maquettes/15b-ce-que-je-sais-faire.html`. Cases : `bloc-je-sais-faire.md`, « Variante rangée ».

Deux variantes : **pose** (nom, vignette, difficultés, « Ses transitions », cases) et **transition** (libellé, difficultés, cases ; jamais de vignette ni de « Ses transitions »).

## Structure

Balisage : `ul.repertoire-list` (`role="list"`, la liste perd sa sémantique sans puces dans Safari) > `li.repertoire-row` (`--pose` ou `--transition`) > `div.repertoire-row__info` (nom, `dl` des difficultés, lien « Ses transitions ») + `img.repertoire-row__thumbnail` (pose avec photo seulement) + `fieldset.mastery.mastery--row` ; puis, s'il y a lieu, l'alerte compacte et la suggestion.

Ordre du DOM (= tabulation) : nom, « Ses transitions », « en base », « en flyer », bouton de la suggestion. La vignette n'est pas un arrêt.

### 320 px (liste de 288 px)

Pose avec photo et transitions au départ :

```
──────────────────────────────────────   filet divider (haut de la liste, puis bas de chaque rangée)
Bird                       ┌────────┐    nom : Unbounded md semibold, text, souligné ; cible 44
‾‾‾‾                       │ photo  │    vignette sizes.thumbnail (80), radius.sm, photoMat
Base ◔ Découverte          │  80×80 │    difficultés compactes : sm, une paire par ligne
Flyer ◑ Débutant           └────────┘
Ses transitions                          lien : sm semibold primary, souligné ; cible 44
‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
(☐ en base) (☑ en flyer)                 pastilles 44, écart sm
──────────────────────────────────────
```

Pose sans photo (Star) : **ni vignette ni espace réservé** : la zone d'information prend toute la largeur, les deux difficultés tiennent alors sur une ligne.

Transition, sous le titre « Depuis Star » :

```
──────────────────────────────────────
Ninja Star, vers Star                    libellé : Figtree md semibold, text, souligné ; cible 44
‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
Base ● Avancé   Flyer ● Avancé           difficultés compactes, une ligne
(☑ en base) (☐ en flyer)
──────────────────────────────────────
```

Grille mobile : `grid-template-columns: minmax(0, 1fr) auto` ; zones `"info thumb" "choices choices"` ; écart `spacing.sm` (lignes) / `spacing.md` (colonnes) ; `align-items: start`. Sans vignette : `"info info"`. Alerte et suggestion : `grid-column: 1 / -1`.

Hauteurs à 320 px : pose avec vignette et « Ses transitions » ≈ 16 + 134 + 8 + 44 + 16 = **218 px** ; pose sans transition au départ ≈ 174 px ; transition ≈ 149 px.

### Grand écran (liste ≥ 40em, requête de conteneur sur la section)

Une rangée par ligne ; la liste porte les colonnes et chaque rangée les reprend (`grid-template-columns: subgrid`, `grid-column: 1 / -1`), pour que **les vignettes et les cases soient alignées en colonnes** d'une rangée à l'autre.

```
Poses :        minmax(0, 1fr)                                     auto        auto
               Bird                                               ┌──────┐    (☐ en base) (☑ en flyer)
               Base ◔ Découverte   Flyer ◑ Débutant   Ses transitions │ 80×80│
                                                                  └──────┘
Transitions :  minmax(0, 1fr)                                                 auto
               Vers Throne                                                    (☐ en base) (☐ en flyer)
               Base ◑ Débutant   Flyer ◔ Découverte
```

- Poses : colonnes `minmax(0, 1fr) auto auto` (information, vignette, cases) ; transitions : `minmax(0, 1fr) auto`. Les cases sont **alignées à droite** dans les deux sections : leurs colonnes tombent l'une sous l'autre d'une section à l'autre.
- Pose sans photo : la cellule de la vignette reste vide (aucun passe-partout dessiné, aucun cadre) ; c'est la seule façon de garder les cases en colonne. Point signalé dans l'écran (question 3).
- Information : nom sur la première ligne ; difficultés puis « Ses transitions » sur la deuxième (`flex-wrap`, écart `spacing.xs` / `spacing.lg`).
- `align-items: center` ; padding vertical `spacing.sm`. Hauteur d'une pose : environ 104 px (8 + nom 44 + ligne 44 + 8, la vignette de 80 y tient) ; d'une transition : environ 81 px (8 + 44 + 21 + 8).
- Repli sans `subgrid` : chaque rangée est sa propre grille avec les mêmes colonnes ; les cases restent à droite (`justify-self: end`), seules les vignettes peuvent se décaler de quelques pixels.

## Éléments

| Élément | Tokens |
|---|---|
| Liste | marge et padding nuls, `list-style: none` ; filet haut `borderWidth` `divider` ; `container-type: inline-size` porté par la section |
| Rangée | padding `spacing.md` 0 (mobile), `spacing.sm` 0 (≥ 40em de liste) ; filet bas `borderWidth` `divider` (décoratif) ; aucun fond, aucun survol de rangée (seuls les contrôles réagissent) ; au-delà de quelques centaines de rangées : `content-visibility: auto` et `contain-intrinsic-size: auto calc(var(--afj-size-thumbnail) + 2 * var(--afj-spacing-md))` (UX-96) |
| Nom d'une pose (lien) | `typography.fontFamilyDisplayWeb` (Unbounded), `size.md`, `weight.semibold`, interligne `tight`, `text` (14,7:1 / 15,6:1 sur `background`) ; souligné `borderWidth` ; `display: inline-flex`, `align-items: center`, `min-block-size: sizes.touchTarget` ; `overflow-wrap: anywhere` |
| Libellé d'une transition (lien) | « Vers Throne », « Ninja Star, vers Star » (UX-94) ; mène à la page de la pose de départ, ancre existante `#transition-depuis-<id>` (D5) ; Figtree `size.md`, `weight.semibold`, même rendu de lien que le nom. Figtree et non Unbounded : le titre « Depuis Bird » au-dessus est en Unbounded, le libellé s'y subordonne |
| Lien, survol / focus / pressé | soulignement `borderWidthStrong` / anneau `focus` 3 px décalé de 2 px, rayon `radius.sm` / couleur `text` inchangée |
| Vignette | `sizes.thumbnail` (80) × 80, rayon `radius.sm`, fond `photoMat`, photo **contenue** (`object-fit: contain`), `alt=""` (décorative, R2) ; ni lien ni arrêt de tabulation ; zone `thumb`, `align-self: start` (mobile) |
| Difficultés compactes (`dl.difficulty-inline`) | `display: flex`, `flex-wrap: wrap`, écart `spacing.xs` (lignes) / `spacing.md` (colonnes) ; marge nulle ; une paire = `div` en `inline-flex`, `align-items: center`, écart `spacing.xs` |
| — mot du rôle (`dt`) | « Base » / « Flyer », **toujours écrit**, `size.sm`, `weight.semibold`, **couleur du rôle** : `base` (5,8:1 / 10,0:1 sur `background`), `flyer` (5,1:1 / 9,9:1) |
| — niveau (`dd`) | phase de lune `sizes.moon` (18) en couleur du rôle, `aria-hidden` ; niveau écrit `size.sm`, `regular`, `text` |
| « Ses transitions » (R12) | `a href="#depuis-<id>"` ; texte visible « Ses transitions », suffixe masqué « depuis Bird » (nom « Ses transitions depuis Bird ») ; `size.sm`, `weight.semibold`, `primary` (6,4:1 / 8,9:1 sur `background`), souligné ; `inline-flex`, `min-block-size: sizes.touchTarget` ; survol `primaryHover` + soulignement 2 px ; focus anneau `focus`, rayon `radius.sm` ; pressé `primaryActive`. Absent si aucune transition au départ n'est présentée (selon la vue et la recherche) |

Le mot du rôle en couleur reprend le code de la pastille de rôle (`pastille-role.md`) sous une forme compacte : pas de capsule ni de fond, pour tenir à 320 px à côté de la vignette. La couleur n'est jamais seule : le mot et le niveau sont écrits, la phase de lune change de forme.

## États

| État | Rendu |
|---|---|
| Repos | ci-dessus |
| Case en échec | alerte compacte sous la rangée (`bloc-je-sais-faire.md`) ; la rangée ne change pas |
| Suggestion | zone `surfaceHover` sous la rangée de la transition |
| Élément décoché dans la vue restreinte | aucun rendu propre (UX-103) |
| Cible d'une ancre | aucune : « Ses transitions » focalise le titre « Depuis Bird », pas une rangée |

## Couleurs forcées

Filets en `CanvasText` (bordures forcées par le système) ; noms et « Ses transitions » en `LinkText` ; mots du rôle et lunes en `CanvasText` ; vignette inchangée (image) ; pastilles : `bloc-je-sais-faire.md`.

## Mobile (React Native)

Hors périmètre (Q347).
