# language: fr
@Integration
Fonctionnalité: Déclarer ce que je maîtrise
  Afin de garder trace des poses et des transitions que je sais faire, et plus tard de générer des flows à ma mesure
  En tant qu'utilisateur connecté
  Je veux déclarer maîtriser, en base, en flyer ou les deux, les poses et les transitions publiées, et retirer une
  maîtrise au besoin

  # Story 15 « Déclarer ce que je maîtrise », contexte Répertoire, cibles @api et @web (pas de mobile, Q347).
  # Carte d'example mapping validée le 2026-11-30 : decouverte.md, « Story 15 Déclarer ce que je maîtrise » (règles M1
  # à M16, décisions Q334 à Q353, UX-72 à UX-85 et décisions 1 à 4 du porteur du produit). Scénarios @api
  # et @web implémentés.
  # La consultation du répertoire et les repères du catalogue sont dans repertoire/consulter-mon-repertoire.feature ;
  # la politique de confidentialité dans informations-legales/mentions-legales-et-confidentialite.feature.
  #
  # Décisions :
  # - une maîtrise est binaire et se déclare par rôle de pratique : en base, en flyer, ou les deux, indépendamment
  #   (Q335, Q336) ; pour une transition où les rôles s'échangent, le rôle de pratique est celui tenu au départ ;
  # - toute personne connectée tient un répertoire, vide au départ (Q338) ;
  # - seuls les éléments publiés se déclarent (Q340) ; une modification de la pose ne touche pas sa maîtrise (Q341) ;
  # - aucune implication entre une transition et ses poses (Q342) ; sur le site, cocher une transition suggère de
  #   cocher aussi ses poses, sans les cocher à la place de la personne (décision 3, M15) ;
  # - déclarer une maîtrise déjà déclarée, ou retirer une maîtrise absente, est sans effet (Q343) ;
  # - à l'écran, on dit « Je sais faire », jamais « Je maîtrise » ni « valider » (décision 1) ; le domaine et le code
  #   gardent « maîtrise » ; aucune définition n'est affichée près des cases (décision 2) ;
  # - sur le site : un bloc « Je sais faire » (cases « en base » et « en flyer ») sur la page d'une pose, pour la pose
  #   (en haut du corps de la page, UX-72) et pour chacune de ses transitions (sous les difficultés, UX-73), enregistré
  #   dès qu'on coche, sans bouton ni annonce (Q351, UX-76, UX-77) ; un visiteur voit une seule invitation par page
  #   (décision 4) ;
  # - après la revue de la story (décisions A à D du porteur du produit, 2026-11-30, carte « Story 15 ») : une session
  #   expirée en cochant est dite par le bandeau habituel, qui nomme ce qui n'a pas été enregistré et prend le focus
  #   (A) ; une silhouette inerte réserve la place du cadre de la pose pendant le chargement (B) ; l'aide se limite à
  #   « Enregistré dès que tu coches. » (C) ; les échecs « n'est plus dans le catalogue » et « site mis à jour » sont
  #   reformulés (D).
  #
  # Conventions de lecture : dans les tableaux du répertoire, une pose est désignée « pose Bird », une transition sans
  # nom par son libellé par défaut (« transition Throne → Bird »), une transition nommée par son nom et ses poses
  # (« transition Ninja Star (Star → Star) »). Sauf mention, poses et transitions sont débutant / débutant.
  # Personnages : Alice et Chloé sont utilisatrices, Bruno validateur, Paul administrateur.
  # Hors périmètre : page « Mon répertoire » (15b), filtre du catalogue (15c), générer un flow dans son répertoire
  # (15d) et pour un duo (15e), niveaux de maîtrise, liste « je travaille », répertoire visible par d'autres (plus
  # tard, peut-être par ses contacts ou amis, décision C), application mobile, retrait ou fusion d'un élément du catalogue, côté gauche ou droit, spotter comme rôle de
  # pratique, partenaire avec qui l'on sait faire un élément.

  Contexte:
    Soit les poses publiées "Throne", "Bird" et "Star" dans le catalogue
    Et la transition publiée sans nom de "Throne" vers "Bird" de difficulté base "débutant" et de difficulté flyer "débutant"
    Et la transition publiée "Ninja Star" de "Star" vers "Star" de difficulté base "avancé" et de difficulté flyer "avancé"

  # ---------------------------------------------------------------------------------------------------
  # Déclarer et retirer
  # ---------------------------------------------------------------------------------------------------

  Règle: M1. Un pratiquant déclare maîtriser une pose publiée en base, en flyer, ou les deux

    Contexte:
      Soit Alice est utilisateur

    @api
    Plan du Scénario: Une pose maîtrisée <rôle> entre dans le répertoire pour ce rôle seulement
      Quand Alice déclare maîtriser la pose "Bird" <rôle>
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | <base>  | <flyer>  |

      Exemples:
        | rôle     | base | flyer |
        | en base  | oui  | non   |
        | en flyer | non  | oui   |

    @api
    Scénario: Une pose maîtrisée en base peut aussi être déclarée maîtrisée en flyer
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice déclare maîtriser la pose "Bird" en flyer
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | oui     | oui      |

  # Pour une transition où les rôles s'échangent (rare en L-basing, plus courant en standing), « en base » et
  # « en flyer » désignent le rôle tenu au départ de la transition (acroyoga-expert, 2026-11-30).
  Règle: M2. Un pratiquant déclare maîtriser une transition publiée en base, en flyer, ou les deux

    Contexte:
      Soit Alice est utilisateur

    @api
    Scénario: Une transition sans nom maîtrisée en flyer entre dans le répertoire
      Quand Alice déclare maîtriser la transition sans nom de "Throne" vers "Bird" en flyer
      Alors le répertoire d'Alice contient exactement :
        | élément                  | en base | en flyer |
        | transition Throne → Bird | non     | oui      |

    @api
    Scénario: Une washing machine se déclare comme toute transition
      Quand Alice déclare maîtriser la transition "Ninja Star" de "Star" vers "Star" en base
      Alors le répertoire d'Alice contient exactement :
        | élément                             | en base | en flyer |
        | transition Ninja Star (Star → Star) | oui     | non      |

  Règle: M3. Un pratiquant retire une maîtrise pour un rôle, sans toucher à l'autre

    Contexte:
      Soit Alice est utilisateur
      Et Alice maîtrise la pose "Bird" en base et en flyer

    @api
    Scénario: Retirer la maîtrise en flyer garde la maîtrise en base
      Quand Alice retire sa maîtrise de la pose "Bird" en flyer
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | oui     | non      |

    @api
    Scénario: Un élément dont toutes les maîtrises sont retirées quitte le répertoire
      Quand Alice retire sa maîtrise de la pose "Bird" en flyer
      Et Alice retire sa maîtrise de la pose "Bird" en base
      Alors le répertoire d'Alice est vide

  # Q343 : une case cochée deux fois (double clic, deux onglets) ne doit ni échouer ni créer de doublon.
  Règle: M4. Déclarer une maîtrise déjà déclarée, ou retirer une maîtrise absente, est sans effet

    Contexte:
      Soit Alice est utilisateur

    @api
    Scénario: Déclarer de nouveau une maîtrise déjà déclarée ne change rien
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice déclare maîtriser la pose "Bird" en base
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | oui     | non      |

    @api
    Scénario: Retirer une maîtrise jamais déclarée ne change rien
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice retire sa maîtrise de la pose "Bird" en flyer
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | oui     | non      |

  # Q342 : une transition se déclare sans ses poses, et une pose sans ses transitions. Sur le site, une suggestion
  # propose de cocher aussi les poses (M15), sans rien changer à cette règle. Savoir si un flow « dans mon répertoire »
  # exige aussi les poses relève de la story 15d (l'acroyoga-expert recommande oui).
  Règle: M5. Maîtriser une transition n'implique pas de maîtriser ses poses, ni l'inverse

    @api
    Scénario: Une transition maîtrisée n'ajoute pas ses poses au répertoire
      Soit Alice est utilisateur
      Quand Alice déclare maîtriser la transition sans nom de "Throne" vers "Bird" en base
      Alors le répertoire d'Alice contient exactement :
        | élément                  | en base | en flyer |
        | transition Throne → Bird | oui     | non      |

  # ---------------------------------------------------------------------------------------------------
  # Qui déclare, et quoi
  # ---------------------------------------------------------------------------------------------------

  Règle: M6. Seule une personne connectée déclare ou retire une maîtrise

    @api
    Plan du Scénario: Un <rôle> tient aussi un répertoire
      Soit Bruno est <rôle>
      Quand Bruno déclare maîtriser la pose "Throne" en base
      Alors le répertoire de Bruno contient exactement :
        | élément     | en base | en flyer |
        | pose Throne | oui     | non      |

      Exemples:
        | rôle           |
        | validateur     |
        | administrateur |

    @api
    Scénario: Un visiteur ne peut pas déclarer de maîtrise
      Quand un visiteur déclare maîtriser la pose "Bird" en base
      Alors la déclaration est impossible car il faut être connecté

    @api
    Scénario: Une personne dont le compte a été supprimé doit se reconnecter
      Soit Alice est utilisateur, connectée
      Et le compte d'Alice a été supprimé
      Quand Alice déclare maîtriser la pose "Bird" en base
      Alors la déclaration est impossible car le compte n'existe plus et il faut se reconnecter

  Règle: M7. Seuls une pose ou une transition publiées se déclarent

    Contexte:
      Soit Alice est utilisateur

    @api
    Scénario: Une pose encore en attente de validation ne peut pas être déclarée maîtrisée
      Soit Chloé a proposé la pose "High Bird", en attente de validation
      Quand Alice déclare maîtriser la pose "High Bird" en base
      Alors la déclaration est impossible car la pose est introuvable

    @api
    Scénario: Une transition encore en attente de validation ne peut pas être déclarée maîtrisée
      Soit Chloé a proposé la transition sans nom de "Bird" vers "Star", en attente de validation
      Quand Alice déclare maîtriser la transition sans nom de "Bird" vers "Star" en base
      Alors la déclaration est impossible car la transition est introuvable

  # Q341 : la maîtrise référence l'élément, pas son contenu. Une difficulté relevée ne retire rien : c'est une
  # auto-déclaration. Le renommage est vérifié dans consulter-mon-repertoire.feature (nom actuel).
  Règle: M8. Une modification de la pose ne change pas sa maîtrise

    @api
    Scénario: La maîtrise d'une pose survit à une modification de ses difficultés
      Soit Alice est utilisateur
      Et Alice maîtrise la pose "Bird" en flyer
      Quand une modification de la pose "Bird" qui passe sa difficulté flyer à « intermédiaire » est acceptée
      Alors le répertoire d'Alice contient exactement :
        | élément   | en base | en flyer |
        | pose Bird | non     | oui      |

  # ---------------------------------------------------------------------------------------------------
  # Sur le site : la page d'une pose
  # ---------------------------------------------------------------------------------------------------

  # Q344, UX-72 à UX-77, UX-81, UX-84, UX-85, décisions 1 et 2 : la page d'une pose est le seul endroit où l'on déclare
  # (il n'y a pas de page propre à une transition). Un bloc « Je sais faire » avec deux cases en pastilles, « en base »
  # et « en flyer » : celui de la pose en haut du corps de la page, sous le ciel et avant la photo principale ; celui
  # de chaque transition (« Transitions depuis » et « Transitions vers ») juste après ses difficultés. Noms accessibles
  # « Je sais faire Bird en base », « Je sais faire la transition de Throne vers Bird en flyer », « Je sais faire la
  # transition Ninja Star en base ». Aucune définition près des cases. Enregistrement dès qu'on coche, case jamais
  # désactivée pendant l'envoi, aucune annonce de succès : la case cochée est la preuve.
  Règle: M9. Sur le site, une personne connectée déclare et retire ses maîtrises depuis la page d'une pose

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Une maîtrise de la pose déclarée sur sa page y est présentée à la visite suivante
      Quand Alice déclare sur le site maîtriser la pose "Bird" en base
      Et Alice consulte de nouveau la pose "Bird" du catalogue
      Alors la page de la pose indique qu'Alice maîtrise "Bird" en base, mais pas en flyer

    @web
    Scénario: Une transition maîtrisée depuis la page de sa pose de départ l'est aussi sur la page de sa pose d'arrivée
      Quand Alice déclare sur le site, depuis la page de la pose "Throne", maîtriser la transition de "Throne" vers "Bird" en flyer
      Et Alice consulte la pose "Bird" du catalogue
      Alors la section « Transitions vers Bird » indique qu'Alice maîtrise la transition de "Throne" vers "Bird" en flyer, mais pas en base

    @web
    Scénario: Une maîtrise retirée sur le site n'est plus présentée
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice retire sur le site sa maîtrise de la pose "Bird" en base
      Et Alice consulte de nouveau la pose "Bird" du catalogue
      Alors la page de la pose indique qu'Alice ne maîtrise "Bird" ni en base ni en flyer

    # UX-77 : une seule aide, sous la légende du bloc de la pose, ni dans les transitions ni répétée. Décision C
    # (2026-11-30) : elle ne dit plus que la personne seule voit ce qu'elle sait faire (ses contacts ou amis le pourront
    # peut-être plus tard) ; le répertoire reste privé (M13).
    @web
    Scénario: La page de la pose rappelle que les cases s'enregistrent tout de suite
      Quand Alice consulte la pose "Bird" du catalogue
      Alors le bloc « Je sais faire » de la pose est accompagné de l'aide « Enregistré dès que tu coches. »

    # UX-81 : Ninja Star apparaît dans « Transitions depuis Star » et dans « Transitions vers Star ».
    @web
    Scénario: Une washing machine présentée deux fois sur la page est cochée aux deux endroits
      Quand Alice déclare sur le site, depuis la section « Transitions depuis Star » de la page de la pose "Star", maîtriser la transition "Ninja Star" en base
      Alors la section « Transitions vers Star » indique aussi qu'Alice maîtrise la transition "Ninja Star" en base, mais pas en flyer

  # Décision 4 (remplace la recommandation Q339) : une seule invitation par page, à l'emplacement du bloc de la pose,
  # jamais une par transition. Après la connexion, la personne revient sur la même page.
  Règle: M10. Sur le site, un visiteur est invité une seule fois, sur la page d'une pose, à se connecter pour noter ce qu'il sait faire

    @web
    Scénario: Un visiteur voit une invitation à se connecter, mais aucune case
      Quand un visiteur consulte la pose "Throne" du catalogue
      Alors la page de la pose invite une seule fois le visiteur avec « Connecte-toi pour noter les poses et les transitions que tu sais faire. » et le lien « Se connecter »
      Et la page de la pose ne propose de déclarer la maîtrise ni de la pose ni de ses transitions

    @web
    Scénario: Après s'être connecté depuis l'invitation, on revient sur la page de la pose
      Soit Alice est utilisateur, avec l'adresse "alice@example.org"
      Quand un visiteur consulte la pose "Throne" du catalogue
      Et il se connecte depuis l'invitation avec l'adresse "alice@example.org"
      Alors la page de la pose "Throne" est présentée de nouveau, avec les cases « Je sais faire » d'Alice

  # Q351, UX-78, UX-80 : la case revient toujours à l'état enregistré. AcroFunJam injoignable : un message sous le
  # bloc concerné, qui nomme l'élément et le rôle, focus gardé sur la case, effacé au prochain succès de cette case.
  # Session expirée (ou compte supprimé), décision A du 2026-11-30 : comportement habituel du site, le bandeau
  # « session expirée », qui dit ce qui n'a pas été enregistré et prend le focus sur son lien « Se connecter »,
  # l'en-tête en mode visiteur, et les cases disparaissent ; aucune autre annonce.
  Règle: M11. Sur le site, une maîtrise qui n'a pas pu être enregistrée n'est pas présentée comme déclarée

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: AcroFunJam injoignable en cochant : la case revient à son état et le site le signale
      Soit AcroFunJam est momentanément injoignable
      Quand Alice déclare sur le site maîtriser la pose "Bird" en base
      Alors la page de la pose indique qu'Alice ne maîtrise "Bird" ni en base ni en flyer
      Et le site signale « Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. »

    @web
    Scénario: AcroFunJam injoignable en décochant : la case reste cochée et le site le signale
      Soit Alice maîtrise la pose "Bird" en base
      Et AcroFunJam est momentanément injoignable
      Quand Alice retire sur le site sa maîtrise de la pose "Bird" en base
      Alors la page de la pose indique qu'Alice maîtrise "Bird" en base, mais pas en flyer
      Et le site signale « Impossible de retirer Bird en base de ce que tu sais faire : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. »

    @web
    Scénario: Session expirée : le bandeau dit ce qui n'a pas été enregistré et la page ne propose plus de case
      Soit la session d'Alice a expiré
      Quand Alice déclare sur le site maîtriser la pose "Bird" en base
      Alors le site invite Alice à se reconnecter avec « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. »
      Et la page de la pose ne propose plus de déclarer la maîtrise ni de la pose ni de ses transitions

  # Décision 3 et Q342 : la suggestion apparaît juste sous le bloc de la transition qu'on vient de cocher, pour le rôle
  # coché, et seulement pour les poses (départ, arrivée) pas encore cochées dans ce rôle. Le bouton coche ces poses ;
  # sans lui, rien n'est coché à la place de la personne. La suggestion disparaît quand on l'utilise, quand on décoche la
  # transition, ou en quittant la page ; elle n'est jamais présentée au chargement de la page.
  Règle: M15. Sur le site, cocher une transition suggère de cocher aussi ses poses, sans les cocher à sa place

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Cocher une transition suggère de cocher aussi ses deux poses dans le même rôle
      Quand Alice déclare sur le site, depuis la page de la pose "Throne", maîtriser la transition de "Throne" vers "Bird" en base
      Alors le site suggère à Alice « Et ses poses, tu sais les faire en base ? » avec le bouton « Cocher aussi Throne et Bird en base »

    @web
    Scénario: La suggestion ne coche pas les poses à la place de la personne
      Quand Alice déclare sur le site, depuis la page de la pose "Throne", maîtriser la transition de "Throne" vers "Bird" en base
      Alors la page de la pose indique qu'Alice ne maîtrise "Throne" ni en base ni en flyer

    @web
    Scénario: La suggestion ne nomme que les poses pas encore cochées dans ce rôle
      Soit Alice maîtrise la pose "Throne" en base
      Quand Alice déclare sur le site, depuis la page de la pose "Throne", maîtriser la transition de "Throne" vers "Bird" en base
      Alors le site suggère à Alice le bouton « Cocher aussi Bird en base »

    @web
    Scénario: Aucune suggestion quand les deux poses sont déjà cochées dans ce rôle
      Soit Alice maîtrise les poses "Throne" et "Bird" en flyer
      Quand Alice déclare sur le site, depuis la page de la pose "Throne", maîtriser la transition de "Throne" vers "Bird" en flyer
      Alors le site ne suggère pas à Alice de cocher d'autres poses

    @web
    Scénario: Une washing machine suggère sa seule pose
      Quand Alice déclare sur le site, depuis la page de la pose "Star", maîtriser la transition "Ninja Star" en base
      Alors le site suggère à Alice le bouton « Cocher aussi Star en base »

    @web
    Scénario: Accepter la suggestion coche les poses dans ce rôle
      Soit Alice a coché sur le site, depuis la page de la pose "Throne", la transition de "Throne" vers "Bird" en base
      Quand Alice accepte la suggestion « Cocher aussi Throne et Bird en base »
      Alors la page de la pose indique qu'Alice maîtrise "Throne" en base, mais pas en flyer
      Et la page de la pose "Bird" indique qu'Alice maîtrise "Bird" en base, mais pas en flyer

    @web
    Scénario: Décocher la transition retire la suggestion
      Soit Alice a coché sur le site, depuis la page de la pose "Throne", la transition de "Throne" vers "Bird" en base
      Quand Alice retire sur le site sa maîtrise de la transition de "Throne" vers "Bird" en base
      Alors le site ne suggère pas à Alice de cocher d'autres poses

  # UX-79 : les cases n'apparaissent qu'une fois la session et le répertoire connus ; une case vide affichée trop tôt
  # serait fausse. Pendant le chargement, une silhouette inerte, sans case, réserve la place du cadre de la pose
  # (décision B du 2026-11-30). Si le répertoire ne se charge pas, un seul message à la place du bloc de la pose, et
  # aucune case dans les transitions ; le reste de la page s'affiche normalement.
  Règle: M16. Sur le site, une case n'est présentée que si le répertoire est connu

    @web
    Scénario: Répertoire impossible à charger : aucune case, un message et « Réessayer »
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice maîtrise la pose "Throne" en base
      Et le répertoire d'Alice est momentanément impossible à charger
      Quand Alice consulte la pose "Throne" du catalogue
      Alors la page de la pose ne propose de déclarer la maîtrise ni de la pose ni de ses transitions
      Et la page de la pose signale « Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie. » avec le bouton « Réessayer »
