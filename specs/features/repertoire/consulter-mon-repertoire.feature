# language: fr
@Integration
Fonctionnalité: Consulter mon répertoire
  Afin de savoir ce que j'ai déclaré maîtriser
  En tant qu'utilisateur connecté
  Je veux retrouver mes maîtrises, et elles seules, et repérer dans le catalogue les poses que je maîtrise

  # Story 15 « Déclarer ce que je maîtrise », contexte Répertoire, cibles @api et @web (pas de mobile, Q347).
  # Carte d'example mapping validée le 2026-11-30 : decouverte.md, « Story 15 » (règles M12 à M14). Scénarios @api
  # et @web implémentés. Déclarer et retirer : repertoire/declarer-ce-que-je-maitrise.feature.
  #
  # Décisions :
  # - le répertoire est privé : seul son pratiquant le consulte, ni les autres utilisateurs, ni les validateurs, ni les
  #   administrateurs (Q337) ;
  # - le répertoire présente chaque élément sous son nom actuel (il référence l'élément, Q341) ;
  # - l'API présente le répertoire (le site s'en sert pour cocher les cases et marquer les cartes) ; la page « Mon
  #   répertoire » est la story 15b (Q352) ;
  # - sur le site, la carte d'une pose du catalogue porte un repère quand on la maîtrise (Q344), sans filtre (15c, Q345) ;
  #   à l'écran, « Tu sais la faire… », jamais « maîtriser » ni « valider » (décision 1 du 2026-11-30).
  #
  # Conventions de lecture : celles de declarer-ce-que-je-maitrise.feature.

  Contexte:
    Soit les poses publiées "Throne", "Bird" et "Star" dans le catalogue
    Et la transition publiée sans nom de "Throne" vers "Bird" de difficulté base "débutant" et de difficulté flyer "débutant"
    Et la transition publiée "Ninja Star" de "Star" vers "Star" de difficulté base "avancé" et de difficulté flyer "avancé"
    Et Alice est utilisateur

  Règle: M12. Le pratiquant consulte son répertoire : chaque élément maîtrisé, sous son nom actuel, avec les rôles où il le maîtrise

    @api
    Scénario: Le répertoire présente les poses puis les transitions maîtrisées, dans l'ordre du catalogue
      Soit Alice maîtrise la transition "Ninja Star" de "Star" vers "Star" en base
      Et Alice maîtrise la pose "Throne" en base et en flyer
      Et Alice maîtrise la transition sans nom de "Throne" vers "Bird" en flyer
      Et Alice maîtrise la pose "Bird" en flyer
      Quand Alice consulte son répertoire
      Alors le répertoire d'Alice présente, dans cet ordre :
        | élément                             | en base | en flyer |
        | pose Bird                           | non     | oui      |
        | pose Throne                         | oui     | oui      |
        | transition Ninja Star (Star → Star) | oui     | non      |
        | transition Throne → Bird            | non     | oui      |

    @api
    Scénario: Un pratiquant qui n'a rien déclaré a un répertoire vide
      Quand Alice consulte son répertoire
      Alors le répertoire d'Alice est vide

    @api
    Scénario: Le répertoire présente une pose renommée sous son nouveau nom
      Soit la pose publiée "Foldd Leaf" dans le catalogue
      Et Alice maîtrise la pose "Foldd Leaf" en base
      Quand une modification de la pose "Foldd Leaf" qui la renomme "Folded Leaf" est acceptée
      Alors le répertoire d'Alice contient exactement :
        | élément          | en base | en flyer |
        | pose Folded Leaf | oui     | non      |

    @api
    Scénario: Un visiteur n'a pas de répertoire à consulter
      Quand un visiteur consulte son répertoire
      Alors la consultation est impossible car il faut être connecté

  Règle: M13. Le répertoire est privé : chacun ne voit que ses propres maîtrises

    Contexte:
      Soit Chloé est utilisateur
      Et Alice maîtrise la pose "Bird" en base

    @api
    Scénario: Les maîtrises d'un pratiquant n'apparaissent pas dans le répertoire d'un autre
      Quand Chloé consulte son répertoire
      Alors le répertoire de Chloé est vide

    @web
    Scénario: Sur le site, un autre utilisateur ne voit pas les maîtrises d'Alice sur la page d'une pose
      Soit Chloé est connectée sur le site avec l'adresse "chloe@example.org"
      Quand Chloé consulte la pose "Bird" du catalogue
      Alors la page de la pose indique que Chloé ne maîtrise "Bird" ni en base ni en flyer

  # Q344, UX-82, UX-85 : repère en lecture seule, une ligne de texte (icône coche décorative) après les difficultés et
  # les étiquettes, avant « Proposer une modification » ; ni pastille de rôle ni case, ni arrêt de tabulation : le nom
  # du lien de la carte reste celui de la pose. On déclare depuis la page de la pose.
  Règle: M14. Sur le site, la carte d'une pose du catalogue indique si on la maîtrise, et dans quel rôle

    @web
    Plan du Scénario: La carte d'une pose maîtrisée <rôles> porte un repère
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice maîtrise la pose "Bird" <rôles>
      Quand Alice consulte les poses du catalogue
      Alors la carte de la pose "Bird" indique « <repère> »
      Et la carte de la pose "Throne" n'indique aucune maîtrise

      Exemples:
        | rôles               | repère                               |
        | en base             | Tu sais la faire en base             |
        | en flyer            | Tu sais la faire en flyer            |
        | en base et en flyer | Tu sais la faire en base et en flyer |

    @web
    Scénario: Un visiteur ne voit aucun repère de maîtrise dans le catalogue
      Soit Alice maîtrise la pose "Bird" en base
      Quand un visiteur consulte les poses du catalogue
      Alors aucune carte du catalogue n'indique de maîtrise

    # UX-82 : le repère est un enrichissement ; s'il manque, le catalogue reste utilisable, sans message d'erreur.
    @web
    Scénario: Répertoire impossible à charger : le catalogue s'affiche sans repère ni erreur
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice maîtrise la pose "Bird" en base
      Et le répertoire d'Alice est momentanément impossible à charger
      Quand Alice consulte les poses du catalogue
      Alors aucune carte du catalogue n'indique de maîtrise
      Et le catalogue ne signale aucune erreur
