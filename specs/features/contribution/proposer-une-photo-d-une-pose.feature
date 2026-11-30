# language: fr
@Integration
Fonctionnalité: Proposer une photo d'une pose
  Afin que les photos du catalogue viennent aussi de la communauté
  En tant qu'utilisateur connecté
  Je veux proposer une photo d'une pose publiée, qu'un validateur accepte (au besoin en corrigeant son texte
  alternatif et son crédit) ou refuse, et suivre ce qu'elle devient

  # Story 11 « Proposer des photos d'une pose », contexte Contribution → Catalogue, cibles @api et @web (pas de mobile,
  # comme les stories 3 à 10). Carte d'example mapping du 2026-11-27 : decouverte.md, « Story 11 Proposer des photos
  # d'une pose » (règles P1 à P26, décisions Q313 à Q333 et UX-60 à UX-71), validée le 2026-11-27 par le porteur du
  # produit. Les scénarios @api (ADR 0042) et @web sont implémentés.
  # La politique de confidentialité (P24, Q328) est dans informations-legales/mentions-legales-et-confidentialite.feature.
  # La décision du validateur (file de validation, acceptation, refus) est dans
  # contribution/valider-une-photo-proposee.feature.
  #
  # Reprises de la story 10 (catalogue/ajouter-des-photos-a-une-pose.feature), sans changement : formats JPEG, PNG, WebP,
  # HEIC reconnus au contenu ; 10 Mo au plus pour l'API (le site réduit ce qu'il sait lire) ; au moins 800 pixels sur
  # le plus petit côté ; texte alternatif facultatif, 200 caractères au plus ; crédit obligatoire, 100 caractères au
  # plus, jamais « inconnu » ; une seule case des droits, jamais cochée par défaut ; métadonnées retirées, photo
  # redressée ; fichier d'origine jamais gardé ; au plus 5 photos par pose. Les cas limites de ces règles sont vérifiés
  # par la story 10 et ne sont repris ici qu'une fois chacun (même règle du noyau partagé).
  #
  # Décisions du 2026-11-27 :
  # - Q313 : une pose publiée seulement ; joindre une photo à une proposition de pose est une étape suivante (11b) ;
  # - Q314 : une proposition = une photo ;
  # - Q315 : la photo proposée par un validateur ou un administrateur est publiée directement ;
  # - Q316 : impossible de proposer pour une pose qui a déjà 5 photos ; les propositions en attente ne comptent pas ;
  # - Q317 : un contributeur a au plus 10 propositions de photo en attente, nombre qu'il connaît avant de proposer
  #   (UX-61) ;
  # - Q318 : la photo en attente n'est présentée qu'à son contributeur et aux validateurs et administrateurs ;
  # - Q321 : le contributeur retire sa proposition tant qu'elle est en attente ; elle disparaît, son fichier aussi ;
  # - Q325 : « Mes propositions » présente un aperçu de sa photo, sauf après un refus (fichier supprimé) ;
  # - Q327 : plafond d'envois de 20 photos par compte et par heure, même retirées ensuite ;
  # - Q328 : la politique de confidentialité est mise à jour avec la story ;
  # - Q329 : une phrase d'information sur l'usage de la photo précède la case des droits (texte à faire relire par une
  #   personne compétente en droit).
  #
  # Fichiers des scénarios : fixtures de la story 10 (« une photo JPEG de 2 Mo de 1600×1200 »). Sauf mention, une
  # photo est proposée avec un texte alternatif, le crédit « Léa Martin » et la case des droits cochée. Une photo est
  # désignée par son texte alternatif (abrégé : « Bird vue de face »).
  # Personnages : Alice et Chloé sont utilisatrices, Bruno validateur, Paul administrateur.
  # Hors périmètre : photo jointe à une proposition de pose (11b), plusieurs photos par proposition, photos des
  # transitions (14), vidéos (12b), écran mobile, notification par e-mail, suspension d'un compte, rappel de ses photos
  # en attente sur la page de la pose (UX-67).

  Contexte:
    Soit les poses publiées "Bird", "Throne", "Folded Leaf" et "Reverse Bird" dans le catalogue

  # ---------------------------------------------------------------------------------------------------
  # Qui propose, et ce que devient la proposition
  # ---------------------------------------------------------------------------------------------------

  Règle: Une photo proposée par un utilisateur est en attente de validation et n'est pas présentée sur la page de la pose

    Contexte:
      Soit Alice est utilisateur

    @api
    Scénario: La photo proposée par un utilisateur est en attente de validation
      Quand Alice propose pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Alors la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice est en attente de validation

    @api
    Scénario: Une photo en attente de validation n'est pas présentée sur la page de la pose, même à son contributeur
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Quand Alice consulte la pose "Bird" du catalogue
      Alors la page présente la pose "Bird" sans photo

  # Q315 : règle commune à toutes les propositions (stories 3, 6, 7). Sur le site, un validateur garde l'ajout direct
  # de la story 10 ; la publication directe sert le contrat de l'API et « Mes propositions ».
  Règle: Une photo proposée par un validateur ou un administrateur est publiée directement

    @api
    Plan du Scénario: Une photo proposée par un <rôle> est publiée directement sur la page de la pose
      Soit Bruno est <rôle>
      Et Bruno a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Quand un visiteur consulte la pose "Throne" du catalogue
      Alors la page présente la pose "Throne" avec exactement les photos :
        | texte alternatif    | crédit     |
        | Throne vu de profil | Léa Martin |

      Exemples:
        | rôle           |
        | validateur     |
        | administrateur |

  Règle: Seule une personne connectée peut proposer une photo

    @api
    Scénario: La photo proposée par un visiteur est irrecevable
      Quand un visiteur propose pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car il faut être connecté

    # Décision de la story 3 : un compte supprimé est traité comme une session expirée.
    @api
    Scénario: La photo proposée par une personne dont le compte a été supprimé est irrecevable
      Soit Alice est utilisateur, connectée
      Et le compte d'Alice a été supprimé
      Quand Alice propose pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car le compte n'existe plus et il faut se reconnecter

  # Q313 : joindre une photo à sa proposition de pose est l'étape 11b.
  Règle: On propose une photo pour une pose publiée seulement

    Contexte:
      Soit Alice est utilisateur

    @api
    Scénario: Une photo proposée pour une pose inconnue du catalogue est irrecevable
      Quand Alice propose pour une pose qui n'existe pas dans le catalogue une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car la pose est introuvable dans le catalogue

    @api
    Scénario: Une photo proposée pour une pose encore en attente de validation est irrecevable
      Soit Chloé est utilisateur
      Et Chloé a proposé la pose "High Bird" de difficulté base "intermédiaire" et de difficulté flyer "intermédiaire"
      Quand Alice propose pour la pose "High Bird" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car la pose est introuvable dans le catalogue

  # ---------------------------------------------------------------------------------------------------
  # Contenu de la photo : mêmes règles que la story 10 (noyau partagé)
  # ---------------------------------------------------------------------------------------------------

  Règle: Une photo proposée suit les règles de contenu d'une photo ajoutée par un validateur

    Contexte:
      Soit Alice est utilisateur

    @api
    Plan du Scénario: Une photo proposée <cas> est irrecevable
      Quand Alice propose pour la pose "Folded Leaf" <photo>
      Alors la proposition est irrecevable car <motif>

      Exemples:
        | cas                                 | photo                                                                           | motif                                                                                    |
        | sans fichier                        | une photo sans fichier                                                          | le fichier de la photo est obligatoire                                                   |
        | dans un format non accepté          | un document PDF de 1 Mo                                                         | le fichier n'est pas une photo JPEG, PNG, WebP ou HEIC                                   |
        | de plus de 10 Mo                    | une photo JPEG de 12 Mo de 6000×4000                                            | la photo dépasse 10 Mo                                                                   |
        | trop petite                         | une photo JPEG de 1 Mo de 1200×799                                              | la photo doit mesurer au moins 800 pixels sur son plus petit côté                        |
        | au texte alternatif trop long       | une photo JPEG de 2 Mo de 1600×1200, avec un texte alternatif de 201 caractères | le texte alternatif est trop long                                                        |
        | sans crédit                         | une photo JPEG de 2 Mo de 1600×1200, sans crédit                                | le crédit de la photo est obligatoire                                                    |
        | au crédit qui ne nomme pas l'auteur | une photo JPEG de 2 Mo de 1600×1200, avec le crédit « Auteur inconnu »          | le crédit doit nommer l'auteur de la photo                                               |
        | sans la confirmation des droits     | une photo JPEG de 2 Mo de 1600×1200, sans cocher la case des droits             | il faut confirmer les droits sur la photo et l'accord des personnes photographiées       |

    @api
    Scénario: Une photo peut être proposée sans texte alternatif
      Quand Alice propose pour la pose "Folded Leaf" une photo JPEG de 2 Mo de 1600×1200, sans texte alternatif
      Alors la proposition de la photo de la pose "Folded Leaf" par Alice est en attente de validation, sans texte alternatif

    @api
    Scénario: Le texte alternatif et le crédit proposés sont gardés sans espaces superflus
      Quand Alice propose pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif «   Bird   vue de face  » et le crédit «   Léa   Martin  »
      Alors la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice porte le crédit « Léa Martin »

    @api
    Scénario: La confirmation des droits est gardée avec la proposition, avec le compte du contributeur et la date
      Quand Alice propose le 2026-12-02 pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Alors la proposition de la photo « Bird vue de face » de la pose "Bird" garde la confirmation des droits donnée par Alice le 2026-12-02

  # Q257, Q258 appliquées dès la proposition : le validateur ne voit jamais la position GPS de la prise de vue.
  Règle: AcroFunJam retire les métadonnées d'une photo et la redresse dès qu'elle est proposée

    Contexte:
      Soit Alice est utilisateur
      Et Bruno est validateur

    @api
    Scénario: La photo en attente présentée au validateur ne contient plus la position GPS
      Soit Alice a proposé pour la pose "Reverse Bird" une photo JPEG de 3 Mo de 4000×3000 avec une position GPS et le modèle de l'appareil, avec le texte alternatif « Reverse Bird vu de profil »
      Quand Bruno ouvre l'adresse de la photo proposée « Reverse Bird vu de profil »
      Alors la photo présentée ne contient aucune métadonnée

    @api
    Scénario: Une photo proposée prise en portrait par un téléphone est présentée en portrait
      Soit Alice a proposé pour la pose "Reverse Bird" une photo JPEG de 3 Mo de 4000×3000 marquée « à pivoter de 90° », avec le texte alternatif « Reverse Bird vu de profil »
      Quand Bruno ouvre l'adresse de la photo proposée « Reverse Bird vu de profil »
      Alors la photo présentée est en portrait

  # ---------------------------------------------------------------------------------------------------
  # Limites
  # ---------------------------------------------------------------------------------------------------

  # Q316 : les propositions en attente ne comptent pas parmi les 5 (sinon, quelques propositions suffiraient à bloquer
  # une pose) ; le maximum est revérifié à l'acceptation (valider-une-photo-proposee.feature).
  Règle: On ne propose pas de photo pour une pose qui a déjà 5 photos ; les photos en attente ne comptent pas

    Contexte:
      Soit Alice est utilisateur
      Et Chloé est utilisateur

    @api
    Scénario: Une photo proposée pour une pose qui a déjà 5 photos est irrecevable
      Soit la pose "Bird" a déjà 5 photos
      Quand Alice propose pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car la pose a déjà 5 photos

    @api
    Scénario: Plusieurs photos peuvent être proposées pour la dernière place d'une pose
      Soit la pose "Bird" a déjà 4 photos
      Et Chloé a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de dessus »
      Quand Alice propose pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Alors la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice est en attente de validation

  # Q317 : borne le stockage des photos en attente et l'abus, sans gêner un contributeur sincère. Une décision ou un
  # retrait libère une place. UX-61 : le contributeur connaît le nombre de ses photos en attente avant de proposer,
  # pour que le site le prévienne avant la saisie plutôt qu'à l'envoi.
  Règle: Un contributeur a au plus 10 propositions de photo en attente, et le sait avant de proposer

    Contexte:
      Soit Alice est utilisateur
      Et Bruno est validateur

    @api
    Scénario: Une onzième photo en attente est irrecevable
      Soit Alice a 10 propositions de photo en attente de validation
      Quand Alice propose pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car Alice a déjà 10 photos en attente de validation

    @api
    Scénario: Une décision sur l'une de ses photos libère une place
      Soit Alice a 10 propositions de photo en attente de validation, dont « Bird vue de face » pour la pose "Bird"
      Et Bruno a refusé la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Cette photo montre High Bird, pas Bird. »
      Quand Alice propose pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Alors la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice est en attente de validation

    @api
    Plan du Scénario: Le contributeur connaît, avant de proposer, le nombre de ses photos en attente
      Soit Alice a <nombre> propositions de photo en attente de validation
      Quand Alice consulte le nombre de ses propositions de photo en attente de validation
      Alors Alice a <nombre> propositions de photo en attente de validation, sur 10 au plus

      Exemples:
        | nombre |
        | 3      |
        | 10     |

  # Q327 : le plafond d'envois borne l'abus que la limite de 10 ne couvre pas (proposer, retirer, proposer de nouveau).
  # Chaque envoi compte, même retiré ensuite.
  Règle: Un contributeur envoie au plus 20 photos par heure, même s'il les retire ensuite

    Contexte:
      Soit Alice est utilisateur
      Et Alice a proposé 20 photos le 2026-12-02 entre 14 h 00 et 14 h 30, puis en a retiré 12

    @api
    Scénario: Une vingt et unième photo dans l'heure est irrecevable
      Quand Alice propose le 2026-12-02 à 14 h 45 pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200
      Alors la proposition est irrecevable car Alice a envoyé trop de photos en peu de temps

    @api
    Scénario: Une heure plus tard, le contributeur propose de nouveau
      Quand Alice propose le 2026-12-02 à 15 h 31 pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Alors la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice est en attente de validation

  # ---------------------------------------------------------------------------------------------------
  # Qui voit une photo en attente
  # ---------------------------------------------------------------------------------------------------

  # Q318 : la photo n'est ni publiée ni validée ; elle peut montrer des personnes qui n'ont pas encore été vérifiées.
  Règle: La photo d'une proposition en attente n'est présentée qu'à son contributeur et aux validateurs et administrateurs

    Contexte:
      Soit Alice est utilisateur
      Et Chloé est utilisateur
      Et Bruno est validateur
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »

    @api
    Plan du Scénario: La photo en attente est présentée à <personne>
      Quand <personne> ouvre l'adresse de la photo proposée « Bird vue de face »
      Alors la photo proposée « Bird vue de face » est présentée

      Exemples:
        | personne |
        | Alice    |
        | Bruno    |

    @api
    Plan du Scénario: La photo en attente est introuvable pour <personne>, même par son adresse
      Quand <personne> ouvre l'adresse de la photo proposée « Bird vue de face »
      Alors la photo est introuvable

      Exemples:
        | personne      |
        | un visiteur   |
        | Chloé         |

  # ---------------------------------------------------------------------------------------------------
  # Retirer sa proposition
  # ---------------------------------------------------------------------------------------------------

  # Q321 : tant que rien n'est publié, le contributeur retire sa photo, par exemple quand une personne photographiée
  # change d'avis. La proposition est supprimée, son fichier aussi ; aucun statut « retirée ». Après une acceptation, le
  # retrait passe par l'adresse de contact (un validateur retire la photo, story 10).
  Règle: Le contributeur retire sa proposition de photo tant qu'elle est en attente

    Contexte:
      Soit Alice est utilisateur
      Et Bruno est validateur
      Et Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »

    @api
    Scénario: Une proposition retirée n'est plus dans la file de validation
      Soit Alice a retiré sa proposition de la photo « Bird vue de face » de la pose "Bird"
      Quand Bruno consulte la file de validation
      Alors la file de validation ne présente aucune proposition

    @api
    Scénario: Une proposition retirée n'est plus dans « Mes propositions »
      Soit Alice a retiré sa proposition de la photo « Bird vue de face » de la pose "Bird"
      Quand Alice consulte ses propositions
      Alors ses propositions ne présentent pas la photo « Bird vue de face »

    @api
    Scénario: La photo d'une proposition retirée n'est plus accessible, même par son adresse
      Soit Alice a retiré sa proposition de la photo « Bird vue de face » de la pose "Bird"
      Quand Bruno ouvre l'adresse de la photo proposée « Bird vue de face »
      Alors la photo est introuvable

    @api
    Scénario: Seul le contributeur retire sa proposition
      Soit Chloé est utilisateur
      Quand Chloé retire la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Alors le retrait est impossible car la proposition est introuvable

    @api
    Scénario: Une proposition déjà traitée ne peut plus être retirée
      Soit Bruno a accepté la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Quand Alice retire sa proposition de la photo « Bird vue de face » de la pose "Bird"
      Alors le retrait est impossible car la proposition a déjà été traitée

  # ---------------------------------------------------------------------------------------------------
  # Indépendance vis-à-vis de la pose (R15 de la story 10)
  # ---------------------------------------------------------------------------------------------------

  Règle: Proposer une photo ne change pas la pose, même quand une modification de la pose est en attente

    @api
    Scénario: Une photo se propose pour une pose dont une modification est en attente
      Soit Alice est utilisateur
      Et Chloé est utilisateur
      Et Chloé a proposé de modifier la pose "Reverse Bird" en changeant la difficulté flyer en "avancé"
      Quand Alice propose pour la pose "Reverse Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Reverse Bird vu de profil »
      Alors la proposition de la photo « Reverse Bird vu de profil » de la pose "Reverse Bird" par Alice est en attente de validation

  # ---------------------------------------------------------------------------------------------------
  # Mes propositions
  # ---------------------------------------------------------------------------------------------------

  # Liste unique avec les autres propositions (ADR 0027), mêmes statuts et même ordre (story 5). Une photo présente la
  # pose sous son nom actuel (comme une transition). Q325 : aperçu de sa photo tant qu'elle est en attente ou publiée ;
  # après un refus, le fichier est supprimé (Q319).
  Règle: Le contributeur suit ses photos proposées dans « Mes propositions »

    Contexte:
      Soit Alice est utilisateur
      Et Bruno est validateur

    @api
    Scénario: Une photo en attente est présentée avec sa pose, son texte alternatif, son crédit, sa date et son aperçu
      Soit Alice a proposé le 2026-12-02 pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face » et le crédit « Léa Martin »
      Quand Alice consulte ses propositions
      Alors ses propositions présentent exactement les photos suivantes :
        | pose | texte alternatif | crédit     | statut                   | soumise le | aperçu |
        | Bird | Bird vue de face | Léa Martin | en attente de validation | 2026-12-02 | oui    |

    @api
    Scénario: Une photo acceptée avec ajustements présente le détail des ajustements
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face » et le crédit « Lea Martin »
      Et Bruno a accepté la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice en corrigeant le crédit en « Léa Martin »
      Quand Alice consulte ses propositions
      Alors la photo « Bird vue de face » de la pose "Bird" présente l'ajustement du crédit « Lea Martin » → « Léa Martin »

    @api
    Scénario: Une photo refusée présente le motif de refus, sans aperçu
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Bruno a refusé la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice avec le motif « Cette photo montre High Bird, pas Bird. »
      Quand Alice consulte ses propositions
      Alors la photo « Bird vue de face » de la pose "Bird" est présentée comme refusée avec le motif « Cette photo montre High Bird, pas Bird. », sans aperçu

    @api
    Scénario: Une photo publiée directement figure parmi les propositions de son contributeur
      Soit Bruno a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Quand Bruno consulte ses propositions
      Alors la photo « Throne vu de profil » de la pose "Throne" est présentée comme publiée directement

    @api
    Scénario: Une photo acceptée puis retirée de la pose n'a plus d'aperçu
      Soit Alice a proposé pour la pose "Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Bird vue de face »
      Et Bruno a accepté la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice
      Et Bruno a retiré de la pose "Bird" la photo « Bird vue de face »
      Quand Alice consulte ses propositions
      Alors la photo « Bird vue de face » de la pose "Bird" est présentée comme acceptée puis retirée de la pose, sans aperçu

    @api
    Scénario: Une photo présente sa pose sous son nom actuel après un renommage
      Soit Alice a proposé pour la pose "Reverse Bird" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Reverse Bird vu de profil »
      Et Bruno a proposé de modifier la pose "Reverse Bird" en changeant le nom en "Reverse Bird (L-base)"
      Quand Alice consulte ses propositions
      Alors ses propositions présentent la photo « Reverse Bird vu de profil » de la pose "Reverse Bird (L-base)"

  # ---------------------------------------------------------------------------------------------------
  # Parcours sur le site (libellés relus par l'ux-expert, UX-60 à UX-71, validés le 2026-11-27)
  # Entrée : « Proposer une photo » (nom accessible « Proposer une photo de Throne »), dans le groupe d'actions
  # « Proposer… » de la page d'une pose, après « Proposer une transition depuis Throne » et « Proposer une
  # modification » (UX-60). Page dédiée « Proposer une photo de Throne » : mêmes champs, aides, contrôles dès le choix,
  # réduction avant l'envoi, progression et messages d'erreur que la page « Ajouter une photo » de la story 10 (non
  # répétés ici, sauf un exemple) ; bouton « Proposer la photo » (« Envoi de la photo… » pendant l'envoi) ; abandon
  # « Abandonner cette photo ? Ta saisie sera perdue. » / « Abandonner » / « Continuer la proposition ».
  # Un validateur ou un administrateur garde « Ajouter une photo » (story 10) et ne voit pas « Proposer une photo ».
  # Aucun rappel de ses photos en attente sur la page de la pose (UX-67). Taille des aperçus (UX-68) : ui-designer.
  # ---------------------------------------------------------------------------------------------------

  Règle: Sur le site, un utilisateur connecté est invité à proposer une photo d'une pose qui en a moins de 5

    @web
    Scénario: Un utilisateur connecté est invité à proposer une photo, avec les autres propositions de la pose
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Quand Alice consulte la pose "Throne" du catalogue
      Alors la page de la pose invite Alice à « Proposer une photo de Throne », à côté des invitations à proposer une transition et une modification

    @web
    Scénario: Un visiteur n'est pas invité à proposer une photo
      Quand un visiteur consulte la pose "Throne" du catalogue
      Alors la page de la pose n'invite pas à proposer une photo de Throne

    @web
    Scénario: Un utilisateur n'est pas invité à proposer une photo d'une pose qui en a déjà 5
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et la pose "Bird" a déjà 5 photos
      Quand Alice consulte la pose "Bird" du catalogue
      Alors la page de la pose n'invite pas à proposer une photo de Bird

    @web
    Scénario: Un validateur est invité à ajouter une photo, pas à la proposer
      Soit Bruno est validateur, connecté sur le site
      Quand Bruno consulte la pose "Throne" du catalogue
      Alors la page de la pose invite Bruno à « Ajouter une photo de Throne »
      Et la page de la pose n'invite pas à proposer une photo de Throne

  Règle: Sur le site, le contributeur propose une photo depuis une page dédiée et sait ce qu'elle devient

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: La page de proposition annonce qu'un validateur vérifiera la photo
      Quand Alice commence à proposer sur le site une photo de la pose "Throne"
      Alors le site indique « Un validateur vérifiera ta photo avant qu'elle soit présentée sur la page de Throne. »

    # UX-62 : sans ce résumé, le contributeur découvre la charte des photos par un refus, et sa photo est alors
    # supprimée. Résumé repliable ; texte à faire valider par l'acroyoga-expert (charte AY-8 à AY-15).
    @web
    Scénario: La page de proposition résume ce qu'un validateur vérifie
      Quand Alice commence à proposer sur le site une photo de la pose "Throne"
      Alors le site résume, sous « Ce qu'un validateur vérifie », la charte des photos :
        | point vérifié                                                                                                   |
        | La bonne pose, tenue : ni l'entrée ni la sortie. Une variante se propose sur la page de sa propre pose.         |
        | La base et le flyer en entier, avec les prises et le sol bien visibles, sur une photo nette (de profil si possible). |
        | Une base et un flyer. Un spotter peut être là s'il ne cache pas les prises.                                     |
        | Personne d'autre de reconnaissable, et aucune personne mineure reconnaissable. Recadre ta photo avant de l'envoyer. |
        | Une pratique sûre : un sol adapté, pas de mise en scène risquée, des vêtements qui ne découvrent rien, même tête en bas. |
        | Tout le monde est d'accord : la base, le flyer et l'auteur de la photo. Une photo de festival ou trouvée en ligne n'est pas libre pour autant. |

    # Q329 : texte à faire relire par une personne compétente en droit ; il complète la case des droits sans la
    # remplacer (décision 2 de la story 10) et se lit avant de la cocher.
    @web
    Scénario: La page de proposition dit comment AcroFunJam utilisera la photo, avant la case des droits
      Quand Alice commence à proposer sur le site une photo de la pose "Throne"
      Alors le site explique « Si elle est acceptée, AcroFunJam présente la photo sur la page de Throne, avec son crédit, jusqu'à ce qu'elle soit retirée. AcroFunJam la réduit et en retire les informations cachées du fichier (lieu de la prise de vue, appareil). Pour la faire retirer, écris à contact@acrofunjam.fr. »
      Et le site présente cette explication avant la case des droits

    @web
    Scénario: La case des droits de la page de proposition n'est jamais cochée d'avance
      Quand Alice commence à proposer sur le site une photo de la pose "Throne"
      Alors la case « Je confirme que l'auteur de la photo a autorisé sa publication sur AcroFunJam, que chaque personne photographiée l'a acceptée, et qu'aucune personne mineure n'y est reconnaissable. » n'est pas cochée

    # UX-63 : une proposition ne porte qu'une photo (Q314) ; qui en a plusieurs enchaîne sans repasser par la pose.
    @web
    Scénario: Après l'envoi, le site remercie le contributeur et annonce que la photo attend une validation
      Quand Alice propose sur le site, depuis la pose "Throne", une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Alors le site confirme à Alice « Merci, ta photo de Throne est envoyée. » et précise « Elle sera présentée sur la page de Throne une fois acceptée par un validateur. »
      Et le site propose à Alice de voir ses propositions, de proposer une autre photo de Throne ou de revenir à Throne

    @web
    Scénario: Le site signale dès le choix une photo trop petite, et garde la saisie
      Quand Alice choisit sur le site, pour la proposition d'une photo de la pose "Throne", une photo JPEG de 1 Mo de 1200×799, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Alors le site signale, sous le champ de la photo, « Cette photo mesure 1200 × 799 pixels : il faut au moins 800 pixels sur le plus petit côté. Choisis une photo plus grande. »
      Et le texte alternatif « Throne vu de profil », le crédit « Léa Martin » et la case des droits sont conservés

    # Q316 : la pose a atteint 5 photos (ajout direct ou acceptation) pendant la saisie. Pas de « Retire une photo » :
    # c'est le message du validateur.
    @web
    Scénario: Le site signale que la pose a atteint 5 photos pendant la saisie
      Soit Alice a commencé à proposer sur le site une photo de la pose "Throne", qui avait alors 4 photos
      Et la pose "Throne" a atteint 5 photos depuis
      Quand Alice termine de proposer sur le site une photo JPEG de 2 Mo de 1600×1200 pour la pose "Throne"
      Alors le site signale, à la place du formulaire, « Throne a atteint 5 photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée. »
      Et le site propose à Alice de revenir à Throne

    # Q327 : plafond d'envois ; la saisie est gardée pour réessayer plus tard.
    @web
    Scénario: Le site signale le plafond d'envois et garde la saisie
      Soit Alice a proposé 20 photos au cours de la dernière heure, puis en a retiré 12
      Quand Alice propose sur le site, depuis la pose "Throne", une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Alors le site signale « Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure. »
      Et le texte alternatif « Throne vu de profil », le crédit « Léa Martin » et la case des droits sont conservés

    # UX-70 : la confirmation des droits porte sur un fichier ; la photo est perdue, la case est donc décochée (dans ce
    # cas seulement, pas à chaque changement de photo).
    @web
    Scénario: Session expirée pendant l'envoi : le site demande de se reconnecter, garde les textes et décoche la case des droits
      Soit la session d'Alice a expiré
      Quand Alice propose sur le site, depuis la pose "Throne", une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil » et le crédit « Léa Martin »
      Alors le site signale « Ta session a expiré. Connecte-toi de nouveau, puis choisis de nouveau la photo. »
      Et le texte alternatif « Throne vu de profil » et le crédit « Léa Martin » sont conservés
      Et la case des droits n'est pas cochée

  # UX-61 : découvrir une limite après avoir choisi la photo et rédigé le texte alternatif est la pire friction du
  # parcours ; le site vérifie donc, dès l'arrivée sur la page de proposition, si la proposition est possible, et
  # présente un message à la place des champs.
  Règle: Sur le site, le contributeur sait dès l'arrivée sur la page de proposition s'il peut proposer une photo

    @web
    Scénario: Le site prévient dès l'arrivée qu'Alice a déjà 10 photos en attente
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice a 10 propositions de photo en attente de validation
      Quand Alice commence à proposer sur le site une photo de la pose "Throne"
      Alors le site indique, sans proposer de choisir une photo, « Tu as déjà 10 photos en attente de validation, le maximum. Attends qu'un validateur en traite une, ou retire l'une d'elles depuis tes propositions. »
      Et le site propose à Alice de voir ses propositions

    # La page de la pose n'invite pas à proposer pour une pose à 5 photos ; ce cas est celui d'une adresse ouverte
    # directement (favori, lien partagé).
    @web
    Scénario: Le site prévient dès l'arrivée qu'une pose a déjà 5 photos
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et la pose "Bird" a déjà 5 photos
      Quand Alice ouvre directement la page de proposition d'une photo de la pose "Bird"
      Alors le site indique, sans proposer de choisir une photo, « Bird a déjà 5 photos, le maximum : il n'est plus possible d'en proposer. »
      Et le site propose à Alice de revenir à Bird

    @web
    Scénario: Un validateur qui ouvre la page de proposition est conduit à l'ajout d'une photo
      Soit Bruno est validateur, connecté sur le site
      Quand Bruno ouvre directement la page de proposition d'une photo de la pose "Throne"
      Alors le site présente à Bruno la page « Ajouter une photo de Throne »

    @web
    Scénario: Un visiteur qui ouvre la page de proposition est invité à se connecter, puis y revient
      Quand un visiteur ouvre directement la page de proposition d'une photo de la pose "Throne"
      Alors le site invite le visiteur à se connecter, puis le ramène à la proposition d'une photo de Throne

  # Q325 : l'aperçu n'est présenté qu'au contributeur (et aux validateurs, dans la file).
  Règle: Sur le site, le contributeur suit ses photos proposées dans « Mes propositions »

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Bruno est validateur

    @web
    Scénario: « Mes propositions » présente une photo en attente avec son aperçu
      Soit Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Quand Alice consulte ses propositions sur le site
      Alors le site présente la proposition « Photo de Throne », en attente de validation, avec l'aperçu de la photo « Throne vu de profil »

    # Une photo acceptée puis retirée de la pose a besoin d'un libellé à part : « Elle est présentée » serait faux.
    @web
    Plan du Scénario: Une photo <statut> dit ce qu'elle devient sur la page de la pose
      Soit Alice a une proposition de photo de la pose "Throne" <statut>
      Quand Alice consulte ses propositions sur le site
      Alors le site indique pour la proposition « Photo de Throne » « <conséquence> »

      Exemples:
        | statut                            | conséquence                                                  |
        | en attente de validation          | Elle sera présentée sur la page de Throne une fois acceptée. |
        | acceptée                          | Elle est présentée sur la page de Throne.                    |
        | acceptée, puis retirée de la pose | Elle a été retirée de la page de Throne depuis.              |
        | refusée                           | Elle n'est pas présentée sur la page de Throne.              |

    @web
    Scénario: Une photo refusée est présentée sans aperçu, avec la raison
      Soit Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Et Bruno a refusé la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice avec le motif « Une seule personne est visible. »
      Quand Alice consulte ses propositions sur le site
      Alors le site présente la proposition « Photo de Throne », refusée avec le motif « Une seule personne est visible. »
      Et le site indique « La photo a été supprimée après le refus. »

    # UX-64 : quand le retrait n'est plus possible, le contributeur sait à qui écrire (Q321).
    @web
    Scénario: Une photo acceptée ne se retire plus et le site dit comment la faire retirer de la pose
      Soit Alice a une proposition de photo de la pose "Throne" acceptée
      Quand Alice consulte ses propositions sur le site
      Alors le site ne propose pas à Alice de retirer sa proposition « Photo de Throne »
      Et le site indique « Pour la faire retirer de la page de Throne, écris à contact@acrofunjam.fr. »

    @web
    Scénario: Une photo acceptée et publiée mène à la page de sa pose
      Soit Alice a une proposition de photo de la pose "Throne" acceptée
      Quand Alice consulte ses propositions sur le site
      Alors le site propose à Alice de voir la page de Throne depuis la proposition « Photo de Throne »

    # Révise l'introduction de « Mes propositions » (contribution/proposer-une-transition.feature, story 7).
    @web
    Scénario: « Mes propositions » annonce aussi les photos
      Soit Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »
      Quand Alice consulte ses propositions sur le site
      Alors le site indique « Les poses, les modifications, les transitions et les photos que tu proposes apparaissent ici, avec ce qu'elles deviennent. »

    @web
    Scénario: « Mes propositions » sans proposition annonce aussi les photos
      Quand Alice consulte ses propositions sur le site
      Alors le site indique « Tu n'as encore rien proposé. » et « Les poses, les modifications, les transitions et les photos que tu proposes apparaissent ici, avec ce qu'elles deviennent. »

  # Q321 : retrait dans la carte de la proposition, en attente seulement. UX-69 : un compte rendu remplace la carte
  # retirée jusqu'au rechargement, pour garder le contexte. Pas de bouton « Annuler », qu'on lirait « annuler ma
  # proposition ».
  Règle: Sur le site, le contributeur retire sa photo en attente depuis « Mes propositions »

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Bruno est validateur
      Et Alice a proposé pour la pose "Throne" une photo JPEG de 2 Mo de 1600×1200, avec le texte alternatif « Throne vu de profil »

    @web
    Scénario: Retirer sa photo demande confirmation et en dit la conséquence
      Quand Alice commence à retirer sur le site sa proposition « Photo de Throne »
      Alors le site demande « Retirer ta proposition de photo de Throne ? » et précise « La photo sera supprimée et ne sera plus proposée aux validateurs. »
      Et le site propose « Retirer ma proposition » ou « Garder ma proposition »

    @web
    Scénario: Après le retrait, un compte rendu remplace la proposition retirée
      Quand Alice retire sur le site sa proposition « Photo de Throne », après confirmation
      Alors le site présente, à la place de la proposition « Photo de Throne », « Ta proposition de photo de Throne est retirée. »

    @web
    Scénario: Le site signale qu'une proposition traitée entre-temps ne peut plus être retirée
      Soit Alice a commencé à retirer sur le site sa proposition « Photo de Throne »
      Et Bruno a accepté depuis la proposition de la photo « Throne vu de profil » de la pose "Throne" par Alice
      Quand Alice confirme le retrait de sa proposition « Photo de Throne »
      Alors le site signale « Cette proposition a déjà été traitée : elle ne peut plus être retirée. »
      Et le site présente la proposition « Photo de Throne » comme acceptée

    @web
    Scénario: AcroFunJam injoignable pendant le retrait : le site le signale
      Soit AcroFunJam est injoignable
      Quand Alice retire sur le site sa proposition « Photo de Throne », après confirmation
      Alors le site signale « Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie. »
