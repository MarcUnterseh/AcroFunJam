# Écran de la story 15b « Ce que je sais faire » (`/je-sais-faire`)

**Statut : proposition du 2026-11-30.** Direction « Soleil et Lune » ([ADR 0031](../../adr/0031-direction-visuelle-soleil-et-lune.md), `../principes.md`). Carte validée le 2026-11-30 : `docs/domain/decouverte.md`, « Story 15b » (R1 à R13, UX-86 à UX-112, D1 à D8, décisions 1 à 6). Scénarios `@web` (`@wip`) : `specs/features/repertoire/remplir-ce-que-je-sais-faire.feature`. Maquette statique (clair / sombre, 320 px et grand écran, couleurs forcées) : `../maquettes/15b-ce-que-je-sais-faire.html`.

Composants : `rangee-repertoire.md` (nouveau : rangée, difficultés compactes, vignette, « Ses transitions ») ; `champ-recherche.md` (nouveau) ; `bloc-je-sais-faire.md` (complété : variante `mastery--row`, lien « Tout ce que je sais faire ») ; `groupe-tuiles-radio.md` (complété : disposition « en ligne ») ; `en-tete.md` (complété : lien « Ce que je sais faire »). Réutilisés sans changement : alerte de formulaire (`alerte-formulaire.md`), bloc d'état vide (`catalog-empty`), invitation du visiteur, bandeau d'information. Libellés : ceux de la carte et des scénarios ; aucun libellé n'est proposé ici.

## Choix visuels structurants

1. **Une liste de travail, pas un catalogue** : une rangée par élément, posée sur le fond de page, séparée par des filets `divider` ; ni carte, ni ombre, ni survol de rangée. Le seul relief vient des pastilles « en base » / « en flyer ».
2. **Les cases en colonne sur grand écran** : la liste porte les colonnes (`subgrid`), les pastilles sont alignées à droite dans les poses comme dans les transitions. On coche « en descendant » sans chercher la case.
3. **Le nom à gauche, la vignette à droite**, comme sur la carte du catalogue : les noms restent alignés que la pose ait une photo ou non (Star n'a ni vignette ni espace réservé à 320 px).
4. **Les difficultés en ligne, rôle écrit et coloré** : « Base ◔ Découverte  Flyer ◑ Débutant » ; le mot du rôle en terre ou en ciel, la lune de la même couleur, le niveau en `text`. C'est la pastille de rôle sans sa capsule, pour tenir à côté de la vignette.
5. **Deux familles typographiques pour deux niveaux** : h2 « Poses » / « Transitions » et h3 « Depuis Bird » en Unbounded ; noms de poses en Unbounded `md` semi-gras ; libellés de transitions (« Vers Throne ») en Figtree semi-gras, subordonnés au titre « Depuis ».
6. **Le compteur parle par rôle, avec le point du rôle** : une ligne par rôle, précédée du point de couleur des tuiles de difficulté (décoratif), « En base : » en semi-gras.
7. **Tout le haut de la page est sobre et sans cadre** : titre, compteur, aide, recherche, vues, lien d'évitement. Les états vides et les incidents reprennent les blocs existants (état vide, alerte, invitation) : rien de nouveau à apprendre.

## Tokens

**Aucun token nouveau.** Valeurs utilisées : `background`, `surface`, `surfaceHover`, `divider`, `border`, `text`, `textMuted`, `primary` (et survol, pressé), `focus`, `base`, `baseSurface`, `flyer`, `flyerSurface`, `selected`, `selectedSurface`, `danger`, `dangerSurface`, `photoMat`, `info`, `infoSurface` ; `spacing.xs` à `xl` ; `radius.sm`, `md`, `lg`, `pill` ; `sizes.touchTarget`, `control`, `icon`, `moon`, `thumbnail`, `borderWidth`, `borderWidthStrong`, `accentBar`, `focusRingWidth`, `focusRingOffset`, `formMaxWidth`, `contentMaxWidth`.

Paires nouvelles à ajouter à `contrast.test.ts` (texte, seuil 4,5:1) :

| Paire | Aube | Nuit | Où |
|---|---|---|---|
| `base` sur `background` | 5,8 | 10,0 | mot « Base » et lune des difficultés compactes |
| `flyer` sur `background` | 5,1 | 9,9 | mot « Flyer » et lune |

Paires déjà vérifiées et utilisées : `text` / `textMuted` / `primary` sur `background` (14,7 / 6,3 / 6,4 ; 15,6 / 7,9 / 8,9), `border` sur `background` (3,06 / 3,7), pastilles cochées (`bloc-je-sais-faire.md`), `selected` sur `selectedSurface` (7,8 / 8,6).

## En-tête (R1, UX-86 à UX-88)

Détail : `en-tete.md`, « Lien « Ce que je sais faire » ».

```
320 px, utilisateur :                         320 px, validateur, page courante :
┌──────────────────────────────────┐          ┌──────────────────────────────────┐
│ ◒ AcroFunJam                     │          │ ◒ AcroFunJam      [À valider (3)]│
│     [Je sais faire] [Se déconnecter] │      │     [Je sais faire] [Se déconnecter] │
└──────────────────────────────────┘          │      ‾‾‾‾‾‾‾‾‾‾‾‾‾ soulignement 2 px │
                                              └──────────────────────────────────┘
≥ 64em :
│ ◒ AcroFunJam  [Propositions à valider (3)]   [Ce que je sais faire] alice@example.org (A) [Se déconnecter] │
```

- Sous 40em : avatar retiré, libellé court ; 255 px sur 288.
- 40em à 64em : libellé court ; adresse masquée visuellement (proposition, question 1) ; avatar présent.
- À partir de 64em : libellé long, adresse, avatar.
- Visiteur et session en attente : aucun lien, aucune place réservée.

## 1. Page, vue « Tout le catalogue » (R2, R8, UX-89)

Ordre (= DOM = tabulation) : h1, compteur, aide, recherche, vues, « Aller aux transitions », section « Poses », « Revenir à la recherche », section « Transitions » (h3 par pose de départ), « Revenir à la recherche ».

### 320 px

```
┌ en-tête (108 px) ────────────────┐
├──────────────────────────────────┤   main : padding lg (haut) / md (côtés)
│ Ce que je sais                   │   h1 : Unbounded xl 28, semibold, tight
│ faire                            │
│                                  │   md
│ ● En base : 1 pose.              │   compteur : md, text ; « En base : » semibold ;
│ ● En flyer : 1 pose.             │   point 8 px base / flyer (décoratif)
│                                  │   xs
│ Coche ce que tu sais faire, en   │   aide : sm, textMuted
│ base et en flyer. Enregistré dès │
│ que tu coches.                   │
│                                  │   lg
│ Rechercher une pose ou une       │   champ-recherche.md
│ transition                       │
│ ╭──────────────────────────────╮ │   48
│ │ ⌕                            │ │
│ ╰──────────────────────────────╯ │
│                                  │   md
│ Afficher                         │   legend md semibold
│ ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓ │   tuiles 48, une par ligne à 320 px
│ ┃ ◉ Tout le catalogue          ┃ │
│ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ │
│ ┌──────────────────────────────┐ │
│ │ ○ Seulement ce que je sais f…│ │   (tient sur une ligne : 249 px ; le dessin le coupe, pas l'écran)
│ └──────────────────────────────┘ │
│ Aller aux transitions            │   lien md primary souligné, 44
│                                  │   xl
│ Poses                            │   h2 : Unbounded lg 20, medium
│ ──────────────────────────────── │   sm puis filet
│ Bird                 ┌────────┐  │
│ Base ◔ Découverte    │ photo  │  │
│ Flyer ◑ Débutant     │        │  │
│ Ses transitions      └────────┘  │
│ (☐ en base) ╔═══════════╗        │
│             ║☑ en flyer ║        │
│ ──────────────────────────────── │
│ Star                             │   sans photo : ni vignette ni espace réservé
│ Base ● Avancé  Flyer ◑ Débutant  │
│ Ses transitions                  │
│ (☐ en base) (☐ en flyer)         │
│ ──────────────────────────────── │
│ Throne               ┌────────┐  │
│ …                    └────────┘  │
│ ──────────────────────────────── │
│ Revenir à la recherche           │   lien md primary, 44, marge haute sm
│                                  │   xl
│ Transitions                      │   h2
│ Depuis Bird                      │   h3 : Unbounded md 16, medium ; marge haute md, basse sm
│ ──────────────────────────────── │
│ Vers Throne                      │   Figtree md semibold
│ Base ◑ Débutant  Flyer ◔ Découv… │   (passe à la ligne si besoin)
│ (☐ en base) (☐ en flyer)         │
│ ──────────────────────────────── │
│ Depuis Star                      │
│ ──────────────────────────────── │
│ Ninja Star, vers Star            │
│ Base ● Avancé  Flyer ● Avancé    │
│ ╔══════════╗ (☐ en flyer)        │
│ ║☑ en base ║                     │
│ ──────────────────────────────── │
│ Depuis Throne                    │
│ …                                │
│ Revenir à la recherche           │
└──────────────────────────────────┘
```

Espacements verticaux : h1 → compteur `spacing.md` ; compteur → aide `spacing.xs` ; aide → recherche `spacing.lg` ; recherche → vues `spacing.md` ; vues → « Aller aux transitions » `spacing.sm` ; → h2 « Poses » `spacing.xl` ; h2 → liste `spacing.sm` ; liste → « Revenir à la recherche » `spacing.sm` ; → h2 « Transitions » `spacing.xl` ; h2 → premier h3 `spacing.md` ; entre deux groupes « Depuis » `spacing.lg` ; h3 → liste `spacing.sm`.

### Grand écran (1280 px, contenu 1040)

```
Ce que je sais faire                                                            h1 Unbounded xxl 40
● En base : 2 poses et 1 transition.   ● En flyer : 1 pose.                     une ligne (écart lg)
Coche ce que tu sais faire, en base et en flyer. Enregistré dès que tu coches.

Rechercher une pose ou une transition          Afficher
╭ ⌕                                    ╮       ┏━━━━━━━━━━━━━━━━━━━━┓ ┌──────────────────────────────────┐
╰──────────────────────────────────────╯       ┃ ◉ Tout le catalogue ┃ │ ○ Seulement ce que je sais faire │
 400 px                                         ┗━━━━━━━━━━━━━━━━━━━━┛ └──────────────────────────────────┘
Aller aux transitions

Poses
──────────────────────────────────────────────────────────────────────────────────────────────────────────
Bird                                                                ┌──────┐   (☐ en base) ╔═══════════╗
Base ◔ Découverte   Flyer ◑ Débutant   Ses transitions              │ 80×80│               ║☑ en flyer ║
                                                                    └──────┘               ╚═══════════╝
──────────────────────────────────────────────────────────────────────────────────────────────────────────
Star                                                                           (☐ en base) (☐ en flyer)
Base ● Avancé   Flyer ◑ Débutant   Ses transitions
──────────────────────────────────────────────────────────────────────────────────────────────────────────
Revenir à la recherche

Transitions
Depuis Bird
──────────────────────────────────────────────────────────────────────────────────────────────────────────
Vers Throne                                                                    (☐ en base) (☐ en flyer)
Base ◑ Débutant   Flyer ◔ Découverte
──────────────────────────────────────────────────────────────────────────────────────────────────────────
```

- h1 en `xxl` à partir de 40em (règle `.page-header h1`) ; le compteur passe sur une ligne (`display: flex`, `flex-wrap: wrap`, écart `spacing.xs` / `spacing.lg`).
- Recherche et vues côte à côte (`display: flex`, `flex-wrap: wrap`, `align-items: flex-end`, écart `spacing.md` / `spacing.xl`) : le champ (400 px) et les tuiles (48 px) s'alignent par le bas.
- Les listes prennent toute la largeur du contenu ; pastilles en colonne à droite (`rangee-repertoire.md`).
- Aucune colonne pour les sections : poses puis transitions, l'une sous l'autre (longues listes, lecture verticale).

### Compteur (R8)

`p.repertoire-count` : deux `span` (un par rôle), chacun précédé d'un point `spacing.sm` × `spacing.sm` (8 px), rond, `base` ou `flyer`, marge de fin `spacing.sm` (pseudo-élément, décoratif, comme la légende des tuiles de difficulté). « En base : » et « En flyer : » en `weight.semibold` ; le reste `regular`, `text`, `size.md`. Phrase unique « Tu n'as encore rien coché. » : une ligne, **sans point**. Ni encadré, ni chiffre en grand : ce n'est pas un score. Masqué quand la vue restreinte est vide (UX-105).

### Liens d'évitement (UX-95)

« Aller aux transitions » (vers le h2 « Transitions ») et « Revenir à la recherche » (vers le champ) : liens visibles, `size.md`, `primary`, soulignés, `inline-flex`, `min-block-size: sizes.touchTarget`, sans icône ; survol `primaryHover` + soulignement 2 px ; focus anneau `focus`. Les titres ciblés (h2, h3 « Depuis Bird ») ont `tabindex="-1"`, `scroll-margin-top: spacing.md` et l'anneau `focus` (rayon `radius.sm`) quand ils reçoivent le focus.

## 2. « Ses transitions » (R12)

Lien de la rangée de pose vers le h3 « Depuis Bird » de la même page (focus sur le titre, anneau visible). Absent pour Folded Leaf (aucune transition au départ) et, dans la vue restreinte, pour une pose dont aucune transition au départ n'est présentée ; la rangée se resserre (pas de ligne vide).

## 3. Liens vers les pages (R3, D5)

- Nom d'une pose : page de la pose.
- Libellé d'une transition : page de sa **pose de départ**, à l'ancre existante **`#transition-depuis-<id>`** (l'élément dans « Transitions depuis Throne » ; une transition d'une pose vers elle-même apparaît deux fois sur cette page, d'où l'ancre de la section « depuis »), focus sur la transition. Aucun rendu propre ici.

## 4. Cocher, échec, suggestion (R4, R5)

Rendu : `bloc-je-sais-faire.md`, « Variante rangée ».

```
320 px, Bird en base, injoignable :             320 px, Vers Bird cochée en base (sous « Depuis Throne ») :
│ Bird                 ┌────────┐  │            │ Vers Bird                        │
│ …                    └────────┘  │            │ Base ◑ Débutant  Flyer ◑ Débutant│
│ (☐ en base) (☐ en flyer)         │  focus     │ ╔══════════╗ (☐ en flyer)        │
│ ┃(!) Impossible d'enregistrer que│  gardé     │ ║☑ en base ║                     │
│ ┃    tu sais faire Bird en base :│            │ ┌──────────────────────────────┐ │
│ ┃    AcroFunJam est injoignable. │            │ │ Et ses poses, tu sais les    │ │
│ ┃    Vérifie ta connexion        │            │ │ faire en base ?              │ │
│ ┃    Internet, puis réessaie.    │            │ │ ╭──────────────────────────╮ │ │
│ ──────────────────────────────── │            │ │ │✓ Cocher aussi Throne et  │ │ │
                                                │ │ │  Bird en base            │ │ │
                                                │ │ ╰──────────────────────────╯ │ │
                                                │ └──────────────────────────────┘ │
                                                │ ──────────────────────────────── │
```

Grand écran : l'alerte et la suggestion se rangent sous les pastilles, alignées à droite, sur 400 px au plus.

Session expirée en cochant (D7, UX-110) : bandeau d'information habituel (« Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. Se connecter », focus sur son lien), en-tête en mode visiteur ; sous le h1, le corps est remplacé par l'**invitation du visiteur** de `bloc-je-sais-faire.md` (cadre `surface`, contour `divider`, `radius.md`, padding `spacing.md`, `inline-size: min(100%, sizes.formMaxWidth)` ; « Connecte-toi pour noter les poses et les transitions que tu sais faire. » ; lien « Se connecter » `primary` souligné, 44 px). Ni compteur, ni aide, ni recherche, ni liste.

```
│ (i) Ta session a expiré : ton    │   bandeau
│     choix pour Bird en base n'a  │
│     pas été enregistré.          │
│     Se connecter            (✕)  │
│ Ce que je sais                   │
│ faire                            │
│ ┌──────────────────────────────┐ │
│ │ Connecte-toi pour noter les  │ │
│ │ poses et les transitions que │ │
│ │ tu sais faire.               │ │
│ │ Se connecter                 │ │
│ └──────────────────────────────┘ │
```

## 5. Vue « Seulement ce que je sais faire » (R6)

Même page, mêmes rangées ; la tuile « Seulement ce que je sais faire » est cochée. Un élément décoché reste à sa place, sans rendu propre (UX-103).

**Vue vide** (UX-105) : compteur masqué ; la recherche et les vues restent ; à la place des sections et de « Aller aux transitions », le **bloc d'état vide** (`catalog-empty` : fond `surface`, contour `divider`, rayon `radius.lg`, padding `spacing.lg`, écart `spacing.sm`), marge haute `spacing.lg` :

```
│ ┌──────────────────────────────┐ │
│ │ Tu n'as encore coché aucune  │ │   md, text
│ │ pose ni aucune transition.   │ │
│ │ ╭──────────────────────────╮ │ │   bouton secondaire, pleine largeur sur mobile,
│ │ │  Voir tout le catalogue  │ │ │   largeur du contenu à partir de 40em
│ │ ╰──────────────────────────╯ │ │
│ └──────────────────────────────┘ │
```

Bouton **secondaire** (et non primaire) : il change la vue, ce n'est pas l'action principale de la page.

## 6. Recherche (R7)

Pendant la frappe, les deux sections se restreignent ; rien d'autre ne bouge.

- **Une section vide** (UX-107) : son h2 reste, suivi d'une ligne au rendu de `transition-list__empty` (padding `spacing.md`, `textMuted`, contour tireté `divider`, `radius.md`) : « Aucune pose ne correspond à « NINJA ». ». Pas de « Revenir à la recherche » sous une section vide.
- **Les deux sections vides**, vue « Tout le catalogue » : le bloc d'état vide avec la seule phrase « Aucune pose ni aucune transition ne correspond à « Hand to Hand ». » ; ni h2, ni « Aller aux transitions ».
- **Vue restreinte sans résultat** (D4, UX-106) : le même bloc, « Aucune pose ni aucune transition que tu sais faire ne correspond à « bird ». », et le bouton secondaire « Chercher dans tout le catalogue ».
- **Catalogue sans élément** (R10) : la ligne tiretée « Le catalogue ne contient encore aucune pose. » / « … aucune transition. » sous le h2.

## 7. Chargement (UX-108)

Le h1 tout de suite, puis une **silhouette inerte** (`div.repertoire-skeleton`, `aria-hidden="true"`, aucun contrôle, aucune animation) qui reprend la mise en page finale pour éviter les sauts :

```
│ Ce que je sais                   │
│ faire                            │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬                  │   compteur : barre 1lh, 60 %
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬           │   aide : barre, 80 %
│ ╭──────────────────────────────╮ │   champ : 48, contour divider
│ ╰──────────────────────────────╯ │
│ ──────────────────────────────── │
│ ▬▬▬▬▬▬            ┌────────┐     │   rangées : nom 40 %, difficultés 60 %,
│ ▬▬▬▬▬▬▬▬▬▬        │        │     │   bloc 80×80, deux pilules 44
│ (      ) (      ) └────────┘     │
│ ──────────────────────────────── │
│ … trois rangées                  │
```

| Élément | Tokens |
|---|---|
| Barres | fond `surfaceHover`, rayon `radius.sm`, hauteur `1lh` du texte qu'elles remplacent |
| Champ | hauteur `sizes.control`, contour `borderWidth` `divider`, rayon `radius.md` |
| Vignette | `sizes.thumbnail`, fond `surfaceHover`, rayon `radius.sm` |
| Pilules | 108 / 112 × `sizes.touchTarget`, contour `borderWidth` `divider`, rayon `radius.pill` |
| Filets | ceux de la liste |

**Grand écran** (à partir de 40em, comme les listes) : la silhouette reprend la mise en page du grand écran. Le champ ne dépasse pas `sizes.formMaxWidth` (400 px), comme le champ de recherche ; chaque rangée passe **en ligne** (requête de conteneur `repertoire-list` sur la liste de la silhouette, comme les sections) : barres du nom et des difficultés, vignette, puis les deux pilules à droite, centrées verticalement, padding vertical `spacing.sm`.

```
│ Ce que je sais faire                                                                      │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬                                                                  │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬                                                        │
│ ╭────────────────────────────────╮                                                         │
│ ╰────────────────────────────────╯   champ ≤ 400                                            │
│ ─────────────────────────────────────────────────────────────────────────────────────────  │
│ ▬▬▬▬▬▬▬▬            ┌──┐  (        ) (        )                                             │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬      └──┘                          rangée en ligne                           │
│ ─────────────────────────────────────────────────────────────────────────────────────────  │
```

`divider` et non `border` : rien de tout cela n'est un contrôle. Entre le h1 et la silhouette, hors de la zone `aria-hidden`, un paragraphe `role="status"` est présent **vide dès l'arrivée** (sans marge tant qu'il est vide), pour que les lecteurs d'écran annoncent son texte ; au-delà d'environ 1 s, il reçoit « Chargement de ce que tu sais faire… » (`size.md`, `textMuted`). Tout s'affiche ensuite d'un bloc.

## 8. Échecs de chargement (R9, D6, UX-109)

Sous le h1, l'**alerte de formulaire**, variante erreur (`dangerSurface`, barre `accentBar` `danger`, `radius.md`, icône erreur), marge haute `spacing.lg`, `inline-size: min(100%, sizes.formWideMaxWidth)`, avec le bouton secondaire « Réessayer » (contour `border` 3,1:1 sur `dangerSurface`). Un seul message, celui de la source qui a échoué (le catalogue d'abord) :

```
│ ┃(!) Impossible de charger le    │      │ ┃(!) Impossible de charger ce    │
│ ┃    catalogue. Vérifie ta       │      │ ┃    que tu sais faire. Vérifie  │
│ ┃    connexion Internet, puis    │      │ ┃    ta connexion Internet, puis │
│ ┃    réessaie.                   │      │ ┃    réessaie.                   │
│ ┃    ( Réessayer )               │      │ ┃    ( Réessayer )               │
```

Ni compteur, ni aide, ni recherche, ni vues, ni case : un incident ne ressemble jamais à une liste vide. Pendant la nouvelle tentative : « Nouvelle tentative… » en `aria-disabled`, curseur `progress`. Réussite : focus sur le h2 « Poses ».

## 9. Visiteur (R1, Q369)

Adresse directe : page « Se connecter » existante, avec la ligne de contexte (`identity-page__context`, `textMuted`) « Connecte-toi pour noter les poses et les transitions que tu sais faire. », puis retour sur la page. Aucun rendu nouveau. Pendant la vérification de session, `main` ne montre que le h1.

## 10. Page d'une pose : « Tout ce que je sais faire » (D8)

Dernière ligne du cadre du bloc de la pose (`bloc-je-sais-faire.md`) :

```
│ ┌──────────────────────────────┐ │
│ │ Je sais faire                │ │
│ │ Enregistré dès que tu coches.│ │
│ │ (☐ en base) (☐ en flyer)     │ │
│ │ Tout ce que je sais faire    │ │   sm, primary, souligné, 44
│ └──────────────────────────────┘ │
```

## Couleurs forcées

Filets, champ, tuiles et pastilles en `CanvasText` (cochées en `Highlight`, 2 px) ; liens en `LinkText` ; mots du rôle, lunes et loupe en `CanvasText` ; points du compteur et barres de la silhouette : disparaissent (décoratifs ; le statut texte prend le relais) ; alerte, bloc vide et invitation : contour `CanvasText` 1 px.

## Mouvement réduit

Aucune animation sur la page. Le défilement vers « Depuis Bird » et vers « Transitions » est instantané (`scroll-behavior` non modifié).

## Questions pour le porteur du produit

1. **Adresse dans l'en-tête entre 40em et 64em.** Avec le nouveau lien, elle tomberait à quelques caractères chez un validateur. **Recommandation** : ne l'afficher qu'à partir de 64em (elle reste dans le nom accessible de la zone Compte) ; l'avatar reste à partir de 40em. Même ainsi, un validateur entre 640 et 654 px voit la zone Compte passer à la ligne, sans défilement.
2. **Vignette à 80 px dans une liste.** Gardée à la taille du catalogue (aucun token nouveau, image nette) : elle tient à côté du nom et des difficultés sans allonger la rangée. Repli si la liste paraît trop chargée avec de vraies photos : un token `sizes.thumbnailSmall` (56) pour la page.
3. **Cellule vide de la vignette sur grand écran** pour une pose sans photo, afin de garder les cases en colonne. **Recommandation** : l'accepter (aucun passe-partout dessiné : ce n'est pas un espace réservé visible) ; sinon les cases de Star se décaleraient de 96 px.
4. **Pastilles alignées à droite sur grand écran** (loin du nom sur 1040 px). **Recommandation** : oui, pour cocher en colonne ; les filets guident l'œil. Repli : limiter la liste à 48em de large.
