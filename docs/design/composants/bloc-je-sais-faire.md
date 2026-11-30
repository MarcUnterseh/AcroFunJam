# Bloc « Je sais faire » (page d'une pose)

Story 15 « Déclarer ce que je maîtrise ». Écran : `../ecrans/15-je-sais-faire.md`. Maquette : `../maquettes/15-je-sais-faire.html`. Story 15b (variante rangée, lien « Tout ce que je sais faire ») : `../ecrans/15b-ce-que-je-sais-faire.md`, `../maquettes/15b-ce-que-je-sais-faire.html`. Carte : `docs/domain/decouverte.md`, « Story 15 » (M9 à M11, M15, M16, UX-72 à UX-85, décisions 1 à 4).

Le terme métier est **maîtrise** (code : `mastery`) ; à l'écran, on écrit toujours **« Je sais faire »**, jamais « Je maîtrise » ni « valider ».

Un groupe de deux **vraies cases à cocher** en pastilles, « en base » et « en flyer », qui s'enregistrent dès qu'on coche. Il a deux variantes :

| Variante | Où | Rendu |
|---|---|---|
| **Pose** (`mastery--pose`) | en haut du corps de la page, sous le ciel, avant la section des photos (UX-72) | petit cadre (`surface`, contour `divider`, `radius.md`), légende `size.md` en `text`, **aide** sous la légende |
| **Transition** (`mastery--transition`) | dans chaque élément de transition, juste après les pastilles de difficulté et avant la ligne « Étiquettes » (UX-73) | sans cadre (l'élément est déjà une carte), légende `size.sm` en `textMuted`, sans aide |
| **Rangée** (`mastery--row`, story 15b) | dans chaque rangée de la page « Ce que je sais faire » (`rangee-repertoire.md`) | sans cadre, **légende masquée visuellement** (« Je sais faire Bird »), sans aide ; pastilles alignées à droite sur grand écran (section « Variante rangée » ci-dessous) |

Le même emplacement de la variante pose reçoit aussi la **silhouette du chargement**, l'**invitation du visiteur** et le **message « Impossible de charger ce que tu sais faire »**, à la même largeur. La page ne saute donc pas d'un état à l'autre (sections « Chargement », « Invitation » et « Répertoire impossible à charger » ci-dessous).

## Structure

Variante pose, 320 px (cadre de 288 px, contenu de 256 px) :

```
┌────────────────────────────────────┐   cadre : surface, contour divider, radius.md, padding md
│ Je sais faire                      │   legend : md, semibold, text
│ Enregistré dès que tu coches.      │   aide : sm, textMuted (aria-describedby)
│ (☐ en base)  (☐ en flyer)          │   pastilles 44 px, écart sm
└────────────────────────────────────┘
```

Variante transition, dans l'élément (contenu de 256 px à 320 px) :

```
│ Throne ⤳ Bird                      │   h3
│ Vers Bird                          │
│ [Base] ◑ Débutant                  │   pastilles de rôle (lecture)
│ [Flyer] ◑ Débutant                 │
│ Je sais faire                      │   legend : sm, semibold, textMuted
│ (☐ en base)  (☑ en flyer)          │   cases (choix)
│ Étiquettes (pop)                   │
│ …                                  │
```

Pastille cochée « en base » / « en flyer » :

```
╭━━━━━━━━━━━━╮     ╭━━━━━━━━━━━━━╮
┃ ☑ en base  ┃     ┃ ☑ en flyer  ┃    coche native (accent du rôle) + bordure 2 px du rôle
╰━━━━━━━━━━━━╯     ╰━━━━━━━━━━━━━╯    + fond baseSurface / flyerSurface + libellé semi-gras
```

Balisage : `fieldset.mastery` > `legend.mastery__legend` + `p.mastery__help` (pose seulement) + `div.mastery__choices` > deux `label.mastery-choice` (avec le modificateur `--base` ou `--flyer`), qui **englobent** chacun leur `input type="checkbox"` et leur libellé. Le libellé commence par un préfixe masqué (`<span class="visually-hidden">Je sais faire Bird </span>en base`), jamais par un `aria-label` (UX-75). L'aide est reliée au `fieldset` par `aria-describedby`. Variante pose : le cadre est un `div.mastery-panel` qui contient le `fieldset` et son message d'échec. Il n'est pas porté par le `fieldset`, sinon la `legend` se poserait à cheval sur la bordure.

| Élément | Tokens |
|---|---|
| `fieldset` | marge, padding et bordure remis à zéro ; `min-inline-size: 0` ; `display: grid`, écart `spacing.xs` ; variante transition : marge haute `spacing.xs` (sous les difficultés) |
| Cadre (`div.mastery-panel`, pose) | fond `surface` ; contour `borderWidth` `divider` (décoratif : les contrôles sont les pastilles) ; rayon `radius.md` ; padding `spacing.md` ; `display: grid`, écart `spacing.sm` ; `inline-size: min(100%, sizes.formMaxWidth)` (400 px sur grand écran, toute la largeur à 320 px) : la même largeur dans tous les états |
| `legend` (pose) | `size.md`, `weight.semibold`, `text` (16,2:1 / 14,4:1 sur `surface`) ; padding nul |
| `legend` (transition) | `size.sm`, `weight.semibold`, `textMuted` (7,0:1 / 7,3:1 sur `surface`), interligne `tight` : même niveau que les termes « Étiquettes » et « Vidéos » de l'élément |
| Aide (pose) | `size.sm`, `regular`, `textMuted` ; marge basse `spacing.xs` (en plus de l'écart) |
| Conteneur des pastilles | `display: flex`, `flex-wrap: wrap`, écart `spacing.sm` dans les deux sens |
| Pastille (`label`) | rendu de `groupe-cases-pastilles.md` : `display: inline-flex`, `align-items: center`, écart `spacing.sm` ; **hauteur minimale `sizes.touchTarget` (44)** ; padding `spacing.sm` + `spacing.xs` (12 px) à gauche, `spacing.md` à droite ; fond `surface` ; bordure `borderWidth` `border` (3,4:1 sur `surface`) ; rayon `radius.pill` ; curseur `pointer` ; `max-inline-size: 100%` |
| Case | native, `sizes.icon` (20) ; `accent-color` **`base`** ou **`flyer`** selon la pastille ; marge nulle ; jamais masquée (elle porte la coche) |
| Libellé | « en base » / « en flyer », `size.md`, `regular`, `text` ; en minuscules : il complète la légende (« Je sais faire … en base ») |

Largeurs : « en base » ≈ 108 px, « en flyer » ≈ 112 px ; les deux tiennent sur une ligne de 256 px (écart 8). Au zoom à 200 % ou avec un texte agrandi, la seconde passe à la ligne ; aucun défilement horizontal.

## États (par pastille)

| État | Rendu |
|---|---|
| Repos | fond `surface`, bordure 1 px `border`, case vide, libellé `regular` |
| Survol (pointeur fin) | fond `surfaceHover`, bordure 1 px `text` |
| Focus clavier (`label:has(input:focus-visible)`) | anneau `focus`, épaisseur `focusRingWidth`, décalé de `focusRingOffset`, **autour de la pastille entière**, rayon `radius.pill` ; l'anneau natif de la case est retiré |
| **Cochée « en base »** | **coche** (case native, accent `base`) + bordure **`borderWidthStrong` (2 px) `base`** (padding réduit de 1 px : le texte ne bouge pas) + fond **`baseSurface`** + libellé **`weight.semibold`** |
| **Cochée « en flyer »** | idem avec `flyer` et `flyerSurface` |
| Cochée + survol | inchangée |
| Cochée + focus | cochée + anneau `focus` |
| Envoi en cours | **aucun rendu propre** : la case reste dans l'état voulu, n'est jamais désactivée et rien ne tourne (UX-76). Le succès est silencieux : la case cochée en est la preuve (UX-77) |
| Désactivée | jamais utilisée |

**Pourquoi la couleur du rôle plutôt que `selected`** : la couleur relie la case à la pastille de difficulté du même rôle, juste au-dessus (« Base » terre, « Flyer » ciel). C'est la règle des tuiles de difficulté (`principes.md`, « Rôles codés par la couleur, le mot toujours écrit »). La couleur n'est **jamais seule** : coche, bordure doublée, semi-gras et mot « base » ou « flyer » écrit (UX-85).

**Pourquoi la case ne se confond pas avec la pastille de rôle** : la pastille de rôle se lit (fond plein, mot du rôle en capsule, lune, aucun contour). La case se choisit (contour `border` au repos, case visible, libellé en minuscules, sous une légende). Elles n'ont en commun que la teinte de l'état coché.

Contrastes (aube / nuit) :

| Paire | Aube | Nuit | Seuil |
|---|---|---|---|
| `text` sur `baseSurface` / `flyerSurface` (libellé coché) | 13,5 / 13,4 | 11,8 / 12,5 | 4,5 |
| `text` sur `surface` / `surfaceHover` (repos, survol) | 16,2 / 13,5 | 14,4 / 12,6 | 4,5 |
| `base` / `flyer` sur `surface` (bordure 2 px cochée) | 6,4 / 5,7 | 9,2 / 9,1 | 3 |
| `base` / `flyer` sur `baseSurface` / `flyerSurface` (case cochée) | 5,4 / 4,7 | 7,6 / 7,9 | 3 |
| `border` sur `surface` (bordure au repos) | 3,4 | 3,4 | 3 |
| `focus` sur `surface` (anneau) | 5,7 | 9,1 | 3 |

À noter : `flyer` et `focus` ont la même valeur (`#1D69AE` / `#8FC1F3`). Une pastille « en flyer » cochée et focalisée montre donc deux contours bleus, séparés par le décalage de 2 px. Ce n'est pas ambigu, car l'état coché se lit aussi par la coche, le fond et la graisse. Les tuiles de difficulté « Flyer » font de même.

## Lien « Tout ce que je sais faire » (variante pose, story 15b, D8)

Un lien discret vers `/je-sais-faire`, **dernière ligne du cadre** de la variante pose (après les pastilles et après un éventuel message d'échec), **hors du `fieldset`** : il n'appartient pas au groupe de cases et n'entre pas dans sa description (`aria-describedby` de l'aide inchangé).

```
┌────────────────────────────────────┐
│ Je sais faire                      │
│ Enregistré dès que tu coches.      │
│ (☐ en base)  (☐ en flyer)          │
│ Tout ce que je sais faire          │   lien : sm, primary, souligné, 44 px de cible
│ ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾          │
└────────────────────────────────────┘
```

| Élément | Tokens |
|---|---|
| Ligne (`p.mastery__more`) | marge nulle ; dans la grille du cadre (écart `spacing.sm`) |
| Lien | `size.sm`, `weight.regular`, `primary` (7,1:1 / 8,1:1 sur `surface`), souligné `borderWidth` ; `display: inline-flex`, `align-items: center`, `min-block-size: sizes.touchTarget` ; marge haute négative `calc(spacing.sm - spacing.md)` (−8 px) pour que la ligne ne paraisse pas détachée des pastilles |
| Survol / focus / pressé | `primaryHover` et soulignement `borderWidthStrong` / anneau `focus`, rayon `radius.sm` / `primaryActive` (règles de l'invitation) |

- Discret par la taille (`sm`) et la graisse normale, mais **lien ordinaire** (souligné, couleur des liens), jamais un bouton : il mène ailleurs.
- Le cadre gagne environ 44 px de haut (130 → 174 px à 320 px ; l'écart `spacing.sm` est repris par la marge négative, le texte ne s'écarte des pastilles que de la demi-cible). La **silhouette du chargement** contient la même ligne (invisible), pour garder la même hauteur.
- Absent de l'invitation du visiteur, du message « Impossible de charger ce que tu sais faire » et de la variante transition. Présent sur la page de toute personne connectée, même quand rien n'est coché.
- Couleurs forcées : `LinkText`.

## Variante rangée (`mastery--row`, story 15b, UX-93)

Les mêmes pastilles, sans cadre, sans aide, sans légende visible. Rangée complète (nom, vignette, difficultés, « Ses transitions ») : `rangee-repertoire.md`.

| Élément | Tokens |
|---|---|
| `fieldset.mastery.mastery--row` | marge, padding, bordure à zéro ; `min-inline-size: 0` ; zone `choices` de la grille de la rangée ; `align-self: center` sur grand écran |
| `legend` | **masquée visuellement** (`visually-hidden`) : « Je sais faire Bird », « Je sais faire la transition de Throne vers Bird », « Je sais faire la transition Ninja Star » (UX-111) |
| Libellés | préfixe masqué complet, comme ailleurs (« Je sais faire Bird en base ») : le nom accessible ne dépend jamais du titre « Depuis Bird » ni du libellé court « Vers Throne » (UX-94) |
| Conteneur des pastilles | `display: flex`, `flex-wrap: wrap`, écart `spacing.sm` ; **`justify-content: flex-end` à partir de 40em de liste** (les pastilles s'alignent à droite, dans les poses comme dans les transitions) ; `flex-start` en dessous |
| Pastilles | rendu et états **inchangés** (repos, survol, focus, cochée terre / ciel) |

À 320 px : 108 + 8 + 112 = **228 px** sur une ligne de 288 px. Au zoom à 200 %, « en flyer » passe sous « en base ».

Message d'échec et suggestion : **même rendu** que la variante transition (alerte compacte, zone `surfaceHover`), placés **sous la rangée** (`grid-column: 1 / -1`). À partir de 40em de liste, ils se rangent **sous les pastilles, à droite** (`justify-self: end`, `inline-size: min(100%, sizes.formMaxWidth)`) : ils restent près de la case qu'ils concernent, et le focus, resté sur la case, les a juste au-dessous. Rien ne défile quand on accepte la suggestion (UX-100).

Élément décoché dans la vue « Seulement ce que je sais faire » : **aucun rendu propre** (UX-103) ; ses deux pastilles au repos suffisent.

## Message d'échec (UX-78, M11)

Sous le bloc concerné : dans le cadre de la variante pose, après les pastilles ; dans l'élément de transition, juste après le `fieldset`. Rendu **compact** de l'alerte (celui de `rangee-videos.md`) :

```
┃ (!) Impossible d'enregistrer que tu sais faire
┃     la transition de Throne vers Bird en flyer :
┃     AcroFunJam est injoignable. Vérifie ta
┃     connexion Internet, puis réessaie.
```

| Élément | Tokens |
|---|---|
| Conteneur (`p role="alert"` dans un `div`) | `display: flex`, `align-items: flex-start`, écart `spacing.sm` ; fond `dangerSurface` ; barre gauche `sizes.accentBar` `danger` ; rayon `radius.md` ; padding `spacing.sm` vertical, `spacing.md` horizontal ; marge haute `spacing.xs` |
| Icône | erreur, `sizes.icon`, `danger` (5,8:1 / 7,9:1 sur `dangerSurface`), `aria-hidden` |
| Texte | `size.sm`, `regular`, `text` (14,4:1 / 13,2:1 sur `dangerSurface`) |

- Aucune action dans le message : la case est revenue à son état enregistré ; pour réessayer, on coche de nouveau.
- Pas de contour rouge sur la pastille : elle n'est pas « invalide », elle est simplement revenue à son état. Le focus reste sur la case (UX-78).
- Le message disparaît au prochain succès dans ce bloc, sans animation.
- Dans le cadre de la variante pose, le message **n'élargit pas** le cadre : il passe à la ligne dans sa largeur (400 px sur grand écran).
- Un message par case en échec : chacun reste tant que sa case n'est pas enregistrée (deux poses de la suggestion en échec : deux messages).

## Suggestion des poses (variante transition, M15, décision 3)

Juste après le bloc de la transition qu'on vient de cocher (après le message d'échec s'il y en a un) :

```
│ ┌────────────────────────────────┐ │
│ │ Et ses poses, tu sais les      │ │   p : sm, text
│ │ faire en base ?                │ │
│ │ ╭────────────────────────────╮ │ │
│ │ │ ✓ Cocher aussi Throne et   │ │ │   bouton secondaire, fond surface
│ │ │   Bird en base             │ │ │
│ │ ╰────────────────────────────╯ │ │
│ └────────────────────────────────┘ │
```

| Élément | Tokens |
|---|---|
| Zone (`div.mastery-suggestion`) | `container-type: inline-size` ; `display: grid`, écart `spacing.sm` ; fond **`surfaceHover`** (zone intérieure d'une carte) ; rayon `radius.sm` ; padding `spacing.sm` vertical, `spacing.md` horizontal ; aucune bordure ; marge haute `spacing.xs` |
| Phrase | `size.sm`, `regular`, `text` (13,5:1 / 12,6:1 sur `surfaceHover`) |
| Bouton | `bouton.md` secondaire, padding horizontal `spacing.md`, hauteur minimale `sizes.touchTarget` ; **fond `surface`** (sur `surfaceHover`, le contour `border` tomberait à 2,8:1 ; sur `surface`, il est à 3,4:1) ; icône **coche** `sizes.icon` devant le texte, `aria-hidden` ; `inline-size: 100%` sous 22em de zone, largeur du contenu au-delà ; contenu **aligné à gauche** (`justify-content: flex-start`, `text-align: start`) ; le texte peut passer sur deux lignes à 320 px, dans le bouton (padding vertical `spacing.xs`) |
| Bouton, survol | fond `surfaceHover`, bordure `text` (comme tout bouton secondaire) |
| Bouton, focus | anneau `focus` décalé de 2 px |
| Bouton, pressé | fond `divider` |

- **Neutre, sans couleur de rôle ni d'information** : le rôle est écrit dans la phrase et dans le bouton. Une note `infoSurface` se confondrait avec le flyer, puisque `info` et `flyer` ont la même valeur.
- Le bouton ne nomme que les poses pas encore cochées dans ce rôle (« Cocher aussi Bird en base », « Cocher aussi Star en base »). Il n'y a ni bouton « Non merci » ni croix : on ignore la suggestion.
- Annoncée une fois en `polite` quand elle apparaît (la question, puis le texte du bouton).
- Après un clic, la zone disparaît, la case de la pose en haut de la page se coche, le focus revient sur la case de la transition qui vient d'être cochée et « Throne et Bird cochées en base » est annoncé (`polite`) ; rien d'autre ne bouge. Si l'enregistrement d'une pose échoue, le message d'échec (rendu ci-dessus, libellé de la pose) prend la place de la zone, sous le bloc de la transition.
- Si la transition n'a pas pu être enregistrée dans le rôle suggéré, la suggestion disparaît.
- Une seule suggestion par transition, pour le dernier rôle coché ; elle n'apparaît jamais au chargement de la page.

## Invitation du visiteur (M10, décision 4)

À l'emplacement de la variante pose, dans le **même cadre** (même silhouette que le bloc, donc sans saut de mise en page à la connexion) :

```
┌────────────────────────────────────┐
│ Connecte-toi pour noter les poses  │   p : md, text
│ et les transitions que tu sais     │
│ faire.                             │
│ Se connecter                       │   lien : primary, semibold, souligné, 44 px
└────────────────────────────────────┘
```

| Élément | Tokens |
|---|---|
| Cadre (`div.mastery-invitation`) | ceux du cadre de la variante pose ; `display: grid`, écart `spacing.xs` |
| Phrase | `size.md`, `regular`, `text` |
| Lien « Se connecter » | `primary` (7,1:1 / 8,1:1 sur `surface`), `weight.semibold`, souligné en permanence (`borderWidth`) ; `display: inline-flex`, `align-items: center`, `min-block-size: sizes.touchTarget` ; `justify-self: start` |
| Lien, survol / focus / pressé | `primaryHover` et soulignement `borderWidthStrong` / anneau `focus`, rayon `radius.sm` / `primaryActive` (règles du lien « Proposer une modification » de `carte-pose.md`) |

Une seule invitation par page, jamais dans les transitions. Ce n'est ni un bandeau `info` (ce n'est pas un état du site) ni un bouton primaire (l'action principale de la page reste « Proposer une transition depuis … »).

## Répertoire impossible à charger (M16, UX-79)

À la place du cadre de la variante pose, l'**alerte compacte** avec une action :

```
┃ (!) Impossible de charger ce que tu sais
┃     faire. Vérifie ta connexion Internet,
┃     puis réessaie.
┃     ( Réessayer )
```

| Élément | Tokens |
|---|---|
| Conteneur (`div.mastery-unavailable`) | rendu compact ci-dessus (`dangerSurface`, barre `danger`, `radius.md`, padding `spacing.sm` / `spacing.md`) ; `inline-size: min(100%, sizes.formMaxWidth)`, comme le cadre |
| Contenu | colonne, écart `spacing.sm` ; texte `size.sm` `text` |
| « Réessayer » | bouton secondaire, padding horizontal `spacing.md`, largeur du contenu ; contour `border` 3,1:1 sur `dangerSurface` (`alerte-formulaire.md`) ; pendant la nouvelle tentative : « Nouvelle tentative… » en `aria-disabled`, curseur `progress` (comme l'échec de chargement de la page) |

Aucune case dans les transitions, aucun cadre vide. Le reste de la page s'affiche normalement. Chaque nouvel échec de « Réessayer » remplace le paragraphe `role="alert"`, qui est donc relu ; une tentative réussie donne le focus à la première case du bloc de la pose.

## Chargement

Tant que la session ou le répertoire ne sont pas connus (décision B du 2026-11-30, qui lève ici la règle « pas d'espace réservé » de `carte-pose.md`) : à l'emplacement du bloc de la pose, une **silhouette inerte**, le cadre (`div.mastery-panel.mastery-panel--loading`, mêmes fond, contour, rayon et largeur) avec le contenu du bloc mis en page mais invisible (`visibility: hidden`) pour en avoir la hauteur ; `aria-hidden="true"`, aucune case ni autre contrôle, aucune animation. Rien dans les transitions. Le bloc remplace la silhouette sans déplacer la photo.

## Session expirée (UX-80)

Aucun rendu propre : bandeau habituel (`bandeau-information.md`), qui dit ce qui n'a pas été enregistré (décision A : « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. Se connecter ») ; en-tête en mode visiteur. Les cases disparaissent et l'**invitation du visiteur** prend la place du bloc de la pose. Le focus va sur le lien « Se connecter » du bandeau, avec l'anneau `focus` même quand le focus est mis par le code après un clic (règle `.info-banner a:focus`). Aucune autre annonce.

## Couleurs forcées (`forced-colors: active`)

| Élément | Rendu |
|---|---|
| Cadre (pose, invitation) | contour `CanvasText` 1 px (le `divider` disparaîtrait) |
| Pastille au repos | bordure `CanvasText` 1 px |
| Pastille cochée | bordure **2 px `Highlight`** ; la case native suit le thème système ; libellé semi-gras inchangé |
| Focus | anneau en `Highlight` (forcé par le système), autour de la pastille |
| Message d'échec, « impossible de charger » | contour `CanvasText` 1 px (le fond et la barre disparaissent ; l'icône et le texte restent) |
| Suggestion | contour `CanvasText` 1 px ; le bouton garde sa bordure (`ButtonText`) |
| Lien « Se connecter » | `LinkText`, souligné |

## Mobile (React Native)

Hors périmètre (Q347). Le jour venu : `Pressable` `accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`, coche dessinée, mêmes tokens (`base`, `baseSurface`, `flyer`, `flyerSurface`, `borderWidthStrong`, `touchTarget`).
