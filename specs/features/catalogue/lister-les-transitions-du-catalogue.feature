# language: fr
@Integration
Fonctionnalité: Lister les transitions du catalogue
  Afin de présenter toutes les transitions publiées sur une seule page, sans ouvrir la page de chaque pose
  En tant que visiteur ou utilisateur
  Je veux obtenir la liste des transitions publiées, avec leurs poses sous leur nom actuel et leurs difficultés

  # Story 15b « Mon répertoire » (carte VALIDÉE le 2026-11-30 : decouverte.md, « Story 15b », R11 et Q366).
  # Nouvelle lecture du Catalogue, publique comme la liste des poses : la page « Ce que je sais faire » compose côté
  # client la liste des poses, cette liste et le répertoire (carte des contextes : le Catalogue ne lit jamais le
  # Répertoire). Aujourd'hui, les transitions ne se lisent que par la page de chaque pose.
  # Ordre : celui du répertoire (M12) et de la page « Ce que je sais faire » : pose de départ (ordre du catalogue), pose
  # d'arrivée, nom, sans nom en premier. Chaque transition porte son identifiant (lien ancré sur la page de sa pose de
  # départ, D5) et ses deux poses. Ni vignette, ni description, ni étiquettes, ni vidéos (Q358) : la page de la pose les
  # présente. La vignette des poses vient de la liste des poses du catalogue, qui la fournit déjà (vérifié le
  # 2026-11-30) : aucune donnée nouvelle de ce côté.

  Contexte:
    Soit les poses publiées "Throne", "Bird" et "Star" dans le catalogue

  Règle: R11. La liste des transitions du catalogue présente chaque transition publiée, avec ses poses sous leur nom actuel et ses difficultés, dans l'ordre du catalogue

    @api
    Scénario: Un visiteur obtient toutes les transitions publiées, dans l'ordre du catalogue
      Soit les transitions publiées suivantes dans le catalogue :
        | pose de départ | pose d'arrivée | nom        | difficulté base | difficulté flyer |
        | Throne         | Bird           |            | débutant        | débutant         |
        | Star           | Star           | Ninja Star | avancé          | avancé           |
        | Bird           | Throne         |            | débutant        | découverte       |
      Quand un visiteur consulte la liste des transitions du catalogue
      Alors la liste des transitions du catalogue est exactement :
        | pose de départ | pose d'arrivée | nom        | difficulté base | difficulté flyer |
        | Bird           | Throne         |            | débutant        | découverte       |
        | Star           | Star           | Ninja Star | avancé          | avancé           |
        | Throne         | Bird           |            | débutant        | débutant         |

    @api
    Scénario: Une transition en attente de validation n'est pas listée
      Soit Chloé a proposé la transition sans nom de "Bird" vers "Star", en attente de validation
      Quand un visiteur consulte la liste des transitions du catalogue
      Alors la liste des transitions du catalogue est vide

    @api
    Scénario: Une transition présente sa pose sous son nom actuel
      Soit la pose publiée "Foldd Leaf" dans le catalogue
      Et la transition publiée sans nom de "Foldd Leaf" vers "Bird" de difficulté base "débutant" et de difficulté flyer "débutant"
      Quand une modification de la pose "Foldd Leaf" qui la renomme "Folded Leaf" est acceptée
      Alors la liste des transitions du catalogue est exactement :
        | pose de départ | pose d'arrivée | nom | difficulté base | difficulté flyer |
        | Folded Leaf    | Bird           |     | débutant        | débutant         |
