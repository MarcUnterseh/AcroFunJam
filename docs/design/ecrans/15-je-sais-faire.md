# Écrans de la story 15 « Déclarer ce que je maîtrise » (à l'écran : « Je sais faire »)

**Statut : proposition du 2026-11-30**, révisée le même jour après la revue de l'implémentation (décisions A à D du porteur du produit, `docs/domain/decouverte.md`, « Story 15 »). Direction « Soleil et Lune » ([ADR 0031](../../adr/0031-direction-visuelle-soleil-et-lune.md), `../principes.md`, « Ce que je sais faire »). Carte validée le 2026-11-30 : `docs/domain/decouverte.md`, « Story 15 » (M9 à M16, UX-72 à UX-85, décisions 1 à 4). Scénarios `@web` (`@wip`) : `specs/features/repertoire/declarer-ce-que-je-maitrise.feature`, `consulter-mon-repertoire.feature`. Maquette statique (clair / sombre, 320 px et grand écran) : `../maquettes/15-je-sais-faire.html`.

Composants : `bloc-je-sais-faire.md` (nouveau) ; `carte-pose.md` (repère, complété) ; `element-transition.md` (ordre, complété). Libellés : ceux de la carte validée (décision 1) ; aucun libellé proposé ici.

## Choix visuels structurants

1. **Le choix se fait par de vraies cases en pastilles**, celles des étiquettes (`groupe-cases-pastilles.md`) : pilules de 44 px, case visible, libellé « en base » / « en flyer » sous une légende « Je sais faire ».
2. **L'état coché prend la couleur du rôle** : bordure 2 px et fond `base` / `baseSurface` (terre) ou `flyer` / `flyerSurface` (ciel), coche native teintée, libellé semi-gras. La case rejoint ainsi la pastille de difficulté du même rôle, juste au-dessus. La couleur n'est jamais seule : coche, bordure doublée, graisse, mot écrit.
3. **Deux variantes, une seule place chacune** : pour la pose, un petit cadre en tête du corps, sous le ciel, avant la photo (le ciel reste le seul moment spectaculaire, sans contrôle) ; pour une transition, un bloc sans cadre juste après les difficultés, avec une légende discrète (`sm`, `textMuted`, comme « Étiquettes » et « Vidéos »).
4. **Une seule silhouette pour cinq états** : le cadre de la pose, de largeur fixe (`formMaxWidth`, 400 px, toute la largeur en dessous), reçoit tour à tour la silhouette du chargement (décision B), le bloc, l'invitation du visiteur, puis l'alerte « impossible de charger » (alerte compacte, même place, même largeur). La page ne se réorganise pas d'un état à l'autre, et un message d'échec n'élargit jamais le cadre.
5. **Succès silencieux, échec compact** : rien ne tourne et rien n'est annoncé quand on coche. En cas d'échec, une alerte compacte (`sm`, barre `danger`) s'affiche sous le bloc concerné, sans contour rouge sur la case.
6. **La suggestion est une zone neutre** (`surfaceHover`, rayon `sm`) avec une phrase et un bouton secondaire sur fond `surface`. Elle n'a ni couleur de rôle ni couleur d'information, car `info` et `flyer` ont la même valeur.
7. **Le repère du catalogue est une phrase**, pas une pastille : icône coche en `selected` et « Tu sais la faire en base et en flyer » en `sm` semi-gras.

## Tokens

**Aucun token nouveau.** Valeurs utilisées : `base`, `baseSurface`, `flyer`, `flyerSurface`, `selected`, `surface`, `surfaceHover`, `divider`, `border`, `dangerSurface`, `danger`, `text`, `textMuted`, `primary` ; `borderWidth`, `borderWidthStrong`, `accentBar`, `touchTarget`, `icon`, `formMaxWidth` ; `radius.sm`, `radius.md`, `radius.pill`.

Paires à ajouter à `contrast.test.ts` (contrôles et icônes, seuil 3:1) :

| Paire | Aube | Nuit |
|---|---|---|
| `base` / `baseSurface` (case cochée « en base », déjà vérifiée en texte) | 5,4 | 7,6 |
| `flyer` / `flyerSurface` (case cochée « en flyer », déjà vérifiée en texte) | 4,7 | 7,9 |
| `selected` / `surface` et `surfaceHover` (icône du repère, carte au repos et au survol) | 9,6 / 8,0 | 10,5 / 9,2 |

## 1. Page d'une pose, personne connectée

Ordre du corps (ajout en tête) : **bloc « Je sais faire » de la pose**, photos, étiquettes de la pose, actions, légende de l'échelle, « Transitions depuis … », « Transitions vers … », « Autres photos ». Le bloc est le premier contrôle après le lien « Catalogue » (UX-84).

### 320 px, Bird, rien de coché

```
┌ en-tête ─────────────────────────┐
│ AcroFunJam              (A) [Se déconnecter]
├──────────────────────────────────┤
│ ╭ ciel ──────────────────────╮   │
│ │ ‹ Catalogue           ( ☼ )│   │
│ │ Bird                       │   │
│ │ [Base] ◔ Découverte        │   │
│ │ [Flyer] ◑ Débutant         │   │
│ │ ↑ Peut commencer… Oui      │   │
│ ╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯   │
│                                  │   écart lg
│ ┌──────────────────────────────┐ │   cadre : surface, divider, radius.md, padding md
│ │ Je sais faire                │ │   legend md semibold
│ │ Enregistré dès que tu coches.│ │   aide sm textMuted, une ligne
│ │ (☐ en base) (☐ en flyer)     │ │   2 × 44 px, une ligne
│ └──────────────────────────────┘ │
│                                  │   écart lg
│ Photos de Bird                   │
│ (!) Tu restes juge de tes …      │
│ [ photo principale ]             │
│ …                                │
│ Transitions vers Bird            │
│ ┌──────────────────────────────┐ │
│ │ Throne ⤳ Bird                │ │
│ │ Depuis Throne                │ │
│ │ [Base] ◑ Débutant            │ │
│ │ [Flyer] ◑ Débutant           │ │
│ │ Je sais faire                │ │   legend sm semibold textMuted
│ │ (☐ en base) (☐ en flyer)     │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Hauteur du cadre de la pose à 320 px : environ 130 px (16 + 20 + 4 + 21 + 4 + 8 + 44 + 16) ; la silhouette du chargement a la même.

### 320 px, Bird cochée en base, Throne → Bird cochée en flyer

```
│ ┌──────────────────────────────┐ │
│ │ Je sais faire                │ │
│ │ Enregistré dès que tu coches.│ │
│ │ ╔══════════╗ (☐ en flyer)    │ │   « en base » : 2 px base, baseSurface, coche, semi-gras
│ │ ║☑ en base ║                 │ │
│ │ ╚══════════╝                 │ │
│ └──────────────────────────────┘ │
…
│ │ Je sais faire                │ │
│ │ (☐ en base) ╔═══════════╗    │ │   « en flyer » : 2 px flyer, flyerSurface
│ │             ║☑ en flyer ║    │ │
│ │             ╚═══════════╝    │ │
```

### Grand écran (≥ 64em)

- Le bloc de la pose s'étend sur les deux colonnes du corps (`grid-column: 1 / -1`), mais son cadre garde **la largeur d'un formulaire** (`formMaxWidth`, 400 px), aligné à gauche. On évite ainsi un grand cadre vide de 976 px avec deux pastilles à gauche, et le cadre ne change pas de largeur d'un état à l'autre (silhouette, bloc, message d'échec). Avant la décision C, le cadre prenait la largeur de son contenu (environ 432 px avec l'aide longue) ; avec l'aide courte, il serait tombé à 262 px et l'alerte y aurait tenu sur sept lignes.
- Les transitions sont dans les deux colonnes (« depuis » / « vers ») ; le bloc garde sa légende au-dessus des pastilles, à toutes les largeurs.

```
╭ ciel ─────────────────────────────────────────────────────────────╮
│ ‹ Catalogue                                                        │
│ Bird                                                     ( ☼ )     │
│ [Base] ◔ Découverte  [Flyer] ◑ Débutant                            │
╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯
┌──────────────────────────────────────────┐
│ Je sais faire                            │   cadre de 400 px
│ Enregistré dès que tu coches.            │
│ ╔══════════╗ (☐ en flyer)                │
│ ║☑ en base ║                             │
│ ╚══════════╝                             │
└──────────────────────────────────────────┘
Photos de Bird
[ photo principale 2/3 ]            (!) note de sécurité
…
Transitions depuis Bird             Transitions vers Bird
Aucune transition ne part…          ┌──────────────────────────┐
                                    │ Throne ⤳ Bird            │
                                    │ Depuis Throne            │
                                    │ [Base] ◑  [Flyer] ◑      │
                                    │ Je sais faire            │
                                    │ (☐ en base) ╔═══════════╗│
                                    │             ║☑ en flyer ║│
                                    └──────────────────────────┘
```

### Washing machine (Star, UX-81)

Ninja Star figure dans les deux sections ; ses deux blocs ont le **même état** et le même rendu. Aucun signe visuel ne relie les deux blocs : la même transition est simplement montrée deux fois, comme aujourd'hui.

## 2. Suggestion des poses (M15)

Sur la page de Throne, Alice coche « en base » dans Throne ⤳ Bird :

```
│ ┌──────────────────────────────┐ │
│ │ Throne ⤳ Bird                │ │
│ │ Vers Bird                    │ │
│ │ [Base] ◑ Débutant            │ │
│ │ [Flyer] ◑ Débutant           │ │
│ │ Je sais faire                │ │
│ │ ╔══════════╗ (☐ en flyer)    │ │
│ │ ║☑ en base ║                 │ │
│ │ ╚══════════╝                 │ │
│ │ ┌──────────────────────────┐ │ │   surfaceHover, radius.sm, padding sm / md
│ │ │ Et ses poses, tu sais les│ │ │   sm text
│ │ │ faire en base ?          │ │ │
│ │ │ ╭──────────────────────╮ │ │ │   secondaire, fond surface, pleine largeur
│ │ │ │✓ Cocher aussi Throne │ │ │ │   aligné à gauche ; peut passer sur deux
│ │ │ │  et Bird en base     │ │ │ │   lignes à 320 px
│ │ │ ╰──────────────────────╯ │ │ │
│ │ └──────────────────────────┘ │ │
│ │ Étiquettes …                 │ │
```

- Throne déjà cochée en base : « Cocher aussi Bird en base » (une ligne). Washing machine : « Cocher aussi Star en base ».
- Sur grand écran (zone ≥ 22em), le bouton prend la largeur de son contenu.
- Annoncée une fois (`polite`) quand elle apparaît : la question puis le texte du bouton.
- Après le clic : la zone disparaît ; en haut de la page, « en base » de Throne passe à l'état coché ; le focus revient sur la case « en base » de la transition, et « Throne et Bird cochées en base » est annoncé (`polite`).
- Si la transition n'a pas pu être enregistrée dans ce rôle, la suggestion disparaît.

## 3. Échec (M11, injoignable)

Sous le bloc concerné, alerte compacte (`bloc-je-sais-faire.md`, « Message d'échec ») ; la case est revenue à son état.

```
│ ┌──────────────────────────────┐ │   bloc de la pose, en cochant « en base »
│ │ Je sais faire                │ │
│ │ …                            │ │
│ │ (☐ en base) (☐ en flyer)     │ │   revenue décochée, focus gardé
│ │ ┃(!) Impossible d'enregistrer│ │
│ │ ┃    que tu sais faire Bird  │ │
│ │ ┃    en base : AcroFunJam est│ │
│ │ ┃    injoignable. Vérifie ta │ │
│ │ ┃    connexion Internet, puis│ │
│ │ ┃    réessaie.               │ │
│ └──────────────────────────────┘ │
```

En décochant : la case revient cochée, et le message dit « Impossible de retirer Bird en base de ce que tu sais faire : … ». Dans une transition, le message se place juste après le `fieldset` : « Impossible d'enregistrer que tu sais faire la transition de Throne vers Bird en flyer : … ».

Une pose de la suggestion qui échoue garde son message tant que sa case n'est pas enregistrée, même si l'autre pose l'est ; deux poses en échec : deux messages, l'un sous l'autre.

**Session expirée** (décision A) : bandeau d'information habituel sous l'en-tête, qui dit ce qui n'a pas été enregistré (« Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. Se connecter »), focus sur son lien « Se connecter » (anneau `focus` visible, même mis par le code) ; en-tête en mode visiteur, toutes les cases disparaissent, et l'invitation du visiteur (§ 5) prend la place du bloc de la pose. Aucune autre annonce.

## 4. Répertoire impossible à charger (M16)

À la place du cadre de la pose, l'alerte compacte avec « Réessayer », de la largeur du cadre ; aucune case dans les transitions. Une nouvelle tentative qui échoue fait relire le message ; une tentative réussie donne le focus à la première case (« en base » de la pose).

```
│ ╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯   │
│ ┃(!) Impossible de charger ce que│
│ ┃    tu sais faire. Vérifie ta   │
│ ┃    connexion Internet, puis    │
│ ┃    réessaie.                   │
│ ┃    ( Réessayer )               │
│                                  │
│ Photos de Bird                   │
│ …                                │
│ │ Throne ⤳ Bird                │ │   transition sans bloc
│ │ Depuis Throne                │ │
│ │ [Base] ◑ Débutant            │ │
│ │ [Flyer] ◑ Débutant           │ │
│ │ Étiquettes …                 │ │
```

## 5. Visiteur (M10)

Une seule invitation, dans le cadre de la pose ; aucune case nulle part.

```
│ ┌──────────────────────────────┐ │
│ │ Connecte-toi pour noter les  │ │   md text
│ │ poses et les transitions que │ │
│ │ tu sais faire.               │ │
│ │ Se connecter                 │ │   lien primary semibold souligné, 44 px
│ │ ‾‾‾‾‾‾‾‾‾‾‾‾                 │ │
│ └──────────────────────────────┘ │
```

## 6. Catalogue : repère (M14)

Après les difficultés, les bornes de flow et les étiquettes, avant « Proposer une modification » (`carte-pose.md`, « Repère « Tu sais la faire » »).

```
┌──────────────────────────────────┐
│ Bird                  ┌────────┐ │
│ ‾‾‾‾                  │ [4:3]  │ │
│                       └────────┘ │
│ [Base] ◔ Découverte              │
│ [Flyer] ◑ Débutant               │
│ ↑ Peut commencer un flow  Oui    │
│ ↓ Peut terminer un flow   Oui    │
│                                  │   écart md
│ ✓ Tu sais la faire en base et en flyer   sm semibold text ; coche selected
│ ──────────────────────────────── │
│ Proposer une modification        │
└──────────────────────────────────┘
```

À 320 px, « Tu sais la faire en base et en flyer » tient sur une ligne, comme « Tu sais la faire en base » (vérifié sur les captures) ; avec un texte agrandi, il passe à la ligne sous l'icône alignée en haut. Visiteur, pose non maîtrisée ou répertoire non chargé : rien, sans place réservée.

## Couleurs forcées

Détail dans `bloc-je-sais-faire.md`. En résumé : cadres et alertes gardent un contour `CanvasText` ; la pastille cochée prend une bordure 2 px `Highlight` ; le lien « Se connecter » est en `LinkText`. Pour le repère, l'icône et le texte sont en `CanvasText`.

## Mouvement réduit

Aucune animation dans cette story : ni l'apparition du bloc, ni la suggestion, ni l'alerte ne sont animées.

## Questions pour le porteur du produit

1. ~~**Saut de mise en page au chargement**~~ **Tranché (décision B du 2026-11-30)** : pendant le chargement, une silhouette inerte (le cadre, sans contenu visible, `aria-hidden`, aucune case) réserve la place du bloc ; la règle « pas d'espace réservé » des éléments qui dépendent de la session est levée ici.
2. **Couleur du rôle pour l'état coché** plutôt que la famille `selected` des autres choix du site. **Recommandation** : la couleur du rôle, qui relie la case à la difficulté du même rôle. Le repli possible est `selected` pour les deux cases, sans autre changement.
3. **Cadre autour du bloc de la pose** (petite carte `surface`) plutôt que des pastilles posées sur le fond. **Recommandation** : le cadre, qui regroupe la légende, l'aide, les cases et un éventuel message. Il porte aussi l'invitation du visiteur, à la même place.
