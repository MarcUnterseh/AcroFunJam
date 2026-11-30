# En-tête du site

> **Direction « Soleil et Lune »** ([ADR 0031](../../adr/0031-direction-visuelle-soleil-et-lune.md)) : Marque : le **logo** (demi-cercle de terre `base` qui porte un soleil `sun`, décoratif) puis « AcroFunJam » en Unbounded. Fond `background`, filet `divider`. Personne connectée : **avatar** à l'initiale de l'adresse (36 px, `sunSurface`, `aria-hidden`), boutons discrets. Sur écran étroit (< 40em), l'adresse est **masquée visuellement seulement** : elle reste dans le nom accessible de la zone « Compte » (« Compte connecté : … »). Ce qui suit reste valable pour la structure, les libellés et l'accessibilité ; les valeurs visuelles sont celles de `principes.md`.

Élément `<header>` commun à toutes les pages : la marque (lien vers le catalogue), la navigation de contribution (`<nav aria-label="Contribution">`, story 4, validateurs et administrateurs seulement) et la zone de compte (`<nav aria-label="Compte">`). Trois états de session : **en attente**, **visiteur**, **connecté**.

Ordre du DOM (= ordre de tabulation) : marque, navigation de contribution, zone de compte.

## Tokens communs

- Fond `surface`, ligne basse `borderWidth` `divider` (décorative).
- Padding horizontal `spacing.md` (mobile), `spacing.lg` (≥ `breakpoints.md`) ; contenu centré sur `sizes.contentMaxWidth`.
- Marque « AcroFunJam » : `size.lg`, `weight.bold`, `text`, lien sans soulignement (exception justifiée : c'est un logo textuel), zone cliquable ≥ 44 px ; survol soulignement ; focus anneau `focus`, rayon `radius.sm`.
- Boutons : `bouton.md`, hauteur `sizes.touchTarget` (44) dans l'en-tête pour rester compact, écart `spacing.sm`.

## Disposition

**Mobile (< 640 px)** : deux rangées, pour que les libellés complets tiennent dès 320 px.

```
┌────────────────────────────────────┐
│ AcroFunJam                         │  rangée 1 : marque, 44 px
│               [Se connecter] [S'inscrire] │  rangée 2 : zone de compte, 44 px, alignée à droite
└────────────────────────────────────┘
```

Padding vertical `spacing.sm`, écart entre rangées `spacing.xs`.

**Grand écran (≥ 640 px)** : une rangée, marque à gauche, zone de compte à droite ; padding vertical `spacing.sm`, soit 60 px de haut (8 + 44 + 8).

```
┌──────────────────────────────────────────────────────────────────┐
│ AcroFunJam                            [Se connecter] [S'inscrire] │
└──────────────────────────────────────────────────────────────────┘
```

## États de la zone de compte

| État | Contenu | Variantes |
|---|---|---|
| **En attente** (vérification de la session) | vide ; `aria-busy="true"` sur la `nav` | — |
| **Visiteur** | « Se connecter » puis « S'inscrire » (liens vers les pages dédiées) | secondaire, puis **primaire** (l'inscription est l'invitation principale) |
| **Connecté** | adresse e-mail puis « Se déconnecter » | adresse : `size.sm`, `textMuted` ; bouton secondaire |

### Pas de clignotement

- La zone de compte a une **hauteur fixe** (`sizes.touchTarget`) dans les trois états : rien ne bouge en dessous quand l'état change.
- En attente, on n'affiche **ni** les boutons visiteur **ni** un squelette animé : la zone reste vide (fond `surface`), ce qui évite d'afficher « Se connecter » une fraction de seconde à une personne connectée.
- Si la vérification dépasse 1 seconde (à confirmer par l'`ux-expert`), un texte statique « Vérification de la session… » en `size.sm` `textMuted` apparaît, sans animation.

### Adresse longue

- L'adresse occupe l'espace libre (`flex: 1`, `min-width: 0`), alignée à droite près du bouton, sur une ligne, **tronquée par une ellipse** (`text-overflow: ellipsis`).
- L'adresse complète reste accessible : attribut `title` pour la souris et texte complet dans le DOM (la troncature est purement visuelle, le lecteur d'écran lit tout).
- Texte masqué visuellement devant l'adresse : « Compte connecté : » (tournure épicène, décision 4 de `principes.md`), pour que l'adresse ne soit pas lue hors contexte.
- Le bouton « Se déconnecter » ne se réduit jamais (`flex-shrink: 0`).

```
Mobile, connecté :
│ AcroFunJam                         │
│ alice.dupont-longnom@exa… [Se déconnecter] │

Grand écran, connecté :
│ AcroFunJam          alice.dupont-longnom@example.org [Se déconnecter] │
```

En grand écran, l'adresse est limitée à `sizes.accountLabelMaxWidth` (320 px) avant troncature.

### Pendant la déconnexion

Bouton « Se déconnecter » à l'état « en cours » (« Déconnexion… »), puis passage direct à l'état visiteur.

## Navigation de contribution (story 4)

Une `nav` distincte de « Compte » (nom proposé : **« Contribution »** ; la story 5 n'y ajoute **pas** « Mes propositions » (décision Q23 du 2026-11-09 : entrée sur le catalogue, refonte de l'en-tête à concevoir avant la prochaine entrée de navigation)). Elle n'existe que pour une personne connectée qui est validateur ou administrateur : **absente** (pas masquée, pas grisée) pour un visiteur, un utilisateur, et tant que la session est en attente.

Contenu en story 4 : un seul lien, « Propositions à valider », vers `/propositions-a-valider`, suivi de la pastille du nombre de propositions en attente (`pastille-compteur.md`).

### Lien « Propositions à valider »

```
┌────────────────────────────────┐
│ Propositions à valider  (3)    │   44 px, style bouton secondaire
└────────────────────────────────┘
```

| Élément | Tokens |
|---|---|
| Lien | apparence du **bouton secondaire** de l'en-tête (`bouton.md`) : fond transparent, bordure `borderWidth` `border` (3,2:1 sur `surface`), rayon `radius.md`, hauteur `sizes.touchTarget` (44), padding horizontal `spacing.md` ; `display: inline-flex`, `align-items: center`, écart `spacing.sm` entre libellé et pastille ; jamais réduit (`flex-shrink: 0`) |
| Libellé | `size.md`, `weight.semibold`, `text` (14,6:1 sur `surface`) ; sur une ligne |
| Pastille | `pastille-compteur.md`, après le libellé |

Le rôle reste celui d'un lien (navigation) ; l'apparence de bouton l'aligne sur « Se déconnecter » et garantit une cible de 44 px.

| État | Rendu |
|---|---|
| Repos | ci-dessus |
| Survol (pointeur fin) | fond `surfaceHover` |
| Focus (`:focus-visible`) | anneau `focus` 3 px décalé de 2 px autour du lien entier (pastille comprise), rayon `radius.md` |
| Pressé | fond `divider` |
| Page courante (`aria-current="page"`) | **soulignement 2 px (`borderWidthStrong`) du libellé seul** (règle existante `[aria-current='page']`), sans changement de couleur ; s'ajoute au survol et au focus sans les remplacer |

### Nom accessible et libellé court

Le nom accessible est toujours complet : « Propositions à valider (3 en attente) », « Propositions à valider (plus de 99 en attente) », « Propositions à valider » quand la pastille est absente.

Balisage proposé (un seul lien, aucun `aria-label`, pour que le nom suive le texte) :

```
<a>
  <span class="validation-link__long">Propositions à valider</span>      visible ≥ 64em, masqué visuellement sinon
  <span class="validation-link__short" aria-hidden="true">À valider</span> visible < 64em, display: none sinon
  <span class="badge" aria-hidden="true">3</span>
  <span class="visually-hidden"> (3 en attente)</span>
</a>
```

- Sous `breakpoints.lg` (1024 px), le libellé **visible** est « À valider » : il est contenu dans le nom accessible (critère 2.5.3 « Étiquette dans le nom » respecté pour la commande vocale « clique sur À valider »).
- La page porte le `h1` complet « Propositions à valider » : le libellé court n'est jamais la seule indication.

### Disposition

**Mobile (< 640 px)** : la navigation de contribution prend place **dans la rangée 1, à droite de la marque**, dans l'espace aujourd'hui vide. L'en-tête garde ses deux rangées et sa hauteur (8 + 44 + 4 + 44 + 8 = 108 px) : **rien ne bouge** sous l'en-tête quand le lien apparaît après la vérification de session. L'en-tête est une boîte flexible qui passe à la ligne (`flex-wrap`, écart `spacing.xs` vertical / `spacing.md` horizontal ; lien de contribution poussé à droite par `margin-inline-start: auto` ; zone de compte sur toute la largeur, `flex-basis: 100%`) : quand le texte grandit (zoom, grande police), le lien passe sous la marque au lieu de la recouvrir.

```
┌────────────────────────────────────┐
│ AcroFunJam          [À valider (3)]│  rangée 1 : marque + contribution, 44 px
│ bruno@exa…        [Se déconnecter] │  rangée 2 : compte, 44 px
└────────────────────────────────────┘
```

À 320 px : marque ~120 px + écart `spacing.md` + lien ~130 px (« 99+ » compris) = ~266 px pour 288 px utiles. Si le texte est agrandi (réglage du navigateur), la rangée 1 passe à la ligne (`flex-wrap: wrap`, écart `spacing.xs`) et le lien se place sous la marque, aligné à droite : aucun défilement horizontal.

Réalisation : la grille mobile actuelle (`.site-header__inner`, une colonne) devient deux colonnes `minmax(0, 1fr) auto` ; marque en colonne 1, contribution en colonne 2, compte sur toute la largeur en rangée 2 (`grid-column: 1 / -1`).

**Grand écran (≥ 640 px)** : une rangée. Marque, puis contribution (marge à gauche `spacing.lg`), puis compte poussé à droite (`margin-inline-start: auto`) ; l'adresse e-mail reste l'élément qui se tronque.

```
640–1023 px :
│ AcroFunJam  [À valider (3)]          bruno@example.org [Se déconnecter] │

≥ 1024 px :
│ AcroFunJam  [Propositions à valider (3)]      bruno@example.org [Se déconnecter] │
```

À 640 px : marque 120 + 24 + lien ~130 + compte (« Se déconnecter » ~140) laissent ~170 px à l'adresse. Avec le libellé long dès 640 px, l'adresse tomberait à quelques caractères : d'où le libellé court jusqu'à 1024 px.

### Pas de clignotement

- Le lien n'apparaît qu'une fois la session connue et le rôle confirmé ; pendant l'attente, rien n'est affiché à sa place (ni squelette, ni lien grisé).
- La pastille apparaît quand le nombre est reçu ; le lien s'élargit alors vers la gauche (mobile, aligné à droite) ou vers la droite (grand écran), sans décaler le contenu de la page.
- Le nombre se met à jour après une décision sans animation.

## Lien « Ce que je sais faire » (story 15b)

Décision 1 de la story 15b (D1, option a ; UX-86 à UX-88) : un lien direct dans la zone **Compte**, pour toute personne connectée (utilisateur, validateur, administrateur), vers `/je-sais-faire`. **Absent** pour un visiteur et tant que la session est en attente (ni squelette, ni place réservée). Écran : `../ecrans/15b-ce-que-je-sais-faire.md`. **La refonte de l'en-tête (Q23) reste due avant la prochaine entrée de navigation** : ce lien est la dernière entrée ajoutée sans elle.

Ordre du DOM dans `nav[aria-label="Compte"]` : **lien**, adresse, avatar, « Se déconnecter ». Le lien vient d'abord pour que l'identité (adresse, initiale) reste collée au bouton qui la concerne.

### Rendu

Exactement celui du lien « Propositions à valider » : `button button--secondary` de l'en-tête (pilule discrète : fond `surfaceHover`, sans contour, `size.sm`, `weight.semibold`, hauteur `sizes.touchTarget`, padding horizontal `spacing.md`, `flex-shrink: 0`). Pas d'icône : le texte suffit et une coche ferait croire à une case.

| État | Rendu |
|---|---|
| Repos | fond `surfaceHover`, texte `text` (13,5:1 / 12,6:1) |
| Survol (pointeur fin) | règle existante du bouton secondaire : contour `text` 1 px (le fond reste `surfaceHover`) |
| Focus (`:focus-visible`) | anneau `focus` 3 px décalé de 2 px, rayon `radius.pill` |
| Pressé | fond `divider` |
| Page courante (`aria-current="page"`, posé par `NavLink`) | **soulignement 2 px (`borderWidthStrong`) du libellé visible** (règle existante `[aria-current='page']`), sans changement de couleur |

### Libellé court et nom accessible (UX-87)

Même mécanique que « Propositions à valider », un seul lien, **aucun `aria-label`** :

```
<a href="/je-sais-faire" class="button button--secondary header-link">
  <span class="header-link__long">Ce que je sais faire</span>              visible ≥ 64em, masqué visuellement sinon
  <span class="header-link__short" aria-hidden="true">Je sais faire</span>  visible < 64em, display: none sinon
</a>
```

- Nom accessible : toujours « Ce que je sais faire ». Sous 64em, le libellé visible « Je sais faire » est contenu dans ce nom (critère 2.5.3 respecté).
- Proposition de nommage : les classes `validation-link__long` / `__short` deviennent génériques (`header-link__long` / `__short`) et servent aux deux liens ; à défaut, dupliquer les deux règles.

### Disposition

**Mobile (< 40em)** : le lien prend place dans la **rangée 2** (zone Compte), à gauche de « Se déconnecter ». **L'avatar est retiré** (UX-86 : il est décoratif ; `display: none`, l'adresse reste dans le nom accessible de la zone). La hauteur de l'en-tête ne change pas (108 px).

```
┌────────────────────────────────────┐
│ ◒ AcroFunJam        [À valider (3)]│  rangée 1 (validateur) ; un utilisateur n'a que la marque
│      [Je sais faire] [Se déconnecter] │  rangée 2 : lien + bouton, alignés à droite
└────────────────────────────────────┘
```

À 320 px (288 utiles) : « Je sais faire » ≈ 117 px (85 + 2 × 16) + écart 8 + « Se déconnecter » ≈ 130 px = **255 px**. Avec l'avatar, on arriverait à 299 px : d'où son retrait. Texte agrandi ou zoom : la rangée passe à la ligne (`flex-wrap` déjà en place sur `.site-header__inner` ; ajouter `flex-wrap: wrap` et `row-gap: spacing.xs` sur `.site-header__account`), jamais de défilement horizontal.

**De 40em à 64em** : une rangée. Libellé court. **Proposition** : l'adresse reste masquée visuellement jusqu'à 64em (au lieu de 40em aujourd'hui), l'avatar revient à partir de 40em.

```
640–1023 px :
│ ◒ AcroFunJam  [À valider (3)]          [Je sais faire] (A) [Se déconnecter] │
```

Calcul à 640 px (592 utiles), validateur : marque ≈ 143 + 24 + « À valider (3) » ≈ 124 + 16 + lien 117 + 8 + avatar 36 + 8 + « Se déconnecter » 130 = **606 px** : 14 px de trop. Entre 640 et 654 px de large seulement, et pour un validateur, la zone Compte passe sous la marque (`flex-wrap`, sans défilement), comme au zoom. Avec l'adresse visible dès 40em, elle serait réduite à quelques caractères (« al… ») chez un validateur : elle n'apporte rien à ces largeurs, d'où la proposition de ne l'afficher qu'à partir de 64em (point à trancher dans l'écran 15b).

**Grand écran (≥ 64em)** : libellé long, adresse visible (tronquée par l'ellipse si besoin, comme aujourd'hui), avatar.

```
≥ 1024 px :
│ ◒ AcroFunJam  [Propositions à valider (3)]   [Ce que je sais faire] alice@example.org (A) [Se déconnecter] │
```

À 1024 px (976 utiles), validateur : 143 + 24 + 214 + 16 + 167 + 8 + 36 + 8 + 130 + 8 = 754 px fixes ; l'adresse dispose de 222 px (≈ 26 caractères avant l'ellipse).

### Couleurs forcées

Rendu des boutons de l'en-tête : contour `ButtonText` 1 px (le fond `surfaceHover` disparaît) ; page courante : soulignement conservé (c'est du texte) ; focus en `Highlight`.
