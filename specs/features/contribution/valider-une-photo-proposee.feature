# language: fr
@Integration
Fonctionnalité: Valider une photo proposée
  Afin que seules des photos conformes à la charte des photos soient présentées sur les pages des poses
  En tant que validateur ou administrateur
  Je veux voir chaque photo proposée dans la file de validation, l'accepter, au besoin en corrigeant son texte
  alternatif et son crédit, ou la refuser avec un motif

  # Story 11 « Proposer des photos d'une pose », volet validation. Carte d'example mapping du 2026-11-27 : decouverte.md,
  # « Story 11 Proposer des photos d'une pose » (règles P12 à P17, P20 et P23, décisions Q316, Q319, Q320, Q322 à
  # Q324, Q326, UX-65, UX-68 et UX-71), validée le 2026-11-27 par le porteur du produit. Les scénarios @api
  # (ADR 0042) et @web sont implémentés.
  # La proposition elle-même est dans contribution/proposer-une-photo-d-une-pose.feature.
  #
  # Reprises des stories 4 à 7 : même file de validation (la plus ancienne d'abord), même nombre de propositions à
  # valider ; décision irréversible ; la première décision enregistrée l'emporte ; ajustements comparés après
  # normalisation ; message d'ajustement facultatif réservé aux acceptations avec ajustements ; motif de refus
  # obligatoire (500 caractères) ; une proposition d'un compte supprimé reste dans la file (Q11). Leurs cas limites
  # (motif de refus, message d'ajustement, rôle retiré, décisions simultanées) ne sont pas répétés ici.
  #
  # Décisions du 2026-11-27 :
  # - Q316 : l'acceptation est impossible quand la pose a déjà 5 photos ; la proposition reste en attente ;
  # - Q319 : au refus, le fichier de la photo est supprimé aussitôt ; la proposition garde ses textes et le motif ;
  # - Q320 : la confirmation des droits gardée avec la photo publiée est celle du contributeur (compte et date) ;
  # - Q323 : seuls le texte alternatif et le crédit s'ajustent, jamais le fichier ;
  # - Q324 : la photo acceptée prend place après les photos de la pose ; elle n'est photo principale que si la pose
  #   n'en avait pas ;
  # - UX-65 : quand la pose a déjà 5 photos, la file ne propose pas d'accepter la photo, mais de la refuser ou de
  #   gérer les photos de la pose ;
  # - UX-71 : le compte rendu d'acceptation dit « publiée », comme le bouton « Accepter et publier ».
  # La charte des photos (story 10) est une règle de validation, sans scénario ; les motifs des exemples s'en inspirent.
  #
  # Personnages : Alice et Chloé sont utilisatrices (alice@example.org), Bruno validateur, Paul administrateur.

  Contexte:
    Soit les poses publiées "Bird", "Throne", "Folded Leaf" et "Reverse Bird" dans le catalogue
    Et Alice est utilisateur avec l'adresse "alice@example.org"
    Et Bruno est validateur

  # ---------------------------------------------------------------------------------------------------
  # File de validation
  # ---------------------------------------------------------------------------------------------------

  # Le nombre de photos de la pose dit au validateur s'il reste une place. La pose est présentée sous son nom actuel.
  Règle: La file de validation présente chaque photo en attente avec son aperçu, sa pose, son texte alternatif, son crédit, son contributeur, sa date et le nombre de photos de la pose

    @api
    Scénario: La file de validation présente la photo proposée
      Soit la pose "Bird" a déjà 3 photos
      Et Alice a proposé le 2026-12-02 pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face » et le crédit « Léa Martin »
      Quand Bruno consulte la file de validation
      Alors la file de validation présente exactement les photos proposées suivantes :
        | pose | texte alternatif | crédit     | contributeur      | soumise le | photos de la pose | aperçu |
        | Bird | Bird vue de face | Léa Martin | alice@example.org | 2026-12-02 | 3                 | oui    |

    @api
    Scénario: Les photos et les autres propositions en attente sont présentées ensemble, la plus ancienne d'abord
      Soit Alice a proposé le 2026-12-02 pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Alice a proposé le 2026-12-01 une transition sans nom de "Throne" vers "Bird"
      Quand Bruno consulte la file de validation
      Alors les propositions sont présentées dans cet ordre :
        | proposition                    |
        | transition de Throne vers Bird |
        | photo de Bird                  |

    @api
    Scénario: Le nombre de propositions en attente compte les photos
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200
      Et Alice a proposé la pose "High Bird" de difficulté base "intermédiaire" et de difficulté flyer "intermédiaire"
      Quand Bruno consulte le nombre de propositions en attente de validation
      Alors 2 propositions sont en attente de validation

    # Q322, alignée sur Q11 : elle reste dans la file ; le validateur décide comme pour toute proposition.
    @api
    Scénario: La photo d'un contributeur dont le compte a été supprimé reste dans la file de validation
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et le compte d'Alice a été supprimé
      Quand Bruno consulte la file de validation
      Alors la file de validation présente la photo proposée « Bird vue de face » de la pose "Bird"

  # ---------------------------------------------------------------------------------------------------
  # Qui décide
  # ---------------------------------------------------------------------------------------------------

  Règle: Seul un validateur ou un administrateur accepte ou refuse une photo proposée

    @api
    Scénario: Un utilisateur ne peut pas accepter une photo proposée
      Soit Chloé est utilisateur
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Chloé accepte la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors la décision est refusée car seul un validateur ou un administrateur accepte ou refuse une proposition

  # ---------------------------------------------------------------------------------------------------
  # Accepter
  # ---------------------------------------------------------------------------------------------------

  Règle: Accepter une photo la publie sur la page de la pose, après les photos qu'elle a déjà

    @api
    Plan du Scénario: Un <rôle> accepte une photo, qui est présentée sur la page de la pose
      Soit Paul est <rôle>
      Et Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Et Paul a accepté la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice
      Quand un visiteur consulte la pose "Throne" du catalogue
      Alors la page présente la pose "Throne" avec exactement les photos :
        | texte alternatif    | crédit     |
        | Throne vu de profil | Léa Martin |

      Exemples:
        | rôle           |
        | validateur     |
        | administrateur |

    @api
    Scénario: La photo acceptée garde son contributeur, le validateur et la date
      Soit Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Quand Bruno accepte le 2026-12-03 la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice
      Alors la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice est acceptée sans ajustement par Bruno le 2026-12-03

    # Q320 : le validateur ne confirme pas de nouveau ; il juge la photo selon la charte.
    @api
    Scénario: La photo publiée garde la confirmation des droits donnée par le contributeur
      Soit Alice a proposé le 2026-12-02 pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Quand Bruno accepte le 2026-12-03 la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice
      Alors la photo « Throne vu de profil » de la pose "Throne" garde la confirmation des droits donnée par Alice le 2026-12-02

    # Q324 : l'ordre d'ajout est celui des acceptations ; le validateur choisit ensuite la photo principale (story 10).
    @api
    Scénario: La photo acceptée prend place après les photos de la pose, sans devenir la photo principale
      Soit Bruno a ajouté à la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de profil »
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Bruno a accepté la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Quand un visiteur consulte la pose "Bird" du catalogue
      Alors la page présente les photos de la pose "Bird" dans cet ordre : « Bird vue de profil », « Bird vue de face »

    @api
    Scénario: La première photo acceptée d'une pose sans photo devient sa photo principale
      Soit Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Et Bruno a accepté la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice
      Quand un visiteur consulte les poses du catalogue
      Alors la pose "Throne" est présentée avec la vignette de sa photo « Throne vu de profil »

  # Q323 : un recadrage ou une autre photo ne s'ajustent pas : le validateur refuse avec un motif.
  Règle: Le validateur corrige le texte alternatif et le crédit d'une photo avant de l'accepter

    Contexte:
      Soit Alice a proposé pour la pose "Folded Leaf" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Photo de Folded Leaf » et le crédit « Lea Martin »

    @api
    Scénario: La photo acceptée avec ajustements est présentée avec les valeurs retenues
      Soit Bruno a accepté la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en corrigeant le texte alternatif en « Folded Leaf : la base, allongée sur le dos ; ses pieds dans les plis de l'aine du flyer ; le flyer replié, buste relâché vers le sol ; vue de profil. » et le crédit en « Léa Martin »
      Quand un visiteur consulte la pose "Folded Leaf" du catalogue
      Alors la page présente la pose "Folded Leaf" avec exactement les photos :
        | texte alternatif                                                                                                                     | crédit     |
        | Folded Leaf : la base, allongée sur le dos ; ses pieds dans les plis de l'aine du flyer ; le flyer replié, buste relâché vers le sol ; vue de profil. | Léa Martin |

    @api
    Scénario: La photo acceptée avec ajustements garde la valeur proposée et la valeur retenue
      Quand Bruno accepte la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en corrigeant le crédit en « Léa Martin »
      Alors la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice est acceptée avec ajustements par Bruno
      Et la proposition garde le crédit proposé « Lea Martin » et le crédit retenu « Léa Martin »

    @api
    Scénario: Une correction qui ne diffère que par des espaces superflus n'est pas un ajustement
      Quand Bruno accepte la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en corrigeant le crédit en «   Lea   Martin  »
      Alors la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice est acceptée sans ajustement par Bruno

    @api
    Scénario: Le validateur retire le texte alternatif proposé
      Soit Bruno a accepté la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en retirant le texte alternatif
      Quand un visiteur consulte la pose "Folded Leaf" du catalogue
      Alors la page présente la pose "Folded Leaf" avec 1 photo, sans texte alternatif

    @api
    Plan du Scénario: Un <champ> corrigé suit les règles de contenu d'une photo
      Quand Bruno accepte la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en corrigeant <correction>
      Alors l'acceptation est impossible car <motif>

      Exemples:
        | champ            | correction                                         | motif                                      |
        | texte alternatif | le texte alternatif par un texte de 201 caractères | le texte alternatif est trop long          |
        | crédit           | le crédit en « Inconnu »                           | le crédit doit nommer l'auteur de la photo |

    @api
    Scénario: Le validateur explique ses ajustements au contributeur
      Quand Bruno accepte la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice en corrigeant le crédit en « Léa Martin », avec le message « Le crédit prend un accent. »
      Alors la proposition de la photo « Photo de Folded Leaf » de la pose "Folded Leaf" par Alice porte le message d'ajustement « Le crédit prend un accent. »

  # Q316 : le Catalogue reste maître du maximum ; la proposition reste en attente, le validateur retire une photo de la
  # pose ou refuse la proposition.
  Règle: Une photo ne peut pas être acceptée quand la pose a déjà 5 photos

    Contexte:
      Soit la pose "Bird" a déjà 4 photos, dont « Bird vue de dessous »
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Bruno a ajouté à la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de dos »

    @api
    Scénario: L'acceptation est impossible quand la pose a atteint 5 photos entre-temps
      Quand Bruno accepte la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors l'acceptation est impossible car la pose a déjà 5 photos

    @api
    Scénario: Après une acceptation impossible, la photo reste dans la file de validation
      Soit Bruno a tenté d'accepter la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Quand Bruno consulte la file de validation
      Alors la file de validation présente la photo proposée « Bird vue de face » de la pose "Bird"

    @api
    Scénario: Retirer une photo de la pose permet d'accepter la photo proposée
      Soit Bruno a retiré de la pose "Bird" la photo « Bird vue de dessous »
      Quand Bruno accepte la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors la pose "Bird" présente 5 photos, dont « Bird vue de face »

  # ---------------------------------------------------------------------------------------------------
  # Refuser
  # ---------------------------------------------------------------------------------------------------

  # Q319 : le fichier n'a plus de raison d'être gardé (droit à l'image des personnes photographiées) ; la modération
  # d'une photo inappropriée passe par le refus (Q326).
  Règle: Refuser une photo ne publie rien, en garde le motif et supprime son fichier

    Contexte:
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »

    @api
    Scénario: Une photo de la mauvaise pose est refusée avec son motif
      Quand Bruno refuse la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Cette photo montre High Bird, pas Bird : propose-la sur la page de High Bird. »
      Alors la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice est refusée par Bruno avec le motif « Cette photo montre High Bird, pas Bird : propose-la sur la page de High Bird. »

    @api
    Scénario: Une photo refusée n'est pas présentée sur la page de la pose
      Soit Bruno a refusé la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Une personne mineure est reconnaissable. »
      Quand un visiteur consulte la pose "Bird" du catalogue
      Alors la page présente la pose "Bird" sans photo

    @api
    Scénario: La photo refusée n'est plus accessible, même à son contributeur
      Soit Bruno a refusé la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Une personne mineure est reconnaissable. »
      Quand Alice ouvre l'adresse de la photo proposée « Bird vue de face »
      Alors la photo est introuvable

    @api
    Scénario: Refuser une photo exige un motif
      Quand Bruno refuse la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice sans motif
      Alors le refus est impossible car le motif de refus est obligatoire

  Règle: Une photo proposée déjà traitée ne peut plus être ni acceptée ni refusée

    @api
    Scénario: Une photo déjà acceptée ne peut plus être refusée
      Soit Paul est administrateur
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Paul a accepté la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Quand Bruno refuse la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Doublon. »
      Alors la décision est impossible car la proposition a déjà été traitée

  # ---------------------------------------------------------------------------------------------------
  # Parcours sur le site (libellés relus par l'ux-expert, validés le 2026-11-27)
  # Carte « Photo de <pose> » : « Proposée par alice@example.org le 2 décembre 2026 », aperçu agrandissable (contenu sur
  # le passe-partout, environ 320 px de haut au plus, UX-68), texte alternatif (ou « Aucun »), « Photo : <crédit> »,
  # puis la place qui reste, puis les décisions : « Accepter et publier », « Ajuster avant de publier » (texte
  # alternatif et crédit préremplis, message facultatif), « Refuser ». Un contributeur dont le compte est supprimé
  # apparaît comme « Proposée par un compte supprimé » (libellé existant).
  # ---------------------------------------------------------------------------------------------------

  Règle: Sur le site, le validateur décide d'une photo depuis la file de validation

    Contexte:
      Soit Bruno est validateur, connecté sur le site

    # Révise l'introduction de la file de validation (stories 4 à 7).
    # L'introduction n'est présentée qu'avec des propositions (file vide : « Aucune proposition n'est en attente de
    # validation. », story 4).
    @web
    Scénario: La file de validation annonce aussi les photos
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face » et le crédit « Léa Martin »
      Quand Bruno consulte la file de validation sur le site
      Alors le site indique « Vérifie chaque proposition de pose, de modification, de transition ou de photo : accepte-la, ajuste-la avant de l'accepter ou refuse-la. »

    @web
    Scénario: Le validateur voit sur le site la photo proposée, son crédit et son contributeur
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face » et le crédit « Léa Martin »
      Quand Bruno consulte la file de validation sur le site
      Alors le site présente la proposition « Photo de Bird » par "alice@example.org", avec l'aperçu de la photo « Bird vue de face », créditée « Photo : Léa Martin »

    @web
    Plan du Scénario: Le validateur voit la place qui reste quand la pose a <nombre> photos
      Soit la pose "Bird" a déjà <nombre> photos
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Bruno consulte la file de validation sur le site
      Alors le site indique pour la proposition « Photo de Bird » « <place> »

      Exemples:
        | nombre | place                                                                 |
        | 0      | Bird n'a pas encore de photo : celle-ci deviendra sa photo principale. |
        | 3      | Bird a 3 photos sur 5.                                                |

    # Le validateur décide de la photo, pas de la signaler : pas de « Signaler cette photo » dans cet agrandissement.
    @web
    Scénario: Le validateur agrandit la photo proposée avant de décider
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Bruno agrandit sur le site la photo de la proposition « Photo de Bird »
      Alors le site présente en grand, sous le titre « Photo proposée de Bird », la photo proposée « Bird vue de face »
      Et le site ne propose pas de signaler la photo

    # UX-71 : « publiée », comme le bouton « Accepter et publier ».
    @web
    Plan du Scénario: Le validateur qui accepte une photo est informé qu'elle est publiée et de sa place
      Soit la pose "Bird" a déjà <nombre> photos
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Bruno accepte sur le site la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors le site confirme à Bruno « La photo de Bird est publiée. » et précise « <place> »

      Exemples:
        | nombre | place                                                                     |
        | 2      | Elle est présentée sur la page de Bird, après ses autres photos.          |
        | 0      | Elle devient la photo principale de Bird et sa vignette dans le catalogue. |

    # Q319 : le refus est irréversible et supprime la photo ; le validateur le sait avant de refuser.
    @web
    Scénario: Le site annonce au validateur que refuser une photo la supprime
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Bruno commence à refuser sur le site la proposition « Photo de Bird »
      Alors le site précise pour le motif de refus « Le contributeur verra ce motif. La photo sera supprimée. 500 caractères au maximum. »

    @web
    Scénario: Le validateur qui refuse une photo est informé qu'elle est supprimée
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Bruno refuse sur le site la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Une seule personne est visible. »
      Alors le site confirme à Bruno « La photo de Bird est refusée. » et précise « Le contributeur verra ton motif. La photo est supprimée. »

  # Q316, UX-65 : plutôt que des boutons désactivés, la file présente la raison et les deux issues possibles.
  Règle: Sur le site, le validateur n'accepte pas une photo pour une pose qui a déjà 5 photos

    Contexte:
      Soit Bruno est validateur, connecté sur le site
      Et la pose "Bird" a déjà 4 photos
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »

    @web
    Scénario: Le site indique qu'une pose a atteint 5 photos depuis la proposition
      Soit Bruno a ajouté à la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de dos »
      Quand Bruno consulte la file de validation sur le site
      Alors le site indique pour la proposition « Photo de Bird » « Bird a déjà 5 photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition. »

    @web
    Scénario: Pour une pose à 5 photos, le site propose de refuser la photo ou de gérer les photos de la pose
      Soit Bruno a ajouté à la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de dos »
      Quand Bruno consulte la file de validation sur le site
      Alors le site ne propose pas d'accepter la proposition « Photo de Bird », mais de la refuser ou de « Gérer les photos de Bird »

    # La pose atteint 5 photos pendant que Bruno consulte la file (ajout direct ou autre acceptation).
    @web
    Scénario: Le site signale que la pose a atteint 5 photos au moment d'accepter
      Soit Paul est administrateur
      Et Bruno consulte la file de validation sur le site
      Et Paul a ajouté depuis à la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de dos »
      Quand Bruno accepte sur le site la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors le site signale « Bird a atteint 5 photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition. »
