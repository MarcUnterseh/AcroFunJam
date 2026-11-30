# language: fr
@Integration
Fonctionnalité: Remplir mon répertoire depuis la page « Ce que je sais faire »
  Afin de noter vite tout ce que je sais faire, sans ouvrir la page de chaque pose
  En tant qu'utilisateur connecté
  Je veux une page qui présente tout le catalogue publié avec ses cases « Je sais faire », que je peux restreindre
  à ce que je sais faire ou à un nom

  # Story 15b « Mon répertoire » (découpage Q352 de la story 15), contexte Répertoire, cible @web (pas de mobile, Q347).
  # Carte d'example mapping VALIDÉE le 2026-11-30 : decouverte.md, « Story 15b » (règles R1 à R13, décisions Q354 à
  # Q372, UX-86 à UX-112, D1 à D8 et décisions 1 à 6 du porteur du produit). Implémentée le 2026-11-30.
  # La liste des transitions publiées, nouvelle lecture du Catalogue dont la page a besoin (Q366), est spécifiée dans
  # catalogue/lister-les-transitions-du-catalogue.feature (@api). La vignette des poses vient de la liste des poses du
  # catalogue, qui la fournit déjà (catalogue/consulter-les-photos-des-poses.feature) : aucune donnée nouvelle.
  #
  # Décisions reprises de la story 15 : le domaine ne change pas (déclarer, retirer, M1 à M8) ; à l'écran on dit
  # « Je sais faire », jamais « maîtriser » ni « valider » (décision 1) ; aucune définition de « je sais faire »
  # (décision 2, maintenue) ; enregistré dès qu'on coche, sans bouton ni annonce de succès (Q351, UX-76, UX-77) ; mêmes
  # noms accessibles et mêmes messages d'échec que sur la page d'une pose (UX-75, M11, décisions A et D) ; le répertoire
  # reste privé (M13).
  #
  # Conventions de lecture : celles de declarer-ce-que-je-maitrise.feature. Les poses sont dans l'ordre du catalogue
  # (alphabétique). « Tout le catalogue » est la vue présentée à l'arrivée (Q356) ; l'autre vue se nomme « Seulement ce
  # que je sais faire » (D2). Sous « Depuis Bird », une transition sans nom se lit « Vers Throne », une transition nommée
  # « Ninja Star, vers Star » (UX-94) ; le nom accessible de ses cases reste complet.
  #
  # Règles d'interface sans scénario (tests unitaires, revue des captures en 320 px et 1280 px) : ordre de la page, aide,
  # lien d'évitement « Aller aux transitions » et « Revenir à la recherche » (UX-89, UX-95) ; rangées compactes, sans
  # carte (UX-93) ; vignette décorative pour les lecteurs d'écran ; annonces de la recherche et du changement de vue
  # (UX-101, UX-102) ; compteur jamais annoncé ; focus après « Voir tout le catalogue », « Réessayer » et la suggestion
  # (UX-100, UX-105, UX-109) ; état de chargement (UX-108) ; adresse mise à jour par replaceState, jamais un historique
  # par frappe (UX-92) ; compteur masqué quand la vue restreinte est vide (UX-105) ; accessibilité et 320 px (UX-111,
  # UX-112).
  # Hors périmètre : filtre par difficulté ou par étiquette (15c), cocher en masse, partage avec ses contacts, application
  # mobile, autres noms des poses (dette connue, cette page en est le premier usage), état « j'apprends », date d'une
  # case, générer un flow dans son répertoire (15d) ou pour un duo (15e).

  Contexte:
    Soit les poses publiées "Throne", "Bird" et "Star" dans le catalogue
    Et la transition publiée sans nom de "Throne" vers "Bird" de difficulté base "débutant" et de difficulté flyer "débutant"
    Et la transition publiée sans nom de "Bird" vers "Throne" de difficulté base "débutant" et de difficulté flyer "découverte"
    Et la transition publiée "Ninja Star" de "Star" vers "Star" de difficulté base "avancé" et de difficulté flyer "avancé"

  # ---------------------------------------------------------------------------------------------------
  # Accès
  # ---------------------------------------------------------------------------------------------------

  # Q354, décision 1 (D1, option a) : un lien direct dans la zone Compte de l'en-tête, pour toute personne connectée
  # (Q338), absent pour un visiteur et tant que la session est en attente. Libellé « Ce que je sais faire » à partir de
  # 64em ; en dessous, « Je sais faire » visible, nom accessible complet « Ce que je sais faire » (UX-87) ; avatar masqué
  # sous 40em (UX-86) ; page courante marquée (UX-88). La refonte de l'en-tête (Q23) reste due avant la PROCHAINE entrée
  # de navigation. Adresse /je-sais-faire (Q372) ; titre du document « Ce que je sais faire – AcroFunJam ».
  # D8 : un lien discret « Tout ce que je sais faire » dans l'aide du bloc « Je sais faire » de la page d'une pose.
  Règle: R1. Toute personne connectée trouve la page « Ce que je sais faire » depuis l'en-tête et depuis la page d'une pose ; un visiteur doit se connecter

    @web
    Plan du Scénario: Un <rôle> connecté trouve le lien « Ce que je sais faire » dans l'en-tête
      Soit Bruno est <rôle>, connecté sur le site avec l'adresse "bruno@example.org"
      Quand Bruno consulte les poses du catalogue
      Alors l'en-tête propose à Bruno le lien « Ce que je sais faire »

      Exemples:
        | rôle           |
        | utilisateur    |
        | validateur     |
        | administrateur |

    @web
    Scénario: Le lien de l'en-tête ouvre la page « Ce que je sais faire »
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Quand Alice ouvre depuis l'en-tête le lien « Ce que je sais faire »
      Alors la page « Ce que je sais faire » d'Alice est présentée

    @web
    Scénario: Sur un écran étroit, le lien de l'en-tête se lit « Je sais faire » et garde son nom complet
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Quand Alice consulte les poses du catalogue sur un écran étroit
      Alors l'en-tête présente à Alice le lien « Je sais faire », nommé « Ce que je sais faire » pour les lecteurs d'écran

    @web
    Scénario: Un visiteur ne voit pas le lien « Ce que je sais faire »
      Quand un visiteur consulte les poses du catalogue
      Alors l'en-tête ne propose pas le lien « Ce que je sais faire »

    # Q369 : comme « Mes propositions », la page envoie un visiteur vers la connexion, avec une ligne de contexte,
    # puis le ramène sur la page.
    @web
    Scénario: Un visiteur qui ouvre la page est invité à se connecter, puis y revient
      Soit Alice est utilisateur, avec l'adresse "alice@example.org"
      Quand un visiteur ouvre la page « Ce que je sais faire »
      Et il se connecte avec l'adresse "alice@example.org", invité par « Connecte-toi pour noter les poses et les transitions que tu sais faire. »
      Alors la page « Ce que je sais faire » d'Alice est présentée

    @web
    Scénario: Le bloc « Je sais faire » de la page d'une pose mène à tout ce que je sais faire
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice consulte la pose "Bird" du catalogue
      Quand Alice ouvre, depuis le bloc « Je sais faire » de la pose, le lien « Tout ce que je sais faire »
      Alors la page « Ce que je sais faire » d'Alice est présentée

  # ---------------------------------------------------------------------------------------------------
  # Ce que la page présente
  # ---------------------------------------------------------------------------------------------------

  # Q355, Q357 : tout le catalogue publié, les poses puis les transitions ; les transitions sont groupées par pose de
  # départ (« Depuis Bird »), dans l'ordre du catalogue sur la pose de départ, puis sur la pose d'arrivée, puis sur le
  # nom, sans nom en premier (ordre de M12). Une transition d'une pose vers elle-même n'est présentée qu'une fois, sous
  # sa pose de départ.
  # Q358 (changée par la décision 2 du porteur du produit) : chaque pose présente la vignette de sa photo principale,
  # décorative, comme sur la carte du catalogue ; sans photo, ni vignette ni espace réservé. Une transition n'a pas de
  # vignette. Difficultés base et flyer compactes, rôle toujours écrit (UX-93) ; ni étiquette ni description.
  Règle: R2. La page présente toutes les poses, puis toutes les transitions publiées, chacune avec ses cases « Je sais faire » cochées selon le répertoire

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Les poses publiées sont présentées dans l'ordre du catalogue, cochées selon ce que la personne sait faire
      Soit Alice maîtrise la pose "Throne" en base et en flyer
      Et Alice maîtrise la pose "Bird" en flyer
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » présente les poses, dans cet ordre :
        | pose   | en base | en flyer |
        | Bird   | non     | oui      |
        | Star   | non     | non      |
        | Throne | oui     | oui      |

    @web
    Scénario: Les transitions publiées sont groupées par pose de départ, une transition d'une pose vers elle-même une seule fois
      Soit Alice maîtrise la transition "Ninja Star" de "Star" vers "Star" en base
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » présente les transitions, dans cet ordre :
        | depuis | transition            | en base | en flyer |
        | Bird   | Vers Throne           | non     | non      |
        | Star   | Ninja Star, vers Star | oui     | non      |
        | Throne | Vers Bird             | non     | non      |

    @web
    Scénario: Une pose en attente de validation n'est pas présentée
      Soit Chloé a proposé la pose "High Bird", en attente de validation
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » ne présente pas la pose "High Bird"

    @web
    Scénario: Chaque élément présente ses difficultés base et flyer
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » présente la transition "Ninja Star" de difficulté base "avancé" et de difficulté flyer "avancé"

    @web
    Scénario: Une pose présente la vignette de sa photo principale ; sans photo, aucune vignette
      Soit la pose "Bird" a pour photos, dans cet ordre :
        | fichier                             | texte alternatif   | crédit     |
        | une photo JPEG de 2 Mo de 1600×1200 | Bird vue de profil | Léa Martin |
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » présente la pose "Bird" avec la vignette de sa photo « Bird vue de profil »
      Et la page « Ce que je sais faire » présente la pose "Star" sans vignette ni espace réservé

    @web
    Scénario: Une transition ne présente pas de vignette
      Soit la pose "Bird" a pour photos, dans cet ordre :
        | fichier                             | texte alternatif   | crédit     |
        | une photo JPEG de 2 Mo de 1600×1200 | Bird vue de profil | Léa Martin |
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » présente la transition de "Bird" vers "Throne" sans vignette

  # Q359 : il n'y a pas de page propre à une transition ; son lien mène à la page de sa pose de départ, sur la transition
  # dans « Transitions depuis » (D5, UX-97 : adresse ancrée #transition-<id>, focus sur la transition).
  Règle: R3. Chaque élément mène à sa page : une pose à la sienne, une transition à sa place dans la page de sa pose de départ

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Le nom d'une pose mène à sa page
      Quand Alice ouvre, depuis ce qu'elle sait faire, la pose "Bird"
      Alors la page de la pose "Bird" est présentée

    @web
    Scénario: Une transition mène à elle-même dans la page de sa pose de départ
      Quand Alice ouvre, depuis ce qu'elle sait faire, la transition de "Throne" vers "Bird"
      Alors la page de la pose "Throne" est présentée sur la transition de "Throne" vers "Bird", dans « Transitions depuis Throne »

  # Décision 4 du porteur du produit (raccourci demandé par l'acroyoga-expert) : sur chaque pose dont le groupe
  # « Depuis … » est présenté (selon la vue et la recherche), un lien « Ses transitions », nom accessible « Ses
  # transitions depuis Bird », mène au groupe dans la même page, focus sur son titre.
  Règle: R12. Chaque pose dont des transitions au départ sont présentées mène à son groupe « Depuis » dans la page

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: « Ses transitions » mène au groupe « Depuis Bird »
      Quand Alice ouvre, depuis ce qu'elle sait faire, les transitions de la pose "Bird"
      Alors la page « Ce que je sais faire » amène Alice au groupe « Depuis Bird »

    @web
    Scénario: Une pose sans transition au départ n'a pas de lien « Ses transitions »
      Soit la pose publiée "Folded Leaf" dans le catalogue
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » ne propose pas les transitions de la pose "Folded Leaf"

    @web
    Scénario: Dans la vue restreinte, une pose dont aucune transition au départ n'est cochée n'a pas de lien « Ses transitions »
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Alors la page « Ce que je sais faire » ne propose pas les transitions de la pose "Bird"

  # ---------------------------------------------------------------------------------------------------
  # Cocher et décocher
  # ---------------------------------------------------------------------------------------------------

  # Les règles du domaine sont celles de la story 15 (M1 à M8) : la page n'en ajoute aucune. Mêmes cases, mêmes noms
  # accessibles, même enregistrement dès qu'on coche, mêmes messages d'échec que sur la page d'une pose (UX-98 : alerte
  # sous la rangée, focus gardé sur la case). UX-99 : l'échec d'un enregistrement en cours quand on quitte la page n'est
  # pas perdu en silence (à vérifier à l'implémentation).
  # Session expirée (D7, UX-110) : bandeau habituel qui dit ce qui n'a pas été enregistré, en-tête en mode visiteur, et
  # le corps de la page remplacé par l'invitation à se connecter, qui ramène sur la même vue et la même recherche. Jamais
  # une liste sans cases, qui laisserait croire que tout est décoché.
  Règle: R4. Cocher ou décocher sur la page déclare ou retire la maîtrise, comme sur la page d'une pose

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Une pose cochée sur la page « Ce que je sais faire » est cochée sur la page de la pose
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la pose "Bird" en base
      Et Alice consulte la pose "Bird" du catalogue
      Alors la page de la pose indique qu'Alice maîtrise "Bird" en base, mais pas en flyer

    @web
    Scénario: Une transition décochée sur la page « Ce que je sais faire » n'est plus présentée comme maîtrisée
      Soit Alice maîtrise la transition sans nom de "Throne" vers "Bird" en flyer
      Quand Alice retire sur la page « Ce que je sais faire » sa maîtrise de la transition de "Throne" vers "Bird" en flyer
      Et Alice consulte la pose "Throne" du catalogue
      Alors la section « Transitions depuis Throne » indique qu'Alice ne maîtrise la transition de "Throne" vers "Bird" ni en base ni en flyer

    @web
    Scénario: AcroFunJam injoignable en cochant : la case revient à son état et la page le signale
      Soit AcroFunJam est momentanément injoignable
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la pose "Bird" en base
      Alors la page « Ce que je sais faire » indique qu'Alice ne maîtrise "Bird" ni en base ni en flyer
      Et le site signale « Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. »

    @web
    Scénario: Session expirée en cochant : le bandeau dit ce qui n'a pas été enregistré
      Soit la session d'Alice a expiré
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la pose "Bird" en base
      Alors le site invite Alice à se reconnecter avec « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. »

    @web
    Scénario: Session expirée en cochant : la page laisse place à l'invitation à se connecter
      Soit la session d'Alice a expiré
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la pose "Bird" en base
      Alors la page « Ce que je sais faire » présente seulement « Connecte-toi pour noter les poses et les transitions que tu sais faire. » avec le lien « Se connecter »

  # Q365 : la suggestion de la story 15 (M15) est reprise telle quelle, sous la transition cochée ; aucune suggestion si
  # les poses sont déjà cochées dans ce rôle. Accepter coche les cases des poses dans la section des poses ; rien ne
  # défile, le focus revient sur la case de la transition, l'annonce existante suffit (UX-100). D3 : dans la vue
  # « Seulement ce que je sais faire », accepter n'insère aucune pose dans la liste avant un changement de vue ou une
  # recherche.
  Règle: R5. Cocher une transition suggère de cocher aussi ses poses, sans les cocher à sa place

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Cocher une transition sur la page « Ce que je sais faire » suggère de cocher aussi ses poses
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la transition de "Throne" vers "Bird" en base
      Alors le site suggère à Alice « Et ses poses, tu sais les faire en base ? » avec le bouton « Cocher aussi Throne et Bird en base »

    @web
    Scénario: Accepter la suggestion coche les poses dans la section des poses
      Soit Alice a coché sur la page « Ce que je sais faire » la transition de "Throne" vers "Bird" en base
      Quand Alice accepte la suggestion « Cocher aussi Throne et Bird en base »
      Alors la page « Ce que je sais faire » présente les poses, dans cet ordre :
        | pose   | en base | en flyer |
        | Bird   | oui     | non      |
        | Star   | non     | non      |
        | Throne | oui     | non      |

    @web
    Scénario: Dans la vue restreinte, accepter la suggestion n'insère pas les poses dans la liste
      Soit Alice maîtrise la transition sans nom de "Throne" vers "Bird" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Et Alice a coché sur la page « Ce que je sais faire » la transition de "Throne" vers "Bird" en flyer
      Quand Alice accepte la suggestion « Cocher aussi Throne et Bird en flyer »
      Alors la page « Ce que je sais faire » présente exactement :
        | élément                  | en base | en flyer |
        | transition Throne → Bird | oui     | oui      |

  # ---------------------------------------------------------------------------------------------------
  # Restreindre ce qui est présenté
  # ---------------------------------------------------------------------------------------------------

  # Q355, Q356, Q368, D2 : deux vues, choisies par des boutons radio de légende « Afficher » (UX-90) : « Tout le
  # catalogue » (à l'arrivée) et « Seulement ce que je sais faire ». Dans cette seconde vue, un élément décoché reste
  # présenté, décoché, sans rendu propre (UX-103), jusqu'au changement de vue, à une nouvelle recherche (D3) ou au
  # rechargement : la liste ne bouge pas sous le pointeur et l'on peut recocher une erreur.
  # Vue vide (UX-105) : « Voir tout le catalogue » bascule la vue ; le compteur est alors masqué.
  Règle: R6. La vue « Seulement ce que je sais faire » ne présente que les éléments cochés dans au moins un rôle

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: La vue « Seulement ce que je sais faire » ne présente que les éléments cochés
      Soit Alice maîtrise la pose "Bird" en flyer
      Et Alice maîtrise la transition "Ninja Star" de "Star" vers "Star" en base
      Quand Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Alors la page « Ce que je sais faire » présente exactement :
        | élément                             | en base | en flyer |
        | pose Bird                           | non     | oui      |
        | transition Ninja Star (Star → Star) | oui     | non      |

    @web
    Scénario: Un élément décoché dans la vue « Seulement ce que je sais faire » y reste jusqu'au changement de vue
      Soit Alice maîtrise la pose "Bird" en flyer
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Quand Alice retire sur la page « Ce que je sais faire » sa maîtrise de la pose "Bird" en flyer
      Alors la page « Ce que je sais faire » présente exactement :
        | élément   | en base | en flyer |
        | pose Bird | non     | non      |

    @web
    Scénario: La vue « Seulement ce que je sais faire » d'un répertoire vide invite à parcourir tout le catalogue
      Quand Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Alors la page « Ce que je sais faire » indique « Tu n'as encore coché aucune pose ni aucune transition. » avec le bouton « Voir tout le catalogue »

    @web
    Scénario: « Voir tout le catalogue » présente la vue « Tout le catalogue »
      Soit Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Quand Alice choisit « Voir tout le catalogue »
      Alors la page « Ce que je sais faire » présente la vue « Tout le catalogue »

  # Q360 : un seul champ « Rechercher une pose ou une transition », qui restreint les deux sections pendant la frappe
  # (UX-91). Une pose correspond par son nom, une transition par son nom ou par le nom de l'une de ses poses. Sans tenir
  # compte de la casse, des accents ni des traits d'union. La recherche s'applique à la vue choisie et recalcule la vue
  # restreinte (D3). Messages : les deux sections vides (R7), une seule section vide (UX-107), vue restreinte sans
  # résultat avec « Chercher dans tout le catalogue » (D4, UX-106).
  # Autres noms des poses (« Chair », « l'oiseau ») : non pris en charge (dette connue, décision 6).
  Règle: R7. La recherche par nom restreint les poses et les transitions présentées

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Plan du Scénario: Rechercher « <recherche> » présente les éléments dont le nom ou une pose correspond
      Quand Alice recherche « <recherche> » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » présente les poses <poses>
      Et la page « Ce que je sais faire » présente les transitions <transitions>

      Exemples:
        | recherche | poses  | transitions                      |
        | bird      | "Bird" | "Bird → Throne", "Throne → Bird" |
        | NINJA     | aucune | "Ninja Star"                     |
        | star      | "Star" | "Ninja Star"                     |

    @web
    Scénario: Une recherche sans résultat le dit
      Quand Alice recherche « Hand to Hand » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » indique « Aucune pose ni aucune transition ne correspond à « Hand to Hand ». »

    @web
    Scénario: Une section sans résultat le dit, l'autre présente ses éléments
      Quand Alice recherche « NINJA » dans ce qu'elle sait faire
      Alors la section « Poses » indique « Aucune pose ne correspond à « NINJA ». »

    @web
    Scénario: La recherche s'applique à la vue « Seulement ce que je sais faire »
      Soit Alice maîtrise la pose "Bird" en base
      Et Alice maîtrise la pose "Star" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Quand Alice recherche « bird » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » présente exactement :
        | élément   | en base | en flyer |
        | pose Bird | oui     | non      |

    @web
    Scénario: Une recherche recalcule la vue restreinte : un élément décoché n'y est plus
      Soit Alice maîtrise les poses "Bird" et "Star" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Et Alice a retiré sur la page « Ce que je sais faire » sa maîtrise de la pose "Bird" en base
      Quand Alice recherche « r » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » présente exactement :
        | élément   | en base | en flyer |
        | pose Star | oui     | non      |

    @web
    Scénario: Dans la vue restreinte, une recherche sans résultat propose de chercher dans tout le catalogue
      Soit Alice maîtrise la pose "Star" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Quand Alice recherche « bird » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » indique « Aucune pose ni aucune transition que tu sais faire ne correspond à « bird ». » avec le bouton « Chercher dans tout le catalogue »

    @web
    Scénario: « Chercher dans tout le catalogue » garde la recherche dans la vue « Tout le catalogue »
      Soit Alice maîtrise la pose "Star" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Et Alice a recherché « bird » dans ce qu'elle sait faire
      Quand Alice choisit « Chercher dans tout le catalogue »
      Alors la page « Ce que je sais faire » présente les poses "Bird"

  # Q371, UX-92 : la vue et la recherche sont dans l'adresse (replaceState, jamais un historique par frappe) ; au retour
  # depuis la page d'une pose, la vue, la recherche et la position dans la liste sont retrouvées.
  Règle: R13. La vue et la recherche sont retrouvées au retour depuis la page d'une pose

    @web
    Scénario: Revenir depuis la page d'une pose retrouve la vue et la recherche
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"
      Et Alice maîtrise la pose "Bird" en base
      Et Alice consulte ce qu'elle sait faire sur le site, dans la vue « Seulement ce que je sais faire »
      Et Alice a recherché « bird » dans ce qu'elle sait faire
      Quand Alice ouvre, depuis ce qu'elle sait faire, la pose "Bird"
      Et Alice revient à la page précédente
      Alors la page « Ce que je sais faire » présente la vue « Seulement ce que je sais faire » et la recherche « bird »

  # ---------------------------------------------------------------------------------------------------
  # Compteur et états
  # ---------------------------------------------------------------------------------------------------

  # Q363, décision 3 du porteur du produit : un compteur par rôle de pratique (l'acroyoga-expert : « 12 poses » flatte
  # un profil très déséquilibré). Une phrase par rôle, toujours les deux, base puis flyer ; un rôle sans rien dit « rien
  # de coché » ; un élément coché dans les deux rôles compte dans les deux. Pas de « sur N » (ce n'est pas un score). Le
  # compteur porte sur tout le répertoire, quelles que soient la vue et la recherche, et suit les cases sans annonce
  # (UX-77) ; masqué quand la vue restreinte est vide (UX-105).
  Règle: R8. La page dit, pour chaque rôle de pratique, combien de poses et de transitions la personne sait faire

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Plan du Scénario: Le compteur résume le répertoire par rôle : <compteur>
      Soit le répertoire d'Alice contient <contenu>
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » indique « <compteur> »

      Exemples:
        | contenu                                                                              | compteur                                              |
        | rien                                                                                 | Tu n'as encore rien coché.                            |
        | la pose "Bird" en base                                                               | En base : 1 pose. En flyer : rien de coché.           |
        | la transition "Ninja Star" en flyer                                                  | En base : rien de coché. En flyer : 1 transition.     |
        | la pose "Bird" en base et en flyer                                                   | En base : 1 pose. En flyer : 1 pose.                  |
        | les poses "Bird" et "Star" en flyer, et "Ninja Star" en base                         | En base : 1 transition. En flyer : 2 poses.           |
        | les poses "Bird" et "Star" et la transition "Ninja Star" en base, et "Bird" en flyer | En base : 2 poses et 1 transition. En flyer : 1 pose. |

    @web
    Scénario: Le compteur suit les cases cochées sur la page
      Soit Alice maîtrise la pose "Bird" en base
      Quand Alice déclare sur la page « Ce que je sais faire » maîtriser la pose "Star" en flyer
      Alors la page « Ce que je sais faire » indique « En base : 1 pose. En flyer : 1 pose. »

    @web
    Scénario: Le compteur compte tout le répertoire, même pendant une recherche
      Soit Alice maîtrise les poses "Bird" et "Star" en base
      Quand Alice recherche « bird » dans ce qu'elle sait faire
      Alors la page « Ce que je sais faire » indique « En base : 2 poses. En flyer : rien de coché. »

  # Comme M16 : aucune case tant que le catalogue et le répertoire ne sont pas connus (une case vide serait fausse) ;
  # chargement : titre, silhouette inerte, puis tout d'un bloc (UX-108). Si une lecture échoue, un seul message propre à
  # la source qui échoue (D6) et « Réessayer », aucune liste ; le catalogue d'abord s'il échoue aussi.
  Règle: R9. La page ne présente une case que si le catalogue et le répertoire sont connus

    Contexte:
      Soit Alice est connectée sur le site avec l'adresse "alice@example.org"

    @web
    Scénario: Répertoire impossible à charger : aucune case, un message et « Réessayer »
      Soit le répertoire d'Alice est momentanément impossible à charger
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » ne propose aucune case
      Et la page « Ce que je sais faire » signale « Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie. » avec le bouton « Réessayer »

    @web
    Scénario: Catalogue impossible à charger : aucune case, un message propre au catalogue et « Réessayer »
      Soit le catalogue est momentanément impossible à charger
      Quand Alice consulte ce qu'elle sait faire sur le site
      Alors la page « Ce que je sais faire » ne propose aucune case
      Et la page « Ce que je sais faire » signale « Impossible de charger le catalogue. Vérifie ta connexion Internet, puis réessaie. » avec le bouton « Réessayer »

  # R10. Une section sans élément le dit : « Le catalogue ne contient encore aucune pose. », « Le catalogue ne contient
  # encore aucune transition. ». Sans scénario (le Contexte publie des transitions) : couvert par des tests unitaires.
