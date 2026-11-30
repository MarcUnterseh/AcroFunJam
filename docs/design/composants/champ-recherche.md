# Champ de recherche (story 15b)

Premier champ de recherche du site : « Rechercher une pose ou une transition » sur la page « Ce que je sais faire » (UX-91). Écran : `../ecrans/15b-ce-que-je-sais-faire.md`. Il dérive du champ texte (`champ.md`) : même libellé, même hauteur, même contour ; il y ajoute une **loupe** décorative au début et un bouton **« Effacer la recherche »** à la fin.

## Structure

```
Rechercher une pose ou une transition        label : md, semibold, text
╭──────────────────────────────────────╮
│ ⌕  bird                          ( ✕ )│    48 px ; loupe textMuted ; bouton 44 × 44, seulement si le champ n'est pas vide
╰──────────────────────────────────────╯
```

Balisage : `search` > `div.field.field--search` > `label` + `div.field__search` (position relative) > `svg.icon` loupe (`aria-hidden`) + `input type="search" enterkeyhint="search"` + `button type="button"` (rendu seulement quand la valeur n'est pas vide) ; le texte « Effacer la recherche » est dans le bouton, masqué visuellement.

| Élément | Tokens |
|---|---|
| Libellé | `champ.md` : `size.md`, `weight.semibold`, `text` |
| Champ | `champ.md` : hauteur `sizes.control` (48), fond `surface`, contour `borderWidth` `border` (3,4:1 sur `surface`, 3,06:1 sur `background`), rayon `radius.md`, texte `size.md` `text` ; padding de début `spacing.md` + `sizes.icon` + `spacing.sm` (44 px), padding de fin `sizes.touchTarget` + `spacing.xs` (48 px) ; `inline-size: 100%` sur mobile, `min(100%, sizes.formMaxWidth)` à partir de 40em |
| Loupe | icône **loupe** existante, `sizes.icon`, `textMuted` (7,0:1 / 7,3:1 sur `surface`), à `spacing.md` du bord, centrée verticalement ; `pointer-events: none` |
| Croix native | retirée (`::-webkit-search-cancel-button { appearance: none }`) : un seul bouton d'effacement, de 44 px, avec un nom |
| Bouton « Effacer la recherche » | `sizes.touchTarget` × `sizes.touchTarget`, à `spacing.xs` du bord de fin, centré ; fond transparent, sans contour, rayon `radius.pill` ; icône **croix** `sizes.icon` en `text` |
| Bouton, survol / focus / pressé | fond `surfaceHover` / anneau `focus` 3 px, décalé de **−2 px vers l'intérieur** (`outline-offset: calc(-1 * focusRingOffset)`) pour rester dans le champ / fond `divider` |

Pas d'espace réservé (`placeholder`) : le libellé visible suffit et un texte gris dans le champ se lit comme une valeur.

## États du champ

| État | Rendu |
|---|---|
| Vide | loupe, aucun bouton |
| Saisi | valeur `text`, bouton « Effacer la recherche » |
| Survol (pointeur fin) | contour `text` (règle de `champ.md`) |
| Focus | anneau `focus` 3 px décalé de 2 px autour du champ ; la loupe ne change pas |
| Désactivé, invalide | jamais : la recherche n'a pas d'erreur |

« Effacer la recherche » vide le champ, rend le focus au champ et fait disparaître le bouton ; « Échap » fait de même (UX-91). « Entrée » ferme le clavier virtuel ; rien n'est envoyé.

Pas de barre de recherche « collante » (UX-91, UX-112).

## Couleurs forcées

Contour du champ `CanvasText` ; loupe et croix en `CanvasText` / `ButtonText` ; focus en `Highlight`.
