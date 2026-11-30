# Découverte du domaine : synthèse

**Date : 2026-11-02**. Décisions prises par l'expert métier (porteur du produit) après un challenge par un pratiquant expérimenté d'acroyoga. Elles font foi jusqu'à ce qu'une story ou un ADR les révise. Vocabulaire : `glossary.md`. Découpage : `context-map.md`.

## Vision produit
AcroFunJam est un catalogue collaboratif de poses et de transitions d'acroyoga. Il propose aussi un générateur de flow qui tire au hasard des enchaînements exécutables.

## Décisions

### Modèle : un graphe
1. Le modèle métier est un **graphe orienté** : les nœuds sont des **poses** et les arêtes des **transitions**.
2. **Pose** = position **tenable** uniquement (Throne, Bird, Star, Folded Leaf…). Les positions de passage non tenables ne sont pas modélisées. Elles vivent dans la description et les photos de la transition.
3. Chaque **variante** (prise différente, L-basing ou standing…) est une **pose distincte** (ex. Bird et High Bird, aux transitions totalement différentes).
4. Une pose porte deux indicateurs : **peut commencer un flow** et **peut terminer un flow**. Il n'y a ni position « au sol » ni montée ou descente modélisées.
5. Une pose a une **difficulté base** et une **difficulté flyer**.
6. Une **transition** est un lien **orienté** d'une pose de départ vers une pose d'arrivée. Le sens inverse doit être déclaré explicitement comme une autre transition, avec des difficultés potentiellement différentes.
7. **Plusieurs transitions** peuvent relier les deux mêmes poses dans le même sens (ex. de Throne à Bird : icarienne, « forbidden » (whip en arrière), en pop, classique débutant).
8. Une transition a une **difficulté base**, une **difficulté flyer** et **plusieurs étiquettes** (classique, icarien, whip, pop, lunaire…) issues d'une **liste fermée gérée par les validateurs**.
9. **Washing machine** : il n'y a pas de concept dédié. C'est une transition dont la pose de départ est aussi la pose d'arrivée (ex. Ninja Star : Star → Star).
10. Les flows nommés de la communauté sont **hors périmètre** pour l'instant.

### Difficulté et sécurité
11. Échelle de difficulté : **découverte < débutant < intermédiaire < avancé**.
12. Aucune notion de spotting ou de risque dans le modèle. Un **avertissement de responsabilité** général précise que chacun sait ce qu'il peut faire et s'il a besoin d'un spotter.

### Contributions
13. Tout le monde peut **proposer** l'ajout d'une pose ou d'une transition, la modification d'un élément ou l'ajout de photos.
14. Toute proposition est **validée par un validateur** avant publication.

### Générateur de flow
15. Le générateur produit un flow **exécutable** : un chemin dans le graphe qui part d'une pose « peut commencer », finit sur une pose « peut terminer » et alterne pose → transition → pose.
16. Les critères configurables sont la **difficulté**, la **longueur** et les **étiquettes** (ce que la description initiale appelait « catégorie »).
17. Si aucun chemin ne satisfait les critères, le générateur répond explicitement : « critères trop restrictifs, impossible de générer un flow ».

### Répertoire et flow pour un duo (ajout de l'expert métier, même jour)
18. Un utilisateur peut consulter la liste des poses et des transitions et **cocher celles qu'il maîtrise**. C'est une **maîtrise** déclarative, et l'ensemble de ses maîtrises forme son **répertoire**.
19. On peut générer un flow **pour un duo** : un pratiquant en base et un autre en flyer. La génération se restreint alors aux éléments que le duo a déclaré maîtriser.

### Story 1 « Consulter les poses du catalogue » (validé le 2026-11-02)
- Un **visiteur** (non connecté) consulte librement le catalogue : aucun compte n’est requis pour consulter.
- La liste présente le nom, la difficulté base et la difficulté flyer de chaque pose publiée.
- Ordre **alphabétique, provisoire**, insensible à la casse et aux traits d’union ; un tri par difficulté ou par famille pourra suivre.
- Catalogue vide : message « Le catalogue ne contient encore aucune pose. »
- Les indicateurs « peut commencer / terminer un flow » et l’avertissement de responsabilité ne sont pas affichés sur la liste.
- Hors périmètre : pagination, vignette photo (candidate pour la story suivante), légende des niveaux.

#### Livraison de la story 1 (2026-11-02)
- Les quatre règles sont livrées et vérifiées : R1 à R3 sur l’API et le web, R4 (ordre) sur l’API seule, car c’est une règle garantie par l’API (ADR 0007). Le web affiche l’ordre reçu.
- La liste est affichée sur la page d’accueil du site, sans routeur pour l’instant.
- Points de la revue d’architecture reportés à la story « publier une pose » :
  - une factory `PoseName.Create` qui renvoie un `Result` (nom vide, espaces…) ;
  - un value object `Difficulty` (couple base + flyer), aujourd’hui aplati en deux `DifficultyLevel` dans le modèle de lecture ;
  - une contrainte CHECK en base sur les codes de difficulté ;
  - une correspondance commune Error → statut HTTP 4xx dans l’Api ;
  - un seeder de démo en Development (ADR 0006).

### Rôles (décidés le 2026-11-02, avant la story 2)
- **Visiteur** (non authentifié) : consulte les poses, rien d’autre.
- **Utilisateur** (authentifié) : propose des poses ou des modifications.
- **Validateur** (authentifié) : valide les propositions des utilisateurs.
- **Administrateur** (authentifié) : peut tout faire et attribue les rôles aux autres utilisateurs.
- Les rôles se **cumulent** : un validateur est aussi un utilisateur, un administrateur a tous les droits.
- Ce que propose un **validateur** ou un **administrateur** est **publié directement**, sans validation.
- Le **premier administrateur** est désigné par configuration au déploiement (adresse e-mail), jamais en dur dans le code.
- Authentification : comptes gérés par l’API (ADR 0008), exposés d’abord par l’API seule ; les écrans du site viendront avec « Proposer une pose ».

### Story « Comptes et rôles » (validé le 2026-11-02)
- Un **seul rôle ordonné** par compte : utilisateur < validateur < administrateur ; les capacités se cumulent (proposer ; + valider ; + gérer les rôles).
- **Retirer** un rôle ramène le compte au rôle utilisateur ; rétrograder un administrateur = lui attribuer le rôle validateur ; retirer « validateur » à un administrateur est refusé.
- Attribuer un rôle déjà détenu : accepté, sans effet. Le rôle utilisateur ne s’attribue ni ne se retire (suspension / suppression de compte : story à part).
- Il reste toujours **au moins un administrateur** ; un administrateur peut retirer son propre rôle s’il en reste un autre.
- Configuration du premier administrateur : **amorçage seulement**, tant qu’aucun administrateur n’existe, et **uniquement au déploiement** (option B après la revue de sécurité) : s’inscrire avec l’adresse désignée ne donne aucun rôle ; la personne s’inscrit, vérifie qu’elle se connecte, puis AcroFunJam est redéployé. Exiger une adresse confirmée viendra avec l’envoi d’e-mails.
- L’administrateur désigne un utilisateur par son **adresse e-mail** ; adresse insensible à la casse.
- Le retrait d’un rôle prend effet **dès l’action suivante**.
- Refus de connexion générique ; l’inscription peut indiquer qu’une adresse est déjà utilisée ; pas de confirmation d’e-mail pour l’instant.
- Capacités observables via « mon compte » (adresse, rôle, capacités). La gestion des étiquettes sera une capacité distincte.
- Événements `RoleAssigned` / `RoleRevoked`, sans historique consultable.
- Refusés également : rétrograder le dernier administrateur (lui attribuer « validateur ») ; retirer « validateur » à un utilisateur qui ne l’a pas ; attribuer le rôle utilisateur.

#### Livraison de « Comptes et rôles » (2026-11-02)
- 27 scénarios livrés (`specs/features/identite/comptes-et-roles.feature`, @Integration, vrai PostgreSQL).
- Revue d’architecture : promotion du premier administrateur à l’inscription retirée (risque d’usurpation, option B) ; adresse e-mail validée (`identity.invalid-email`) ; index unique sur l’adresse ; auteur des changements de rôle dans les événements et journal d’audit.
- Reportés : message de `/me` pour un compte supprimé (aujourd’hui « aucun compte n’a cette adresse ») ; démarrage de l’API impossible si la base est indisponible et qu’un premier administrateur est désigné (à documenter ou à rendre tolérant) ; publication des événements de domaine (aucun abonné pour l’instant) ; confirmation d’e-mail avant l’amorçage.

### Story 2b « S’inscrire et se connecter sur le site » (validé le 2026-11-03)
- L’inscription **connecte aussitôt** ; après connexion ou inscription, retour à la **page d’origine** (pages du site uniquement).
- En-tête : visiteur → « Se connecter », « S’inscrire » ; connecté → son adresse et « Se déconnecter », sans le rôle (il ira dans « Mon compte »).
- **Pages dédiées** « Se connecter » / « S’inscrire » avec un routeur minimal (ADR).
- Session portée par des **cookies sécurisés gérés par l’API** (HttpOnly, SameSite=Strict), sans case « rester connecté » (ADR) ; une déconnexion vaut pour tous les onglets ; l’app mobile garde des jetons.
- **Règle de mot de passe** : au moins **10 caractères**, sans exigence de composition (phrases de passe). Exigence affichée avant la saisie, vérifiée par le site avant l’envoi avec la même règle que l’API.
- Session expirée : bandeau discret, la personne reste sur sa page et peut se reconnecter.
- **Verrouillage** après plusieurs échecs de connexion conservé (réglages par défaut d’ASP.NET Identity), avec un message dédié.
- Bouton d’inscription : « Créer mon compte ».
- Identité visuelle (`docs/design/principes.md`) : couleur principale terre cuite, police système, **tutoiement**, tournures épicènes, logo textuel.
- Scénarios ajoutés : API injoignable, champs vides ou adresse mal formée.
- Hors 2b : « mot de passe oublié » (story suivante, nécessite l’envoi d’e-mails) ; confirmation de l’adresse e-mail.

#### Livraison de la story 2b (2026-11-03)
- 22 scénarios @web (« se-connecter-sur-le-site.feature ») et 4 scénarios @api (mot de passe, verrouillage) livrés ; le renouvellement de session est vérifié côté API seulement (`SessionCookieTests`, horloge simulée).
- Décisions prises en route : en-tête « visiteur » quand l’API est injoignable au chargement ; l’indice de session n’est effacé qu’à la fermeture du bandeau « session expirée » (robuste aux lectures concurrentes) ; une personne connectée qui ouvre « Se connecter » ou « S’inscrire » est renvoyée à sa page d’origine ; jamais de retour vers une page d’identité.
- Revues (architecture, UX, visuel) : points bloquants et importants corrigés.
- Reportés : libellés d’interface de `core/domain` vers un module de présentation et `AuthFailure` vers le port ; `Session.email` typé `EmailAddress` ; exposer la longueur minimale du mot de passe dans l’OpenAPI pour vérifier la cohérence API ↔ site ; titre `h2` et icône d’attente dans les zones d’alerte et boutons occupés ; lien « Connecte-toi » sur « adresse déjà utilisée » ; remasquer le mot de passe à l’envoi ; libellé « Fermer le message » ; mettre à jour `docs/design/` (bouton du mot de passe séparé du champ, pas de résumé des erreurs) ; story « mot de passe oublié ».

### Story 3 « Proposer une pose » (validé le 2026-11-03)
- La proposition d’un **utilisateur** est **en attente de validation**. Elle n’apparaît pas dans le catalogue, même pour son contributeur.
- La proposition d’un **validateur** ou d’un **administrateur** est **publiée directement**. Dans le modèle, c’est une proposition acceptée aussitôt, ce qui garde la trace du contributeur.
- **Visiteur** : aucun lien « Proposer une pose ». S’il ouvre directement `/proposer-une-pose`, il est redirigé vers « Se connecter », puis ramené au formulaire. Une personne connectée trouve le lien sur le catalogue et dans l’état vide, pas dans l’en-tête.
- **Contenu** :
  - les champs : nom, difficulté base, difficulté flyer, « peut commencer un flow », « peut terminer un flow » ;
  - tous sont obligatoires, sans valeur par défaut, et les indicateurs se renseignent par oui ou non sans présélection ;
  - hors périmètre : description, photos, alias, poses à plus de deux personnes.
- **Nom** :
  - les espaces en début et en fin sont supprimés et les espaces intérieurs réduits à un seul ; le reste est conservé tel que saisi ; 60 caractères au plus ;
  - **clé de comparaison**, commune à l’unicité et à l’ordre alphabétique : sans tenir compte de la casse ni des accents, la ponctuation (trait d’union, apostrophe, parenthèses) comptant comme un espace. Cette clé **révise la règle d’ordre de la story 1** ;
  - décisions du porteur du produit (2026-11-03) : tout caractère qui n’est ni une lettre ni un chiffre compte comme un espace dans la clé, `&`, `+` et `/` compris ; un nom fait uniquement de ponctuation ou de symboles (clé vide, ex. « --- ») est irrecevable, comme un nom absent ;
  - un nom déjà pris par une pose publiée **ou par une proposition en attente** est irrecevable pour tous, validateurs compris.
- **Indicateurs** :
  - « peut commencer » : le duo s’installe dans la pose directement depuis le sol ;
  - « peut terminer » : le flyer redescend au sol directement et sans danger.
  - « Montée » et « descente » ne sont tolérés que dans les textes d’aide.
- **Échelle de difficulté** : elle reste fermée à 4 niveaux. Une définition concrète de chaque niveau sera rédigée avec l’expert, puis validée par le porteur du produit.
- **Le site connaît le rôle** (`/me`) : à un validateur, l’introduction du formulaire annonce une publication directe.
- **Compte supprimé** entre la connexion et l’envoi (décision du 2026-11-03) : la proposition est refusée avec un 401, que le site traite comme une session expirée, sans nouveau cas d’erreur.
- **Après l’envoi** : un message de confirmation, avec « Proposer une autre pose » et « Voir le catalogue ». « Mes propositions » est programmée avec ou juste après « Valider une proposition ».
- **Session expirée** pendant la saisie : la saisie est conservée dans l’onglet et retrouvée après la reconnexion ; sur cette page, l’alerte du formulaire remplace le bandeau global.
- **Refonte de la liste du catalogue** (révise la story 1) :
  - des cartes plutôt qu’un tableau ;
  - les difficultés base et flyer, et les **indicateurs** affichés en oui ou non explicites ;
  - le nombre de poses ;
  - une légende de l’échelle, avec l’avertissement de responsabilité juste en dessous ;
  - un état vide avec une invitation à proposer, réservée aux personnes connectées ;
  - un message maîtrisé et le bouton « Réessayer » quand le catalogue ne peut pas être chargé.
- **Hors story 3** :
  - la vignette photo ;
  - la recherche et les filtres : story dédiée vers 30 poses publiées ;
  - les alias et les autres noms.
- Exemples corrigés par l’expert acroyoga :
  - Throne, Star et Bird peuvent commencer et terminer un flow ;
  - ~~Folded Leaf peut seulement terminer~~ ; ~~Whale peut seulement commencer (convention d’enseignement)~~ : **révisé le 2026-11-04**, Folded Leaf peut aussi commencer, Whale peut aussi terminer selon les écoles. Ces exemples sont retirés des scénarios ; remplacés par Free Bird (termine seulement) et Candlestick (commence seulement, exemple discutable et non une référence), dans `proposer-une-pose.feature` et `consulter-les-poses.feature` (story 4, Q18) ;
  - Bow ne peut ni l’un ni l’autre ;
  - Hand-to-Hand (L-base) ne peut ni l’un ni l’autre ; ~~intermédiaire en base, avancé en flyer~~ : **révisé le 2026-11-04**, avancé / avancé.

#### Livraison de la story 3 (2026-11-03)
- **Trois étapes**, commitées séparément :
  - A : l'API, avec le contexte Contribution, le noyau partagé et la publication directe (ADR 0014 à 0020) ;
  - B : la refonte du catalogue web, avec la couche de présentation partagée (ADR 0021) ;
  - C : le formulaire web.
- Tous les scénarios @api et @web de la story sont livrés ; il ne reste plus aucun `@wip` dans le dépôt.
- **Décisions prises en route**, sur recommandation des revues :
  - un compte supprimé reçoit 401 `identity.account-deleted` de toute policy de capacité ;
  - le lien « Proposer une pose » du catalogue n'apparaît qu'une fois les poses reçues : en tête de page s'il y en a, dans le bloc vide sinon ;
  - page « Page introuvable » en repli du routeur ;
  - un code d'erreur inconnu de l'API affiche « Ta proposition n'a pas pu être envoyée : le site doit être mis à jour. Recharge la page, puis réessaie. Ta saisie est conservée. », avec un bouton « Recharger la page » ;
  - une réponse 201 au statut illisible affiche le succès neutre « Ta proposition est envoyée. » ;
  - la saisie conservée est propre à la personne, et effacée à la déconnexion, y compris dans un autre onglet ;
  - le bandeau global « session expirée » est masqué sur les pages qui ont leur propre alerte (connexion, inscription, proposition) ;
  - une personne connectée sans la capacité de proposer est redirigée vers le catalogue. Aucun rôle n'est concerné aujourd'hui.
- **E2e** : en CI, ils tournent sur un build (`vite preview`). En local, sur le serveur de dev, avec un préchauffage des dépendances.
- **Reportés** :
  - déplacer `identity-labels` vers `core/presentation` ;
  - icône d'attente des boutons occupés (sur tout le site) ;
  - définitions concrètes des niveaux de difficulté, à rédiger avec l'expert acroyoga ;
  - « Mes propositions », avec « Valider une proposition » ;
  - recherche dans le catalogue, vers 30 poses ;
  - autres noms (alias) ;
  - limite de taille du corps des requêtes, non testable avec TestServer.

### Story 4 « Valider une proposition » (validé le 2026-11-04)
Carte d'example mapping du 2026-11-04, **révisée le même jour** avec les décisions du porteur du produit et les retours de l'expert acroyoga et de l'ux-expert. Scénarios (tous `@wip`) : `specs/features/contribution/valider-une-proposition.feature`.

**Story** : en tant que validateur ou administrateur, je consulte les propositions de pose en attente de validation, puis j'accepte chacune, au besoin après l'avoir ajustée (elle est publiée dans le catalogue), ou je la refuse, afin que seules des poses vérifiées entrent dans le catalogue.

**Décisions du porteur du produit (2026-11-04)**
- **Ajustements avant acceptation** :
  - le validateur peut corriger le nom (orthographe, casse), les deux difficultés et les deux indicateurs de flow avant d'accepter ;
  - la pose publiée porte les valeurs retenues ; la proposition garde les valeurs proposées **et** les valeurs retenues, et elle est marquée « acceptée avec ajustements » (le contributeur le verra dans « Suivre mes propositions ») ;
  - accepter sans rien changer reste possible ;
  - les règles de contenu de la story 3 s'appliquent aux valeurs retenues : nom normalisé, 60 caractères au plus, clé non vide, difficultés de l'échelle, indicateurs obligatoires ;
  - un nom corrigé reste unique face au catalogue **et** aux autres propositions en attente, mais pas face à la proposition elle-même (corriger « throne » en « Throne » est permis) ;
  - le refus reste réservé au fond : doublon ou alias, position non tenable, hors champ, contenu inapproprié ;
  - (Q15) valeurs proposées et retenues comparées après normalisation : une correction identique, ou qui ne diffère que par des espaces superflus, n'est pas un ajustement ; une correction de casse en est un ;
  - (Q14) un **message facultatif** peut accompagner une acceptation **avec ajustements**, et seulement elle : 500 caractères au plus, espaces superflus retirés, un message fait seulement d'espaces vaut absence de message. Il est enregistré dès la story 4 ; un message joint à une acceptation sans ajustement rend l'acceptation impossible ;
  - (Q17) règle d'interface : pas de confirmation pour une acceptation telle quelle ; un récapitulatif « proposé → retenu » (avec le message facultatif) avant d'envoyer une acceptation avec ajustements.
- **Rôle retiré pendant la consultation** (Q16) : l'API refuse la décision comme pour un utilisateur (403, distinct du 401 d'une session expirée ou d'un compte supprimé). Le site affiche « Tu ne peux plus accepter ni refuser de proposition : ton rôle a changé. », avec un lien vers le catalogue.
- **Événement de refus** : `PoseProposalRejected`, aligné sur `PoseProposalAccepted`.
- **Motif de refus** : texte libre obligatoire, 500 caractères au plus, espaces superflus retirés, sans catégories.
- **« Mes propositions »** devient la story 5 « Suivre mes propositions », livrée dans la même mise en production.
- **Contributeur** : il est présenté aux validateurs et aux administrateurs par son adresse e-mail. Pour sa propre proposition, le site dit « toi ».
- **Recommandations retenues** :
  - la file présente la proposition la plus ancienne d'abord ;
  - le catalogue ne crédite pas publiquement le contributeur ;
  - une décision est irréversible, et toute seconde décision est impossible (« déjà traitée ») ;
  - pas d'amendement après un refus : le contributeur fait une nouvelle proposition ;
  - un validateur peut décider d'une proposition qu'il a faite avant d'être promu ;
  - le contributeur ne voit pas quel validateur a décidé.
- **Expert acroyoga** :
  - Folded Leaf peut aussi commencer un flow ; Whale peut aussi terminer selon les écoles ;
  - les exemples nets sont donc Bird, Throne et Star (commencer et terminer) et Hand-to-Hand (L-base), avancé / avancé (ni l'un ni l'autre) ;
  - exemple de doublon incontesté : « Front Bird », refusée avec le motif « Doublon de Bird, déjà au catalogue. » ;
  - en acroyoga, « valider une figure » veut dire la réussir : à l'écran, on dit « Propositions à valider ».
- **UX** :
  - entrée par le lien « Propositions à valider » de l'en-tête, réservé aux validateurs et aux administrateurs, avec le nombre de propositions en attente (masqué à 0) ;
  - une proposition traitée est remplacée sur place par un compte rendu jusqu'au prochain chargement ;
  - « déjà traitée » ne dit pas « par un autre validateur » ;
  - le motif saisi est conservé si AcroFunJam est injoignable ou si la session expire ;
  - la longueur maximale du motif est vérifiée par un test unitaire côté site.

**Existant** (story 3) : l'agrégat `PoseProposal` (statuts `Pending` et `Accepted`), la publication directe (acceptation par le contributeur lui-même, dans la même transaction que `PublishPose`), la proposition d'origine (`SourceProposalId`) gardée par la pose publiée, l'index unique partiel sur le nom des propositions en attente, la capacité `CanValidate` (policy) et l'index sur le contributeur, prévu pour « Mes propositions ».

**Règles et exemples**
- **R1. Seul un validateur ou un administrateur consulte la file de validation.**
  - Bruno (validateur) et Paul (administrateur) voient la proposition « Throne » d'Alice.
  - Alice (utilisatrice) : consultation refusée.
  - Un visiteur : il faut être connecté.
  - Bruno, dont le compte a été supprimé depuis sa connexion : refus traité comme une session expirée (décision de la story 3).
- **R2. Seul un validateur ou un administrateur accepte ou refuse une proposition.**
  - Alice tente d'accepter, puis de refuser, la proposition « Throne » de Chloé : décision refusée, et la proposition reste dans la file.
  - Un visiteur : il faut être connecté. Un compte supprimé : comme en R1.
  - Bruno, à qui Paul a retiré le rôle validateur pendant qu'il était connecté : décision refusée comme pour un utilisateur (403), pas comme une session expirée (401).
- **R3. La file présente chaque proposition en attente avec la pose proposée, l'adresse e-mail de son contributeur et sa date de soumission.**
  - « Hand-to-Hand (L-base) », avancé / avancé, ne peut ni commencer ni terminer, alice@example.org, soumise le 2026-11-03.
  - Ni les propositions acceptées (y compris les publications directes de Bruno) ni les refusées n'y figurent.
  - File vide : message « aucune proposition n'est en attente de validation ».
- **R4. La file présente d'abord la proposition la plus ancienne** ; à date égale, l'ordre du catalogue sur le nom départage.
  - Star (1er novembre), Bird (2 novembre), Throne (3 novembre).
- **R5. Un validateur ou un administrateur connaît le nombre de propositions en attente** (pour l'en-tête du site).
  - Trois propositions, dont une acceptée : 2. Un utilisateur ne peut pas consulter ce nombre.
- **R6. Accepter sans ajustement publie la pose telle que proposée** (nom tel que saisi, difficultés, indicateurs).
  - « Throne » acceptée apparaît à côté de « Bird » pour un visiteur.
  - Bird (commencer et terminer) et Hand-to-Hand (L-base) (ni l'un ni l'autre) gardent leurs indicateurs.
  - « Hand-to-Hand (L-base) » est publiée avec cette orthographe exacte, avancé / avancé.
- **R7. Une proposition acceptée garde la trace de son contributeur, du validateur et de la date**, puis quitte la file.
  - La proposition « Throne » d'Alice est acceptée sans ajustement par Bruno le 2026-11-05. La pose publiée garde la référence de sa proposition d'origine.
- **R8. Une acceptation avec ajustements publie la pose avec les valeurs retenues.**
  - « Throne » proposée débutant / intermédiaire, corrigée en difficulté flyer « découverte » : publiée débutant / découverte.
  - « Hand-to-Hand (L-base) » proposée comme pouvant terminer un flow, corrigée en « ne peut pas terminer un flow » : publiée comme ne pouvant ni commencer ni terminer. C'est un enjeu de sécurité : « peut terminer » signifie que le flyer redescend au sol sans danger.
  - « throne » corrigée en « Throne » : publiée « Throne ». Même clé de comparaison que la proposition elle-même, donc pas de conflit.
- **R9. La proposition acceptée avec ajustements garde les valeurs proposées et les valeurs retenues**, et elle est marquée « acceptée avec ajustements ».
  - Difficulté flyer proposée « intermédiaire », retenue « découverte ».
- **R9 bis. Seule une valeur retenue différente de la valeur proposée est un ajustement** (comparaison après normalisation).
  - Difficulté flyer « découverte » corrigée en « découverte » : acceptée sans ajustement.
  - Nom « Throne » corrigé en « Throne » entouré d'espaces : acceptée sans ajustement.
  - Nom « throne » corrigé en « Throne » : acceptée avec ajustements.
- **R9 ter. Un message facultatif peut accompagner une acceptation avec ajustements, et seulement elle.**
  - « Le flyer ne redescend pas sans danger depuis cette pose. », avec l'indicateur de Hand-to-Hand (L-base) corrigé : message conservé.
  - Espaces superflus retirés ; un message fait seulement d'espaces vaut absence de message.
  - 500 caractères : acceptée. 501 : acceptation impossible, la proposition reste en attente.
  - « Belle proposition. » sur une acceptation sans ajustement : acceptation impossible.
- **R10. Les valeurs retenues respectent les règles de contenu d'une pose.** Sinon, l'acceptation est impossible et la proposition reste en attente.
  - Nom corrigé vide ou « --- » : obligatoire. Nom de 61 caractères : trop long. Difficulté « expert » : n'existe pas.
- **R11. Un nom corrigé ne peut pas être celui d'une pose du catalogue ni d'une autre proposition en attente.** L'acceptation est alors impossible et la proposition reste en attente.
  - « Thron » corrigée en « Throne » alors que « Throne » est publiée : une pose de ce nom existe déjà dans le catalogue.
  - « Starr » d'Alice corrigée en « Star » alors que « Star » de Chloé est en attente : déjà en attente de validation.
- **R12. Une proposition dont le nom est pris entre-temps dans le catalogue ne peut pas être acceptée.** Le catalogue revérifie l'unicité ; rien n'est publié et la proposition reste en attente.
  - « Throne » d'Alice est en attente, puis « throne » est publiée hors proposition (amorçage de données, et demain une modification de pose) : l'acceptation est impossible.
- **R13. Refuser ne publie rien et garde le motif.** La proposition quitte la file.
  - « Front Bird » refusée avec le motif « Doublon de Bird, déjà au catalogue. » : le catalogue ne présente que « Bird ».
- **R14. Le motif de refus est obligatoire et compte au plus 500 caractères**, espaces superflus retirés.
  - Sans motif, ou fait seulement d'espaces : refus impossible.
  - « Doublon   de Bird. » entouré d'espaces est enregistré « Doublon de Bird. ».
  - 500 caractères : accepté. 501 : refus impossible.
  - Quand le refus est impossible, la proposition reste en attente.
- **R15. Le nom d'une proposition refusée peut de nouveau être proposé** (pas d'amendement).
  - Après le refus de « Throne » d'Alice, Chloé propose « Throne » : sa proposition est en attente de validation.
- **R16. Une proposition déjà traitée ne peut plus être ni acceptée ni refusée** : la décision est impossible, car la proposition a déjà été traitée.
  - Les quatre combinaisons sont couvertes (déjà acceptée ou refusée, puis tentative d'accepter ou de refuser), y compris Bruno qui accepte deux fois.
  - Bruno et Paul acceptent au même moment : la pose n'est publiée qu'une fois.
  - Une proposition inconnue : introuvable.
- **R17. Un validateur peut décider d'une proposition qu'il a faite avant d'être promu.**
  - Alice propose « Throne » en tant qu'utilisatrice, devient validateur, puis accepte sa propre proposition.
- **R18. Sur le site** :
  - **accès** : l'en-tête invite les validateurs et les administrateurs à consulter les « Propositions à valider », avec le nombre (2, puis 1 après une décision ; aucun nombre à 0). Un visiteur qui ouvre directement la page doit se connecter, puis il y arrive ; un utilisateur est ramené au catalogue ;
  - **présentation** : le contributeur est présenté par son adresse e-mail, « toi » pour sa propre proposition ;
  - **décision** : le site rend compte de chaque décision, y compris avec ajustements, sans plus proposer de décider de la proposition traitée ; elle disparaît à la consultation suivante ;
  - **erreurs** : le site signale un motif manquant ou un nom corrigé vide avant l'envoi, et relaie « déjà traitée » et « Une pose de ce nom existe déjà dans le catalogue. » ;
  - **incidents** : le motif saisi est conservé si AcroFunJam est injoignable ou si la session expire, puis retrouvé après la reconnexion ;
  - **rôle retiré** pendant la consultation : « Tu ne peux plus accepter ni refuser de proposition : ton rôle a changé. », avec un lien vers le catalogue (côté API : Bruno, rétrogradé utilisateur, voit sa décision refusée comme un utilisateur) ;
  - **interface** (sans scénario dédié) : pas de confirmation pour une acceptation telle quelle ; un récapitulatif « proposé → retenu », avec le message facultatif, avant d'envoyer une acceptation avec ajustements.
- **R19. Ce que voit le contributeur** : sa pose publiée apparaît dans le catalogue. Le statut, les ajustements et les messages sont présentés dans « Suivre mes propositions » (story 5).

**Pour la story 5 « Suivre mes propositions »** (décisions du 2026-11-04) : le contributeur voit le **détail des ajustements champ par champ** (valeur proposée → valeur retenue), le message facultatif qui les accompagne, et le motif d'un refus. Il ne voit pas quel validateur a décidé.

**Questions encore ouvertes (recommandation de l'analyse entre parenthèses)**
- ~~**Q11** Que deviennent les propositions en attente d'un compte supprimé ?~~ **Tranchée le 2026-11-12 (story 6), par alignement** : une proposition en attente, de pose comme de modification, dont le contributeur a supprimé son compte reste dans la file de validation (contributeur sans adresse) ; un validateur la refuse. Aucun retrait automatique.
- **Q18 (tranchée le 2026-11-04, expert acroyoga)** « Termine seulement » : **Free Bird** (débutant / débutant), on y arrive depuis Bird et on en sort comme de Bird. « Commence seulement » : aucune pose incontestée en L-basing ; **Candlestick** (débutant / intermédiaire) est retenue comme exemple, signalé comme tel dans les scénarios. Appliqué à `proposer-une-pose.feature` et `consulter-les-poses.feature`.

Tranchées le 2026-11-04 : Q13 (détail des ajustements, story 5), Q14 (message facultatif réservé aux acceptations avec ajustements), Q15 (comparaison après normalisation), Q16 (message dédié et lien vers le catalogue), Q17 (récapitulatif seulement pour une acceptation avec ajustements).

**Livraison prévue, en trois étapes commitées séparément**
- **A, API** : file de validation, nombre de propositions en attente, acceptation telle quelle, droits, refus, une seule décision, contributeur promu.
- **B, API** : ajustements (valeurs retenues, règles de contenu, unicité du nom corrigé, comparaison après normalisation) et message facultatif.
- **C, site** : tous les scénarios @web.

**Termes ajoutés ou révisés dans le glossaire** :
- ajoutés : file de validation, nombre de propositions à valider, motif de refus, proposition traitée, ajustement, pose retenue, acceptée avec ajustements, message d'ajustement, Propositions à valider (libellé), alias / nom d'usage (non modélisé) ;
- révisés : statut `Rejected` (code `rejected`), accepter, refuser (événement `PoseProposalRejected`).

#### Livraison de la story 4 (2026-11-09)
- **Trois étapes**, commitées séparément : A (API, d87da5d), B (API, ajustements, c307b42), C (site).
- Tous les scénarios @api et @web sont livrés. Un seul reste `@wip` : « Quand deux validateurs décident au même moment », couvert par les tests d'intégration `PoseProposalDecisionTransactionTests`.
- **Décisions prises en route**, sur recommandation des revues :
  - la décision est revendiquée (mise à jour conditionnelle sur le statut) avant la publication, et la proposition est relue dans la réservation du nom : le perdant de deux acceptations simultanées reçoit « déjà traitée » (ADR 0022) ;
  - la règle « un message n'accompagne qu'une acceptation avec ajustements » est portée par l'acceptation elle-même et par une contrainte en base ;
  - côté site, le refus par l'API d'une règle de contenu que le site vérifie déjà (400/422) signifie « site à mettre à jour », pour la story 3 comme pour la story 4 (ADR 0019, révision du 2026-11-06) ;
  - la ligne « N propositions en attente » baisse après chaque décision et devient « Toutes les propositions de la liste sont traitées. » ; une saisie conservée pour une proposition traitée entre-temps est signalée ;
  - « Cette proposition n'est plus en attente de validation. » pour une proposition introuvable, traitée comme déjà traitée.
- **Reportés** :
  - story 5 « Suivre mes propositions » (même mise en production) ;
  - Q11, propositions d'un compte supprimé (tranchée le 2026-11-12, story 6 : elles restent dans la file, un validateur les refuse) ;
  - contrôle manuel à 320 px avec un texte agrandi à 200 % : le formulaire d'ajustement déborde (au-delà de WCAG 1.4.10, le test automatique à 320 px passe) ;
  - test direct du hook `useProposalDecision` (couvert par les tests de la carte) ;
  - vérifier la sécurité d'un indicateur avant publication relève d'une charte de validation, à rédiger avec l'expert acroyoga ;
  - écran mobile (Expo).

### Story 5 « Suivre mes propositions » (livrée)
Carte d'example mapping du 2026-11-09, **révisée le même jour** avec les décisions du porteur du produit (Q19 à Q27) et l'avis de l'ux-expert. Scénarios : `specs/features/contribution/suivre-mes-propositions.feature`. Les scénarios @api sont livrés (étape A, ADR 0023) ; les scénarios @web sont livrés (étape B, site) : plus aucun `@wip`. Écart retenu à l'implémentation : une session expirée au chargement de « Mes propositions » (ou déjà expirée à l'ouverture de la page) laisse la personne sur la page, qui le signale elle-même par un bloc durable sous le titre (« Ta session a expiré. », « Connecte-toi de nouveau pour retrouver tes propositions. », lien-bouton « Se connecter » qui ramène ici après la connexion), sans le bandeau du site, plutôt qu'une redirection vers « Se connecter », pour que le site l'en informe (scénario « La page signale une session expirée pendant la consultation »).

**Story** : en tant que contributeur connecté, je consulte la liste de mes propositions de pose et le statut de chacune (en attente de validation, acceptée, acceptée avec ajustements, refusée), avec, selon le cas, le détail des ajustements champ par champ (valeur proposée → valeur retenue), le message d'ajustement et le motif de refus, afin de savoir ce que sont devenues les poses que j'ai proposées. Livrée dans la même mise en production que la story 4.

**Déjà décidé** (2026-11-04, story 4) : détail des ajustements champ par champ (Q13) ; message d'ajustement facultatif, réservé aux acceptations avec ajustements (Q14) ; comparaison après normalisation, la casse du nom compte (Q15) ; le contributeur ne voit pas quel validateur a décidé (Q12) ; pas d'amendement après un refus, on fait une nouvelle proposition (Q7).

**Existant** :
- API : l'agrégat `PoseProposal` porte la pose proposée, le contributeur, la date de soumission et la décision (`Acceptance` avec `RetainedPose`, `HasAdjustments` et `AdjustmentNote` ; `Rejection` avec `RejectionReason`) ; la table `contribution.pose_proposals` garde toutes ces valeurs (colonnes `retained_*`, `adjustment_note`, `rejection_reason`, `decided_at`, `decided_by`) et l'index `ix_pose_proposals_contributor_id`, prévu pour cette story. `decided_by` ne doit pas sortir de l'API pour le contributeur.
- Site : le message de confirmation de « Proposer une pose » annonce l'attente de validation (« Elle apparaîtra dans le catalogue quand un validateur l'aura acceptée. ») avec « Proposer une autre pose » et « Voir le catalogue » ; la navigation « Contribution » de l'en-tête (`en-tete.md`) a été prévue pour accueillir « Suivre mes propositions », mais elle n'existe aujourd'hui que pour les validateurs et les administrateurs ; le récapitulatif « proposé → retenu » (`recapitulatif-ajustements.md`) est prévu pour être réutilisé.

**Règles et exemples**
- **R1. Une personne connectée consulte ses propositions, quel que soit son rôle** (toute personne qui a la capacité de proposer).
  - Alice (utilisatrice), Bruno (validateur), Paul (administrateur) consultent chacun leurs propositions.
  - Un visiteur : il faut être connecté.
  - Alice, dont le compte a été supprimé depuis sa connexion : refus traité comme une session expirée (décision de la story 3).
- **R2. Le contributeur ne voit que ses propres propositions.**
  - Alice a proposé « Throne », Chloé « Star » : Alice ne voit que « Throne ».
  - Alice n'a rien proposé, Chloé si : Alice est informée qu'elle n'a encore proposé aucune pose.
- **R3. Chaque proposition présente sa pose, sa date de soumission et son statut** (décision du 2026-11-09) :
  - une proposition **acceptée**, avec ou sans ajustements, présente la **pose retenue**, celle du catalogue, nom retenu compris (titre de la carte) ;
  - une proposition **en attente**, **refusée** ou **publiée directement** présente la **pose proposée** ;
  - exemples : « Hand-to-Hand (L-base) » en attente, avancé / avancé, ne peut ni commencer ni terminer, soumise le 2026-11-03 ; « throne » débutant / intermédiaire acceptée en « Throne » débutant / découverte : la carte présente « Throne », débutant / découverte ;
  - statuts : Throne en attente de validation, Star acceptée, Bird acceptée avec ajustements, Front Bird refusée ;
  - (Q21) une proposition acceptée ou refusée présente sa date de décision, au jour près : Throne soumise le 2026-11-03, acceptée le 2026-11-05.
- **R4. (Q19) Une pose publiée directement figure parmi les propositions de son contributeur**, avec le statut « publiée directement » et **sans date de décision**.
  - Bruno (validateur) propose « Throne » : elle figure dans ses propositions, publiée directement.
  - Question technique tranchée par l'[ADR 0023](../adr/0023-publication-directe-enregistree-et-mes-propositions.md) : la publication directe est un fait enregistré au moment de la soumission (`Acceptance.IsDirectPublication`, colonne `published_directly`), et non déduit des horodatages ; l'acceptation par son contributeur devenu validateur (story 4, R17) reste « acceptée ».
- **R5. Une proposition acceptée avec ajustements présente le récapitulatif « proposé → retenu » des seuls champs ajustés.**
  - « throne » débutant / intermédiaire, acceptée en « Throne » débutant / découverte : nom throne → Throne, difficulté flyer intermédiaire → découverte ; la difficulté base n'apparaît pas.
  - « Hand-to-Hand (L-base) » : peut terminer un flow, peut → ne peut pas.
  - « Throne » acceptée sans ajustement : aucun ajustement présenté.
- **R6. Une proposition acceptée avec ajustements présente le message d'ajustement, s'il y en a un.**
  - « Le flyer ne redescend pas sans danger depuis cette pose. » est présenté.
  - Ajustements sans message : aucun message présenté.
- **R7. Une proposition refusée présente le motif de refus.**
  - « Front Bird » : « Doublon de Bird, déjà au catalogue. »
- **R8. Rien ne désigne au contributeur le validateur qui a décidé** : ni adresse, ni « toi », pour une acceptée, une acceptée avec ajustements ou une refusée.
- **R9. (Q20) Les propositions sont présentées de la plus récemment soumise à la plus ancienne** ; à date égale, l'ordre du catalogue sur le nom départage.
  - Star (1er novembre), Bird (2 novembre), Throne (3 novembre) : Throne, Bird, Star.
- **R10. Sur le site** :
  - **accès** (Q23) : **pas d'en-tête dans cette story**. Le catalogue présente un lien « Mes propositions » à côté de « Proposer une pose », à toute personne connectée (utilisatrice ou validateur), jamais à un visiteur. La page reste accessible par son adresse : un visiteur doit se connecter, puis il y arrive ;
  - **après une proposition** (Q23) : le message de confirmation présente « Voir mes propositions » pour une proposition en attente **et** pour un statut illisible (« received »), mais pas pour une publication directe (« Voir le catalogue » suffit) ; Alice y retrouve « Throne » en attente de validation ;
  - **statuts affichés** (Q22) : « En attente de validation », « Acceptée », « Acceptée avec ajustements », « Refusée », « Publiée directement ». « Refusée » est présenté en style information, jamais en rouge. Date de décision dans le statut : « Acceptée le 5 novembre 2026 » ; date de soumission : « Proposée le 3 novembre 2026 » ;
  - **phrases de conséquence** (ux-expert) : en attente, « Elle apparaîtra dans le catalogue une fois acceptée. » ; acceptée ou publiée directement, « Elle est publiée dans le catalogue. » ; acceptée avec ajustements, « Elle est publiée dans le catalogue avec ces ajustements. » ;
  - **présentation** : récapitulatif « proposé → retenu » (`recapitulatif-ajustements.md`) et « Message d'ajustement » pour une acceptée avec ajustements ; « Motif du refus » pour une refusée ; jamais d'adresse de validateur ni de « toi » ;
  - **état vide** : « Tu n'as encore proposé aucune pose. », avec l'invitation « Proposer une pose » ;
  - **statut inconnu** (API plus récente que le site) : la carte affiche « Statut indisponible. Recharge la page. » ;
  - **incidents** : AcroFunJam injoignable (message maîtrisé, « Réessayer », jamais une liste vide) ; session expirée (signalée par la page elle-même, sans le bandeau du site) ; après une déconnexion, les propositions ne sont plus présentées ;
  - **vérifiés en tests unitaires, sans scénario** : site à mettre à jour, « Réessayer » qui réussit, absence d'adresse et de « toi » à l'écran, statut inconnu, lien de confirmation pour un statut illisible, style information du refus, format des dates.

**Questions tranchées le 2026-11-09 par le porteur du produit** (après l'avis de l'ux-expert)
- **Q19** Les publications directes figurent dans la liste, statut « Publiée directement », sans date de décision. La façon de les reconnaître (voir R4) est tranchée par l'ADR 0023.
- **Q20** La plus récemment soumise d'abord, puis l'ordre du catalogue sur le nom (recommandation retenue).
- **Q21** « Proposée le 3 novembre 2026 » ; date de décision dans le statut (« Acceptée le 5 novembre 2026 »), au jour près, sans heure.
- **Q22** Statuts « En attente de validation », « Acceptée », « Acceptée avec ajustements », « Refusée » (pas « Non retenue »), « Publiée directement » ; refus en style information ; phrases de conséquence de l'ux-expert ; libellés « Message d'ajustement » (pas « équipe de validation ») et « Motif du refus ». Une proposition acceptée présente la pose retenue (R3).
- **Q23** Pas d'entrée dans l'en-tête : lien « Mes propositions » sur le catalogue, à côté de « Proposer une pose » ; « Voir mes propositions » dans la confirmation d'une proposition en attente ou au statut illisible, pas d'une publication directe ; page accessible par son adresse, avec retour après connexion.
- **Q24** Non : pas de lien vers la pose publiée.
- **Q25** Non : pas de formulaire prérempli pour reproposer une pose refusée.
- **Q26** Non : pas de notification d'une décision.
- **Q27** Non : pas de pagination.
- Rappel **Q11** : sans effet ici (un compte supprimé ne consulte plus rien).

**Reporté** : refonte de l'en-tête (menu repliable sous 640 px), à concevoir avant la prochaine entrée de navigation.

**Ordre d'implémentation conseillé**
1. API : R1 (un utilisateur consulte, visiteur, compte supprimé) et R2 (seulement ses propositions, liste vide) ;
2. API : R3 (pose proposée ou retenue, statuts, dates), R7 (motif), R5 et R6 (ajustements et message), R8 (aucun validateur désigné) ;
3. API : R9 (ordre), R4 (publication directe) ;
4. Site : accès (catalogue, accès direct, confirmation), présentation par statut, état vide, incidents.

**Termes ajoutés ou révisés dans le glossaire** : Mes propositions (ajouté puis révisé), Publication directe (statut affiché « Publiée directement »).

### Story 6 « Proposer une modification d'une pose publiée » (validée le 2026-11-12)
Carte d'example mapping du 2026-11-12, **révisée le même jour** avec les décisions du porteur du produit et les avis de l'ux-expert. Scénarios (tous `@wip`) : `specs/features/contribution/proposer-une-modification.feature`. Contexte Contribution → Catalogue, cibles @api et @web (pas de mobile, comme les stories 3 à 5).

**Story** : en tant que contributeur connecté, je propose une modification d'une pose publiée ; un validateur ou un administrateur l'accepte, au besoin avec ajustements, ou la refuse, comme une proposition de pose, afin que le catalogue reste juste.

**Vocabulaire** (glossaire à mettre à jour par le domain-expert) : **proposition de modification** (la demande, agrégat distinct de la proposition de pose) ; **modification proposée** / **modification retenue** (le contenu, avant et après les ajustements) ; **valeur d'avant** (figée au moment de la proposition) et **valeur actuelle** (lue au moment de la consultation) ; **message de modification** ; **réviser une pose** (commande du Catalogue ; sur le site, on dit « modifiée »). À l'écran et dans les scénarios : « l'indicateur « peut terminer un flow » », jamais « l'indicateur de fin de flow ».

**Décisions du porteur du produit (2026-11-12)**
1. **Champs modifiables** (Q28) : les cinq champs d'une pose, nom compris (Q43, Q44, Q54).
2. **Forme** (Q29) : seuls les champs changés sont proposés, au moins un ; les autres gardent leur valeur.
3. **Modification identique** (Q30) : irrecevable, comparaison après normalisation (les espaces superflus ne comptent pas, la casse du nom compte), comme Q15.
4. **Nom** (Q33) : unique avec la même clé de comparaison, face au catalogue (la pose elle-même mise à part), aux propositions de pose en attente et aux autres modifications en attente ; réservé tant que la modification attend ; l'ancien nom est libéré après un renommage accepté.
5. **Charte de validation** (A) : tant que les alias n'existent pas, un renommage vers un autre nom en usage, ou une modification qui transforme la pose en une autre (« Bird » → « High Bird »), est **refusé avec un motif**. C'est une décision du validateur, pas une règle du modèle.
6. **Message de modification** (B ; Q35, Q45, Q67) : facultatif, 500 caractères au plus, mêmes règles de normalisation que le message d'ajustement.
7. **Publication directe** (C ; Q34, Q47, Q63) : un validateur ou un administrateur publie directement sa modification, renommage et changement d'indicateur vers « peut » compris. Sur le site, il voit un récapitulatif « actuellement → nouveau » avant de publier ; pas de récapitulatif pour un utilisateur (Q62).
8. **Une seule modification en attente par pose, pour tous** (D ; Q31, Q48, Q60, Q61), validateurs compris. Règle simple, **à revoir peut-être plus tard**. Le site le signale dès l'ouverture du formulaire, en distinguant « la tienne » (lien « Voir mes propositions ») ; l'API refuse aussi à l'envoi. Retirer une modification en attente : hors périmètre.
9. **Contrôle de version** (D) : si la pose a changé entre l'ouverture du formulaire et l'envoi, la modification est irrecevable ; le site affiche les nouvelles valeurs actuelles en gardant la saisie.
10. **Ajustements** (Q36, Q53) : le validateur peut ajuster tout champ, règles de la story 4 ; une modification retenue qui ne change rien à la pose rend l'acceptation impossible (il faut refuser).
11. **Nom pris entre-temps** (Q32) : l'acceptation est impossible, la modification reste en attente.
12. **File de validation** (Q38, Q69, Q70) : même file, même ordre, même nombre que les propositions de pose ; carte « Modification de <nom> » présentant « valeur actuelle → valeur proposée » des seuls champs modifiés, le message de modification, puis la pose après acceptation ; boutons « Accepter la modification », « Ajuster avant d'accepter », « Refuser ».
13. **Compte supprimé** (Q50) : la modification reste dans la file ; le validateur la refuse. **Q11 tranchée par alignement (2026-11-12)** : il en va de même pour une proposition de pose ; toute proposition (de pose comme de modification) dont le contributeur a supprimé son compte reste dans la file de validation, et un validateur la refuse.
14. **« Mes propositions »** (Q37, Q51, Q64, Q65, Q66) : liste unique avec les propositions de pose ; titre = nom de la pose au moment de la proposition ; valeur d'avant figée (« avant → proposé ») ; une modification acceptée avec ajustements présente deux blocs, « Ce qui change dans la pose » (avant → retenu) et « Ajustements apportés » (proposé → retenu).
    - **Précision (2026-11-12)** : quand le validateur ajuste un champ que la modification ne changeait pas, ce champ figure dans **les deux blocs** : dans « Ce qui change dans la pose » (valeur d'avant → valeur retenue) **et** dans « Ajustements apportés » (valeur proposée, c'est-à-dire la valeur d'avant → valeur retenue). Exemple : Throne débutant / avancé, Alice propose la difficulté flyer intermédiaire, Bruno accepte en corrigeant la difficulté base en découverte : « Ce qui change » présente base débutant → découverte et flyer avancé → intermédiaire ; « Ajustements apportés » présente base débutant → découverte.
15. **Site** (Q39, Q68, Q71) : lien « Proposer une modification » sur chaque carte du catalogue (nom accessible « Proposer une modification de <nom> »), réservé aux personnes connectées ; page dédiée `/poses/:id/proposer-une-modification`, préremplie avec « Actuellement : … », chaque champ changé marqué « Modifiée ».
16. **Visibilité avant validation** (Q41) : aucune ; la pose publiée reste inchangée, même pour son contributeur.
17. **Historique des versions** (Q40) : pas d'historique consultable ; la proposition garde la valeur d'avant pour la traçabilité. Pas de mention « modifiée le » dans le catalogue (Q42).
18. Hors périmètre : Q46, Q49 ; définitions concrètes des niveaux de difficulté (Q52, non bloquant, reste ouverte).

**Libellés du site** (ux-expert, tutoiement) : « Tu n'as rien modifié. Change au moins une valeur pour proposer une modification. » ; « Une modification de cette pose est déjà en attente de validation. Tu pourras en proposer une autre une fois qu'elle aura été traitée. » ; « Tu as déjà proposé une modification de cette pose. Elle est en attente de validation. » ; « Cette pose n'est plus dans le catalogue. » ; « Cette pose a changé pendant que tu la modifiais. Ses nouvelles valeurs sont affichées : vérifie ta modification, puis envoie-la de nouveau. » ; « Merci, ta modification est envoyée. » ; « La pose « Throne » est modifiée dans le catalogue. ». Un nom déjà pris est signalé sous le champ du nom.

**Règles et exemples**
- **R1. La modification d'un utilisateur est en attente de validation et ne change pas la pose publiée.**
  - Alice propose de passer la difficulté flyer de Throne d'intermédiaire à découverte : la proposition est en attente, et le catalogue présente toujours intermédiaire, même à Alice.
- **R2. La modification d'un validateur ou d'un administrateur est publiée directement.**
  - Bruno, puis Paul : le catalogue présente aussitôt découverte.
- **R3. Seule une personne connectée propose une modification.**
  - Un visiteur : il faut être connecté. Un compte supprimé : comme une session expirée.
- **R4. Seule une pose publiée peut être modifiée.**
  - Une pose inconnue : introuvable.
- **R5. Une modification change au moins un champ ; les autres gardent leur valeur.**
  - « Hand-to-Hnad (L-base) » → « Hand-to-Hand (L-base) », difficulté base, indicateur « peut terminer un flow » : seul ce champ change.
  - Une valeur identique, ou « Throne » entouré d'espaces : la modification ne change rien. « throne » → « Throne » est une modification.
- **R6. Les valeurs proposées respectent les règles de contenu d'une pose.**
  - Nom vide, « --- », 61 caractères, difficulté « expert » : irrecevable.
- **R7. Un nom modifié ne peut pas être celui d'une autre pose du catalogue ni d'une proposition en attente.**
  - « Thron » → « throne » alors que Throne est publiée ; « Thron » → « Throne » alors que Chloé a proposé « Throne ».
- **R8. Le nom proposé par une modification en attente est réservé ; l'ancien nom est libéré après un renommage accepté.**
  - Chloé ne peut pas proposer « Throne » ; après l'acceptation, elle peut proposer « Thron ».
- **R9. Une seule modification en attente par pose, pour tous.**
  - Chloé, puis Bruno, après Alice : irrecevable. Après le refus de celle d'Alice, Chloé peut en proposer une.
- **R10. Une modification commencée sur une pose qui a changé entre-temps est irrecevable.**
  - Alice commence, Bruno publie directement une modification de la difficulté base, Alice envoie : irrecevable.
- **R11. Message de modification facultatif** : conservé, espaces superflus retirés, fait seulement d'espaces = aucun message, 500 caractères acceptés, 501 irrecevable.
- **R12. La file de validation présente chaque modification avec « valeur actuelle → valeur proposée » des seuls champs modifiés**, le contributeur, la date et le message ; mêlée aux propositions de pose, la plus ancienne d'abord (Star le 10, Throne le 12) ; comptée dans le nombre en attente (2) ; maintenue pour un compte supprimé.
- **R13. Seul un validateur ou un administrateur décide** (story 4).
- **R14. Accepter révise la pose publiée** : Thron renommée Throne, le catalogue présente Bird et Throne ; la proposition garde la valeur d'avant, le contributeur, le validateur et la date.
- **R15. Acceptation avec ajustements** : flyer proposée intermédiaire, retenue découverte ; ajuster un champ non modifié est permis ; une modification retenue identique à la pose (flyer ramenée à avancé) rend l'acceptation impossible.
- **R16. Un nom pris entre-temps dans le catalogue empêche l'acceptation.**
- **R17. Refuser laisse la pose inchangée et garde le motif obligatoire.**
  - « Bird » → « High Bird » refusée avec le motif « High Bird est une autre pose : propose-la comme nouvelle pose. » (charte de validation).
- **R18. Une modification déjà traitée ne peut plus être décidée** (story 4).
- **R19. « Mes propositions »** : valeur d'avant figée et valeur proposée ; nom au moment de la proposition (« Thron » après le renommage) ; deux blocs pour une acceptation avec ajustements (flyer avancé → découverte ; intermédiaire → découverte) ; motif d'un refus.
- **R20. Sur le site** :
  - **accès** : lien sur chaque carte pour une personne connectée, jamais pour un visiteur ; formulaire prérempli ; accès direct d'un visiteur → connexion, puis retour au formulaire de la même pose ; pose introuvable signalée ;
  - **déjà en attente** : signalé à l'ouverture, « la tienne » avec un lien vers « Mes propositions » ;
  - **après l'envoi** : « Merci, ta modification est envoyée. » ; un validateur voit d'abord le récapitulatif « actuellement → nouveau », puis « La pose « Throne » est modifiée dans le catalogue. » ;
  - **erreurs** : modification qui ne change rien signalée avant l'envoi ; nom déjà pris relayé sous le champ ; pose changée entre-temps (message, nouvelles valeurs, saisie gardée) ;
  - **incidents** : AcroFunJam injoignable, session expirée (saisie conservée, retrouvée après la reconnexion sur le formulaire de la même pose) ;
  - **validateur** : carte « Modification de <nom> » avec « actuel → proposé », acceptation annoncée « modifiée dans le catalogue » ;
  - **« Mes propositions »** : la modification en attente, « avant → proposé ».

**Ordre d'implémentation conseillé**
1. API : R1, R3, R4 (proposer, en attente, pose inchangée, visiteur, pose introuvable), puis R5 (au moins un champ, modification identique).
2. API : R6, R7, R8 (contenu, unicité et réservation du nom), R9 (une seule en attente), R10 (contrôle de version), R11 (message).
3. API : R12 (file, ordre, nombre, compte supprimé), R13, R14 (accepter : commande `RevisePose` du Catalogue), R17, R18 (refus, déjà traitée).
4. API : R2 (publication directe), R15, R16 (ajustements, nom pris entre-temps), R8 (ancien nom libéré).
5. API : R19 (« Mes propositions »).
6. Site : accès et formulaire prérempli, déjà en attente, envoi et récapitulatif du validateur, erreurs, pose changée, incidents, file de validation, « Mes propositions ».

**Livraison** : étape A (API, 51 scénarios @api) puis **étape B (site), livrée le 2026-11-13** : les 21 scénarios @web passent (catalogue, formulaire `/poses/:id/proposer-une-modification`, récapitulatif du validateur, file de validation, « Mes propositions »). Le site lit « Mes propositions » à `GET /contribution/my-proposals` ; l'ancien `GET /contribution/my-pose-proposals` est supprimé de l'API. « Déjà en attente » est lu à l'ouverture du formulaire par `GET /contribution/pose-revision-proposals/pending?poseId=…`. Libellés validés par l'ux-expert : `docs/design/ecrans/6-proposer-une-modification.md` et les fiches de composants citées.

**Points à revoir plus tard** : plusieurs modifications en attente d'une même pose ; retirer une modification en attente ; alias (qui rendraient la charte de validation sur les renommages obsolète).

### Story 7 « Proposer une transition » (validée le 2026-11-13)
Carte d'example mapping du 2026-11-13, **révisée le même jour** avec les décisions du porteur du produit et les avis de l'ux-expert et de l'expert acroyoga. Scénarios (tous `@wip`) : `specs/features/contribution/proposer-une-transition.feature` (proposer, valider, suivre) et `specs/features/catalogue/consulter-les-transitions.feature` (page d'une pose). Contexte Contribution → Catalogue, cibles @api et @web (pas de mobile, comme les stories 3 à 6).

**Story** : en tant que contributeur connecté, je propose une transition d'une pose publiée vers une pose publiée ; un validateur ou un administrateur l'accepte, au besoin avec ajustements, ou la refuse, comme une proposition de pose, afin que le catalogue relie les poses par les transitions pratiquées. Tout visiteur consulte, sur la page d'une pose, les transitions qui en partent et celles qui y arrivent.

**Déjà décidé** (découverte, « Modèle : un graphe ») : transition orientée (décision 6) ; plusieurs transitions entre les mêmes poses dans le même sens (décision 7) ; difficulté base et difficulté flyer (décision 8) ; washing machine sans concept dédié (décision 9) ; positions de passage non modélisées (décision 2).

**Vocabulaire** (glossaire à mettre à jour par le domain-expert) : **proposition de transition** (agrégat distinct, `kind` transition dans la file et dans « Mes propositions ») ; **transition sans nom** et son **libellé par défaut** « Throne → Bird » (lecteurs d'écran : « de Throne vers Bird ») ; **description** d'une transition (publique) ; **position de passage** (et non « pose intermédiaire ») ; **page d'une pose**.

**Décisions du porteur du produit (2026-11-13)**
1. **Nom facultatif** (Q72, Q88) : sans nom, la transition se présente par ses poses (« Throne → Bird »). Au plus **une transition sans nom** par pose de départ et pose d'arrivée, dans un sens donné, publiée ou en attente ; toute autre transition entre ces poses dans ce sens doit avoir un nom. Un nom donné suit les règles d'un nom de pose (espaces superflus retirés, 60 caractères au plus, clé de comparaison de la story 3) et est **unique pour la pose de départ et la pose d'arrivée** (publiée ou en attente), pas dans tout le catalogue (Q73). Les exemples « Classique », « Icarienne », « En pop » du brouillon, qui étaient des étiquettes déguisées, sont remplacés par des noms d'usage réels (« Ninja Star », de Star vers Star ; « Catherine's Wheel ») ou des transitions sans nom.
2. **Description facultative et publique** (Q75, Q82, Q93) : 500 caractères au plus ; elle décrit le passage (« Passe par Throne sans s'arrêter. », un lien vidéo en texte brut, sans aperçu). Publiée avec la transition, affichée sous elle dans le catalogue, lue par le validateur dans la file ; ajustable à l'acceptation, l'ajustement apparaît dans « Mes propositions ». Pas de second message privé au validateur.
3. **Difficultés** (Q76, Q90) : difficulté base et difficulté flyer obligatoires, mêmes niveaux que les poses, sans valeur par défaut. Elles mesurent **le passage seul**, les poses étant supposées maîtrisées (texte d'aide du formulaire). Aucune contrainte par rapport aux difficultés des poses.
4. **Washing machine et positions de passage** (Q78, Q91, Q92) : une transition peut aller d'une pose vers elle-même (Ninja Star, de Star vers Star). Un mouvement qui traverse une pose sans s'y arrêter peut être proposé comme une seule transition, la description le précise ; la **charte de validation** dira quand découper (hors scénario). On dit « position de passage », jamais « pose intermédiaire ».
5. **Accès** (Q86, Q100, Q103, Q104) : le nom d'une carte du catalogue devient un lien vers la **page de la pose** `/poses/:id` (zone cliquable étendue à la carte, le lien « Proposer une modification » reste utilisable). La page propose « Proposer une transition depuis Throne ». Formulaire, dans cet ordre : Pose de départ (préremplie, modifiable), Pose d'arrivée (liste déroulante des poses publiées, option vide « Choisis une pose »), Nom (facultatif), Difficulté base, Difficulté flyer, Description (facultative). Accès direct à l'adresse du formulaire : connexion demandée, puis retour au formulaire.
6. **Qui propose, ce que devient la proposition** (recommandations validées) : seul un utilisateur connecté propose ; la proposition d'un utilisateur est en attente et invisible dans le catalogue, même pour lui ; celle d'un validateur ou d'un administrateur est publiée directement, **sans récapitulatif**, le formulaire l'annonçant par l'encadré « Ton rôle te permet de publier directement : la transition apparaîtra dans le catalogue dès l'envoi. ».
7. **Poses et sens** : les deux poses doivent être publiées (inconnue ou en attente de validation : irrecevable ; pas de propositions groupées, Q79). Une proposition = un sens ; le sens inverse est une autre proposition ; pas d'indicateur « réversible » ni de raccourci « sens inverse » (Q77).
8. **Renommage des poses** (Q80) : une transition référence ses poses et présente leurs **noms actuels** (catalogue, file, « Mes propositions ») ; pas de contrôle de version des poses. Écart accepté : une modification de pose garde, elle, le nom de la pose au moment de la proposition.
9. **Validation** (Q81, Q83) : nouveau type dans la file, même ordre et même compteur que les autres propositions ; carte titrée « Transition **<Nom>** de **Throne** vers **Bird** », ou « Transition de Throne vers Bird » sans nom ; compte supprimé conservé comme pour les autres propositions (Q11). Seul un validateur ou un administrateur décide ; accepter publie (contributeur, validateur, date conservés). Ajustements : nom (le donner, le corriger ou le retirer), difficultés, description, **jamais les poses** ; un nom retenu reste unique pour ces poses et au plus une transition reste sans nom. Nom pris entre-temps, ou transition sans nom publiée entre-temps pour ces poses : acceptation impossible avec message. Refus avec motif, qui libère le nom (ou la place sans nom). Une transition qui arrive dans la mauvaise pose est **refusée avec un motif** (« Cette transition arrive en Bird, pas en Star : propose-la vers Bird. »). Déjà décidée : message de la story 4.
10. **« Mes propositions »** (Q84) : nouveau type, titre commun avec la file. **Révise la story 5** : état vide « Tu n'as encore rien proposé. » (au lieu de « Tu n'as encore proposé aucune pose. ») et introduction « Les poses, les modifications et les transitions que tu proposes apparaissent ici, avec ce qu'elles deviennent. ».
11. **Après l'envoi** : utilisateur, actions « Voir mes propositions », « Proposer une autre transition depuis Throne », « Revenir à Throne » ; validateur, « Voir la pose Throne » à la place de « Revenir à Throne », sans « Voir mes propositions » (comme la story 5, Q23). « Annuler » ramène à la page de la pose d'origine.
12. **Page d'une pose** (Q85 ; catalogue, visiteurs compris) : lien de retour « Catalogue » ; titre = nom de la pose ; actions « Proposer une transition depuis Throne » et « Proposer une modification » (personnes connectées) ; caractéristiques de la pose ; légende de l'échelle de difficulté avec un **avertissement de responsabilité** : les transitions sont le moment où les chutes arrivent, pratique avec un spotter ; sections « Transitions depuis Throne » et « Transitions vers Throne », listes plates sans compteur. Chaque transition présente l'autre pose (lien vers sa page), son nom s'il y en a un, ses deux difficultés et sa description ; ordre : l'autre pose, puis le nom (sans nom en premier) ; une washing machine figure dans les deux sections avec « (même pose) ». États : chargement ; erreur avec « Réessayer » ; section vide « Aucune transition ne part de Star pour l'instant. » / « Aucune transition n'arrive à Star pour l'instant. » ; pose introuvable (titre « Pose introuvable »). Les transitions en attente n'y figurent pas.

**Règles et exemples** (C = `consulter-les-transitions.feature`, sinon `proposer-une-transition.feature`)
- **R1. La transition d'un utilisateur est en attente de validation et n'apparaît pas dans le catalogue**, même pour lui. Alice propose « Ninja Star » de Star vers Star, avancé / avancé : en attente.
- **R2. La transition d'un validateur ou d'un administrateur est publiée directement.** Bruno, puis Paul : la transition sans nom de Throne vers Bird apparaît aussitôt.
- **R3. Seule une personne connectée propose.** Visiteur : il faut être connecté. Compte supprimé : comme une session expirée.
- **R4. Une transition relie une pose de départ et une pose d'arrivée publiées.** Pose absente : obligatoire ; inconnue : introuvable ; « High Bird » proposée par Chloé, encore en attente : introuvable.
- **R5. Une transition ne va que dans un sens ; le sens inverse est une autre transition.** Throne → Bird publiée n'apparaît pas depuis Bird ; Alice propose Bird → Throne sans nom : recevable.
- **R6. Une washing machine est une transition comme une autre.** Ninja Star, de Star vers Star.
- **R7. Un mouvement qui traverse une position de passage se propose comme une seule transition.** De Star vers Bird, « Passe par Throne sans s'arrêter. ».
- **R8. Le nom est facultatif ; donné, il est normalisé et compte au plus 60 caractères.** Aucun nom, ou un nom fait seulement d'espaces : transition sans nom ; « Ninja   Star » entouré d'espaces → « Ninja Star » ; 60 caractères acceptés ; 61 : trop long ; « --- » : irrecevable.
- **R9. Au plus une transition sans nom relie deux poses dans un sens donné.** Une seconde sans nom de Throne vers Bird, face à une publiée ou à une en attente : irrecevable. « Ninja Star » à côté d'une sans nom de Star vers Star, et l'inverse : recevable.
- **R10. Le nom est unique pour la pose de départ et la pose d'arrivée, pas dans tout le catalogue.** « ninja-star » face à « Ninja Star » publiée, « NINJA STAR » face à une en attente : irrecevable ; « Ninja Star » de Throne vers Star : recevable (la charte de validation juge du fond).
- **R11. Difficultés obligatoires, de l'échelle, indépendantes de celles des poses.** Sans difficulté base ou flyer : obligatoire ; « expert » : n'existe pas ; avancé / avancé de Front Plank (débutant / débutant) vers Bird : recevable.
- **R12. Description facultative et publique, 500 caractères au plus.** Lien vidéo en texte brut conservé ; faite d'espaces : aucune description ; 500 : acceptée ; 501 : trop longue.
- **R13. La file de validation présente chaque transition** avec ses poses (noms actuels), son nom, ses difficultés, sa description, son contributeur et sa date ; mêlée aux autres propositions, la plus ancienne d'abord ; comptée dans le nombre en attente ; maintenue pour un compte supprimé.
- **R14. Seul un validateur ou un administrateur décide.**
- **R15. Accepter publie la transition telle que proposée**, description comprise, et garde contributeur, validateur et date.
- **R16. Accepter avec ajustements publie les valeurs retenues** : « ninja star » → « Ninja Star », flyer intermédiaire → avancé, description corrigée ; une correction faite d'espaces superflus n'est pas un ajustement ; une description retenue de 501 caractères rend l'acceptation impossible.
- **R17. Le nom retenu reste unique pour ces poses, et au plus une reste sans nom.** Donner le nom « Ninja Star » à une transition proposée sans nom : ajustement ; nom corrigé déjà publié, ou nom retiré alors qu'une sans nom est publiée : acceptation impossible.
- **R18. Un nom, ou une place sans nom, pris entre-temps empêche l'acceptation** (amorçage de données).
- **R19. Refuser ne publie rien, garde le motif et libère le nom ou la place sans nom.** Throne → Star refusée (« Cette transition arrive en Bird, pas en Star : propose-la vers Bird. »), puis proposée de nouveau par Chloé.
- **R20. Une transition déjà traitée ne peut plus être décidée.**
- **R21. « Mes propositions »** : transition en attente (poses, nom, difficultés, description, statut, date) ; ajustement de la description ; motif d'un refus ; publiée directement ; noms actuels des poses après un renommage.
- **R22. Sur le site (contribution)** : invitation sur la page d'une pose réservée aux personnes connectées ; accès direct d'un visiteur → connexion, puis retour au formulaire de la même pose ; pose de départ introuvable signalée ; pose de départ préremplie et modifiable ; seules les poses publiées proposées comme pose d'arrivée ; texte d'aide des difficultés ; « Annuler » ramène à la pose ; encadré de publication directe pour un validateur ; confirmations et actions suivantes ; pose d'arrivée non choisie, nom pris, transition sans nom déjà présente, signalés sous le champ ; AcroFunJam injoignable, session expirée (saisie conservée et retrouvée) ; carte de la file (avec ou sans nom), acceptation annoncée, nom pris entre-temps ; « Mes propositions » (titres, introduction, état vide).
- **C1. La page d'une pose présente les transitions qui en partent** (pose d'arrivée, nom, difficultés, description) **et C2. celles qui y arrivent** (pose de départ, …).
- **C3. Ordre : l'autre pose, puis le nom, sans nom en premier** (@api). Depuis Star : Bird, Star (sans nom), Star « Ninja Star », Throne.
- **C4. Une washing machine figure dans les deux sections**, marquée « (même pose) » sur le site.
- **C5. Une transition sans nom se présente par ses poses** (« Throne → Bird »).
- **C6. Seules les transitions publiées sont présentées.**
- **C7. Une transition suit le renommage de ses poses** (Bird renommée Front Bird).
- **C8. Une section vide le signale** (« Aucune transition ne part de Star pour l'instant. », « Aucune transition n'arrive à Star pour l'instant. »).
- **C9. La page présente les caractéristiques de la pose, la légende de l'échelle et l'avertissement de responsabilité.**
- **C10. Seule une pose publiée se consulte** (« Pose introuvable »). **C11. Page impossible à charger** : message et « Réessayer ».
- **C12. Navigation** : du nom de la carte vers la page de la pose ; de la transition vers la page de l'autre pose ; retour au catalogue.

**Hors périmètre** : étiquettes ; photos et vidéos (un lien vidéo s'écrit dans la description) ; modifier ou retirer une transition publiée (Q87) ; proposer une transition « vers » une pose depuis sa page ; recherche ou liste filtrable des poses dans le formulaire ; afficher les transitions existantes dans le formulaire ; propositions groupées ; page propre à une transition ; générateur de flow ; écran mobile.

**À venir**
- Story **« Gérer la liste des étiquettes »**, avant le générateur de flow (Q74), puis l'étiquetage des transitions. Étiquettes jugées indispensables par l'expert acroyoga : contrôlé / fluide, dynamique, pop, whip, icarien, envol, inversion, lunaire, washing machine. Une transition est publiée sans étiquette d'ici là. → **Story 8 « Étiquettes »**, validée le 2026-11-13, qui révise cette liste.
- Modifier ou retirer une transition publiée (symétrique de la story 6).
- **Charte de validation** des transitions, avec l'expert acroyoga : quand découper un mouvement en plusieurs transitions, quand refuser un nom en usage entre d'autres poses.

**Points mineurs à confirmer** (non bloquants, recommandation entre parenthèses)
- **Q105** Une description garde-t-elle ses retours à la ligne ? (oui : espaces retirés en début et en fin, une description faite seulement d'espaces vaut absence de description, mais les espaces intérieurs et les retours à la ligne sont conservés, contrairement au message de modification). Les scénarios ne vérifient que le début, la fin et le cas « seulement des espaces ».
- **Q106** (tranchée) Libellé de l'avertissement de la page d'une pose : vocabulaire du glossaire, **avertissement de responsabilité** et **spotter** ; libellé exact fixé par la conception visuelle.
- **Q107** Un nom fait uniquement de ponctuation (« --- ») : irrecevable (« le nom de la transition doit contenir une lettre ou un chiffre »), plutôt que transformé en transition sans nom, par cohérence avec la clé de comparaison non vide d'un nom de pose.

**Ordre d'implémentation conseillé**
1. API : R1, R3, R4 (proposer, en attente, visiteur, poses absentes, inconnues ou en attente), R6, R5.
2. API : R8 à R12 (nom facultatif, place sans nom, unicité par couple, difficultés, description).
3. API, catalogue : C1, C2, C6, C10 (lecture de la page d'une pose), puis R2 (publication directe), C3, C4, C7.
4. API : R13 à R20 (file, décisions, ajustements, unicité à l'acceptation, entre-temps, refus).
5. API : R21 (« Mes propositions »).
6. Site, catalogue : C12 (carte → page), C1, C2, C5, C8, C9, C10, C11, C4.
7. Site, contribution : R22 (accès et formulaire, envoi et confirmations, erreurs, incidents), puis file de validation et « Mes propositions » (avec la révision de l'état vide de la story 5).

### Story 8 « Étiquettes » (validée le 2026-11-13)
Carte d'example mapping du 2026-11-13, **révisée le même jour** avec les décisions du porteur du produit et les avis de l'expert acroyoga, de l'ux-expert et du ui-designer (Q116 à Q163). Scénarios (tous `@wip`) : `specs/features/catalogue/gerer-la-liste-des-etiquettes.feature` (L), `specs/features/contribution/etiqueter-une-transition.feature` (E), `specs/features/catalogue/etiqueter-une-transition-publiee.feature` (P), `specs/features/catalogue/consulter-les-etiquettes-des-transitions.feature` (C) ; capacité : `specs/features/identite/comptes-et-roles.feature` (scénario des capacités révisé, `@wip` le temps de la story). Contextes Catalogue et Contribution, cibles @api et @web (pas de mobile).

**Story** : en tant que validateur ou administrateur, je tiens à jour la liste fermée des étiquettes, que tout le monde consulte ; tout contributeur choisit les étiquettes de la transition qu'il propose, que le validateur retient ou ajuste ; un validateur étiquette directement les transitions publiées ; tout visiteur voit les étiquettes de chaque transition sur la page d'une pose. Prépare le générateur de flow (story 9).

**Décisions du porteur du produit (2026-11-13)**
1. **Liste initiale** (Q117, Q118, Q119, Q145) : amorcée **une seule fois**, au premier déploiement, avec sept étiquettes et les descriptions de l'expert acroyoga :
   - « dynamique » : « Le passage se fait avec de l'élan : base et flyer se lancent dans le mouvement au lieu de le dérouler lentement. » ;
   - « pop » : « La base propulse le flyer, qui quitte un instant tout contact avec elle avant d'être rattrapé. » ;
   - « whip » : « La base balance le flyer et l'élan le fait pivoter d'une prise à l'autre, vers l'avant ou vers l'arrière. » ;
   - « icarien » : « Style où la base, le plus souvent en L-basing, lance, fait tourner et rattrape le flyer surtout avec les pieds. » ;
   - « lunaire » : « Pratique thérapeutique : le flyer, détendu et passif, se laisse porter, étirer ou retourner lentement par la base. » ;
   - « inversion » : « Le flyer passe la tête en bas pendant la transition. » ;
   - « vrille » : « Le flyer tourne sur lui-même autour de l'axe de son corps, par exemple du ventre vers le dos. ».
   Ni « classique », ni « envol », ni « contrôlé », ni « fluide ». **« Washing machine » n'est pas une étiquette** : elle se déduit d'une transition dont la pose de départ est la pose d'arrivée (le glossaire, qui annonce le contraire, sera révisé).
2. **« Dynamique » implicite** (Q136) : choisir « pop », « whip » ou « icarien » ajoute automatiquement « dynamique », à la proposition, à l'ajustement et à l'étiquetage direct ; « dynamique » ne peut pas être retirée tant que l'une d'elles est portée (elle revient). Le site l'explique.
3. **Facultatives** (Q121, Q137, Q138) : de 0 à n étiquettes par transition, chacune une seule fois ; aucune exigence d'étiquetage complet du catalogue, même avant le générateur. Pas d'exclusivité, pas de maximum, pas d'étiquette de sécurité (Q122, Q146 : le rappel du spotter viendra du générateur, story 9).
4. **Gestion** (Q116) : validateurs et administrateurs, sans proposition ; nouvelle capacité **« gérer les étiquettes »**.
5. **Retrait** (Q132, Q155) : impossible tant qu'une transition publiée ou une proposition en attente porte l'étiquette ; le refus liste les transitions concernées (poses de départ et d'arrivée, nom, lien vers la page de la pose) et les propositions en attente. La page de gestion présente « Portée par N transitions » pour chaque étiquette.
6. **Page « Étiquettes »** (Q133, Q150, Q151) : `/etiquettes`, **publique en lecture** (glossaire des étiquettes) ; ajouter, modifier et retirer sont réservés aux validateurs et aux administrateurs, modification et confirmation du retrait en place (Q156, Q157). Entrées : lien « Étiquettes » du catalogue (pour tous ; libellé à confirmer par l'ux-expert) et lien « Gérer les étiquettes » de la page « Propositions à valider » ; pas d'entrée dans l'en-tête.
7. **Poses** (Q120, Q139) : non étiquetées dans cette story.
8. **Nom et description** (Q128, Q130, Q141 ; Q129, Q144, Q153) : nom obligatoire, sans espaces superflus, 30 caractères au plus, unique au sens de la clé de comparaison du nom de pose, termes d'usage sans traduction ; ordre du catalogue sur le nom ; description obligatoire, espaces superflus retirés, 200 caractères au plus, idéalement avec un exemple (charte).
9. **Renommage** (Q131, Q140) : suivi partout (catalogue, file, « Mes propositions ») ; charte : un nouveau sens est une nouvelle étiquette ; pas de fusion.
10. **Poser une étiquette** (Q124) : à la proposition ; par le validateur avant d'accepter, ajustement si l'ensemble retenu diffère de l'ensemble proposé (ordre indifférent) ; directement par un validateur sur une transition publiée. Une modification des étiquettes d'une transition publiée par un utilisateur relève de la story « Modifier une transition ».
11. **Transitions déjà publiées** (Q123, Q125, Q143) : restent publiées sans étiquette ; un validateur les étiquette directement, sans proposition ; la dernière action l'emporte, sans contrôle de version ; le contributeur d'origine n'est pas prévenu ; pas d'historique.
12. **Site** :
    - formulaire de transition (Q152, Q162) : cases à cocher en pastilles entre les difficultés et la description, descriptions dans un repli « Ce que veulent dire les étiquettes » ;
    - page d'une pose (Q154, Q158, Q159, Q127) : ligne « Étiquettes » sous Base / Flyer, rien si la transition n'en porte aucune ; un repli par transition ; bouton « Étiqueter » dans la zone dépliée pour les validateurs et les administrateurs, présent même quand la transition n'a aucune étiquette ;
    - file de validation et récapitulatif (Q160, Q163) : « Étiquettes : aucune » ; « aucune → dynamique, pop » ;
    - vocabulaire du design (Q161) : les composants d'interface qui s'appelaient « étiquette » sont renommés (fait par le ui-designer).
13. **Livraison** (Q135) : deux parties dans la même story, la liste d'abord, puis l'étiquetage.

**Règles et exemples** (L, E, P, C : fichiers ci-dessus)
- **L1. Liste amorcée une seule fois au premier déploiement** : les sept étiquettes et leurs descriptions ; un nouveau déploiement ne rétablit pas « vrille » retirée.
- **L2. Tout le monde consulte la liste**, chaque étiquette avec sa description.
- **L3. Ordre du catalogue sur le nom** : « whip », « Inversion », « dynamique » → dynamique, Inversion, whip.
- **L4. Seul un validateur ou un administrateur gère la liste** : Bruno et Paul ajoutent « vrille » ; Alice ne peut ni ajouter, ni renommer, ni décrire, ni retirer ; visiteur ; compte supprimé. Capacité « gérer les étiquettes » (comptes-et-roles).
- **L5. Nom obligatoire, sans espaces superflus, 30 caractères au plus** : « vrille » entouré d'espaces → « vrille » ; 30 acceptés ; vide, espaces, « --- », 31 : impossible.
- **L6. Nom unique au sens de la clé** : « POP » / « pop », « vrillé » / « vrille », « inversion ! » / « inversion ».
- **L7. Description obligatoire, 200 caractères au plus** : espaces superflus retirés ; 200 acceptés ; absente, espaces, 201 : impossible.
- **L8. Renommer suit partout** : « lunnaire » → « lunaire » sur la transition de Bird vers Folded Leaf ; « Pop » → « pop » permis ; « pop » → « Whip » impossible.
- **L9. Changer la description.**
- **L10. Retrait seulement d'une étiquette que rien ne porte** : « vrille » retirée ; « lunaire » portée par deux transitions publiées (Bird → Folded Leaf, « Lunar Roll ») ou par une proposition en attente : impossible, avec la liste.
- **L11. Site** : visiteur, depuis le lien du catalogue ; utilisateur, la liste sans pouvoir la gérer ; validateur, depuis « Propositions à valider » ; ajouter, nom déjà pris sous le champ, renommer, changer la description, retirer avec confirmation, « Portée par 2 transitions », retrait impossible avec la transition et un lien vers sa pose.
- **E1. Étiquettes facultatives à la proposition** : Bird → Folded Leaf « lunaire, inversion » ; sans étiquette ; « lunaire » deux fois → une fois.
- **E2. « pop », « whip », « icarien » ajoutent « dynamique »** : « Pop to Bird », « Forbidden », « Icarian Pop ».
- **E3. Seules les étiquettes de la liste** : « classique » irrecevable.
- **E4. Publication directe avec les étiquettes.**
- **E5. File de validation** : étiquettes proposées, nom actuel après renommage.
- **E6. Accepter publie les étiquettes** : « Forbidden » → dynamique, inversion, whip.
- **E7. Ajustement des étiquettes** : retirer « inversion » ; autres étiquettes (proposées et retenues gardées) ; même ensemble dans un autre ordre, ou « dynamique » retirée avec « pop » gardée : pas un ajustement ; « classique » : impossible ; aucune → « dynamique, pop » : ajustement.
- **E8. « Mes propositions »** : étiquettes en attente ; ajustement « dynamique, inversion, pop » → « dynamique, pop ».
- **E9. Site** : étiquettes et descriptions dans le formulaire ; « pop » ajoute « dynamique », expliqué ; envoi ; étiquette retirée pendant la saisie (signalée, saisie conservée) ; file avec étiquettes ou « Étiquettes : aucune » ; récapitulatif « aucune → dynamique, pop » ; « Mes propositions » (étiquettes, ajustement).
- **P1. Les transitions publiées sans étiquette restent publiées.**
- **P2. Étiquetage direct par un validateur ou un administrateur** : effet immédiat ; remplace l'ensemble ; tout retirer est permis.
- **P3. « dynamique » ajoutée et maintenue avec « pop ».**
- **P4. Droits** : utilisateur refusé, visiteur.
- **P5. Étiquettes de la liste, transition publiée** : « classique », transition inconnue.
- **P6. Site** : « Étiqueter » pour un validateur (même sans étiquette), pas pour un utilisateur ; étiquettes présentées aussitôt ; washing machine (Ninja Star) mise à jour dans les deux sections.
- **C1. Étiquettes des transitions depuis (@api @web) et vers (@api) une pose.**
- **C2. Ordre du catalogue** : « Forbidden » → dynamique, inversion, whip.
- **C3. Sans étiquette : rien.**
- **C4. Description lisible dans le repli de la transition.**

**Hors périmètre** : étiquettes des poses ; proposer une étiquette (utilisateurs) ; hiérarchie, exclusivité ou maximum ; fusion d'étiquettes ; filtre par étiquette (catalogue, page d'une pose) ; modification des étiquettes d'une transition publiée par un utilisateur ; historique ; notification ; écran mobile.

**À venir**
- **Prérequis de la story 9** : étiqueter aussi les poses, au moins « inversion » et « lunaire », dont le générateur aura besoin. → **Story 9a « Étiqueter les poses »**, validée le 2026-11-18.
- Story 9 « Générer un flow » : critères d'étiquettes (OU / ET), rappel du spotter (Q146) ; « washing machine » déduite (pose de départ = pose d'arrivée).
- Glossaire (domain-expert) : réviser « Washing machine » (pas une étiquette), « Étiquette » (exemples, « classique » retiré), « Liste des étiquettes » (validateurs et administrateurs, page publique) ; ajouter nom et description d'une étiquette, clé de comparaison du nom d'une étiquette, étiqueter (une transition), capacité « gérer les étiquettes », étiquettes proposées / retenues, « dynamique » implicite.
- Story « Modifier une transition » (symétrique de la story 6), étiquettes comprises.
- Charte de validation : termes d'usage sans traduction, description avec un exemple, un nouveau sens est une nouvelle étiquette.

**Ordre d'implémentation conseillé**
1. API, liste : L1, L2, L4 (amorçage, consultation, droits, capacité), puis L5, L6, L7 (nom, description), L3 (ordre).
2. API, présentation et étiquetage direct : C1, C2, puis P1 à P5 (dont P3, « dynamique » implicite).
3. API, contribution : E1 à E4, puis E5, E6, E7, puis E8.
4. API, cycle de vie : L8, L9, L10 (retrait conditionnel et sa liste).
5. Site : L11 (page « Étiquettes »), C3, C4, P6, puis E9.

### Story 9a « Étiqueter les poses » (validée le 2026-11-18)
Carte d'example mapping du 2026-11-18 (bdd-analyst), recommandations validées le même jour par le porteur du produit, avec les avis de l'ux-expert et de l'expert acroyoga (Q164 à Q181). Prérequis de la story 9 « Générer un flow ». Scénarios (tous `@wip`) : `specs/features/catalogue/etiquettes-applicables-aux-poses.feature` (A), `specs/features/catalogue/consulter-les-etiquettes-des-poses.feature` (V), `specs/features/catalogue/etiqueter-une-pose-publiee.feature` (D), `specs/features/contribution/etiqueter-une-pose.feature` (E pour la proposition, M pour la modification). Contextes Catalogue et Contribution, cibles @api et @web (pas de mobile).

**Story** : en tant que validateur ou administrateur, je précise à quoi s'applique chaque étiquette (poses, transitions, les deux) ; tout contributeur choisit les étiquettes de la pose qu'il propose ou modifie, que le validateur retient ou ajuste ; un validateur étiquette directement les poses publiées ; tout visiteur voit les étiquettes des poses dans le catalogue et sur la page d'une pose.

**Décisions du porteur du produit (2026-11-18)**
1. **Champ d'application** (Q164, Q165) : chaque étiquette s'applique aux poses, aux transitions, ou aux deux. À l'amorçage, « inversion » et « lunaire » s'appliquent aux poses et aux transitions ; « dynamique », « pop », « whip », « icarien » et « vrille » aux transitions seulement, comme toute étiquette ajoutée par un validateur avant la story.
2. **Descriptions amorcées** (Q166) :
   - « inversion » : « La tête du flyer est plus basse que ses hanches, dans la pose ou à un moment de la transition. Ex. : Candlestick, Straddle Bat. » ;
   - « lunaire » : « Pratique thérapeutique : le flyer, détendu et passif, se laisse porter et étirer par la base ; les passages se font lentement. Ex. : Folded Leaf, Straddle Bat. ».
   Règle d'amorçage : une liste amorcée après la story les reçoit directement ; une liste amorcée avant reçoit ces deux descriptions à la mise en production, **sauf si un validateur les a changées** depuis l'amorçage (elles sont alors conservées). Glossaire : inversion partielle ou complète ; lunaire sans exclusivité ; « torsion » n'est pas « vrille ».
3. **Saisie du champ** (Q167, Q178) : obligatoire, sans valeur par défaut ; trois boutons radio (légende « S'applique à » : « Aux poses », « Aux transitions », « Aux poses et aux transitions »), aucun choisi d'avance, erreur « Choisis à quoi s'applique l'étiquette. ». Présenté à tous : « S'applique aux poses », « S'applique aux transitions », « S'applique aux poses et aux transitions ». Introduction de la page « Étiquettes » : « Les étiquettes décrivent les poses et les transitions. Le futur générateur de flow s'en servira. ».
4. **Changer le champ** (Q168) : permis, sauf retirer une cible encore portée ; le refus liste les porteurs (poses, transitions, propositions en attente).
5. **Implication** (Q169) : une étiquette qui en implique une autre ne s'applique que là où l'autre s'applique ; on ne peut pas retirer à l'étiquette impliquée une cible où l'impliquante s'applique (« dynamique » restreinte aux poses : refusé ; « pop » étendue aux poses : refusé).
6. **Étiquetage direct** (Q170, Q171) : par un validateur ou un administrateur, sans proposition, sur une pose publiée ; il change la version de la pose (une modification commencée avant devient irrecevable) ; impossible tant qu'une modification de la pose est en attente ; entre deux validateurs, la dernière action l'emporte. La page d'une pose (API) indique qu'une modification de la pose est en attente ; le site en prévient le validateur à l'ouverture de la zone : « Une modification de Folded Leaf attend déjà d'être validée. Décide d'abord de cette modification, puis étiquette la pose. », lien « Propositions à valider », pas de bouton « Enregistrer ».
7. **Modification** (Q172) : les étiquettes sont un champ de la modification d'une pose (story 6), ajustable par le validateur ; un autre ordre ne change rien.
8. **Présentation** (Q173, Q174, Q177) : étiquettes sur les cartes du catalogue, sans description ni « aucune » ; sur la page d'une pose, pastilles dans l'en-tête, repli « Ce que veulent dire les étiquettes de la pose », bouton « Étiqueter la pose » (nom accessible « Étiqueter la pose Folded Leaf ») juste sous l'en-tête, zone de légende « Étiquettes de la pose », annonce « Étiquettes de la pose enregistrées. ». Les étiquettes d'une pose et de ses transitions sont indépendantes.
9. **Retrait et compteur** (Q175, Q176) : retrait impossible tant qu'une pose publiée, une proposition de pose ou une modification en attente porte l'étiquette (en plus des porteurs de la story 8). Compteur selon le champ d'application, éléments publiés seulement : « Portée par 1 pose et 2 transitions », « Portée par 2 transitions », « Portée par aucune pose ni aucune transition »…
10. **Formulaires** (Q181) : formulaire de pose, groupe « Étiquettes » après les indicateurs de flow, aide « Choisis celles qui décrivent la pose. », introduction « Les étiquettes sont facultatives ; les autres champs sont obligatoires. » ; formulaire de modification, légende « Étiquettes », rappel « Actuellement : … », marque « Modifiée ». Si aucune étiquette ne s'applique aux poses, le groupe et le bouton « Étiqueter la pose » sont masqués. Étiquette qui cesse de s'appliquer aux poses pendant la saisie : « L'étiquette « vrille » ne s'applique plus aux poses. Vérifie tes étiquettes, puis envoie de nouveau ta pose. », saisie conservée.
11. **Hors périmètre** (Q179, Q180) : filtre par étiquette dans le catalogue ; écran mobile.

**Règles et exemples** (A, V, D, E, M : fichiers ci-dessus)
- **A1. Amorçage du champ** : « inversion », « lunaire » sur poses et transitions, les autres sur transitions ; « salto » ajoutée avant la story : transitions seulement.
- **A2. Descriptions amorcées** : nouvelles descriptions au premier déploiement ; reçues par une liste déjà amorcée ; conservées si un validateur les a changées.
- **A3. Champ obligatoire à l'ajout** : « contrepoids » sur poses, transitions ou les deux ; sans champ : impossible.
- **A4. Changer le champ** : « vrille » étendue aux poses ; « lunaire » portée par Folded Leaf, par une proposition de Candlestick ou par une transition de Bird vers Folded Leaf : impossible, avec la liste.
- **A5. Implication** : « dynamique » restreinte aux poses ; « pop » étendue aux poses : impossible.
- **A6. Retrait** : « lunaire » portée par Folded Leaf et Straddle Bat, « inversion » par une proposition de Candlestick, « lunaire » par une modification de Throne : impossible, avec la liste.
- **A7. Compteur** : poses et transitions publiées seulement (1 pose et 1 transition, la proposition de Straddle Bat ne compte pas) ; étiquette réservée aux poses : « Portée par 1 pose », « Portée par aucune pose ».
- **A9. Étiquette réservée aux poses sur une transition** : « contrepoids » refusée en étiquetage direct et en proposition (« ne s'applique pas aux transitions », distinct de « absente de la liste ») ; ni le formulaire de transition ni la zone « Étiqueter » d'une transition ne la proposent.
- **A8. Site** : introduction, libellés du champ, ajout, ajout sans champ, changement du champ et son refus (lien vers la pose), compteurs, retrait impossible avec lien vers la pose.
- **V1. Poses publiées avant la story : sans étiquette.**
- **V2. Page d'une pose** : Folded Leaf « inversion, lunaire » ; ordre du catalogue ; nom actuel après renommage.
- **V3. Cartes du catalogue** : Candlestick « inversion », Straddle Bat « inversion, lunaire », rien pour Throne.
- **V4. Description dans le repli de la page.**
- **V5. Indépendance** : une transition vers Folded Leaf « lunaire » ne porte aucune étiquette.
- **D1. Étiquetage direct** : validateur et administrateur ; remplace l'ensemble ; tout retirer est permis.
- **D2. Droits** : utilisateur refusé, visiteur.
- **D3. Étiquettes de la liste qui s'appliquent aux poses, pose publiée** : « classique », « pop », pose inconnue.
- **D4. Modification en attente** : étiquetage impossible ; modification commencée avant : pose changée entre-temps ; le même ensemble dans un autre ordre ne change pas la version (la modification commencée reste recevable) ; la page d'une pose l'indique.
- **D5. Site** : bouton pour un validateur (même sans étiquette), pas pour un utilisateur, masqué si aucune étiquette ne s'applique aux poses ; étiquettes présentées aussitôt ; annonce ; seules « inversion » et « lunaire » proposées ; avertissement de modification en attente.
- **E1. Proposer une pose** : Folded Leaf « lunaire, inversion » ; sans étiquette ; doublon ; « classique », « pop », « dynamique », « vrille » irrecevables.
- **E2. Publication directe avec les étiquettes** : Candlestick « inversion ».
- **E3. File de validation** : étiquettes proposées, nom actuel.
- **E4. Accepter** publie les étiquettes ; **ajustement** : retirer « inversion » ; autre ordre : pas un ajustement ; « vrille » : impossible ; Candlestick aucune → « inversion ».
- **E5. « Mes propositions »** : étiquettes en attente ; ajustement « inversion, lunaire » → « lunaire ».
- **E6. Site** : formulaire (étiquettes applicables, descriptions, introduction, aide, groupe masqué), envoi, étiquette qui ne s'applique plus aux poses pendant la saisie ; file (« Étiquettes : aucune »), récapitulatif « aucune → inversion » ; « Mes propositions ».
- **M1. Modification des étiquettes** : ne changer que les étiquettes ; accepter ajoute ou retire ; publication directe (validateur, administrateur).
- **M2. Règles** : même ensemble dans un autre ordre ne change rien ; « pop », « classique » irrecevables.
- **M3. Validateur** : file « aucune → lunaire » ; ajuster ; ajouter des étiquettes à une modification qui ne les changeait pas ; « Mes propositions » (ce qui change, ajustements apportés).
- **M4. Site** : étiquettes actuelles dans le formulaire, rappel « Actuellement : … » et marque « Modifiée », envoi, file.

**Story 8 révisée** : le tableau d'amorçage de `gerer-la-liste-des-etiquettes.feature` porte les nouvelles descriptions (scénario `@wip` le temps de la story 9a) ; ses étapes d'ajout ajoutent une étiquette qui s'applique aux transitions.

**Ordre d'implémentation conseillé**
1. API, liste et champ d'application : A1, A3 (champ), A2 (descriptions), A4, A5, A9, A6, A7.
2. API, page, cartes et étiquetage direct : V1, V2, V3, V5, puis D1 à D4.
3. API, proposition : E1, E2, E3, E4, E5.
4. API, modification : M1, M2, M3.
5. Site : A8, V2 à V4, D5, E6, M4.

### Story 9 « Générer un flow » (validée le 2026-11-19)
Carte d'example mapping du 2026-11-19 (bdd-analyst), **toutes les recommandations validées le même jour par le porteur du produit**, avec les avis de l'expert acroyoga et de l'ux-expert (Q182 à Q211, UX-1 à UX-8). Scénarios (tous `@wip`) : `specs/features/generation-de-flow/generer-un-flow.feature` (G) et `specs/features/generation-de-flow/criteres-de-generation.feature` (K). Contexte Génération de flow (Q182), cibles @api et @web ; le mobile aura sa story dédiée (Q201).

**Story** : en tant que visiteur ou utilisateur, je tire au hasard, dans le catalogue publié, un flow exécutable du nombre de transitions que je choisis, sans dépasser une difficulté base et une difficulté flyer, avec l'une de certaines étiquettes ou sans certaines autres, afin de pratiquer sans avoir à inventer un enchaînement. (« Pratiquant » reste réservé à l'utilisateur qui tient un répertoire, Q210.)

**Décisions du porteur du produit (2026-11-19)**
1. **Contexte et acteurs** (Q182, Q183, Q210) : contexte délimité **Génération de flow**, dossier `specs/features/generation-de-flow/` ; tout le monde génère, visiteur compris (seules des données publiques sont lues, rien n'est enregistré) ; l'acteur de la story est « visiteur ou utilisateur ».
2. **Longueur et valeurs par défaut** (Q184, Q185) : la longueur est le nombre exact de transitions, de 1 à 10 ; jamais de flow plus court à la place. L'API exige la longueur et les deux plafonds ; le site présélectionne 3 transitions, « débutant » / « débutant ».
3. **Difficulté** (Q186, Q209) : deux plafonds « au plus » (inclusifs), base et flyer, appliqués à chaque pose (départ et arrivée comprises) et à chaque transition. Chaque étape affiche aussi la difficulté base / flyer de sa pose d'arrivée, et la pose de départ la sienne.
4. **Étiquettes demandées** (Q187, Q188, Q203, Q204), **règle révisée** : OU entre les étiquettes demandées ; une **étape** (une transition et sa pose d'arrivée) est conforme si sa transition **ou** sa pose d'arrivée porte l'une des étiquettes demandées ; la pose de départ n'est pas contrainte. À l'écran : « Chaque étape portera l'une de ces étiquettes, sur la transition ou sur la pose d'arrivée. ». La distinction style / technique (« au moins une » étape en pop, whip…) est reportée à une story ultérieure (Q203).
5. **Étiquettes exclues** (Q189, Q207) : aucune pose ni aucune transition du flow n'en porte ; exclure « dynamique » écarte pop, whip et icarien, qui l'impliquent. À l'écran : « Seuls les éléments étiquetés sont écartés : vérifie chaque étape. ».
6. **Critères incohérents** (Q190) : une étiquette absente de la liste, demandée ou exclue, est refusée ; toute étiquette de la liste peut être demandée ou exclue (elle s'applique aux poses ou aux transitions). Même étiquette demandée et exclue : l'API répond « critères trop restrictifs » ; le site l'empêche (case de l'autre groupe désactivée, marquée « (demandée) » ou « (exclue) »).
7. **Répétition** (Q191, Q192, Q211) : une pose peut revenir, une transition sert au plus une fois ; une washing machine est une étape comme une autre, une fois par flow, sans critère dédié ; le site la marque « washing machine », en plus de son arrivée « (même pose) ».
8. **Hasard et rejeu** (Q194, Q195, Q196, UX-2, UX-5) : tout flow possible peut sortir, sans garantie d'uniformité, avec une source de hasard injectable ; pas de graine exposée ; les critères sont dans l'adresse de la page et le flow est gardé dans l'historique de navigation (revenir depuis la page d'une pose retrouve le même flow). « Générer un autre flow » rejoue les critères du flow affiché et peut redonner le même flow ; le site le signale : « Le même flow est ressorti : avec ces critères, le catalogue offre peu de choix. ».
9. **Échecs** (Q197, Q198) : « Critères trop restrictifs : impossible de générer un flow. », puis « Pour élargir le choix, essaie : » avec des pistes adaptées (moins de transitions ; des plafonds de difficulté plus hauts ; moins d'étiquettes exclues, seulement si une étiquette est exclue ; plus d'étiquettes demandées, ou aucune, seulement si une étiquette est demandée) et « Modifier les critères ». Catalogue insuffisant : « Le catalogue ne permet pas encore de générer un flow. » et « Il manque encore des poses ou des transitions pour former un enchaînement. », avec un lien « Voir le catalogue ».
10. **Rappel du spotter** (Q199) : avec chaque flow, au-dessus des étapes, sans variante : « Ce flow est tiré au hasard : il peut contenir des transitions que ton duo n'a jamais faites. Travaillez-les d'abord une par une, avec un spotter. Chacun peut dire stop à tout moment. ».
11. **Site** (Q200, UX-1 à UX-8) :
    - page unique `/generer-un-flow` ; accès par un bouton secondaire « Générer un flow », premier des actions du catalogue ; pas d'entrée dans l'en-tête (UX-1) ;
    - formulaire : introduction « Choisis la longueur et la difficulté : AcroFunJam tire au hasard un flow parmi les poses et les transitions du catalogue. » ; « Nombre de transitions » (aide « De 1 à 10. Un flow de 3 transitions enchaîne 4 poses. ») ; « Difficulté base, au plus » et « Difficulté flyer, au plus » (aide « Aucune pose ni transition du flow ne dépassera ce niveau. ») ; repli « Étiquettes (facultatives) », fermé par défaut, avec le compte des étiquettes choisies dans son résumé (UX-3, UX-4), groupes « Avec l'une de ces étiquettes » et « Sans ces étiquettes » ; bouton « Générer un flow », « Génération du flow… » pendant la génération ;
    - flow : titre « Ton flow », résumé « 3 transitions, de Throne à Folded Leaf. », récapitulatif des critères, « Générer un autre flow », « Modifier les critères », rappel du spotter, « Départ : Throne » (avec ses difficultés et ses étiquettes), puis la liste ordonnée des étapes : « Étape 1 · Pop to Bird » (transition sans nom : « Bird → Folded Leaf »), « Vers Bird », difficultés base / flyer de la transition et de la pose d'arrivée, étiquettes, description de la transition repliée (UX-8) ; chaque pose ouvre sa page ;
    - états : incident réseau « Impossible de générer le flow. Vérifie ta connexion Internet, puis réessaie. » ; étiquette retirée de la liste pendant la saisie « L'étiquette « vrille » n'est plus disponible. Vérifie tes étiquettes, puis génère de nouveau ton flow. », critères conservés ; étiquettes non chargées : génération possible sans étiquette (UX-6).
12. **Cibles et périmètre** (Q201) : @api et @web ; le mobile dans une story dédiée. Hors périmètre : pose de départ ou d'arrivée imposée (Q193), flow pour un duo et répertoire (Q202), UX-7, sauvegarder et partager un flow. Plus tard : style / technique (Q203), tours de washing machine (Q205), enchaînements dynamiques ou inversions consécutives (Q206), famille de pratique (Q208).

**Déjà décidé** (découverte, « Générateur de flow ») : flow exécutable, qui part d'une pose « peut commencer », alterne pose → transition → pose et finit sur une pose « peut terminer » (15) ; critères de difficulté, de longueur et d'étiquettes (16) ; réponse explicite « critères trop restrictifs, impossible de générer un flow » (17). Story 8 : « washing machine » déduite de ses poses, rappel du spotter par le générateur (Q146). Story 9a : étiquettes des poses (« inversion », « lunaire ») indépendantes de celles des transitions, combinaison laissée au générateur (Q177).

**Règles et exemples** (G = `generer-un-flow.feature`, K = `criteres-de-generation.feature` ; sauf mention, poses et transitions débutant / débutant, sans restriction de difficulté ni d'étiquette)
- **G1. Un flow part d'une pose qui peut commencer un flow.**
  - Bird (commence et termine), Free Bird (termine seulement), transitions Bird → Free Bird et Free Bird → Bird ; 1 transition : toujours « Bird → Free Bird ».
- **G2. Un flow finit sur une pose qui peut terminer un flow.**
  - Throne (commence et termine), Candlestick (commence seulement), transitions dans les deux sens ; 1 transition : toujours « Candlestick → Throne ».
- **G3. Au milieu d'un flow, une pose n'a besoin de pouvoir ni commencer ni terminer.**
  - Bow (ni l'un ni l'autre) : « Bird → Bow → Bird ». Un flow peut finir sur sa pose de départ.
- **G4. La longueur est le nombre de transitions, exactement celui demandé** (Q184).
  - Throne → Bird et Bird → Folded Leaf ; 2 transitions : « Throne → Bird → Folded Leaf » (jamais « Throne → Bird » seul).
  - Seule Throne → Bird existe ; 2 transitions : critères trop restrictifs, pas de flow plus court à la place.
- **G5. La longueur est obligatoire et comprise entre 1 et 10 transitions** (Q184).
  - 0 et 11 : génération impossible ; sans longueur : longueur obligatoire. Un flow d'une seule pose, sans transition, n'existe pas.
- **G6. Le générateur tire au hasard un flow parmi tous ceux qui satisfont les critères** (Q194).
  - Throne → Bird, Throne → Star, Star → Bird ; 1 transition : l'un des trois. Que chacun puisse sortir est vérifié par des tests unitaires avec une source de hasard simulée, pas par un scénario.
- **G7. Une pose peut revenir dans un flow** (Q191).
  - Throne → Bird et Bird → Throne ; 2 transitions : « Throne → Bird → Throne » ou « Bird → Throne → Bird ».
- **G8. Une transition sert au plus une fois dans un flow** (Q191).
  - Mêmes transitions, 3 demandées : critères trop restrictifs (il faudrait reprendre Throne → Bird).
- **G9. Une washing machine est une étape comme une autre, qui ne sert elle aussi qu'une fois** (Q192).
  - « Ninja Star », de Star vers Star : 1 transition, « Star → Star » par « Ninja Star » ; 2 transitions : critères trop restrictifs.
- **G10. Seules les poses et les transitions publiées entrent dans un flow.**
  - Throne → Bird publiée, Bird → Throne proposée par Alice et en attente ; 2 transitions : critères trop restrictifs.
- **G11. Un catalogue qui ne permet encore aucun flow est signalé autrement que des critères trop restrictifs** (Q198) : aucun flow de 1 à 10 transitions, même sans critère de difficulté ni d'étiquette.
  - Catalogue sans pose ; Throne et Bird sans transition ; Bow et Free Bird, dont aucune ne peut commencer un flow, reliées par Bow → Free Bird.
- **G12. Le flow présente sa pose de départ puis, étape par étape, la transition et la pose d'arrivée** (Q200, Q209).
  - Étape 1 : Throne, « Pop to Bird » (intermédiaire / intermédiaire, dynamique, pop), Bird ; étape 2 : Bird, transition sans nom (débutant / débutant, lunaire), Folded Leaf.
  - Poses : départ Bird (débutant / découverte, sans étiquette), arrivée de l'étape 1 Folded Leaf (intermédiaire / débutant, inversion, lunaire).
  - Description de la transition de chaque étape (« Pop to Bird »).
- **G13. Sur le site, présentation du flow** (Q200, Q209, Q211, UX-2, UX-8).
  - Étapes numérotées depuis la pose de départ, transition sans nom présentée par ses poses (« Bird → Folded Leaf ») ; résumé « 2 transitions, de Throne à Folded Leaf. ».
  - Difficultés et étiquettes de la pose de départ, de la transition et de la pose d'arrivée (Bird, Bird → Folded Leaf « lunaire », Folded Leaf « inversion, lunaire ») ; description de la transition dépliée à la demande.
  - « Ninja Star » marquée « washing machine », vers la même pose.
  - Chaque pose ouvre sa page ; revenir au flow depuis la page de Bird présente de nouveau « Throne → Bird », sans nouveau tirage.
- **G14. Le site présente le rappel du spotter avec chaque flow** (Q199).
- **G15. « Générer un autre flow » rejoue les critères du flow affiché** (Q195, Q196, UX-5).
  - Récapitulatif : 2 transitions, « débutant » / « débutant » au plus.
  - Un seul flow possible (Throne → Bird) : « Le même flow est ressorti : avec ces critères, le catalogue offre peu de choix. ».
  - « Modifier les critères » rouvre le générateur avec les critères du flow affiché.
- **G16. Tout le monde, visiteur compris, accède au générateur depuis le catalogue** (Q183, Q200, UX-1).
- **G17. Le site explique pourquoi aucun flow n'a été généré** (Q197, Q198).
  - « Critères trop restrictifs : impossible de générer un flow. » ; pistes : sans étiquette, moins de transitions et plafonds plus hauts ; « sans vrille » : en plus, moins d'étiquettes exclues ; « avec lunaire » : en plus, plus d'étiquettes demandées, ou aucune.
  - Catalogue vide : « Le catalogue ne permet pas encore de générer un flow. Il manque encore des poses ou des transitions pour former un enchaînement. » ; « Voir le catalogue » mène aux poses du catalogue.
  - AcroFunJam injoignable : « Impossible de générer le flow. Vérifie ta connexion Internet, puis réessaie. » ; réessayer donne le flow.
- **K1. Chaque transition du flow respecte le plafond de difficulté base et celui de difficulté flyer** (Q186).
  - Throne → Bird sans nom (débutant / débutant) et « Pop to Bird » (intermédiaire / intermédiaire) : plafond base « débutant » ou plafond flyer « débutant » : la transition sans nom seulement.
  - « Au plus » inclut le niveau : seule « Pop to Bird », plafonds « intermédiaire » : elle est retenue.
- **K2. Chaque pose du flow, de départ comme d'arrivée, respecte les plafonds** (Q186).
  - Star intermédiaire / intermédiaire : écartée comme pose d'arrivée sous un plafond flyer « débutant » (« Throne → Bird »), et comme pose de départ sous un plafond base « débutant ».
- **K3. Les deux plafonds sont obligatoires et pris dans l'échelle de difficulté.**
  - Sans plafond flyer : obligatoire ; « expert » : n'existe pas.
- **K4. Avec des étiquettes demandées, chaque étape du flow porte l'une d'elles (OU), sur sa transition ou sur sa pose d'arrivée** (Q187, Q188, Q204, règle révisée).
  - Bird → Folded Leaf (lunaire), « Pop to Bird » (pop), Star → Bird (aucune), poses sans étiquette ; « lunaire » ou « pop », 1 transition : « Bird → Folded Leaf » ou « Throne → Bird », jamais « Star → Bird ».
  - **Inversé** : Folded Leaf « lunaire », Bird → Folded Leaf sans étiquette ; « lunaire » demandée : « Bird → Folded Leaf » (la pose d'arrivée rend l'étape conforme).
  - La pose de départ n'est pas contrainte : Folded Leaf « lunaire », Folded Leaf → Bird sans étiquette ; « lunaire » demandée : critères trop restrictifs.
  - Folded Leaf → Bird sans étiquette, Bird sans étiquette ; « lunaire », 2 transitions : critères trop restrictifs (une seule étape non conforme suffit).
- **K5.** Fusionnée dans K4 (ancienne règle « les étiquettes des poses ne satisfont pas les étiquettes demandées », abandonnée).
- **K6. Aucune pose ni aucune transition du flow ne porte une étiquette exclue** (Q189).
  - Sans « inversion » : « Forbidden » (whip, inversion) écartée au profit de la transition sans nom de Throne vers Bird ; Folded Leaf (inversion, lunaire) écartée, « Bird → Throne » retenu.
  - Sans « dynamique » : « Pop to Bird » écartée (« pop » implique « dynamique »).
  - L'exclusion l'emporte : « lunaire » demandée, « inversion » exclue ; Folded Leaf (inversion, lunaire) écartée, « Bird → Throne » (transition « lunaire ») retenu.
- **K7. Une étiquette à la fois demandée et exclue ne laisse aucun flow** : « lunaire » demandée et exclue, critères trop restrictifs (Q190).
- **K8. Les étiquettes demandées ou exclues sont celles de la liste** (Q190, révisée).
  - « classique » demandée ou exclue : absente de la liste.
  - « contrepoids » (poses seulement) demandée : permis, « Throne → Star » (Star la porte) ; exclue : permis, Star écartée.
- **K9. Sur le site** (Q185, Q190, Q204, Q207, UX-3, UX-4, UX-6).
  - Présélection : 3 transitions, « débutant » / « débutant », aucune étiquette.
  - Génération avec plafonds « débutant » et « lunaire » demandée : Bird → Folded Leaf sans nom, pas « Forbidden ».
  - Toutes les étiquettes de la liste, « contrepoids » comprise, proposées dans les deux groupes ; explication de chaque groupe.
  - Une étiquette demandée ne peut pas être exclue, ni l'inverse ; elle est marquée « (demandée) » ou « (exclue) ».
  - « vrille » retirée de la liste pendant la saisie : signalée, critères conservés sans elle.
  - Étiquettes non chargées : génération sans étiquette.

**Questions tranchées** (toutes le 2026-11-19, recommandations validées par le porteur du produit)
- **Q182 Contexte délimité.** *Tranchée : (a), contexte Génération de flow, dossier `generation-de-flow/`.* Options : (a) **Génération de flow**, déjà prévu par la carte des contextes (core, modèle `FlowGraph` minimal lu par `IPublishedGraphSource`) ; (b) une query du Catalogue. **Recommandation : (a)**, dossier `specs/features/generation-de-flow/`. Arguments : modèle propre (un graphe à parcourir, pas des agrégats à protéger), calcul sans état et aléatoire, critères qui vont grossir (duo, répertoire, pose imposée), et le Catalogue reste la seule source de vérité du publié sans porter d'algorithme de parcours. Coût : un module et une ACL de lecture. Point à noter pour le domain-expert : la présentation du flow a besoin des noms, des difficultés, des étiquettes et des descriptions ; soit `FlowGraph` les porte, soit le flow (identifiants) est enrichi par une lecture du Catalogue.
- **Q183 Qui génère ?** *Tranchée : tout le monde, visiteur compris.* Options : visiteur compris ; personnes connectées seulement. **Recommandation : tout le monde, visiteur compris** : seules des données publiques sont lues, rien n'est enregistré. Tranche la question « Un compte est-il obligatoire pour générer un flow ? ».
- **Q184 Longueur.** *Tranchée : nombre exact de transitions, de 1 à 10.* Unité : nombre de transitions (d'étapes) ou de poses ; exacte, plafond ou plage ; bornes. **Recommandation : nombre de transitions, exact, de 1 à 10** (bornes à confirmer avec l'expert acroyoga). Pas de flow à 0 transition (une pose seule n'est pas un enchaînement). Une longueur exacte impossible donne « critères trop restrictifs », jamais un flow plus court.
- **Q185 Valeurs par défaut.** *Tranchée : l'API exige longueur et plafonds ; le site présélectionne 3 transitions, « débutant » / « débutant » (scénario K9 ajouté avec la revue ux-expert).* **Recommandation : l'API exige la longueur et les deux plafonds** (étiquettes facultatives) ; le site présélectionne 3 transitions et « débutant » / « débutant » (valeurs prudentes), à confirmer par l'ux-expert. Pas de scénario.
- **Q186 Difficulté.** *Tranchée : deux plafonds « au plus », base et flyer, sur chaque pose et chaque transition.* Options : un niveau unique pour la base et le flyer ; **deux plafonds, base et flyer** ; une plage (minimum et maximum). Portée : transitions seulement, ou **poses et transitions**. **Recommandation : deux plafonds, « au plus » inclusif, appliqués à chaque pose (départ et arrivée comprises) et à chaque transition** : une difficulté est toujours un couple (glossaire), et une pose trop difficile rend le flow inexécutable. Plage : plus tard si besoin (« un flow qui me fait progresser »).
- **Q187 Étiquettes demandées.** *Tranchée, règle révisée : OU entre les étiquettes demandées, appliqué à chaque étape (transition ou pose d'arrivée), cf. décision 4.* Options : (a) **OU, chaque transition en porte au moins une** ; (b) ET, chaque transition les porte toutes ; (c) le flow contient au moins une transition qui en porte une. **Recommandation : (a)** : un flow « lunaire » est lunaire de bout en bout ; ET serait trop restrictif avec un catalogue peu étiqueté ; (c) se prêterait mieux à « au moins une inversion », à garder pour plus tard.
- **Q188 Étiquettes des poses dans les étiquettes demandées.** *Tranchée, contre la recommandation (a) : option (b), la pose d'arrivée rend l'étape conforme ; la pose de départ n'est pas contrainte.* Options : (a) **ignorées** ; (b) une étape satisfait aussi par sa pose d'arrivée ; (c) poses et transitions doivent toutes porter l'étiquette. **Recommandation : (a)**, simple et prévisible ; les étiquettes des poses servent à l'exclusion (Q189). À confirmer avec l'expert acroyoga pour « lunaire ».
- **Q189 Étiquettes exclues.** *Tranchée : exclusion sur les poses et les transitions ; « dynamique » écarte pop, whip, icarien.* Options : pas d'exclusion dans la story 9 ; **exclusion sur les poses et les transitions**. **Recommandation : l'inclure** : c'est le critère qui sert la sécurité et le confort (« sans inversion », « sans dynamique ») et qui donne leur rôle aux étiquettes des poses (prérequis 9a) ; exclure « dynamique » écarte aussi pop, whip et icarien, qui l'impliquent.
- **Q190 Critères d'étiquettes incohérents.** *Tranchée, révisée : étiquette absente de la liste refusée ; toute étiquette de la liste peut être demandée (elle s'applique aux poses ou aux transitions), « contrepoids » comprise ; même étiquette demandée et exclue : « critères trop restrictifs » côté API, empêchée par le site.* **Recommandation** : étiquette absente de la liste, demandée ou exclue : génération impossible ; étiquette demandée qui ne s'applique pas aux transitions (« contrepoids ») : génération impossible ; exclue : permis ; même étiquette demandée et exclue : simplement « critères trop restrictifs » (pas de nouveau message), le site empêchant de la cocher deux fois.
- **Q191 Répétition.** *Tranchée : une pose peut revenir, une transition au plus une fois.* Options : rien ne se répète ; **les poses reviennent, chaque transition au plus une fois** ; tout se répète librement. **Recommandation : la voie du milieu** : des flows variés sans exclure les allers-retours (« Throne → Bird → Throne ») ; un catalogue petit reste exploitable.
- **Q192 Washing machine.** *Tranchée : une fois par flow, sans critère dédié (tours : Q205, plus tard).* Options : **transition comme une autre** ; critère dédié (avec ou sans) ; répétition permise (« trois Ninja Star d'affilée »). **Recommandation : comme une autre, une fois par flow, sans critère dédié** ; le site marque son arrivée « (même pose) ». À confirmer avec l'expert acroyoga : la répétition d'une washing machine est-elle un usage courant à permettre ?
- **Q193 Pose de départ ou d'arrivée imposée.** *Tranchée : hors périmètre.* **Recommandation : hors story 9**, candidate pour la suivante (« on est en Throne, que faire ensuite ? »).
- **Q194 Hasard.** *Tranchée : tout flow possible peut sortir, sans garantie d'uniformité, hasard injectable.* Options : tirage uniforme parmi tous les flows possibles (coûteux à garantir) ; **tout flow possible peut sortir, sans garantie d'uniformité**. **Recommandation : la seconde**, avec une source de hasard injectable (choix technique) ; scénarios déterministes : catalogue à un seul flow possible, ou « l'un des suivants ».
- **Q195 Graine, rejouer, sauvegarder, partager.** *Tranchée : pas de graine exposée ; critères dans l'adresse de la page, flow gardé dans l'historique de navigation (UX-2) ; sauvegarder et partager hors périmètre.* **Recommandation : pas de graine exposée ; « Générer un autre flow » rejoue les mêmes critères ; sauvegarder et partager un flow sont hors périmètre** (story ultérieure : un flow enregistré, ou un lien qui encode ses transitions, plus robuste qu'une graine qui dépend de l'état du catalogue). Option peu coûteuse à trancher par l'ux-expert : critères dans l'adresse de la page, pour partager des critères.
- **Q196 « Générer un autre flow » peut-il redonner le même ?** *Tranchée : oui, il rejoue les critères du flow affiché ; le site signale le même flow ressorti (UX-5).* **Recommandation : oui** (tirage indépendant) ; écarter le flow précédent demanderait de le transmettre, pour peu de valeur.
- **Q197 Réponse « trop restrictifs ».** *Tranchée : message, « Pour élargir le choix, essaie : » et pistes adaptées aux critères, « Modifier les critères » (décision 9).* **Recommandation** : « Critères trop restrictifs : impossible de générer un flow. », suivi d'une aide (« Essaie moins de transitions, des plafonds plus hauts ou moins d'étiquettes. », libellé par l'ux-expert), sans dire quel critère bloque.
- **Q198 Catalogue insuffisant.** *Tranchée : réponse distincte, avec « Il manque encore des poses ou des transitions pour former un enchaînement. » et « Voir le catalogue ».* Options : toujours « trop restrictifs » ; **réponse distincte quand aucun flow de 1 à 10 transitions n'existe sans critère de difficulté ni d'étiquette** (catalogue vide, sans transition, sans pose qui peut commencer ou terminer…). **Recommandation : distincte**, « Le catalogue ne permet pas encore de générer un flow. » : ce n'est pas la faute des critères.
- **Q199 Rappel du spotter.** *Tranchée : avec chaque flow, au-dessus des étapes, sans variante, libellé de la décision 10.* Quand : **avec chaque flow présenté**, au-dessus des étapes ; aussi sur le formulaire ? Renforcé si le flow contient une inversion ou une transition dynamique ? **Recommandation : avec chaque flow, sans variante** ; proposition de libellé pour l'ux-expert : « Avant de te lancer, vérifie que ton duo sait exécuter chaque étape. Les chutes arrivent surtout pendant les transitions : pratique avec un spotter. ».
- **Q200 Présentation et accès.** *Tranchée : page unique `/generer-un-flow`, bouton secondaire « Générer un flow » premier des actions du catalogue, pas dans l'en-tête (UX-1) ; présentation de la décision 11.* **Recommandation** : pose de départ en tête, puis étapes numérotées ; chaque étape présente la transition (nom ou libellé par défaut, difficultés, étiquettes, description en repli) et sa pose d'arrivée, chaque pose en lien vers sa page ; pas de difficulté globale du flow dans la story 9. Accès : lien « Générer un flow » du catalogue, et dans l'en-tête (avis de l'ux-expert attendu).
- **Q201 Cibles.** *Tranchée : @api et @web ; mobile dans une story dédiée.* **Recommandation : @api et @web** ; le mobile, où le générateur sert le plus (sur le tapis), dans une story dédiée juste après.
- **Q202 Flow pour un duo, répertoire.** *Tranchée : hors périmètre.* **Recommandation : hors périmètre** (le Répertoire n'existe pas encore) ; les critères restent ouverts à la restriction par un duo.
- **Q203 Étiquettes de style / de technique.** *Tranchée : reportée à une story ultérieure* ; dans la story 9, toutes les étiquettes demandées suivent la règle par étape (décision 4), sans « au moins une » étape en pop, whip…
- **Q204 Libellé de la règle des étiquettes demandées.** *Tranchée :* « Chaque étape portera l'une de ces étiquettes, sur la transition ou sur la pose d'arrivée. ».
- **Q205 Tours de washing machine.** *Tranchée : plus tard.*
- **Q206 Enchaînements dynamiques ou inversions consécutives.** *Tranchée : plus tard.*
- **Q207 Portée des étiquettes exclues à l'écran.** *Tranchée :* « Seuls les éléments étiquetés sont écartés : vérifie chaque étape. ».
- **Q208 Famille de pratique.** *Tranchée : plus tard.*
- **Q209 Difficultés des poses dans le flow.** *Tranchée : chaque étape affiche la difficulté base / flyer de sa pose d'arrivée, la pose de départ la sienne.*
- **Q210 Acteur de la story.** *Tranchée : « visiteur ou utilisateur » ; « pratiquant » est réservé à l'utilisateur qui tient un répertoire.*
- **Q211 Marquage de la washing machine.** *Tranchée : marquée « washing machine », en plus de son arrivée « (même pose) ».*
- **UX-1 à UX-8** (revue ux-expert) : *validées* ; UX-1 accès par le catalogue seulement, UX-2 historique de navigation, UX-3 et UX-4 repli « Étiquettes (facultatives) » fermé avec le compte, UX-5 même flow ressorti signalé, UX-6 génération sans étiquette si elles n'ont pas pu être chargées, UX-8 description repliée ; UX-7 hors périmètre.

**Termes nouveaux ou à réviser** (pour le domain-expert ; glossaire et carte des contextes mis à jour le 2026-11-19, ADR 0037) :
- nouveaux : **étape (d'un flow)** (une transition et sa pose d'arrivée, numérotée depuis la pose de départ) ; **plafond de difficulté** (base, flyer ; « au plus », inclusif) ; **étiquettes demandées** (OU ; une étape est conforme si sa transition ou sa pose d'arrivée en porte une) ; **étiquettes exclues** (aucune pose ni transition du flow) ; **catalogue insuffisant** (« le catalogue ne permet pas encore de générer un flow ») ; **rappel du spotter** ; **générateur de flow** comme page du site ; **générer un autre flow** (rejoue les critères du flow affiché) ;
- à réviser : **Longueur (de flow)** (nombre exact de transitions, de 1 à 10) ; **Critères de génération** (longueur, deux plafonds, étiquettes demandées et exclues) ; **Washing machine** (contexte Génération de flow, une fois par flow, marquée sur le site) ; **Visiteur** (« consulte uniquement le catalogue » : il génère aussi des flows, Q183) ; **Pratiquant** (réservé à l'utilisateur qui tient un répertoire, Q210).

**Hors périmètre** : pose de départ ou d'arrivée imposée (Q193) ; flow pour un duo, répertoire (Q202) ; UX-7 ; sauvegarder, partager, historique des flows enregistrés ; graine aléatoire ; difficulté globale du flow ; minuterie ou durée de tenue des poses ; écran mobile (story dédiée).

**Plus tard** : étiquettes de style / de technique, « au moins une » étape en pop, whip… (Q203) ; tours de washing machine (Q205) ; enchaînements dynamiques ou inversions consécutives (Q206) ; famille de pratique (Q208).

**Ordre d'implémentation conseillé**
1. API, noyau : G1, G2, G4 (flow exécutable de longueur exacte, un seul chemin possible), puis G5 (bornes), G11 (catalogue insuffisant).
2. API, parcours : G3, G7, G8, G9, G6 (« l'un des suivants »), G10.
3. API, présentation : G12 (étapes, poses, description).
4. API, critères : K1, K2, K3, puis K4 (transition, pose d'arrivée, pose de départ non contrainte), K6, K7, K8.
5. Site, noyau : G16 (accès), K9 (présélection, génération avec critères), G13 (étapes, résumé, détails, washing machine, page d'une pose, retour), G14 (rappel du spotter).
6. Site, rejeu et échecs : G15 (autre flow, même flow ressorti, modifier les critères), G17 (trop restrictifs et pistes, catalogue insuffisant, incident).
7. Site, étiquettes : K9 (liste dans les deux groupes, explications, exclusion mutuelle, étiquette retirée, étiquettes non chargées).

### Story 9b « Générer un flow sur mobile » (validée le 2026-11-19)
Carte d'example mapping du 2026-11-19 (bdd-analyst), relue par l'ux-expert (UX-9 à UX-14) et l'acroyoga-expert (AY-1 à AY-7), **validée le 2026-11-19 par le porteur du produit**. Suite de Q201 : le générateur sert surtout sur le tapis. Les règles G et K de la story 9 restent celles du domaine (vérifiées une fois par `@api`) ; la story 9b ne porte que le parcours dans l'application. Scénarios `@mobile @wip` ajoutés à `generation-de-flow/generer-un-flow.feature` et `criteres-de-generation.feature` ; « Le générateur présélectionne 3 transitions… » reçoit `@mobile` tel quel (sans `@wip`, qui l'exclurait de la CI web). Un flow Maestro par scénario, sélecteurs par texte. Nouveau terme : **Application** (glossaire).

**Story** : en tant que visiteur ou utilisateur, sur le tapis avec mon téléphone, je génère un flow dans l'application et je le suis étape par étape, afin de pratiquer sans avoir à inventer un enchaînement ni à revenir à un ordinateur.

**Règles propres au mobile** (M) et exemples
- **M1. L'application s'ouvre sur le dernier flow gardé, sinon sur le générateur de flow, pour tout le monde, sans compte, « AcroFunJam » en en-tête** (Q212, Q219, UX-13) : sans flow gardé, ouvrir l'application présente le générateur ; présélection 3 transitions, « débutant » / « débutant », aucune étiquette (K9) ; « AcroFunJam » en en-tête. Seul le générateur existe dans la 9b ; la navigation est construite pour accueillir plus tard d'autres écrans (catalogue, compte).
- **M2. L'application présente le flow comme le site, sans lien vers la page d'une pose** (G12, G13, Q213) : étapes numérotées depuis Throne (« Pop to Bird », « Bird → Folded Leaf ») ; résumé « 2 transitions, de Throne à Folded Leaf. » ; difficultés et étiquettes du départ, de la transition et de l'arrivée ; description dépliée à la demande ; « Ninja Star » marquée « washing machine » ; rappel du spotter au-dessus de l'étape 1, non repliable, texte de la story 9 inchangé (G14, AY-3, UX-14).
- **M3. Le flow affiché et ses critères sont gardés sur l'appareil, lisibles hors ligne ; revenir en arrière présente ses critères** (Q214, AY-4) : « Throne → Bird » présenté de nouveau après fermeture et réouverture, sans tirage ; hors ligne, après réouverture, la description de « Pop to Bird » se déplie ; retour arrière depuis un flow de 2 transitions, débutant / intermédiaire : ces critères ; depuis le formulaire : sortie de l'application. Pas d'horodatage du flow (UX-9 refusé).
- **M4. « Générer un autre flow » et « Modifier les critères » comme sur le site** (G15) : mêmes critères ; « Le même flow est ressorti… ».
- **M5. Échecs expliqués comme sur le site, sans « Voir le catalogue »** (G17, Q213) : critères trop restrictifs et pistes ; catalogue insuffisant (message seul).
- **M6. Injoignable : message, réessai, et le flow affiché n'est jamais perdu** (Q216) : « Impossible de générer le flow. Vérifie ta connexion Internet, puis réessaie. » ; réessai réussi ; « Générer un autre flow » hors ligne : « Throne → Bird » reste présenté.
- **M7. Critères comme sur le site, saisis au compteur et aux boutons radio** (K9, Q217, Q221, UX-11) : génération avec plafonds et « lunaire » ; toutes les étiquettes dans les deux groupes ; exclusion mutuelle « (demandée) » / « (exclue) » ; étiquettes non chargées : génération sans étiquette ; compteur − / + (élément réglable), « − » désactivé à 1, « + » à 10 ; plafonds en boutons radio ; seul « Générer un flow » lance le tirage (test unitaire).
- **M8. Barre basse fixe sous le flow : « Modifier les critères » à gauche, « Générer un autre flow » à droite** (AY-2, UX-10). Actions couvertes par M4 ; placement vérifié par tests unitaires et revue des captures.
- **M9. Après un nouveau tirage, un message éphémère propose « Revenir au flow précédent », qui rétablit le flow d'avant et ses critères** (AY-2, UX-10). Règles testables retenues par le bdd-analyst : un nouveau tirage est un flow généré qui remplace le flow présenté (« Générer un autre flow », ou « Générer un flow » après « Modifier les critères ») ; un seul flow précédent, plus proposé une fois rétabli (ni retour vers l'autre) jusqu'au tirage suivant ; rien n'est proposé si le même flow est ressorti ou si le tirage échoue ; le message disparaît après un délai (test unitaire) ou dès que le visiteur modifie les critères ; le flow précédent n'est pas gardé sur l'appareil. Exemples : « Throne → Bird », puis « Throne → Star » : revenir présente « Throne → Bird » ; « Throne → Bird » sans « lunaire », puis « Bird → Folded Leaf » avec « lunaire » : revenir rétablit aussi « sans lunaire » ; après le retour, plus de proposition ; même flow ressorti : pas de proposition ; « Modifier les critères » : plus de proposition.
- **Non vérifié par Maestro** (tests unitaires, revue des captures) : écran maintenu allumé seulement quand le flow est au premier plan ; texte lisible à 2-3 m (Q215, AY-5) ; thème clair ou sombre du système (AY-6).

**Décisions du porteur du produit (2026-11-19)**
- **Q212** : ouverture sur le dernier flow gardé, sinon sur le formulaire ; pas de compte ; « AcroFunJam » visible ; navigation prête pour d'autres écrans.
- **Q213** : noms de poses en texte simple, pas de « Voir le catalogue », **provisoirement**, jusqu'à la story « catalogue en lecture sur mobile ».
- **Q214 + AY-4** : flow et critères gardés sur l'appareil, lisibles hors ligne, descriptions comprises (un scénario) ; retour arrière depuis le flow = formulaire avec ses critères, depuis le formulaire = sortie ; pas d'horodatage (UX-9 non).
- **Q215 + AY-5** : écran maintenu allumé seulement quand le flow est au premier plan ; texte lisible à 2-3 m ; pas de scénario Maestro.
- **Q216** : pas de génération hors ligne dans la 9b (story ultérieure).
- **AY-2, UX-10** : nouvelles règles M8 et M9.
- **AY-3, UX-14** : rappel du spotter au-dessus de l'étape 1, non repliable, texte de la story 9.
- **AY-7** : pas de consigne « Pose ton téléphone hors du tapis ».
- **Q221 + UX-11** : compteur − / + (élément réglable, − désactivé à 1, + à 10), plafonds en boutons radio ; seul « Générer un flow » lance le tirage.
- **Q217, Q219, Q222, AY-6, UX-13** : recommandations acceptées (étiquettes non chargées comme UX-6, une étiquette retirée depuis des critères gardés donne le message du site ; aucune connexion ; libellés du site partagés par `core/presentation` (ADR 0021), aucun « site » dans les textes ; thème du système ; « AcroFunJam » en en-tête).
- **Q218, Q220** : adresse de l'API par variable de configuration par profil de build ; Maestro sur l'API réelle avec un catalogue préparé par script, « injoignable » par une adresse qui ne répond pas. **ADR à rédiger** avant l'implémentation.
- **Hors 9b** : « étape en cours » (AY-1, UX-12), story dédiée juste après la 9b ; trio et échange de rôles : hors périmètre.

**Questions ouvertes restantes** (non bloquantes, à trancher avec l'ux-expert pendant l'implémentation)
- **Q223** Texte et durée du message éphémère qui propose « Revenir au flow précédent » (M9).

**Ordre d'implémentation conseillé**
1. Prérequis : ADR Q218 / Q220 (adresse de l'API, données Maestro).
2. M1 (ouverture sur le générateur, en-tête, présélection), M2 (étapes depuis la pose de départ, rappel du spotter, résumé).
3. M6 (injoignable, réessai), M5 (trop restrictifs, catalogue insuffisant).
4. M4 et M8 (autre flow, même flow, modifier, barre basse), M3 (réouverture, hors ligne, retour arrière).
5. M9 (revenir au flow précédent : retour, critères rétablis, plus de proposition, même flow, modifier).
6. M2 détails (difficultés et étiquettes, description, washing machine), M7 (compteur, étiquettes), puis M5 pistes.

### Story 10 « Photos des poses » (validée le 2026-11-20, révisée le 2026-11-26 : texte alternatif facultatif)
Carte d'example mapping du 2026-11-20 (bdd-analyst), relue par l'expert acroyoga (AY-8 à AY-15) et l'ux-expert (UX-15 à UX-29), **validée le 2026-11-20 par le porteur du produit**. Demande d'origine : « J'aimerais bien qu'on puisse ajouter des photos et vidéos », sans préciser à quoi, qui ni comment. Q224 : les **photos des poses, téléversées**, d'abord (les liens vidéo des transitions deviennent la story 12). Le porteur du produit a tranché explicitement la source des photos, la case des droits, le crédit, la vignette et les photos trop lourdes ; **toutes les autres recommandations (Q246 à Q269, AY-8 à AY-15, UX-15 à UX-29) sont acceptées**. Scénarios (tous `@wip`, pas encore implémentés) : `specs/features/catalogue/ajouter-des-photos-a-une-pose.feature` (A) et `specs/features/catalogue/consulter-les-photos-des-poses.feature` (C). Contexte Catalogue, cibles @api et @web (pas de mobile, Q263). **Prérequis : l'ADR de stockage des photos** (liste ci-dessous).

**Décisions du porteur du produit (2026-11-20)**
1. **Source des photos** : l'équipe **et** la communauté. La charte des photos et la case des droits s'appliquent à toutes. Dans la story 10, seuls les validateurs et les administrateurs ajoutent (Q246) ; la communauté propose avec la story 11.
2. **Case des droits** : **une seule case**, deux engagements et les mineurs, **jamais cochée par défaut** : « Je confirme que l'auteur de la photo a autorisé sa publication sur AcroFunJam, que chaque personne photographiée l'a acceptée, et qu'aucune personne mineure n'y est reconnaissable. » Aide : « AcroFunJam garde ta confirmation avec la photo (ton compte et la date). » On dit « personnes photographiées », jamais « personnes reconnaissables » ni « modèles ».
3. **Crédit** : **l'auteur de la photo seulement**, obligatoire, présenté « Photo : Léa Martin » ; un pseudonyme ou un collectif est accepté ; « inconnu » est refusé (règle portée par le domaine). Les personnes photographiées restent anonymes.
4. **Vignette** : **petite vignette carrée à côté du nom**, dans la ligne du haut de la carte d'une pose ; pas d'espace réservé sans photo ; décorative pour les lecteurs d'écran ; cadrage qui ne coupe pas les poses verticales (ui-designer).
5. **Photo trop lourde** : **le site la réduit avant l'envoi** (JPEG, environ 2400 pixels sur le plus grand côté) quand le navigateur sait la lire, au lieu de la refuser. La limite de 10 Mo reste celle de l'API, et celle du site pour ce qu'il ne sait pas réduire (par exemple une photo HEIC hors Safari). À confirmer dans l'ADR.
6. Toutes les autres recommandations de l'analyse et des deux relecteurs sont acceptées (voir les questions tranchées).

**Charte des photos** (expert acroyoga, AY-8 à AY-15 ; règles de validation, non vérifiées par AcroFunJam ; à reprendre plus tard dans la charte de validation)
- **Photo principale** : vue de profil, base et flyer entiers. Une photo spectaculaire ne devient pas la photo principale.
- **Ce qu'on montre** : la pose **tenue** (ni l'entrée ni la sortie), les **prises** visibles, le sol visible, un fond lisible.
- **Qui** : deux personnes seulement. Un spotter est admis s'il ne masque ni les prises ni l'alignement, et le texte alternatif le mentionne. Pas de trio. Aucune autre personne reconnaissable à l'arrière-plan (sinon, recadrer).
- **Tenue et sécurité** : une tenue qui ne découvre rien dans les inversions ; un sol adapté, un alignement correct, pas de mise en scène risquée.
- **Bonne fiche** : une variante (High Bird) va sur la fiche de sa propre pose, pas sur celle de Bird.
- **Droits** : une photo de festival ou trouvée en ligne n'est pas libre pour autant. **Une seule demande de retrait suffit**, qu'elle vienne de la base ou du flyer.
- **Texte alternatif** : un modèle en quatre parties : position de la base, prises, orientation du flyer, vue (« vue de profil »).
- **Avertissement de responsabilité** : il reste visible avant ou à côté des photos sur la page d'une pose.

**Découpage de la demande** (Q224 tranchée : photos des poses d'abord)
- **10. Photos des poses** (cette story) : un validateur ou un administrateur téléverse directement des photos d'une pose publiée, avec un texte alternatif, un crédit et la confirmation des droits ; il en choisit la principale, qui devient la vignette de la pose dans le catalogue (candidate depuis la story 1) ; il les décrit de nouveau ou les retire. Tout visiteur les voit sur la page de la pose.
- **11. Proposer des photos d'une pose** : un utilisateur propose une photo pour une pose publiée, ou en joint à sa proposition de pose ; un validateur l'accepte ou la refuse ; nouveau type dans la file de validation et « Mes propositions » (ADR 0027) ; publication directe pour un validateur ou un administrateur ; modération des photos venues d'utilisateurs.
- **Transverse, avant la story 11 : « Signaler un contenu ou demander son retrait »** (droit à l'image, droits d'auteur, RGPD), ouverte aussi aux personnes non inscrites.
- **12. Vidéos des transitions** (ancienne « Lier des vidéos à une transition » ; carte réécrite le 2026-11-26 après le changement de cap : vidéos téléversées et stockées ; section « Story 12 » ci-dessous), puis **12b** proposer une vidéo, **12c** vidéos des poses, **12d** vidéos dans le flow généré et l'application, **12e** couper une vidéo sur le site (facultatif).
- **13. Photos dans le flow généré et dans l'application** : la photo principale de chaque pose dans les étapes du flow, sur le site et dans l'application, gardée avec le flow pour la consultation hors ligne ; à articuler avec la story « catalogue en lecture sur mobile » (Q213).
- **14. Photos des transitions** (une ou plusieurs photos du passage, positions de passage comprises, décision 2).
- ~~**Hors périmètre durable** : vidéos téléversées dans AcroFunJam (stockage, transcodage, bande passante, modération).~~ Renversé le 2026-11-26 par le porteur du produit : les vidéos sont téléversées et stockées (story 12, décision 1).

**Story** : en tant que validateur ou administrateur, je téléverse directement des photos d'une pose publiée, chacune avec un texte alternatif et le crédit de son auteur, en confirmant que l'auteur en a autorisé la publication, que chaque personne photographiée l'a acceptée et qu'aucune personne mineure n'y est reconnaissable ; je choisis la photo principale, je corrige leurs descriptions et je les retire au besoin ; tout visiteur voit la photo principale de chaque pose dans le catalogue et toutes ses photos sur la page de la pose, afin de reconnaître une pose d'un coup d'œil.

**Existant** :
- le glossaire définit déjà **Photo** (« Image illustrant une pose ou une transition. Un élément peut en avoir plusieurs. », contextes Catalogue et Contribution ; synonymes interdits « image », « illustration », « média ») ;
- la carte des contextes prévoit un port `IPhotoStorage` (stockage blob, « pas un contexte métier ») et une commande `AttachPhotos` du Catalogue, **sans ADR** ; il n'existe aujourd'hui **aucun stockage de fichiers**, et l'hébergement de production n'est pas décidé ;
- la carte d'une pose prévoit « aucun espace réservé tant qu'il n'y a pas de photo » (`docs/design/composants/carte-pose.md`) ;
- l'étiquetage direct d'une pose (story 9a) change sa version et est bloqué par une modification en attente ; les photos s'en écartent (Q264) ;
- la limite de taille du corps des requêtes est reportée depuis la story 3.

**Règles et exemples** (A = `ajouter-des-photos-a-une-pose.feature`, C = `consulter-les-photos-des-poses.feature`). Sauf mention, une photo est ajoutée avec un texte alternatif, un crédit et la confirmation des droits.
- **R1. Un validateur ou un administrateur ajoute directement une photo à une pose publiée, qui la présente aussitôt** (A).
  - Bruno (validateur), puis Paul (administrateur), ajoutent à Bird « une photo JPEG de 2 Mo de 1600×1200 », texte alternatif « Bird : la base, allongée sur le dos, a les pieds sur les hanches du flyer ; mains dans les mains ; le flyer, face au sol, à l'horizontale ; vue de profil. », crédit « Léa Martin » : la page de Bird la présente.
- **R2. Seul un validateur ou un administrateur gère les photos d'une pose** (A).
  - Alice (utilisatrice) : ajout à Throne et retrait refusés (elle proposera des photos avec la story 11). Un visiteur : il faut être connecté. Un compte supprimé : comme une session expirée (story 3, sans scénario dédié).
- **R3. Seule une pose publiée reçoit une photo** (A) : pose inconnue, introuvable. Une proposition de pose en attente n'en reçoit pas (story 11, Q265).
- **R4. Une photo est un fichier JPEG, PNG, WebP ou HEIC, reconnu à son contenu** (A).
  - Acceptés : JPEG, PNG, WebP, HEIC (photos des iPhone, converties à l'arrivée), de 2 Mo en 1600×1200.
  - Impossibles : un GIF animé, un document PDF, une vidéo MP4, un fichier texte nommé « folded-leaf.jpg » ; aucun fichier.
- **R5. L'API accepte une photo de 10 Mo au plus ; le site réduit avant l'envoi une photo plus lourde qu'il sait lire** (A ; décision 5, à confirmer dans l'ADR).
  - API : 10 Mo en 4000×3000, acceptée ; 12 Mo en 6000×4000, impossible.
  - Site : une photo JPEG de 12 Mo de 6000×4000 est réduite (JPEG, environ 2400 pixels sur le plus grand côté), puis ajoutée ; une photo HEIC de 12 Mo que le navigateur ne sait pas lire est signalée dès le choix.
- **R6. Une photo mesure au moins 800 pixels sur son plus petit côté, sans maximum** (A) : 1200×800, 800×1200 et 6000×4000 acceptées ; 1200×799 impossible. Sur le site, vérifié dès le choix quand le navigateur sait lire la photo, après l'envoi sinon.
- **R7. Le texte alternatif est obligatoire, sans espaces superflus, et compte au plus 200 caractères** (A). La charte en donne le modèle en quatre parties : position de la base, prises, orientation du flyer, vue.
  - « Folded Leaf : la base, allongée sur le dos ;   ses pieds dans les plis de l'aine du flyer ; le flyer replié, buste relâché vers le sol ; vue de profil. » entouré d'espaces : normalisé. 200 caractères : accepté ; 201 : impossible. Absent, ou fait seulement d'espaces : obligatoire.
- **R8. Le crédit nomme l'auteur de la photo : obligatoire, sans espaces superflus, 100 caractères au plus ; un pseudonyme ou un collectif est accepté, « inconnu » est refusé** (A ; décision 3). Les personnes photographiées ne sont pas nommées.
  - « Léa   Martin » → « Léa Martin » ; « Lulu Acro » (pseudonyme) et « Collectif AcroLyon » acceptés ; « Inconnu » et « auteur inconnu » refusés (comparés avec la clé de comparaison du nom ; liste exacte à fixer par le domain-expert) ; absent : obligatoire ; 101 caractères : impossible.
- **R9. Ajouter une photo exige une confirmation, une seule case jamais cochée par défaut** (A ; décision 2) : « Je confirme que l'auteur de la photo a autorisé sa publication sur AcroFunJam, que chaque personne photographiée l'a acceptée, et qu'aucune personne mineure n'y est reconnaissable. » La confirmation est gardée avec la photo (le compte et la date), jamais présentée.
  - Sans confirmation : impossible. Bruno ajoute le 2026-11-21 une photo de Bird : la confirmation de Bruno, du 2026-11-21, est gardée.
  - Sur le site, la case n'est pas cochée à l'ouverture ; aide « AcroFunJam garde ta confirmation avec la photo (ton compte et la date). ».
- **R10. AcroFunJam retire toutes les métadonnées d'une photo et la présente redressée** (A).
  - Une photo de Reverse Bird avec une position GPS et le modèle de l'appareil : la photo présentée ne contient aucune métadonnée.
  - Une photo 4000×3000 marquée « à pivoter de 90° » (prise en portrait par un téléphone) : présentée en portrait.
- **R11. Une pose a au plus 5 photos** (A) : une sixième pour Bird, impossible ; retirer « Bird vue de face » libère une place pour « Bird vue de côté ».
- **R12. Les photos d'une pose sont présentées dans l'ordre où elles ont été ajoutées ; la première est la photo principale, et un validateur peut en choisir une autre, qui passe en premier** (A).
  - « Bird vue de face », puis « Bird vue de côté » : la principale est « Bird vue de face ». Paul choisit « Bird vue de côté » : elle passe en premier.
  - Retirer la photo principale fait de la suivante la photo principale.
- **R13. Un validateur ou un administrateur retire une photo, immédiatement, sans motif ni historique** (A).
  - Paul retire « Throne vu de côté » : la page de Throne ne présente plus de photo, et la photo n'est plus accessible, même par son adresse. Retirer une photo déjà retirée : impossible.
- **R14. Un validateur ou un administrateur change le texte alternatif et le crédit d'une photo** (A), avec les mêmes règles qu'à l'ajout ; changer de fichier, c'est retirer, puis ajouter.
  - « Photo de Folded Leaf » corrigé en « Folded Leaf : la base, allongée sur le dos ; ses pieds dans les plis de l'aine du flyer ; le flyer replié, buste relâché vers le sol ; vue de profil. » ; un texte fait seulement d'espaces : impossible ; crédit « Lea Martin » corrigé en « Léa Martin ».
- **R15. Ajouter une photo ne change pas la pose** (A, Q264) : sa version reste la même, et l'ajout reste possible quand une modification de la pose est en attente.
  - Alice a proposé de modifier Reverse Bird : Bruno y ajoute une photo. Alice a commencé à modifier Reverse Bird, Bruno ajoute entre-temps une photo : la modification d'Alice reste recevable.
  - Reverse Bird renommée « Reverse Bird (L-base) » garde ses photos.
- **R16. La carte d'une pose du catalogue présente sa photo principale en petite vignette carrée, à côté du nom** (C ; décision 4).
  - Bird présentée avec la vignette de « Bird vue de face » ; Throne, sans photo, sans vignette ni espace réservé.
  - La vignette est décorative pour les lecteurs d'écran, qui lisent déjà le nom de la pose. Cadrage qui ne coupe pas les poses verticales (ui-designer, sans scénario).
  - **Vignette du catalogue : à revoir avec de vraies photos** (remarque du porteur du produit, 2026-11-20).
- **R17. La page d'une pose présente toutes ses photos, la principale en premier, chacune avec « Photo : <crédit> »** (C ; Q261, UX-15, **révisée le 2026-11-20 par le porteur du produit**).
  - **En tête du corps de la page, seule la photo principale** (bloc « Photo de Bird », intitulé à confirmer par l'ux-expert).
  - Sous elle, quand il y a d'autres photos, un lien « Voir les 2 autres photos » (« Voir l'autre photo » s'il n'y en a qu'une), qui descend vers la section **« Autres photos de Bird », tout en bas de la page, après les transitions**.
  - Exemples. Bird a 3 photos : « Bird vue de profil » (Léa Martin) en tête, « Voir les 2 autres photos », puis « Bird vue de face » (Hugo Bernard) et « Bird, les prises » (Lulu Acro) dans « Autres photos de Bird ». Throne a 1 seule photo : pas de lien, pas de section du bas pour un visiteur.
  - Pour un visiteur, une pose sans photo (Folded Leaf) ne présente rien : ni photo, ni section, ni message.
  - L'API présente toujours toutes les photos dans l'ordre (la principale en premier). La séparation haut / bas relève du site.
  - L'avertissement de responsabilité reste visible avant ou à côté de la photo principale (AY ; règle d'interface, revue des captures).
- **R18. Sur le site, un visiteur agrandit une photo et passe de l'une à l'autre parmi toutes les photos de la pose, principale comprise** (C ; UX) :
  - dialogue « Photo 2 sur 3 de Bird », avec « Fermer », « Photo précédente », « Photo suivante » ;
  - Échap ferme ;
  - l'adresse de la page porte la photo agrandie (`?photo=2`), si bien que revenir en arrière (le retour du téléphone) ferme l'agrandissement ;
  - depuis la photo principale, en haut, « Photo suivante » mène aux photos de la section du bas.
- **R19. Sur le site, un validateur ou un administrateur gère les photos depuis la page de la pose** (A ; UX-15 à UX-29) :
  - **où se trouve la gestion** (révisé le 2026-11-20) : le pied de gestion de la photo principale reste sous elle, en haut. Celui des autres photos, l'invitation « Ajouter une photo » et le repère « 2 photos sur 5 » sont dans la section du bas, « Autres photos de Bird ». Pour un validateur, cette section existe dès que la pose a une photo, même sans autre photo, pour porter l'invitation (interprétation de l'analyse, à confirmer par l'ux-expert) ;
  - **pose sans photo** : l'invitation reste en haut, à la place de la photo principale : « Throne n'a pas encore de photo. » et « Ajouter une photo » (nom accessible « Ajouter une photo de Throne ») ; jamais pour un utilisateur ;
  - **maximum** : à 5 photos, la section du bas indique « Bird a déjà 5 photos, le maximum. Retire une photo pour en ajouter une autre. », sans bouton ; le bouton revient quand on retire la 5e ;
  - **page dédiée** `/poses/:id/ajouter-une-photo`, titre « Ajouter une photo de Throne » : Photo (depuis l'appareil photo ou la photothèque, avec un aperçu), Texte alternatif, Crédit (libellés gardés, aides de l'ux-expert, UX-21, ci-dessous), la case des droits, « Ajouter la photo » et « Annuler » ; quitter avec une saisie demande « Abandonner cette photo ? Ta saisie sera perdue. » (« Abandonner » / « Continuer l'ajout ») ;
  - **aides des champs** (UX-21), aussi pour « Modifier » :
    - Texte alternatif : « Décris la pose pour qui ne voit pas la photo : ce que font la base et le flyer. Inutile d'écrire « Photo de ». Si la pose a plusieurs photos, précise l'angle (vue de côté, détail des prises). » ; exemple : « Bird : la base, allongée sur le dos, a les pieds sur les hanches du flyer, face au sol à l'horizontale, bras écartés. » ;
    - Crédit : « Le nom de la personne qui a pris la photo, présenté sous elle : « Photo : Léa Martin ». Si tu l'as prise toi-même, écris ton nom. » ;
  - **contrôles** : format, poids et dimensions vérifiés dès le choix quand le navigateur sait lire la photo, après l'envoi sinon ; une photo trop lourde qu'il sait lire est réduite avant l'envoi (R5) ; progression de l'envoi, avec « Annuler l'envoi » ;
  - **erreurs** (UX-20), qui conservent toujours la saisie, case des droits comprise : « Choisis une photo. » ; « Ce fichier n'est pas une photo JPEG, PNG, WebP ou HEIC. Choisis une autre photo. » ; « Cette photo mesure 1200 × 799 pixels : il faut au moins 800 pixels sur le plus petit côté. Choisis une photo plus grande. » ; « Décris la photo : le texte alternatif est obligatoire. » ; « Indique le crédit de la photo : le nom de la personne qui l'a prise. » ; « Confirme tes droits sur la photo et l'accord des personnes photographiées. » ; « La photo n'a pas pu être envoyée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie. » ; session expirée : « Ta session a expiré. Connecte-toi de nouveau, puis envoie la photo. » ;
  - **après l'ajout** : retour à la page de la pose, annonce « Photo ajoutée à Throne. » ;
  - **sous chaque photo** : « Choisir comme photo principale », « Modifier » (texte alternatif et crédit, sur place), « Retirer » ; noms accessibles suffixés du texte alternatif ; repère « Photo principale », visible des validateurs et des administrateurs seulement ;
  - **retrait** : confirmation « Retirer cette photo de Throne ? », avec sa conséquence : pour la photo principale, « La photo suivante deviendra la photo principale et la vignette du catalogue. » ; pour la dernière, « Throne n'aura plus de photo. ».

**Ce que l'ADR de stockage des photos devra trancher** (à rédiger avant l'implémentation ; les scénarios n'en dépendent pas)
- **Où stocker** : stockage objet (compatible S3, Azure Blob), disque du serveur, ou base PostgreSQL, derrière le port `IPhotoStorage` de la carte des contextes ; lien avec l'hébergement de production, encore non décidé ; sauvegardes.
- **Comment servir** : adresses publiques ou signées, adresses non devinables, CDN, en-têtes de cache, politique de sécurité du contenu (`img-src`) ; accès refusé dès le retrait (R13), y compris dans les caches.
- **Tailles générées** : vignette du catalogue, taille de la page d'une pose, taille agrandie ; formats de sortie (WebP, AVIF, JPEG de repli), images adaptées à l'écran (`srcset`) ; cadrage de la vignette.
- **Traitement à l'arrivée** : bibliothèque d'images (ImageSharp, SkiaSharp, libvips…) et sa licence ; **décodage et conversion du HEIC** (faisabilité, licence : condition de Q254) ; reconnaissance du format au contenu ; suppression de toutes les métadonnées et application de l'orientation ; conservation ou non du fichier d'origine (recommandation Q258 : non) ; protection contre les fichiers piégés (bombes de décompression, dimensions extrêmes) ; éventuelle analyse antivirus.
- **Téléversement** : par l'API (multipart) ou direct vers le stockage (adresse pré-signée) ; **limite de taille du corps des requêtes** (Kestrel, proxy inverse), reportée depuis la story 3 ; traitement synchrone ou en tâche de fond ; progression et annulation de l'envoi.
- **Réduction par le site** (décision 5) : confirmer la réduction avant l'envoi (JPEG, environ 2400 pixels sur le plus grand côté, qualité), les formats que les navigateurs savent lire (HEIC hors Safari), et la cohérence avec les tailles générées.
- **Cohérence** entre la base et les fichiers : fichier téléversé sans photo enregistrée (orphelin), photo enregistrée sans fichier, suppression effective et son délai ; concurrence de deux ajouts sur une pose qui a 4 photos (maximum de 5, sous le verrou `pose:<id>` ou autrement).
- **Modèle** (avec le domain-expert) : photos dans l'agrégat `Pose` ou agrégat distinct (`PosePhotos`) ; événements ; contrat HTTP (photos dans `GET /catalog/poses` et `GET /catalog/poses/{id}`, ajout, retrait, photo principale, texte alternatif et crédit).
- **Tests** : faux du port pour les specs @api, vrai stockage en intégration (Testcontainers : RustFS, ADR 0039), fixtures des scénarios (« une photo JPEG de 2 Mo de 1600×1200 », HEIC, photo avec GPS, photo à pivoter), API simulée pour @web.
- **Coûts** : volume et bande passante attendus (au plus 5 photos par pose, nombre de poses), purge.

**Questions tranchées** (toutes le 2026-11-20 par le porteur du produit ; recommandations de l'analyse acceptées sauf mention)
- **Q224 Première story.** *Tranchée : les photos des poses, téléversées* (contre la recommandation initiale, les liens vidéo des transitions, devenus la story 12).
- **Q246 Qui ajoute ?** *Tranchée : validateurs et administrateurs, directement, dans la story 10 ; la communauté propose avec la story 11* (décision 1 : l'équipe et la communauté sont les sources des photos). Options écartées : propositions des utilisateurs dès la story 10, les deux d'un coup.
- **Q247 Capacité.** *Tranchée : nouvelle capacité « gérer les photos » (`manage-photos`)*, pour les validateurs et les administrateurs. Conséquence : le scénario des capacités de `identite/comptes-et-roles.feature` est révisé (`@wip` le temps de la story, comme pour la story 8 ; fait le 2026-11-20 par le domain-expert : « gérer les photos » entre « gérer les étiquettes » et « gérer les rôles »).
- **Q248 Nombre maximal.** *Tranchée : 5 photos par pose.*
- **Q249 Ordre et photo principale.** *Tranchée : ordre d'ajout, la première est la principale, un validateur en choisit une autre, qui passe en premier ; pas de réordonnancement libre.*
- **Q250 Vignette.** *Tranchée (décision 4) : petite vignette carrée à côté du nom, dans la ligne du haut de la carte ; pas d'espace réservé ; décorative ; cadrage qui ne coupe pas les poses verticales (ui-designer).*
- **Q251 Texte alternatif.** *Tranchée : obligatoire, espaces superflus retirés, 200 caractères au plus, non affiché comme légende ; modèle en quatre parties de la charte (AY).* Libellé « Texte alternatif » gardé, aide de l'ux-expert (UX-21).
- **Q252 Crédit.** *Tranchée (décision 3) : l'auteur de la photo seulement, obligatoire, 100 caractères au plus, « Photo : Léa Martin » ; pseudonyme ou collectif acceptés, « inconnu » refusé ; personnes photographiées anonymes.* Libellé « Crédit » gardé (UX-21).
- **Q253 Droits et accord.** *Tranchée (décision 2) : une seule case, jamais cochée par défaut, au libellé de la décision 2, avec son aide ; gardée avec le compte et la date.*
- **Q254 Formats.** *Tranchée : JPEG, PNG, WebP et HEIC, reconnus au contenu ; HEIC sous réserve de faisabilité (ADR) ; pas de GIF.*
- **Q255 Poids.** *Tranchée : 10 Mo pour l'API ; le site réduit avant l'envoi une photo plus lourde qu'il sait lire (décision 5, à confirmer dans l'ADR).*
- **Q256 Dimensions.** *Tranchée : au moins 800 pixels sur le plus petit côté, sans maximum ; contrôle dès le choix sur le site quand il sait lire la photo (UX).*
- **Q257 Métadonnées.** *Tranchée : toutes retirées, orientation appliquée.*
- **Q258 Fichier d'origine.** *Tranchée : jamais présenté ni gardé ; seules les tailles générées (ADR).*
- **Q259 Retrait.** *Tranchée : immédiat, sans motif ni historique, avec confirmation et sa conséquence (UX) ; plus accessible par son adresse ; la suivante devient principale.*
- **Q260 Modifier.** *Tranchée : texte alternatif et crédit modifiables sur place ; l'ordre par la seule photo principale ; changer de fichier = retirer, puis ajouter.*
- **Q261 Page d'une pose.** *Tranchée (UX-15), puis révisée le 2026-11-20 par le porteur du produit :*
  - *seule la photo principale en tête du corps de la page ;*
  - *lien « Voir les 2 autres photos » (« Voir l'autre photo ») vers la section « Autres photos de Bird », tout en bas de la page, après les transitions ;*
  - *crédit sous chaque photo ;*
  - *agrandissement en dialogue sur toutes les photos ;*
  - *gestion de la principale en haut, des autres photos et de l'ajout en bas (en haut pour une pose sans photo) ;*
  - *avertissement de responsabilité visible avant ou à côté de la photo principale (AY).*
- **Q262 Flow généré.** *Tranchée : hors story 10 (story 13).*
- **Q263 Application mobile.** *Tranchée : hors story 10 (story 13, avec le hors ligne).*
- **Q264 Pose supprimée, renommée, modifiée.** *Tranchée : les photos suivent la pose ; elles seront retirées avec elle quand le retrait d'une pose existera ; ajouter une photo ne change pas la version de la pose et reste possible pendant une modification en attente.*
- **Q265 Photo d'une proposition de pose.** *Tranchée : non (story 11).*
- **Q266 Modération.** *Tranchée : charte des photos (AY-8 à AY-15), sans détection automatique ; la modération des photos de la communauté relève de la story 11.*
- **Q267 Demande de retrait.** *Tranchée : adresse de contact sur le site avant la mise en production (sans scénario) ; une seule demande, de la base ou du flyer, suffit (AY) ; story transverse « Signaler un contenu ou demander son retrait » avant la story 11.*
- **Q268 Même photo deux fois.** *Tranchée : aucune règle.*
- **Q269 Vocabulaire.** *Tranchée :* texte alternatif, crédit (de l'auteur de la photo), photo principale, vignette, confirmation des droits, personnes photographiées (jamais « modèles »), ajouter / retirer une photo, gérer les photos ; « prise » proposé au glossaire ; « trio » écarté (hors catalogue). Identifiants de code : domain-expert.

**Termes du glossaire** : validés : Photo (précisée), Texte alternatif, Crédit, Photo principale, Vignette, Confirmation des droits, Personnes photographiées, Ajouter / retirer une photo, Gérer les photos ; **proposé au domain-expert** : Prise (point de contact). Identifiants de code de ces termes : domain-expert, avec l'ADR.

**Modèle du domain-expert (2026-11-20)** (identifiants : glossaire, section « Photos des poses » ; relations : `context-map.md`)
- **Agrégat `PosePhotos`**, un par pose publiée, distinct de `Pose` : il garantit le maximum de 5, la photo principale (`MainPhotoId`, enregistrée) et l'ordre de présentation (la principale, puis les autres dans l'ordre d'ajout : choisir C parmi A, B, C donne C, A, B ; puis choisir B donne B, A, C). Ajouter, retirer, corriger ou choisir ne change jamais la version de la pose (R15) ; verrou propre `pose-photos:<id>`.
- **Crédit qui ne nomme personne** (R8, liste fixée) : refusé si sa clé de comparaison (celle du nom d'une pose) est exactement « inconnu », « inconnue », « auteur inconnu », « auteure inconnue », « autrice inconnue », « photographe inconnu », « photographe inconnue », « anonyme », « unknown » ou « anonymous » ; un crédit sans lettre ni chiffre vaut absence de crédit. « Anonyme » et les équivalents anglais étendent la décision 3 (même raison : sans auteur connu, pas d'autorisation à confirmer) ; le porteur du produit peut les retirer. Le site ne répète pas cette liste : l'API la porte, le site présente son refus sous le champ « Crédit » (libellé proposé à l'ux-expert : « Le crédit doit nommer la personne qui a pris la photo. Si tu ne sais pas qui l'a prise, n'ajoute pas cette photo. »).
- **10 Mo** = 10 Mio (10 485 760 octets), même constante pour l'API et le site, à confirmer par l'ADR (marge de la limite du corps des requêtes multipart).
- **Réduction par le site** : vers 2400 pixels sur le plus grand côté, **sans jamais descendre sous 800 pixels sur le plus petit** (un panorama de 20000×900 garde 800 pixels de haut) ; jamais d'agrandissement.
- **Ports techniques** : `IPhotoProcessor` (constate format, dimensions ; produit les tailles générées sans métadonnées), `IPhotoStorage`, `IPhotoAddresses` ; le domaine décide seul (formats, poids, dimensions). Specs @api d'abord avec des faux, puis les adaptateurs choisis par l'ADR.

**Hors périmètre** : proposer une photo (utilisateur), photo d'une proposition de pose ; photos des transitions ; photos dans le flow généré ; écran mobile, consultation hors ligne ; réordonner librement ; signalement d'un contenu ; vidéos.

**Ordre d'implémentation conseillé** (après l'ADR de stockage)
1. API : R1 avec une photo JPEG, R3, puis R2 (droits, visiteur).
2. API : R17 (page d'une pose), R16 (vignette du catalogue).
3. API : R7, R8, R9 (texte alternatif, crédit, confirmation des droits).
4. API : R4, R5, R6 (format, poids, dimensions), puis R10 (métadonnées, orientation).
5. API : R11, R12 (maximum, photo principale), R13 (retrait), R14 (modifier), R15 (indépendance vis-à-vis des modifications).
6. Site, consultation : R16 (vignette), R17 (section des photos), R18 (agrandissement).
7. Site, gestion (R19) : section et invitation, page dédiée et ajout, contrôles dès le choix et réduction, erreurs et incidents (injoignable, session expirée), photo principale, modifier, retrait.

**Décisions du porteur du produit (2026-11-23), après les revues de clôture**
- **Stockage** : RustFS (compatible S3) en local et dans les tests, MinIO ne publiant plus ses images (ADR 0039, écarts).
- **Crédit refusé** : « Le crédit doit nommer la personne qui a pris la photo. Si tu ne sais pas qui l'a prise, n'ajoute pas cette photo. », affiché sous le champ « Crédit ».
- **Session expirée pendant l'ajout** : « Ta session a expiré. Connecte-toi de nouveau, puis choisis de nouveau la photo. » (le texte alternatif et le crédit restent ; le fichier ne survit pas à la reconnexion).
- **Onglet** : fermer ou recharger la page « Ajouter une photo » avec une saisie en cours demande confirmation (invite native du navigateur), en plus de « Abandonner cette photo ? » dans le site.
- **AVIF** : non accepté (R4), côté API comme côté site.
- Ces décisions remplacent les textes cités plus haut dans cette section.

**Révision du porteur du produit (2026-11-26) : texte alternatif facultatif** (décidée avec la validation de la story 12, où la description d'une vidéo est facultative ; elle prime sur R7, R14, R19, Q251 et l'aide UX-21)
- **R7 révisée. Le texte alternatif est facultatif, sans espaces superflus, et compte au plus 200 caractères** : 200 accepté, 201 impossible, espaces superflus retirés (inchangés) ; **absent, ou fait seulement d'espaces : la photo est ajoutée sans texte alternatif** (n'est plus une erreur). La charte garde son modèle en quatre parties, recommandé.
- **R14 révisée** : le texte alternatif se corrige avec les mêmes règles ; le vider (ou n'y laisser que des espaces) laisse la photo sans texte alternatif.
- **Repli sans texte alternatif (R17, R18)** : sur le site, une photo sans texte alternatif porte un texte généré à partir de la pose et de son rang dans l'ordre de présentation : « Photo 2 de Bird » (« Photo 1 de Bird » pour la principale). L'API ne génère rien : elle présente la photo sans texte alternatif. La **vignette du catalogue reste décorative** (R16 inchangée).
- **Site (R19)** : le message « Décris la photo : le texte alternatif est obligatoire. » disparaît ; libellé du champ et aide à revoir par l'ux-expert (« Texte alternatif (facultatif) » proposé) ; les noms accessibles de « Modifier », « Retirer » et « Choisir comme photo principale » sont suffixés du texte de repli quand la photo n'a pas de texte alternatif.
- Scénarios révisés, livrés le 2026-11-26 : dans `ajouter-des-photos-a-une-pose.feature`, la règle du texte alternatif (« Une photo sans texte alternatif est ajoutée sans texte alternatif », « Un texte alternatif fait seulement d'espaces vaut absence de texte alternatif »), la correction (« Un texte alternatif corrigé fait seulement d'espaces laisse la photo sans texte alternatif ») et le plan « Le site signale un champ manquant » (exemple du texte alternatif retiré ; nouveau scénario @web d'ajout sans texte alternatif) ; dans `consulter-les-photos-des-poses.feature`, une nouvelle règle du repli.
- Glossaire : « Texte alternatif (d'une photo) » révisé (facultatif, repli).

### Story 12 « Vidéos des transitions » (validée le 2026-11-26)
Carte du 2026-11-20 (« Lier des vidéos à une transition » : liens vers YouTube, Vimeo, Instagram), révisée le 2026-11-26, puis **réécrite le même jour** (bdd-analyst) après le **changement de cap du porteur du produit** : les vidéos sont **téléversées et stockées par AcroFunJam**, sur le modèle des photos (story 10, ADR 0039). Relue par l'ux-expert (UX-47 à UX-59), **validée le 2026-11-26 par le porteur du produit** (décisions de validation ci-dessous). Scénarios (tous `@wip`) : `specs/features/catalogue/ajouter-des-videos-a-une-transition.feature` (A) et `specs/features/catalogue/consulter-les-videos-des-transitions.feature` (C). Contexte Catalogue, cibles @api et @web. **Prérequis : un ADR « vidéos des transitions »** (questions techniques ci-dessous) et le modèle du domain-expert (Q290).

**Décisions de validation du porteur du produit (2026-11-26)** (elles priment sur les textes plus bas)
5. **Toutes les recommandations de la carte (Q225 à Q312) et de l'ux-expert (UX-48 à UX-59) sont retenues**, à l'exception de UX-47 / Q302 (décision 6).
6. **Description d'une vidéo, facultative** (UX-47, option (c), Q302 tranchée) : champ « Description de la vidéo », **facultatif**, 300 caractères au plus, espaces superflus retirés (fait seulement d'espaces : absence) ; affichée dans un repli sous la vidéo et reliée au lecteur quand elle existe ; modifiable comme la légende et le crédit. Sans description, la légende reste le nom accessible du lecteur et la seule alternative (avec la description de la transition). Règle **V23**.
7. **Durée** (UX-48) : toute vidéo de **moins de 31 secondes** est acceptée (30,9 s comprise) ; refusée dès 31 s. La durée citée dans les messages est **tronquée** à la seconde (31,7 s : « dure 31 secondes »). Remplace « comptée à la seconde la plus proche » (Q294).
8. **Crédit** (UX-49) : il nomme **à qui appartient la vidéo** (une personne, un duo ou un collectif), et non plus seulement « la personne qui l'a filmée ». Mêmes règles que le crédit d'une photo par ailleurs.
9. **Disposition** (UX-50, option (b)) : dans l'élément de la transition, une **rangée horizontale d'affiches compactes** ; à maquetter (ui-designer, `element-transition.md`). Sans scénario.
10. **Lecteur** (UX-51, UX-53, UX-54, UX-56) : un **bouton de lecture propre au site**, puis le lecteur natif du navigateur une fois lancée ; **une seule vidéo lue à la fois** (en lancer une met en pause l'autre) ; avec la préférence « réduire les animations », une vidéo lancée se lit **une seule fois**, sans boucle ; **aucune mention « sans son »**.
11. **Préparation** (UX-52, UX-59) : le repère « En préparation » se **met à jour sans recharger la page** ; vocabulaire à l'écran : « Vérification de la vidéo… » (pendant les contrôles de l'envoi), « En préparation », « Impossible à préparer ».
12. **Contrôles dès le choix d'une vidéo HEVC** (UX-55) : le site lit l'en-tête MP4/MOV pour connaître durée et dimensions d'une vidéo qu'il ne sait pas lire, **si l'ADR juge cette lecture fiable** ; sinon, contrôles après l'envoi.
13. **Retour après l'ajout** (UX-57) : le site revient à la page de la pose, **sur l'élément de la transition**.
14. **Rappel de sécurité** (UX-58) : **avant** les vidéos, dans l'élément de la transition.
15. **Corrections de scénarios de l'ux-expert appliquées** : nom accessible « la transition de Bird vers Star » ; messages exacts ; scénarios HEVC ; vidéo impossible à préparer ; mise à jour sans recharger ; réduction des animations ; une seule vidéo à la fois.

**Décisions du porteur du produit (2026-11-26, à ne pas rouvrir)**
1. **Vidéos stockées seulement** : téléversées dans AcroFunJam, aucun lien vers YouTube, Vimeo ou Instagram. Q226 **renversée** (« lien externe, durablement ») ; Q227, Q228, Q234, Q235 et Q286 **sans objet** ; le « hors périmètre durable : vidéos téléversées » de la story 10 tombe.
2. **30 secondes au plus** par vidéo.
3. **Le son est retiré** (musique protégée).
4. **Seuls les validateurs et les administrateurs ajoutent**, directement ; les utilisateurs proposeront dans la story 12b. Q229 **tranchée**.

**Story** : en tant que validateur ou administrateur, je téléverse directement de courtes vidéos (30 secondes au plus) d'une transition publiée, chacune avec une légende et le crédit de son auteur, en confirmant que l'auteur en a autorisé la publication, que chaque personne filmée l'a acceptée et qu'aucune personne mineure n'y est reconnaissable ; AcroFunJam en retire le son et les métadonnées et la prépare pour le site ; je corrige leur légende et leur crédit, et je les retire au besoin ; tout visiteur les regarde sur la page d'une pose, dans chaque transition qui en part ou qui y arrive. Pourquoi : une transition est un mouvement, qu'une photo montre mal. Suites : **12b** proposer une vidéo (utilisateur), **12c** vidéos des poses, **12d** vidéos dans le flow généré et dans l'application, **12e** couper une vidéo sur le site (facultatif).

**Avis repris** (recommandations, non tranchées)
- **Expert acroyoga** : 3 vidéos par transition (Q232) ; démonstration ou tutoriel dit par la légende (Q231) ; droits : vidéo de l'auteur ou avec son accord, chaque personne filmée d'accord, aucun mineur reconnaissable (Q236) ; retrait sur une seule demande de toute personne reconnaissable (Q237) ; rappel de sécurité « Une vidéo montre une façon de faire ; elle ne remplace ni un cours ni un spotter. » (Q242) ; la vidéo correspond à la variante de la transition (charte, Q291). « Une même vidéo pour plusieurs transitions (enchaînement) » : reconsidéré avec des fichiers (Q233).
- **Expert UX** : gestion dans l'élément de la transition **pour l'invitation, « Modifier » et « Retirer »** ; ajout sur une **page dédiée**, comme une photo, puisqu'il y a un fichier, un aperçu et une progression (Q288 révisée) ; session expirée qui garde la saisie ; focus et libellés à reprendre sur la page « Ajouter une photo ».

**Existant vérifié le 2026-11-26**
- **Photos** (ADR 0039) : téléversement multipart vers l'API ; stockage objet compatible S3 (Cloudflare R2 en production, RustFS en local) ; traitement Magick.NET **synchrone** (1 à 2 s par photo) ; diffusion par l'API (`GET /catalog/photos/{id}/{taille}`, `Cache-Control: private, max-age=31536000, immutable`), qui vérifie la base à chaque lecture ; fichier d'origine jamais gardé ; capacité « gérer les photos » ; case des droits `RightsConfirmation` ; crédit `PhotoCredit` (liste des crédits qui ne nomment personne).
- **Serveur** (ADR 0040) : IONOS, 2 vCPU et 4 Go, partagé par l'API et le site ; une préparation vidéo y prendra des dizaines de secondes de processeur (à mesurer), d'où une préparation en différé (Q298, Q305).
- **Sécurité du contenu** (`deploy/Caddyfile`) : `default-src 'self'` couvre une vidéo servie par l'API (`media-src` hérite de `'self'`) ; l'aperçu local d'une vidéo choisie demande `media-src 'self' blob:` (Q307).
- **Politique de confidentialité** (`PrivacyPolicyPage.tsx`) : photos (crédit, texte alternatif, métadonnées retirées), confirmation des droits, Cloudflare (photos et sauvegardes), « Retirer une photo où tu figures » ; rien sur les vidéos.
- **Élément d'une transition** (`TransitionItem`) : aucun repli ; pied de gestion « Étiqueter ».

**Règles et exemples** (A et C : fichiers ci-dessus ; Alice utilisatrice, Bruno validateur, Paul administrateur ; transition « Pop to Bird » de Throne vers Bird). Sauf mention, une vidéo est ajoutée avec une légende, un crédit et la confirmation des droits.
- **V1. Un validateur ou un administrateur ajoute directement une vidéo à une transition publiée ; elle est présentée une fois prête** (A) : Bruno, puis Paul, ajoutent « une vidéo MP4 de 12 s », légende « Pop to Bird, vue de côté », crédit « Léa Martin » : une fois prête, la page de Throne la présente.
- **V2. Seul un validateur ou un administrateur gère les vidéos** (A ; capacité « gérer les vidéos », Q230) : Alice ne peut ni ajouter ni retirer ; un visiteur doit se connecter.
- **V3. Seule une transition publiée reçoit une vidéo** (A ; Q225, Q244) : transition inconnue, introuvable. Ni pose (12c), ni proposition (12b).
- **V4. Une vidéo est un fichier MP4, MOV ou WebM, reconnu à son contenu** (A ; Q292) : acceptées MP4 (H.264 ou HEVC), MOV d'un iPhone (HEVC), WebM (VP9) ; impossibles : GIF animé, photo JPEG, PDF, fichier texte nommé « pop-to-bird.mp4 » ; aucun fichier.
- **V5. L'API accepte une vidéo de 100 Mo au plus** (A ; Q293) : 100 Mo acceptée, 101 Mo impossible. Le site ne réduit pas une vidéo : il signale le poids dès le choix.
- **V6. Une vidéo dure au moins 2 secondes et moins de 31 secondes ; plus longue, elle est refusée, jamais coupée** (A ; décision 2, Q294, décision 7) : 2 s, 30 s et 30,9 s acceptées ; 31 s et 1 s impossibles ; une vidéo de 31,7 s est signalée « dure 31 secondes ».
- **V7. Une vidéo mesure au moins 480 pixels sur son plus petit côté** (A ; Q295) : 854×480, 480×854 et 3840×2160 acceptées ; 640×360 impossible.
- **V8. AcroFunJam retire le son et toutes les métadonnées d'une vidéo, et la présente redressée** (A ; décision 3, Q257 appliquée) : une vidéo avec de la musique est présentée sans son ; une vidéo d'iPhone avec position GPS et modèle de l'appareil, sans aucune métadonnée ; une vidéo marquée « à pivoter de 90° », en portrait.
- **V9. AcroFunJam présente une vidéo en 720 pixels au plus sur son plus petit côté, sans jamais l'agrandir** (A ; Q296) : 3840×2160 → 1280×720 ; 1080×1920 → 720×1280 ; 854×480 reste 854×480.
- **V10. Une vidéo a pour affiche sa première image** (A ; Q297).
- **V11. Une vidéo n'est présentée aux visiteurs qu'une fois prête ; les validateurs et les administrateurs voient sa préparation** (A ; Q298) : encore en préparation, la page de Throne n'en présente aucune à un visiteur ; prête, elle la présente ; Bruno la voit « En préparation » ; une vidéo endommagée que AcroFunJam n'a pas pu préparer est signalée à Bruno, qui la retire. Le fichier d'origine n'est jamais gardé, préparation réussie ou non (Q301).
- **V12. La légende est obligatoire, sans espaces superflus, et compte au plus 100 caractères** (A ; Q231) : elle dit ce que montre la vidéo, et si c'est une démonstration ou un tutoriel ; elle sert de nom accessible au lecteur ; elle ne nomme pas les personnes filmées. « Pop to Bird,   tutoriel » normalisée ; 100 acceptée, 101 impossible ; absente ou faite d'espaces : obligatoire.
- **V13. Le crédit nomme à qui appartient la vidéo (personne, duo ou collectif), avec les règles du crédit d'une photo** (A ; Q287 révisée, décision 8) : « Léa   Martin » → « Léa Martin » ; « Lulu Acro », « Léa et Hugo » (duo), « Collectif AcroLyon » acceptés ; « inconnu », « Auteur inconnu » refusés ; absent : obligatoire ; 101 caractères : impossible. Présenté « Vidéo : Léa Martin ».
- **V14. Ajouter une vidéo exige une confirmation, une seule case jamais cochée par défaut** (A ; Q236 révisée) : « Je confirme que l'auteur de la vidéo a autorisé sa publication sur AcroFunJam, que chaque personne filmée l'a acceptée, et qu'aucune personne mineure n'y est reconnaissable. » ; aide « AcroFunJam garde ta confirmation avec la vidéo (ton compte et la date). ». Sans elle : impossible. Bruno ajoute le 2026-12-01 : sa confirmation, datée, est gardée, jamais présentée.
- **V15. Une transition a au plus 3 vidéos, en préparation comprises, présentées dans l'ordre d'ajout, sans vidéo principale** (A ; Q232) : « Vue de face » puis « Vue de côté » ; une quatrième, impossible, même si l'une des trois est en préparation ; retirer en libère une place. Aucune règle de doublon (Q233).
- **V16. Un validateur ou un administrateur retire une vidéo, immédiatement, sans motif ni historique** (A ; Q237, Q238) : Paul retire « Vue de face » : plus présentée, ni la vidéo ni son affiche accessibles par leur adresse ; une vidéo en préparation se retire aussi ; la retirer deux fois : impossible. C'est aussi la réponse à une demande de retrait reçue à contact@acrofunjam.fr.
- **V17. Un validateur ou un administrateur change la légende et le crédit d'une vidéo, qui garde sa place** (A ; Q239 révisée) : « Vue de face » → « Pop to Bird, démonstration de face », toujours avant « Vue de côté » ; crédit « Lea Martin » → « Léa Martin » ; une légende faite d'espaces : impossible. Changer de fichier : retirer, puis ajouter.
- **V18. La page d'une pose présente les vidéos prêtes de chaque transition qui en part et qui y arrive, avec leur légende et leur crédit** (C ; Q240) : depuis Throne et vers Bird, « Pop to Bird, démonstration de face » (Vidéo : Léa Martin) puis « Pop to Bird, tutoriel » (Vidéo : Hugo Bernard) ; Ninja Star dans les deux sections de Star ; la transition de Bird vers Star n'en présente aucune.
- **V19. Sur le site, une vidéo ne se lit que lorsque le visiteur la lance, puis en boucle et sans son ; une seule à la fois** (C ; Q299, décision 10) : la page présente l'affiche, ne télécharge que les affiches ; lancée, la vidéo boucle jusqu'à la pause ; avec « réduire les animations », elle se lit une seule fois ; en lancer une autre met la première en pause.
- **V20. Sur le site, les vidéos d'une transition sont précédées du rappel qu'elles ne remplacent ni un cours ni un spotter** (C ; Q242 révisée, décision 14).
- **V21. La politique de confidentialité dit ce qu'AcroFunJam fait des vidéos, et comment en faire retirer une** (C ; Q285 révisée) : crédit et légende, ni son ni métadonnées, personnes filmées jamais nommées ; confirmation des droits gardée aussi longtemps que la vidéo ; « Retirer une photo ou une vidéo où tu figures » à contact@acrofunjam.fr ; Cloudflare stocke aussi les vidéos ; date de mise à jour changée.
- **V22. Sur le site, un validateur ou un administrateur gère les vidéos depuis la page d'une pose** (A ; Q288 révisée, Q289, Q300) :
  - **invitation** « Ajouter une vidéo » (nom accessible « Ajouter une vidéo à Pop to Bird ») dans le pied de gestion de la transition, à côté de « Étiqueter », jamais pour Alice ; repère « 1 vidéo sur 3 » ; à 3, « Pop to Bird a déjà 3 vidéos, le maximum. Retire une vidéo pour en ajouter une autre. », sans bouton ;
  - **page dédiée** « Ajouter une vidéo à Pop to Bird » : Vidéo (avec un aperçu muet quand le navigateur sait la lire), Légende, Crédit, case des droits, « Ajouter la vidéo », « Annuler » ; quitter avec une saisie demande « Abandonner cette vidéo ? Ta saisie sera perdue. » (« Abandonner » / « Continuer l'ajout ») ; progression de l'envoi et « Annuler l'envoi » ;
  - **contrôles dès le choix** (format, poids, durée, dimensions) quand le navigateur sait lire la vidéo, après l'envoi sinon (une vidéo HEVC hors Safari, par exemple) ;
  - **messages proposés** (ux-expert) : « Choisis une vidéo. » ; « Ce fichier n'est pas une vidéo MP4, MOV ou WebM. Choisis une autre vidéo. » ; « Cette vidéo dure 31 secondes : 30 secondes au plus. Raccourcis-la sur ton appareil, puis choisis-la de nouveau. » ; poids au-delà de 100 Mo ; « Décris la vidéo : la légende est obligatoire. » ; « Indique le crédit de la vidéo : le nom de la personne qui l'a filmée. » ; « Confirme tes droits sur la vidéo et l'accord des personnes filmées. » ; « La vidéo n'a pas pu être envoyée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie. » ; « Ta session a expiré. Connecte-toi de nouveau, puis choisis de nouveau la vidéo. » (légende et crédit conservés, pas le fichier) ;
  - **après l'ajout** : retour à la page de la pose, annonce « Vidéo ajoutée à Pop to Bird. Elle sera présentée dès qu'elle sera prête. » ; repère « En préparation » ; en cas d'échec : « La vidéo « … » n'a pas pu être préparée. Retire-la, puis envoie-la de nouveau ou choisis-en une autre. » ;
  - **sous chaque vidéo** : « Modifier » (légende et crédit, en place) et « Retirer », noms accessibles suffixés de la légende ; retrait après confirmation en place « Retirer cette vidéo de Pop to Bird ? », avec « Pop to Bird n'aura plus de vidéo. » pour la dernière ;
  - une washing machine présente la vidéo dans ses deux sections.
  - **révisé le 2026-11-26 (décisions 6 à 13)** : champ « Description de la vidéo » (facultatif) sur la page d'ajout et dans « Modifier » ; « Vérification de la vidéo… » pendant les contrôles de l'envoi ; « En préparation » mis à jour sans recharger ; « Impossible à préparer » ; message du crédit « Indique le crédit de la vidéo : la personne, le duo ou le collectif à qui elle appartient. » ; retour sur l'élément de la transition après l'ajout ; vidéo HEVC que le navigateur ne sait pas lire : contrôles dès le choix par l'en-tête (si l'ADR le juge fiable), sans aperçu.
- **V23. La description d'une vidéo est facultative, sans espaces superflus, et compte au plus 300 caractères ; elle est présentée dans un repli sous la vidéo** (A et C ; décision 6) :
  - Bruno ajoute « Pop to Bird, vue de côté » avec la description « La base pousse les pieds du flyer, qui passe de l'assise sur les pieds à l'horizontale, face au sol. » : présentée avec elle ; sans description : présentée sans, la légende reste le nom accessible ;
  - «   La base   pousse…  » normalisée ; 300 caractères acceptée ; 301 impossible ; faite seulement d'espaces : vidéo sans description ;
  - modifiable comme la légende et le crédit ; une description retirée (champ vidé) laisse la vidéo sans description ;
  - sur le site : repli « Description de la vidéo » sous la vidéo, relié au lecteur (description accessible) ; aucun repli sans description.

**Place sur la page d'une pose** (Q240) : ordre des sections inchangé ; pas de section « Vidéos ». Dans l'élément d'une transition : titre, autre pose, difficultés, ligne « Étiquettes », description, rappel de sécurité (avant les vidéos, décision 14), **vidéos** (liste titrée, en rangée horizontale d'affiches compactes, décision 9 ; chacune : lecteur avec son affiche, légende, « Vidéo : <crédit> », repli « Description de la vidéo » s'il y en a une), repli « Ce que veulent dire ces étiquettes », pied de gestion (« Étiqueter », « Ajouter une vidéo », repère). Vidéos en portrait (la plupart, filmées au téléphone) : taille du lecteur par l'ui-designer, `element-transition.md` à compléter.

**Charte des vidéos** (expert acroyoga, Q291 ; règles de validation, sans scénario) : la transition entière, de la pose de départ à la pose d'arrivée ; prises visibles ; deux personnes, un spotter admis ; la vidéo correspond à la **variante** de la transition (un Pop to Bird en L-base ne va pas sur une transition en standing) ; démonstration ou tutoriel dit dans la légende ; aucune autre personne reconnaissable ; tenue qui ne découvre rien dans les inversions ; pas de mise en scène risquée ; un enchaînement se découpe en une vidéo par transition.

**Questions de la story 12 pour le porteur du produit** (règles visibles ; recommandation de l'analyse en gras, les scénarios la suivent). **Toutes tranchées le 2026-11-26 selon la recommandation (décision 5), sauf Q302 (décision 6), Q294 (précisée par la décision 7) et Q287 (précisée par la décision 8).**
- **Q225 À quoi s'attache une vidéo ?** **Recommandation inchangée : une transition publiée seulement** ; poses en 12c ; ni proposition (Q244).
- **Q226 Téléversement ou lien externe ?** *Tranchée le 2026-11-26 (décision 1) : téléversement seulement*, contre la recommandation.
- **Q227 Hébergeurs acceptés**, **Q228 Lecteur intégré ou lien**, **Q234 Moment de départ**, **Q235 Vérifier que la vidéo existe**, **Q286 Formes d'adresse** : *sans objet (décision 1)* ; le lecteur du site devient Q299.
- **Q229 Qui ajoute ?** *Tranchée (décision 4) : validateurs et administrateurs, directement ; utilisateurs en 12b.*
- **Q230 Quelle capacité ?** **Recommandation inchangée : nouvelle capacité « gérer les vidéos »** (`manage-videos`, refus « Seul un validateur ou un administrateur gère les vidéos. »), distincte de « gérer les photos » ; scénario des capacités de `identite/comptes-et-roles.feature` à réviser une fois tranchée.
- **Q231 Légende.** **Recommandation : obligatoire, 100 caractères au plus, affichée ; elle dit ce que montre la vidéo et si c'est une démonstration ou un tutoriel (AY) ; nom accessible du lecteur.** Pas de champ « type » (démonstration / tutoriel) : à reconsidérer si on veut filtrer.
- **Q232 Nombre et ordre.** **Recommandation inchangée : 3 au plus (AY), en préparation comprises, ordre d'ajout, sans vidéo principale ni réordonnancement.**
- **Q233 Même vidéo pour plusieurs transitions (révisée).** Avec des liens, une même vidéo d'enchaînement servait plusieurs transitions (AY). Avec des fichiers de 30 s au plus, partager un fichier demanderait un point de départ et de fin par transition. **Recommandation : aucune règle de doublon, aucun partage ; un enchaînement se découpe en une vidéo par transition** (charte), à renvoyer à 12e (couper sur le site) si le besoin revient.
- **Q236 Case des droits (révisée).** Une vidéo stockée est republiée, comme une photo. **Recommandation : la case des photos, avec « personne filmée »** (texte de V14), même aide, gardée avec le compte et la date.
- **Q237 Demande de retrait.** **Recommandation : contact@acrofunjam.fr, une seule demande de toute personne reconnaissable suffit (AY) ; la vidéo est supprimée d'AcroFunJam** (plus de « elle reste chez son hébergeur »).
- **Q238 Retrait.** **Recommandation : immédiat, sans motif ni historique, aussi pendant la préparation ; vidéo et affiche plus accessibles ; confirmation en place avec sa conséquence.**
- **Q239 Modifier (révisée).** **Recommandation : légende et crédit modifiables en place, la vidéo garde sa place ; changer de fichier = retirer, puis ajouter.**
- **Q240 Affichage.** **Recommandation : dans l'élément de la transition, sans repli, après la description** (voir « Place sur la page d'une pose ») ; intitulé de la liste et taille du lecteur : ux-expert et ui-designer.
- **Q241 Générateur, application, hors ligne.** **Recommandation inchangée : hors story 12 (12d)** ; le hors ligne demandera de télécharger des vidéos : à peser alors.
- **Q242 Rappel de sécurité (révisée).** **Recommandation : oui (AY), une phrase dans chaque transition qui présente des vidéos** : « Une vidéo montre une façon de faire ; elle ne remplace ni un cours ni un spotter. » Place et forme : ux-expert.
- **Q243 Liens vidéo dans les descriptions**, **Q244 Vidéo d'une proposition de transition** : **recommandations inchangées** (laissés tels quels ; non, 12b porte sur une transition publiée).
- **Q245 Vocabulaire (révisée).** **Recommandation :** vidéo (d'une transition), légende (d'une vidéo), crédit (d'une vidéo), affiche, préparation (« en préparation », « prête », « impossible à préparer »), ajouter / retirer une vidéo, gérer les vidéos, personnes filmées, confirmation des droits (d'une vidéo). **Écartés** : « lier une vidéo », « hébergeur de vidéos » (sans objet), « clip », « média », « miniature » (pour l'affiche).
- **Q285 Politique de confidentialité (révisée).** **Recommandation : livrée avec la story** : rubrique « Les vidéos » (crédit, légende, son et métadonnées retirés, personnes filmées jamais nommées, fichier d'origine non gardé) ; confirmation des droits sur une vidéo (aussi longtemps que la vidéo) ; « Retirer une photo ou une vidéo où tu figures » ; Cloudflare stocke aussi les vidéos ; « Dernière mise à jour ». Scénarios `@web @wip` dans C, à déplacer dans `informations-legales/mentions-legales-et-confidentialite.feature`.
- **Q287 Crédit (révisée).** **Recommandation : oui, obligatoire, règles du crédit d'une photo, présenté « Vidéo : Léa Martin »** : sans auteur connu, personne ne peut confirmer son autorisation.
- **Q288 Où ajouter une vidéo sur le site ? (révisée)** **Recommandation : invitation dans le pied de gestion de la transition, ajout sur une page dédiée** « Ajouter une vidéo à Pop to Bird », comme une photo (fichier, aperçu, progression, page rechargée sans perte).
- **Q289 Repère et maximum.** **Recommandation inchangée** : « 1 vidéo sur 3 » ; message au maximum, sans bouton.
- **Q291 Charte des vidéos.** **Recommandation : la charte ci-dessus** (AY), à confirmer par l'expert acroyoga.
- **Q292 Formats.** Options : (a) MP4 et MOV ; (b) MP4, MOV et WebM ; (c) tout ce que l'outil de préparation sait lire. **Recommandation : (b), reconnus au contenu** : MP4 et MOV couvrent les téléphones (H.264, HEVC des iPhone), WebM les enregistrements d'Android et des navigateurs ; (c) élargit la surface d'attaque (Q308). Refusés : GIF animé, AVI, MKV.
- **Q293 Poids maximal.** 30 s en 1080p font de 30 Mo (HEVC) à 90 Mo (H.264 à 60 images/s) ; en 4K à 60 images/s, jusqu'à 200 Mo. Options : 50, **100**, 200 Mo. **Recommandation : 100 Mo (100 Mio) pour l'API et le site** ; le message conseille de filmer en 1080p ; pas de réduction par le site (contrairement aux photos : trop lourd et peu fiable dans un navigateur).
- **Q294 Durée (refus ou coupe, tolérance, minimum).** **Recommandation : au-delà de 30 s, refus, jamais de coupe automatique** (AcroFunJam ne sait pas quelles 30 secondes garder ; couper sur le site : 12e) ; durée comptée à la seconde la plus proche (une vidéo de 30,4 s, affichée « 0:30 » par le téléphone, est acceptée ; 30,6 s, non) ; **au moins 2 s** (une transition ne se montre pas en moins).
- **Q295 Dimensions minimales.** **Recommandation : 480 pixels sur le plus petit côté** (480p), sans maximum.
- **Q296 Résolution présentée.** Options : 720 ou 1080 pixels sur le plus petit côté. **Recommandation : 720 au plus, jamais agrandie** : les prises restent lisibles, environ 6 Mo pour 30 s (lecture en 4G), préparation deux fois plus rapide qu'en 1080 sur le serveur actuel. Une seule qualité, pas de qualité adaptative.
- **Q297 Affiche.** Options : première image ; image du milieu ; choisie par le gestionnaire. **Recommandation : la première image, automatiquement** (elle montre la pose de départ) ; choisir l'affiche, plus tard.
- **Q298 Préparation en différé.** Options : (a) préparée pendant l'envoi, le validateur attend (de 20 s à plus d'une minute sur le serveur, risque de délai dépassé) ; (b) en différé, état « en préparation ». **Recommandation : (b)** : l'ajout répond dès les contrôles (format, poids, durée, dimensions), la vidéo est « en préparation », visible des seuls validateurs et administrateurs, puis présentée à tous une fois prête ; une préparation impossible est signalée au gestionnaire, qui retire la vidéo ; pas de notification (il revient sur la page). Une vidéo en préparation compte parmi les 3.
- **Q299 Lecteur du site.** **Recommandation : jamais de lecture automatique** (données mobiles, mouvement imposé, WCAG 2.2.2) ; affiche seule chargée avec la page ; lancée, **en boucle**, sans son, dans la page (pas de plein écran imposé sur iPhone), contrôles du navigateur (pause, avance, plein écran) ; pas de bouton « ralenti » dans la story (certains navigateurs le proposent déjà).
- **Q300 Contrôles dès le choix et aperçu.** **Recommandation : oui, comme pour les photos** : aperçu muet et contrôles (format, poids, durée, dimensions) dès le choix quand le navigateur sait lire la vidéo, après l'envoi sinon.
- **Q301 Fichier d'origine.** **Recommandation : jamais gardé ni présenté** (comme Q258) : supprimé dès la préparation finie ou impossible ; la politique de confidentialité le dit.
- **Q302 Alternative textuelle.** Une vidéo sans son n'a pas besoin de sous-titres, mais WCAG 1.2.1 demande une alternative à une vidéo seule. **Recommandation : la légende et la description de la transition en tiennent lieu dans la story 12** ; à confirmer par l'ux-expert (option : une description par vidéo, comme le texte alternatif d'une photo). *Tranchée le 2026-11-26 (décision 6) : une description par vidéo, facultative, 300 caractères au plus (V23).*

**Questions techniques** (domain-expert et ADR « vidéos des transitions », à rédiger avant l'implémentation ; les scénarios n'en dépendent pas)
- **Q290 Modèle (révisée).** **Recommandation : agrégat `TransitionVideos`, un par transition publiée, sur le modèle de `PosePhotos`** (maximum de 3, ordre, état de préparation) ; entité `Video` avec un état « en préparation », « prête », « impossible à préparer » ; événements `VideoAdded`, `VideoPrepared`, `VideoPreparationFailed`, `VideoCorrected`, `VideoRemoved` ; `VideoFile.Accept` (format, poids, durée, dimensions constatés, le domaine décide) ; crédit et confirmation des droits : **partager** avec les photos (crédit de l'auteur, `RightsConfirmation`, gestionnaire) plutôt que dupliquer, sans terme générique « média » ; verrou `transition-videos:<id>`.
- **Q303 Outil de préparation.** **Recommandation : ffmpeg et ffprobe en processus externes** (paquet de la distribution dans l'image), appelés par un adaptateur `IVideoProcessor` (`Probe`, `Prepare`) ; jamais lié en bibliothèque. À vérifier dans l'ADR : licence (ffmpeg avec x264 est sous GPL : sans effet tant que l'image n'est pas distribuée ; l'est-elle, au registre ?) et décodage HEVC.
- **Q304 Profil de sortie.** **Recommandation : MP4 H.264 (lu partout, Safari compris), `yuv420p`, 720 pixels au plus sur le plus petit côté, 30 images/s au plus, qualité constante plafonnée (environ 2 Mbit/s), sans piste audio, métadonnées et rotation appliquées puis retirées, `faststart`** ; affiche en WebP de la première image, même taille ; un seul fichier, pas de HLS.
- **Q305 Où et quand préparer.** Options : (a) `BackgroundService` dans l'API ; (b) un conteneur de préparation séparé, même image, avec limites de processeur et de mémoire. File d'attente dans PostgreSQL (`FOR UPDATE SKIP LOCKED`), une préparation à la fois, délai maximal, reprise au redémarrage. **Recommandation : (b)** sur un serveur de 2 vCPU : l'API reste réactive pendant une préparation, et ffmpeg, exposé à des fichiers externes, est isolé (sans autre accès que la base et le stockage). Durées à mesurer sur le serveur.
- **Q306 Téléversement.** Options : multipart vers l'API (comme les photos) ; adresse pré-signée vers R2. **Recommandation : multipart vers l'API, en flux vers un fichier temporaire (jamais en mémoire)**, `ffprobe` dans la requête pour refuser aussitôt (V4 à V7), puis fichier d'origine déposé dans le stockage (préfixe privé) pour la préparation ; limites du corps des requêtes (Kestrel par point d'entrée, Caddy `request_body`) et délais pour un envoi lent (100 Mo en 4G : plus d'une minute).
- **Q307 Diffusion.** **Recommandation : par l'API, comme les photos** (`GET /catalog/videos/{id}/{video|poster}`), **avec les requêtes partielles (`Range`)**, indispensables à Safari sur iPhone et à l'avance dans la vidéo (lecture partielle dans R2) ; mêmes en-têtes de cache ; `media-src 'self' blob:` pour l'aperçu. À mesurer : bande passante sortante du serveur (environ 6 Mo par lecture). Option à garder pour plus tard : adresses pré-signées de R2 ou un CDN (sortie gratuite de R2), avec purge au retrait.
- **Q308 Garde-fous.** Reconnaissance du conteneur au contenu en C# avant ffmpeg ; formats d'entrée explicites ; **`-protocol_whitelist file`** (une liste de lecture piégée peut faire lire un fichier local ou une adresse réseau) ; limites de `ffprobe` (taille et durée d'analyse), nombre de pistes, dimensions (8K) et fréquence maximales ; durée **constatée au décodage**, pas lue dans l'en-tête ; délai maximal et priorité basse ; mises à jour de sécurité de ffmpeg.
- **Q309 Cohérence et nettoyage.** Fichiers temporaires et d'origine supprimés après la préparation ou l'échec ; retrait pendant une préparation (abandon, puis nettoyage) ; préparations interrompues reprises au redémarrage, une seule nouvelle tentative ; objets orphelins dans le stockage ; concurrence de deux ajouts quand la transition a 2 vidéos.
- **Q310 Contrat HTTP.** **Recommandation : vidéos dans `transitionsFrom` / `transitionsTo` de `GET /catalog/poses/{id}`** (`id`, `caption`, `credit`, `width`, `height`, `duration`, `sources` : vidéo et affiche) ; les vidéos en préparation ou impossibles à préparer **seulement pour un appelant qui peut gérer les vidéos** (même point d'entrée, réponse selon la capacité ; pas de cache partagé) ; ajout (réponse 202 et état), retrait, correction.
- **Q311 Tests.** Fixtures générées par ffmpeg pendant le test (mire, son, position GPS, rotation, durées 1, 2, 30, 30,4 et 31 s) ; ffmpeg installé dans la CI ; faux `IVideoProcessor` et préparation pilotée par les specs @api (« AcroFunJam a fini de préparer la vidéo … ») ; vrai ffmpeg en intégration ; API simulée pour @web.
- **Q312 Coûts et sauvegardes.** Environ 6 Mo par vidéo préparée et 3 par transition : quelques Go pour des centaines de transitions (offre gratuite de R2 : 10 Go) ; disque temporaire du serveur ; vidéos dans la stratégie de sauvegarde des photos (ADR 0040).

**Termes du glossaire** (proposés, story 12, réécrits le 2026-11-26) : Vidéo, Fichier (d'une vidéo), Préparation (d'une vidéo), Affiche, Légende (d'une vidéo), Crédit (d'une vidéo), Confirmation des droits (d'une vidéo), Personnes filmées, Ajouter / retirer / corriger une vidéo, Gérer les vidéos ; **ajouté le 2026-11-26 à la validation** : Description (d'une vidéo). **Écartés** : « lier une vidéo », « hébergeur de vidéos ».

**Hors périmètre** : proposer une vidéo (12b) ; vidéos des poses (12c) ; vidéos dans le flow généré et l'application, hors ligne (12d) ; couper une vidéo sur le site (12e) ; choisir l'affiche ; réordonner ; plusieurs qualités ; signalement d'un contenu.

**Ordre d'implémentation conseillé** (après l'ADR et le modèle)
1. API : V1 avec une vidéo MP4 déjà préparée par un faux, et sa présentation (V18, scénarios @api de C) ; V3 ; V2 (capacité, scénario des capacités).
2. API : V12, V13, V23, V14 (légende, crédit, description, confirmation des droits).
3. API : V4 à V7 (format, poids, durée, dimensions), avec le vrai `ffprobe` en intégration.
4. API : V11 (préparation en différé, états), puis V8 à V10 (son, métadonnées, orientation, résolution, affiche) avec le vrai ffmpeg.
5. API : V15 (maximum, ordre), V16 (retrait, adresses), V17 (corriger).
6. Site, consultation : V18, V19 (lecteur), V20 (rappel) ; politique de confidentialité (V21).
7. Site, gestion (V22) : invitation et repère, page dédiée et ajout, contrôles dès le choix, erreurs et incidents, « En préparation » et échec, modifier, retrait, washing machine.

### Story « Mentions légales et confidentialité » (validée le 2026-11-26)
Carte d'example mapping du 2026-11-26 (bdd-analyst). Le site est en production sur https://acrofunjam.fr depuis le 2026-11-25 (ADR 0040), qui laissait la politique de confidentialité à écrire (ADR 0039, 0040). Scénarios (tous `@wip`) : `specs/features/informations-legales/mentions-legales-et-confidentialite.feature`. Pas un contexte métier : présentation du site seule, cible @web.

**Story** : en tant que visiteur ou utilisateur, connecté ou non, je trouve depuis le pied de page de toute page du site les mentions légales et la politique de confidentialité d'AcroFunJam, et une adresse de contact (contact@acrofunjam.fr) pour demander le retrait d'une photo ou exercer mes droits sur mes données, afin de savoir qui publie le site, ce qu'il fait de mes données et comment faire valoir mes droits.

**Décisions du porteur du produit (prises avant la carte, non rouvertes)**
1. **Éditeur anonyme** : « site personnel non professionnel » ; le responsable de la publication n'est pas nommé ; l'hébergeur est identifié (IONOS SARL) ; adresse de contact contact@acrofunjam.fr.
2. **Site seulement** : l'application pointera vers ces pages à sa publication (hors story).
3. **Suppression du compte** : aucun écran ; la demande passe par l'adresse de contact.
4. **Retrait d'une photo** (Q267) : une seule demande, de la base ou du flyer, suffit ; la story transverse « Signaler un contenu ou demander son retrait » viendra plus tard.

**Existant vérifié** (code, `deploy/`, `docs/deploiement.md`, ADR 0008, 0011, 0038, 0039, 0040)
- **Compte** (table `identity`, ASP.NET Core Identity) : adresse e-mail (et sa forme normalisée), mot de passe **haché**, rôle, et des données techniques de sécurité (nombre d'échecs de connexion, fin du verrouillage, tampons de sécurité). Ni nom, ni date de naissance, ni téléphone renseigné.
- **Contribution** : chaque proposition garde l'identifiant de son contributeur, sa date de soumission, son contenu et ses messages ; chaque décision, l'identifiant du validateur et sa date. Les propositions d'un compte supprimé restent (Q11).
- **Confirmation des droits** : identifiant du compte et date (`rights_confirmed_by`, `rights_confirmed_at`), jamais présentés, gardés aussi longtemps que la photo, même après la suppression du compte (ADR 0039).
- **Photos** : crédit (nom ou pseudonyme de l'auteur), texte alternatif, tailles générées **sans métadonnées** (ni position GPS ni appareil) ; personnes photographiées jamais nommées ; fichier d'origine jamais gardé ; retrait immédiat, fichiers supprimés du stockage dans la foulée (un navigateur peut encore montrer une photo qu'il avait en cache).
- **Session** : un seul cookie, `__Host-afj-session`, HttpOnly, 14 jours glissants (renouvelé à mi-vie), strictement nécessaire. Le site garde aussi dans le navigateur un indicateur non secret « avait une session » (`localStorage`, ADR 0013) et la saisie conservée des formulaires (`sessionStorage`, effacée à la déconnexion).
- **Aucun tiers dans le navigateur** : polices auto-hébergées, CSP limitée à la même origine, aucune mesure d'audience ni traceur ; les photos sont servies par l'API (le navigateur ne contacte jamais Cloudflare).
- **Hébergement** : VPS IONOS (serveur, base PostgreSQL, journaux) ; Cloudflare R2 (seau des photos, seau des sauvegardes) ; domaine chez IONOS.
- **Sauvegardes** : `pg_dump` chaque nuit vers R2, supprimées après **30 jours** par une règle de cycle de vie du seau (`docs/deploiement.md`, étape 3) ; elles contiennent toute la base (comptes compris). **Le seau des photos n'est pas sauvegardé.**
- **Journaux** : Caddy sans journal d'accès ; journaux de l'API dans Docker, **sans rotation configurée** dans `deploy/compose.yml` (Q275).
- **Application** (ADR 0038) : ni compte ni donnée personnelle ; le dernier flow affiché est gardé sur l'appareil seulement.

**Règles et exemples** (scénarios dans le fichier ci-dessus)
- **R1. Toute page du site présente un pied de page qui mène aux mentions légales, à la politique de confidentialité et à l'adresse de contact.**
  - Un visiteur sur les poses du catalogue, la page de la pose Throne, « Générer un flow », « Étiquettes », « Se connecter », une page introuvable, et les deux pages légales elles-mêmes : le pied de page est là.
  - Alice, connectée, sur « Mes propositions » : le pied de page est là, identique.
- **R2. Les mentions légales et la politique de confidentialité se consultent sans compte, y compris en y arrivant directement** (lien partagé, rechargement) : un visiteur qui ouvre directement la politique de confidentialité la lit, sans qu'on lui demande de se connecter.
- **R3. Les mentions légales présentent l'éditeur comme un site personnel non professionnel, l'hébergeur et l'adresse de contact** (décision 1).
  - Éditeur : « site personnel non professionnel », responsable de la publication non nommé.
  - Hébergeur : IONOS SARL, avec son adresse et son téléphone (Q270).
  - Contact : contact@acrofunjam.fr.
- **R4. La politique de confidentialité présente chaque catégorie de données, sa finalité et sa durée de conservation.**
  - Compte (adresse e-mail, mot de passe haché, rôle) : jusqu'à la suppression du compte.
  - Propositions et décisions : durée à trancher (Q273).
  - Confirmation des droits sur une photo (compte et date, jamais présentée) : aussi longtemps que la photo.
  - Photos (crédit, texte alternatif ; personnes photographiées jamais nommées, métadonnées retirées) : jusqu'à leur retrait.
  - Cookie de session : au plus 14 jours après la dernière visite.
  - Sauvegardes de la base : 30 jours.
- **R5. La politique de confidentialité nomme les sous-traitants et ce qu'ils hébergent** : IONOS (serveur et base) ; Cloudflare (photos et sauvegardes), avec le lieu de stockage (Q276).
- **R6. Le site ne dépose que le cookie de session, strictement nécessaire : aucun consentement n'est demandé.**
  - La politique le dit, avec « aucune mesure d'audience, aucun traceur ».
  - Un visiteur qui arrive pour la première fois ne voit aucune demande de consentement aux cookies.
- **R7. La politique de confidentialité explique les droits de chacun et comment les exercer, par l'adresse de contact.**
  - Accéder à ses données, les rectifier, les faire effacer, s'opposer à un traitement ou le limiter : en écrivant à contact@acrofunjam.fr.
  - Supprimer son compte : en écrivant depuis l'adresse du compte (décision 3, Q274).
  - Faire retirer une photo où l'on figure : une seule demande, de la base ou du flyer, suffit, sans compte (décision 4).
  - Réclamation auprès de la CNIL.
- **R8. L'adresse de contact s'écrit depuis sa messagerie** : là où elle est présentée (pied de page, pages légales), elle ouvre un message à contact@acrofunjam.fr.
- **R9. La page d'inscription renvoie à la politique de confidentialité** (recommandation de Q279, à confirmer) : une personne qui commence à s'inscrire voit où lire la politique avant de donner son adresse.

**Rubriques attendues** (le texte juridique n'est pas dans le Gherkin ; seuls les éléments essentiels y sont vérifiés)
- *Mentions légales* : éditeur (site personnel non professionnel, responsable de la publication non nommé) ; contact ; hébergeur (raison sociale, adresse, téléphone) ; propriété des contenus et crédits des photos ; signaler un contenu ou demander un retrait ; renvoi à la politique de confidentialité ; date de mise à jour.
- *Politique de confidentialité* : qui traite les données et comment le joindre ; données et finalités (compte, contribution, confirmation des droits, photos et personnes photographiées) ; bases légales ; durées de conservation ; destinataires et sous-traitants, lieu de stockage ; cookie et stockage dans le navigateur ; ce qu'AcroFunJam ne fait pas (mesure d'audience, traceurs, publicité, revente) ; sécurité ; droits et comment les exercer (délai de réponse) ; retrait d'une photo ; suppression du compte ; réclamation auprès de la CNIL ; mineurs ; date de mise à jour.

**Questions ouvertes** (recommandation en gras ; les scénarios la suivent quand ils en dépendent)
- **Q270 Coordonnées de l'hébergeur.** La LCEN exige le nom, l'adresse et le téléphone de l'hébergeur. **Recommandation : reprendre ceux d'IONOS SARL de son site ou du contrat** (de mémoire : 7 place de la Gare, BP 70109, 57201 Sarreguemines Cedex, 09 70 80 89 11 ; à vérifier). Rappel : l'anonymat d'un éditeur non professionnel suppose que l'hébergeur connaisse son identité (c'est le cas par le contrat).
- **Q271 Identité du responsable du traitement (point d'attention, décision 1 non rouverte).** Le RGPD (art. 13) demande l'identité et les coordonnées du responsable du traitement ; la politique ne peut donner que « l'éditeur du site, joignable à contact@acrofunjam.fr ». **Recommandation : faire confirmer ce point par une personne compétente en droit** ; la carte s'en tient à la décision 1.
- **Q272 Bases légales.** **Recommandation** : compte et contribution, exécution du service demandé ; confirmation des droits et sauvegardes, intérêt légitime (preuve, continuité) ; publication des personnes photographiées, leur accord, recueilli par la personne qui ajoute la photo et confirmé par la case.
- **Q273 Durée de conservation des propositions et décisions**, refusées comprises, et ce qu'elles deviennent à la suppression du compte. **Recommandation : aussi longtemps que le catalogue, pour la traçabilité ; à la suppression du compte, elles ne renvoient plus à personne** (identifiant seul, comme la confirmation des droits, Q11).
- **Q274 Suppression du compte sur demande.** Qui la fait, comment (aucun écran, sans doute directement dans la base), en combien de temps ? **Recommandation : réponse sous un mois (RGPD, art. 12) ; demande envoyée depuis l'adresse du compte, sinon vérification ; la politique précise que les sauvegardes en gardent trace jusqu'à 30 jours.** Prérequis : une procédure écrite dans `docs/deploiement.md`.
- **Q275 Journaux techniques.** `deploy/compose.yml` ne configure aucune rotation des journaux Docker : ils sont gardés sans limite. Les journaux de l'API contiennent-ils des adresses e-mail ou IP ? **Recommandation : vérifier, configurer une rotation (par exemple 14 jours) et l'écrire dans la politique** ; « adresse IP traitée par le serveur pour répondre, sans être enregistrée » si c'est vrai.
- **Q276 Lieu de stockage chez Cloudflare.** Les seaux R2 ont-ils été créés dans la juridiction UE ? **Recommandation : vérifier dans le tableau de bord ; sinon, mentionner le transfert hors de l'UE (Cloudflare, société américaine, Data Privacy Framework).**
- **Q277 Stockage dans le navigateur hors cookie** (indicateur « avait une session », saisie conservée). **Recommandation : le mentionner dans la rubrique « cookie et stockage », comme strictement nécessaire, sans consentement.**
- **Q278 Application et flow gardé sur l'appareil.** **Recommandation : rien dans cette story** (application non publiée, et le flow gardé n'est pas une donnée personnelle) ; à sa publication, une rubrique « Application » : aucun compte, le dernier flow reste sur l'appareil, seuls les critères partent pour générer.
- **Q279 Lien depuis l'inscription.** Le RGPD demande d'informer au moment de la collecte. **Recommandation : oui, une phrase sous le formulaire « S'inscrire » qui renvoie à la politique de confidentialité** (R9, scénario `@wip` qui suit la recommandation).
- **Q280 Âge minimum.** Options : (a) rien ; (b) « il faut avoir au moins 15 ans pour créer un compte » ; (c) accord parental en dessous. **Recommandation : (b)**, à confirmer ; sans scénario tant que non tranchée. Rappel : aucune personne mineure reconnaissable sur une photo (case des droits).
- **Q281 Date de mise à jour.** **Recommandation : « Dernière mise à jour : <date> » en bas de chaque page** ; pas d'historique des versions.
- **Q282 Libellés et ton.** Libellés du pied de page (« Mentions légales », « Confidentialité » ou « Politique de confidentialité », « Contact »), tutoiement comme le reste du site, place de l'avertissement de responsabilité (question ouverte « Identité et présentation ») : **ux-expert**. **Recommandation : tutoiement ; pas d'avertissement de responsabilité dans le pied de page pour l'instant.**
- **Q283 Boîte contact@acrofunjam.fr.** Existe-t-elle, qui la lit, à quel rythme ? **Prérequis avant la mise en production** de la story ; la politique annonce un délai de réponse d'un mois au plus.
- **Q284 Conditions d'utilisation et licence des contenus contribués.** Hors story ; **recommandation : story à part**, avant l'ouverture des propositions de photos (story 11).

**Décisions du porteur du produit (2026-11-26) : toutes les recommandations sont retenues**, avec celles de l'ux-expert (UX-30 à UX-36). En particulier :
- **Q270** : l'hébergeur est la société IONOS qui facture le VPS. La facture du 2026-11-26 est émise par **IONOS SARL** (SARL au capital de 100 000 €, 57201 Sarreguemines Cedex), malgré la cession de l'activité cloud à IONOS Cloud France SAS annoncée en juin 2026 ; téléphone du service client donné par IONOS : 09 70 80 89 11.
- **Q273** : les propositions et décisions sont gardées tant qu'AcroFunJam existe ; à la suppression du compte, elles ne sont plus rattachées à son adresse (UX-36).
- **Q274** : réponse sous un mois ; demande envoyée depuis l'adresse du compte ; trace dans les sauvegardes 30 jours au plus. Procédure dans `docs/deploiement.md`.
- **Q275** : rotation des journaux Docker à 14 jours (les journaux de l'API contenaient quelques adresses IP, aucune adresse e-mail).
- **Q276** : les seaux R2 sont dans la juridiction par défaut de Cloudflare. Leur recréation dans la **juridiction UE** est **reportée** (2026-11-26) ; d'ici là, la politique annonce que les photos et les sauvegardes peuvent être stockées hors de l'UE, sous le Data Privacy Framework. Après la migration, retirer cette mention.
- **Q280** : **15 ans** au moins pour créer un compte, annoncé dans la politique (rubrique « Mineurs ») ; pas de contrôle à l'inscription.
- **Q281, UX-31** : « Dernière mise à jour » **sous le titre** de chaque page.
- **Q283** : la boîte contact@acrofunjam.fr doit exister et être lue avant la mise en production.
- **UX-30** : `/mentions-legales` et `/confidentialite`. **UX-32** : AcroFunJam à la troisième personne, tutoiement du lecteur. **UX-33** : encadré « En bref ». **UX-34** : les pages légales ne font aucun appel à l'API. **UX-35** : données de sécurité de connexion citées en une ligne.

**Termes proposés au glossaire** (section « Site et informations légales », proposés le 2026-11-26) : Pied de page, Mentions légales, Politique de confidentialité, Adresse de contact, Éditeur (du site), Hébergeur (du site), Sous-traitant, Demande de retrait (d'une photo). « Hébergeur » désigne déjà, en proposition (story 12), un hébergeur de vidéos : on précise toujours « hébergeur du site » ou « hébergeur de vidéos ».

**Hors périmètre** : écran de suppression du compte ; export de ses données ; formulaire de signalement (story transverse) ; application mobile ; conditions d'utilisation ; texte juridique complet (rédigé à part, puis relu).

**Ordre d'implémentation conseillé**
1. Pied de page sur les poses du catalogue, avec les deux liens et l'adresse de contact (R1, premier exemple), et la page « Mentions légales » (R3).
2. Page « Politique de confidentialité » : données et durées (R4), sous-traitants (R5), cookie (R6), droits (R7).
3. Pied de page sur toutes les pages, visiteur puis personne connectée (R1, tous les exemples) ; arrivée directe sur les pages légales (R2).
4. Adresse de contact en lien de messagerie (R8) ; absence de demande de consentement (R6).
5. Renvoi depuis l'inscription (R9), une fois Q279 tranchée.

### Story 11 « Proposer des photos d'une pose » (carte du 2026-11-27, validée le 2026-11-27)
Carte d'example mapping du 2026-11-27 (bdd-analyst), validée le 2026-11-27 par le porteur du produit, qui retient toutes les recommandations de la carte (Q313 à Q333) et de la revue de l'ux-expert (UX-60 à UX-71). Scénarios (tous `@wip`, pas encore implémentés) : `specs/features/contribution/proposer-une-photo-d-une-pose.feature` (P), `specs/features/contribution/valider-une-photo-proposee.feature` (V), et une règle ajoutée à `specs/features/catalogue/consulter-les-photos-des-poses.feature` (signaler une photo, Q330). Contexte Contribution → Catalogue, cibles @api et @web (pas de mobile).

**Décision du porteur du produit (prise avant la carte, non rouverte)** : la story 11 commence **avant** ses deux prérequis prévus, la story transverse « Signaler un contenu ou demander son retrait » (Q267) et les conditions d'utilisation et la licence des contenus contribués (Q284). La carte en signale les risques (ci-dessous) et met dans la story le strict nécessaire (Q329, Q330).

**Story** : en tant qu'utilisateur connecté, je propose une photo d'une pose publiée, avec un texte alternatif facultatif, le crédit de son auteur et la confirmation des droits ; un validateur ou un administrateur la voit dans la file de validation, l'accepte (au besoin en corrigeant le texte alternatif et le crédit) ou la refuse avec un motif ; je suis ma photo dans « Mes propositions », avec son aperçu, et je peux la retirer tant qu'elle attend, afin que les photos du catalogue viennent aussi de la communauté (décision 1 de la story 10).

**Existant vérifié le 2026-11-27**
- Story 10 (ADR 0039) : ajout direct par un validateur ou un administrateur (capacité « gérer les photos ») ; contrôles du contenu (`PhotoFile.Accept`, `AltText` facultatif, `PhotoCredit`, `RightsConfirmation.ForPhoto`) ; traitement Magick.NET **synchrone**, tailles générées sans métadonnées, fichier d'origine jamais gardé ; seau R2 privé `acrofunjam-photos`, clés `poses/{photoId}/{taille}` ; diffusion par l'API, qui vérifie la base à chaque lecture ; au plus 5 photos par pose (`catalog.photo-limit-reached`).
- `RightsConfirmation.ConfirmedBy` est un `CatalogManagerId` (validateur ou administrateur) : une confirmation donnée par un **contributeur** n'y entre pas (Q320, domain-expert).
- La carte des contextes prévoit déjà : `AltText`, `PhotoCredit` et leurs erreurs `photo.*` au noyau partagé ; publication par `ICatalogPublisher` vers `AddPosePhoto` avec la proposition d'origine ; Contribution qui dépose ses fichiers par le même port de stockage.
- Contribution : quatre types de proposition (pose, modification, transition ; étiquettes portées), file et « Mes propositions » hétérogènes (ADR 0027), publication directe, décision revendiquée avant publication (ADR 0022), aucune notification par e-mail, aucun retrait d'une proposition par son contributeur.
- Politique de confidentialité : photos (crédit, texte alternatif, métadonnées retirées), confirmation des droits, « Retirer une photo où tu figures » à contact@acrofunjam.fr ; rien sur une photo **en attente**. Seaux R2 hors juridiction UE (Q276) ; seau des photos non sauvegardé.
- Suppression du compte : sur demande, à la main (Q274, procédure dans `docs/deploiement.md`).

**Règles et exemples** (Alice et Chloé utilisatrices, Bruno validateur, Paul administrateur ; poses Bird, Throne, Folded Leaf, Reverse Bird). Sauf mention, une photo est proposée avec un texte alternatif, un crédit et la case des droits cochée.
- **P1. Une photo proposée par un utilisateur est en attente de validation et n'est pas présentée sur la page de la pose, même à son contributeur** (P).
- **P2. Seule une personne connectée propose une photo** (capacité « proposer ») (P) : visiteur, il faut être connecté ; compte supprimé, se reconnecter.
- **P3. Une photo proposée par un validateur ou un administrateur est publiée directement** (P ; Q315) ; sur le site, il garde « Ajouter une photo » (story 10).
- **P4. On propose une photo pour une pose publiée seulement** (P ; Q313) : pose inconnue, ou proposition de pose « High Bird » encore en attente : pose introuvable.
- **P5. Une proposition porte une seule photo** (Q314, sans scénario dédié).
- **P6. Une photo proposée suit les règles de contenu de la story 10** (P) : sans fichier, PDF, 12 Mo, 1200×799, texte alternatif de 201 caractères, sans crédit, « Auteur inconnu », sans la case : irrecevable ; sans texte alternatif : recevable ; espaces superflus retirés ; confirmation gardée avec le compte d'Alice et la date de la proposition.
- **P7. AcroFunJam retire les métadonnées et redresse la photo dès qu'elle est proposée** (P) : Bruno ne voit jamais la position GPS d'une photo d'Alice ; une photo marquée « à pivoter de 90° » lui est présentée en portrait.
- **P8. On ne propose pas de photo pour une pose qui a déjà 5 photos** (P ; Q316).
- **P9. Les propositions en attente ne comptent pas parmi les 5** (P ; Q316) : Bird a 4 photos ; Chloé, puis Alice proposent chacune une photo : les deux sont en attente.
- **P10. Un contributeur a au plus 10 propositions de photo en attente** (P ; Q317, UX-61) : une onzième est irrecevable ; un refus ou un retrait libère une place ; le contributeur connaît **avant de proposer** le nombre de ses photos en attente (« 10 sur 10 »), pour que le site le prévienne avant la saisie.
- **P11. La photo d'une proposition en attente n'est présentée qu'à son contributeur et aux validateurs et administrateurs** (P ; Q318) : Alice et Bruno la voient ; un visiteur et Chloé : introuvable, même par son adresse.
- **P12. La file de validation présente chaque photo en attente** avec son aperçu (agrandissable), sa pose (nom actuel), son texte alternatif, son crédit, l'adresse du contributeur, la date et le nombre de photos de la pose (« Bird a 3 photos sur 5. ») ; même ordre et même nombre que les autres propositions (V).
- **P13. Accepter publie la photo après les photos de la pose ; elle n'est photo principale que si la pose n'en avait pas** (V ; Q324) ; la photo publiée garde la confirmation des droits du contributeur (Q320) ; la proposition garde le validateur et la date.
- **P14. Le validateur corrige le texte alternatif et le crédit avant d'accepter, jamais le fichier** (V ; Q323) : « Lea Martin » → « Léa Martin » (ajustement) ; «   Lea   Martin  » (pas un ajustement) ; texte alternatif retiré ; 201 caractères ou « Inconnu » : acceptation impossible ; message d'ajustement facultatif.
- **P15. Une photo ne peut pas être acceptée quand la pose a déjà 5 photos** (V ; Q316) : la proposition reste en attente ; Bruno retire une photo de la pose, puis accepte, ou refuse.
- **P16. Refuser exige un motif, ne publie rien et supprime le fichier aussitôt** (V ; Q319) : « Cette photo montre High Bird, pas Bird : propose-la sur la page de High Bird. », « Une personne mineure est reconnaissable. », « Une seule personne est visible. » ; la photo refusée est introuvable, même pour Alice ; la proposition garde ses textes et le motif. C'est aussi le geste de modération d'une photo inappropriée (Q326).
- **P17. Seul un validateur ou un administrateur décide ; une proposition traitée ne peut plus être ni acceptée ni refusée** (V ; règles de la story 4).
- **P18. Le contributeur retire sa proposition tant qu'elle est en attente** (P ; Q321) : elle disparaît de la file et de « Mes propositions », son fichier est supprimé ; Chloé ne retire pas celle d'Alice (introuvable) ; après une décision, impossible (déjà traitée) : une photo publiée se fait retirer par l'adresse de contact.
- **P19. « Mes propositions » présente les photos proposées** (P ; Q325, UX-64) : « Photo de Bird », texte alternatif, crédit, statut, date, **aperçu** (en attente ; acceptée tant qu'elle est publiée) ; ajustements « Lea Martin » → « Léa Martin » ; refusée : motif, sans aperçu (« La photo a été supprimée après le refus. ») ; acceptée et publiée : « Voir la page de Throne » et « Pour la faire retirer de la page de Throne, écris à contact@acrofunjam.fr. » ; acceptée puis retirée de la pose : « Elle a été retirée de la page de Throne depuis. », sans aperçu ; publiée directement ; pose sous son nom actuel.
- **P20. La photo d'un compte supprimé reste dans la file ; le validateur décide comme pour toute proposition** (V ; Q322, alignée sur Q11).
- **P21. Proposer une photo ne change pas la pose** (P) : recevable pendant une modification en attente de la pose.
- **P22. Sur le site, un utilisateur connecté est invité à « Proposer une photo »** (nom accessible « Proposer une photo de Throne ») **dans le groupe d'actions « Proposer… » de la page d'une pose** qui a moins de 5 photos, après « Proposer une transition depuis Throne » et « Proposer une modification » (UX-60) ; ni un visiteur, ni un validateur (qui garde « Ajouter une photo » dans la section des photos) ; aucune invitation ni phrase pour une pose à 5 photos ; aucun rappel de ses photos en attente sur la page de la pose (UX-67) (P).
  - Page dédiée « Proposer une photo de Throne » : mêmes champs, aides, contrôles dès le choix, réduction, progression et messages que « Ajouter une photo » ; un validateur qui l'ouvre est envoyé vers « Ajouter une photo de Throne » ; un visiteur, vers la connexion, puis revient.
  - Introduction : « Un validateur vérifiera ta photo avant qu'elle soit présentée sur la page de Throne. » puis « Tous les champs sont obligatoires, sauf le texte alternatif. ».
  - Résumé repliable de la charte des photos, « Ce qu'un validateur vérifie » (UX-62, texte revu par l'acroyoga-expert le 2026-11-27) : la bonne pose, tenue (ni l'entrée ni la sortie ; une variante se propose sur la page de sa propre pose) ; la base et le flyer en entier, prises et sol bien visibles, photo nette (de profil si possible) ; une base et un flyer, un spotter s'il ne cache pas les prises ; personne d'autre de reconnaissable, aucune personne mineure reconnaissable, recadrer avant d'envoyer ; une pratique sûre (sol adapté, pas de mise en scène risquée, vêtements qui ne découvrent rien, même tête en bas) ; tout le monde est d'accord (base, flyer, auteur de la photo ; une photo de festival ou trouvée en ligne n'est pas libre pour autant).
  - Phrase sur l'usage de la photo (Q329), **avant** la case des droits : « Si elle est acceptée, AcroFunJam présente la photo sur la page de Throne, avec son crédit, jusqu'à ce qu'elle soit retirée. AcroFunJam la réduit et en retire les informations cachées du fichier (lieu de la prise de vue, appareil). Pour la faire retirer, écris à contact@acrofunjam.fr. ».
  - Bouton « Proposer la photo » (« Envoi de la photo… » pendant l'envoi) ; abandon « Abandonner cette photo ? Ta saisie sera perdue. » / « Abandonner » / « Continuer la proposition ».
  - Confirmation « Merci, ta photo de Throne est envoyée. » / « Elle sera présentée sur la page de Throne une fois acceptée par un validateur. », avec « Voir mes propositions », « Proposer une autre photo de Throne » (tant que la pose a moins de 5 photos, UX-63) et « Revenir à Throne ».
  - **Vérifié dès l'arrivée sur la page** (UX-61), un bloc **à la place du formulaire** : 10 photos en attente : « Tu as déjà 10 photos en attente de validation, le maximum. Attends qu'un validateur en traite une, ou retire l'une d'elles depuis tes propositions. » et « Voir mes propositions » ; pose à 5 photos (adresse ouverte directement) : « Throne a déjà 5 photos, le maximum : il n'est plus possible d'en proposer. » et « Revenir à Throne ».
  - À l'envoi : 5 photos atteintes pendant la saisie : « Throne a atteint 5 photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée. » ; plafond d'envois (P26) : « Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure. », saisie gardée ; session expirée : texte alternatif et crédit gardés, photo à choisir de nouveau, **case des droits décochée** (UX-70, seulement dans ce cas).
  - Retrait dans la carte de « Mes propositions », en attente seulement : « Retirer ma proposition » (nom accessible « Retirer ma proposition de photo de Throne ») ; confirmation sur place « Retirer ta proposition de photo de Throne ? » / « La photo sera supprimée et ne sera plus proposée aux validateurs. » / « Retirer ma proposition » / « Garder ma proposition » ; la carte est **remplacée par le compte rendu** « Ta proposition de photo de Throne est retirée. » jusqu'au rechargement (UX-69) ; déjà traitée entre-temps : « Cette proposition a déjà été traitée : elle ne peut plus être retirée. », et la carte présente son nouveau statut ; réseau absent : « Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie. ».
  - Statuts d'une photo dans « Mes propositions » : en attente « Elle sera présentée sur la page de Throne une fois acceptée. » ; acceptée « Elle est présentée sur la page de Throne. » ; acceptée puis retirée « Elle a été retirée de la page de Throne depuis. » ; refusée « Elle n'est pas présentée sur la page de Throne. » et « La photo a été supprimée après le refus. ».
  - Introduction **et état vide** de « Mes propositions » : « Les poses, les modifications, les transitions et les photos que tu proposes apparaissent ici, avec ce qu'elles deviennent. ».
- **P23. Sur le site, le validateur décide depuis la file** (V) : introduction de la file « Vérifie chaque proposition de pose, de modification, de transition ou de photo : accepte-la, ajuste-la avant de l'accepter ou refuse-la. » ; carte « Photo de Bird » : « Proposée par alice@example.org le 2 décembre 2026 », aperçu agrandissable (dialogue « Photo proposée de Bird », sans « Signaler cette photo »), texte alternatif (ou « Aucun »), « Photo : Léa Martin », puis la place qui reste : « Bird n'a pas encore de photo : celle-ci deviendra sa photo principale. » ou « Bird a 3 photos sur 5. ».
  - Pose à 5 photos (UX-65) : « Bird a déjà 5 photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition. », **à la place** de « Accepter et publier » et « Ajuster avant de publier » ; restent « Refuser » et « Gérer les photos de Bird ».
  - 5 photos atteintes à l'acceptation : « Bird a atteint 5 photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition. ».
  - Aide du motif de refus : « Le contributeur verra ce motif. La photo sera supprimée. 500 caractères au maximum. ».
  - Comptes rendus (UX-71) : « La photo de Bird est publiée. » + « Elle est présentée sur la page de Bird, après ses autres photos. » ou « Elle devient la photo principale de Bird et sa vignette dans le catalogue. » ; « La photo de Bird est refusée. » + « Le contributeur verra ton motif. La photo est supprimée. ».
- **P24. La politique de confidentialité dit ce qu'AcroFunJam fait d'une photo proposée** (P ; Q328) : sans métadonnées, présentée seulement au contributeur et aux validateurs pendant l'attente, supprimée au refus ou au retrait ; confirmation des droits du contributeur gardée aussi longtemps que la photo.
- **P25. Chacun peut signaler une photo depuis l'agrandissement** (`consulter-les-photos-des-poses.feature` ; Q330, UX-66) : lien « Signaler cette photo », avec dessous « Par e-mail à contact@acrofunjam.fr » ; message préparé, intitulé « Signalement de la photo 2 de Bird », dont le corps désigne la photo de façon stable (son adresse sur le site, son texte alternatif, son crédit), puis « Ce qui pose problème : ».
- **P26. Un contributeur envoie au plus 20 photos par heure, même s'il les retire ensuite** (P ; Q327) : la 21e de l'heure est irrecevable ; une heure plus tard, il propose de nouveau.

**Décisions du 2026-11-27** (le porteur du produit retient toutes les recommandations)
- **Q313** Pose publiée seulement ; photos jointes à une proposition de pose : étape 11b, acceptées avec la pose.
- **Q314** Une photo par proposition ; envoyer plusieurs photos d'un coup viendra plus tard (plusieurs propositions).
- **Q315** La proposition d'un validateur ou d'un administrateur est publiée directement (API) ; sur le site, il garde « Ajouter une photo » (story 10).
- **Q316** Les photos en attente ne comptent pas parmi les 5 : proposition irrecevable si la pose a déjà 5 photos, acceptation impossible si elle les a atteintes entre-temps ; le validateur retire une photo ou refuse.
- **Q317** 10 propositions de photo en attente par contributeur, toutes poses confondues, plus le plafond d'envois (Q327).
- **Q318** Photo en attente présentée à son contributeur, aux validateurs et aux administrateurs seulement ; l'API vérifie le droit à chaque lecture ; `Cache-Control: private, no-store` ; préfixe à part dans le seau (`proposals/…`).
- **Q319** Fichier supprimé aussitôt au refus ; la proposition garde ses textes et le motif.
- **Q320** La confirmation des droits gardée avec la photo publiée est celle du contributeur (compte et date) ; le validateur ne reconfirme pas. `RightsConfirmation` doit accepter un contributeur (domain-expert).
- **Q321** Le contributeur retire sa proposition tant qu'elle est en attente : supprimée avec son fichier, sans statut « retirée » ; après l'acceptation, adresse de contact. Pas étendu aux autres types de proposition pour l'instant.
- **Q322** Alignée sur Q11 : la photo d'un compte supprimé reste dans la file ; la procédure de suppression du compte (`docs/deploiement.md`) propose de retirer d'abord ses photos en attente.
- **Q323** Ajustements : texte alternatif et crédit seulement, message facultatif ; jamais le fichier ; corriger le crédit reste une correction, jamais un autre auteur.
- **Q324** Photo acceptée après les photos de la pose, dans l'ordre des acceptations ; photo principale seulement si la pose n'en avait pas.
- **Q325** Aperçu dans « Mes propositions » pour une photo en attente et pour une photo acceptée tant qu'elle est publiée ; aucun après un refus.
- **Q326** Modération par le refus avec motif, sans détection automatique ; **procédure écrite** pour un contenu manifestement illicite (conserver ce que la loi impose, signaler à PHAROS), à faire confirmer par une personne compétente en droit ; suspension d'un compte hors story.
- **Q327** Sécurité (complément de l'ADR 0039) : chaîne de la story 10 (format reconnu au contenu, limites de Magick.NET, réencodage, original jamais gardé), traitement synchrone ; **plafond de 20 envois de photo par compte et par heure** (P26) ; limite du corps des requêtes ; `X-Content-Type-Options: nosniff` ; préfixe distinct, fichiers déplacés ou copiés vers le catalogue à l'acceptation sans nouveau traitement ; suppression à la décision et au retrait, nettoyage des orphelins ; pas d'antivirus (à confirmer dans l'ADR).
- **Q328** Politique de confidentialité mise à jour avec la story (P24), datée ; elle mentionne les photos en attente chez Cloudflare (hors UE tant que Q276 n'est pas réglée).
- **Q329** Une phrase d'information **avant** la case des droits, sans seconde case (texte de P22, à faire relire par une personne compétente en droit) ; la story « Conditions d'utilisation » reste à faire avant 11b et 12b.
- **Q330** Lien « Signaler cette photo » dans l'agrandissement, message préparé à contact@acrofunjam.fr, sans compte (P25) ; la story transverse reste à faire.
- **Q331** Aucune notification de la décision ; « Mes propositions » suffit.
- **Q332** Aucune expiration des propositions en attente ; à revoir si la file s'allonge.
- **Q333** Vocabulaire retenu : proposition de photo, photo proposée / retenue, aperçu (d'une photo proposée), ajustements (d'une photo), retirer sa proposition, signaler une photo, plafond d'envois. Écartés : « soumettre une photo », « uploader », « annuler sa proposition », « photo en modération ».
- **UX-60** Invitation « Proposer une photo » dans le groupe d'actions « Proposer… » de la page de la pose ; une invitation dans la section des photos reste une évolution possible.
- **UX-61** Limite des 10 photos en attente vérifiée dès l'arrivée sur la page de proposition (bloc à la place du formulaire, « Voir mes propositions ») : l'API expose le nombre de photos en attente du contributeur.
- **UX-62** Résumé repliable de la charte des photos, « Ce qu'un validateur vérifie », sur la page de proposition (texte revu par l'acroyoga-expert : sécurité, mineurs, recadrage et droits ajoutés).
- **UX-63** « Proposer une autre photo de Throne » après l'envoi, tant que la pose a moins de 5 photos.
- **UX-64** Photo acceptée et publiée dans « Mes propositions » : « Voir la page de Throne » et la phrase de contact pour la faire retirer.
- **UX-65** Pose à 5 photos dans la file : ni « Accepter et publier » ni « Ajuster avant de publier » ; restent « Refuser » et « Gérer les photos de Bird ».
- **UX-66** Message de signalement prérempli qui désigne la photo par son adresse sur le site, son texte alternatif et son crédit (le rang seul n'est pas stable).
- **UX-67** Pas de rappel de sa photo en attente sur la page de la pose dans cette story.
- **UX-68** Aperçus contenus sur le passe-partout : environ 320 px de haut au plus dans la file, 240 px dans « Mes propositions » (à confirmer avec le ui-designer, sans nouveau token si `photoMaxHeight` suffit).
- **UX-69** Après un retrait, un compte rendu remplace la carte (focus et contexte gardés) jusqu'au rechargement.
- **UX-70** Case des droits décochée seulement après une session expirée (le fichier est perdu), pas à chaque changement de photo.
- **UX-71** Compte rendu d'acceptation « La photo de Bird est publiée. », accordé au bouton « Accepter et publier ».
- **Validation du 2026-11-27 (maquette `docs/design/maquettes/11-proposer-une-photo.html`, ADR 0042, modèle du domain-expert)** : plafond de 20 envois par compte et par heure glissante ; un envoi retiré compte encore, un envoi irrecevable ne compte pas ; le plafond vaut aussi pour un validateur ou un administrateur ; si les deux blocages s'appliquent à l'arrivée, celui de la pose à 5 photos passe avant celui des 10 en attente ; résumé de la charte revu par l'acroyoga-expert. Restent ouvertes (sans effet sur la story) : enfant non reconnaissable (de dos, flouté), spotter qui cache les prises, photo presque identique à une photo présente.

**Risques liés aux prérequis manquants** (décision du porteur du produit, non rouverte)
1. **Sans conditions d'utilisation ni licence (Q284)**, la republication repose sur la seule case des droits : elle couvre l'autorisation de l'auteur « sur AcroFunJam », pas l'étendue (réduction, application mobile, durée, retrait de l'accord). Atténué par Q329 ; à reprendre avant 11b et 12b.
2. **Sans mécanisme de signalement**, AcroFunJam héberge désormais des contenus de tiers : le droit (LCEN, règlement sur les services numériques) attend un moyen de notification facile d'accès et un traitement motivé — à faire confirmer. Atténué par Q330, l'adresse de contact et le retrait immédiat (story 10).
3. **Contenus illicites** vus par les validateurs, sans procédure écrite (Q326).
4. **Abus** sans suspension de compte : borné par Q317 et le plafond d'envois (Q327) ; refus un par un sinon.
5. **Photos en attente hors UE** (Q276) et seau des photos non sauvegardé : une photo en attente perdue en cas de sinistre (acceptable).

**Glossaire** : termes validés le 2026-11-27, section « Propositions de photos (story 11) » ; « Utilisateur » précisé (il propose aussi des photos) ; « Plafond d'envois » ajouté (Q327).

**Hors périmètre** : photos jointes à une proposition de pose (11b) ; plusieurs photos par proposition ; photos des transitions (14) ; proposer une vidéo (12b) ; écran mobile ; notification ; suspension d'un compte ; formulaire de signalement (story transverse) ; conditions d'utilisation ; rappel de ses photos en attente sur la page de la pose (UX-67) ; invitation dans la section des photos (UX-60, évolution possible).

**Ordre d'implémentation conseillé** (après le modèle du domain-expert : agrégat de proposition, `RightsConfirmation` d'un contributeur, `AltText` et `PhotoCredit` au noyau partagé, et le complément de l'ADR 0039 : préfixe des propositions, diffusion privée, plafond d'envois)
1. API : P1 (proposition en attente, non présentée), P2, P4 ; puis P12 (file) et P13 (acceptation telle quelle) : le circuit complet.
2. API : P11 (qui voit la photo en attente) et P16 (refus, fichier supprimé).
3. API : P6, P7 (règles de contenu reprises du noyau partagé, métadonnées).
4. API : P3 (publication directe), P19 (« Mes propositions »), P18 (retrait).
5. API : P14 (ajustements), P8, P9, P15 (maximum de 5), P10 (limite par contributeur et nombre de photos en attente, UX-61), P26 (plafond d'envois), P17, P20, P21.
6. Site, contributeur (P22) : invitation, page dédiée (charte repliable, phrase d'usage), confirmation, blocs des 10 en attente et des 5 photos, puis « Mes propositions » avec aperçu, statuts et retrait ; politique de confidentialité (P24) et signalement (P25) **avant la mise en production**.
7. Site, validateur (P23) : carte de la file, place qui reste, agrandissement, décisions et comptes rendus, pose à 5 photos.

### Story 15 « Déclarer ce que je maîtrise » (carte du 2026-11-30, validée le 2026-11-30)
Carte d'example mapping du 2026-11-30 (bdd-analyst), revue par l'acroyoga-expert et l'ux-expert (UX-72 à UX-85), **validée le 2026-11-30** par le porteur du produit : quatre décisions propres (ci-dessous), toutes les autres recommandations retenues (Q334 à Q353, UX-72 à UX-85, exclusions de l'acroyoga-expert). Les numéros 13 (photos dans le flow et l'application) et 14 (photos des transitions) étant réservés, la story prend le numéro 15. Scénarios (tous `@wip`) : `specs/features/repertoire/declarer-ce-que-je-maitrise.feature` (M1 à M11, M15, M16), `specs/features/repertoire/consulter-mon-repertoire.feature` (M12 à M14), et une règle ajoutée à `specs/features/informations-legales/mentions-legales-et-confidentialite.feature` (Q348). Contexte **Répertoire**, cibles @api et @web.

**Décisions du porteur du produit (2026-11-30)**
1. **« Je sais faire » à l'écran**, au lieu de « Je maîtrise » : légende « Je sais faire », cases « en base » / « en flyer » ; noms accessibles « Je sais faire Bird en base », « Je sais faire la transition de Throne vers Bird en flyer », « Je sais faire la transition Ninja Star en base » ; repère du catalogue « Tu sais la faire en base » / « … en flyer » / « … en base et en flyer » ; aide « Enregistré dès que tu coches. » (raccourcie par la décision C ci-dessous) ; messages d'échec reformulés (M11, M16). Le terme métier reste **maîtrise** (`Mastery`, `DeclareMastery`) dans le glossaire, les scénarios et le code ; « valider » reste interdit.
2. **Aucune définition** affichée près des cases (la définition « sans spotter, avec un partenaire de niveau comparable » proposée par l'acroyoga-expert n'est pas retenue).
3. **Cocher une transition suggère ses poses** (M15) : une phrase propose de cocher aussi la pose de départ et la pose d'arrivée dans le même rôle, quand elles ne le sont pas, sans les cocher à la place de la personne. Aucune implication côté API : M5 inchangée.
4. **Visiteur** (remplace la recommandation Q339) : une seule invitation par page de pose, « Connecte-toi pour noter les poses et les transitions que tu sais faire. » avec « Se connecter », retour à la même page après la connexion (M10).

**Décisions du porteur du produit après la revue de la story (2026-11-30)** (revues UX, architecture et visuelle de l'implémentation)
- **A. Session expirée en cochant** : le bandeau habituel dit ce qui n'a pas été enregistré, « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. Se connecter » (« ton choix pour … » évite l'accord avec l'élément : « … pour la transition de Throne vers Bird en flyer n'a pas été enregistré » ; plusieurs : « tes choix pour Throne en base et Bird en base n'ont pas été enregistrés ») ; le focus va sur le lien du bandeau ; plus d'alerte masquée en double (remplace l'annonce `assertive` d'UX-80 ; scénario M11 réécrit).
- **B. Chargement** : pendant le chargement de ce que la personne sait faire, la place du cadre de la pose est réservée par une silhouette inerte (`aria-hidden`, aucune case) ; la règle « pas d'espace réservé » des éléments qui dépendent de la session est levée ici (question 1 de `docs/design/ecrans/15-je-sais-faire.md`).
- **C. Aide** : seulement « Enregistré dès que tu coches. » ; on ne dit plus que la personne seule voit ce qu'elle sait faire, car ses contacts ou amis pourront peut-être le voir plus tard (piste ajoutée aux suites). Le répertoire reste privé pour l'instant (M13, Q337) ; la politique de confidentialité est inchangée sur ce point.
- **D. Libellés des échecs** : élément plus publié, « Impossible d'enregistrer que tu sais faire Bird en base : cette pose n'est plus dans le catalogue. Recharge la page pour le voir à jour. » (« cette transition » pour une transition) ; site périmé, « … : le site a été mis à jour. Recharge la page, puis réessaie. » ; espace fine insécable (U+202F, comme les guillemets des libellés des photos) avant « : » et « ? » dans les libellés de la story.

**Demande du porteur du produit** : « j'aimerais qu'on ajoute la possibilité pour un utilisateur de cocher les figures et transitions qu'il maîtrise ». « Figure » est un terme écarté (« Vocabulaire écarté ») : on dit **pose**, ou **élément** pour « pose ou transition ».

**Story** : en tant qu'utilisateur connecté, je déclare maîtriser, en base, en flyer ou les deux, les poses et les transitions publiées du catalogue, et je retire une maîtrise au besoin ; je retrouve mes maîtrises sur la page de chaque pose et sur les cartes du catalogue, et personne d'autre ne les voit, afin de garder trace de ce que je sais faire et, plus tard, de générer des flows à ma mesure (décisions 18 et 19 de la découverte).

**Existant vérifié le 2026-11-30**
- **Découverte** (décisions 18 et 19, 2026-11-02) : cocher ce qu'on maîtrise est déjà prévu ; la maîtrise est **déclarative** ; l'ensemble forme le **répertoire** ; un flow **pour un duo** se restreindra aux éléments maîtrisés.
- **Carte des contextes** : le contexte **Répertoire** (supporting) est prévu, mais n'existe pas dans le code (seul un test d'architecture le nomme). Relations prévues : Catalogue → Répertoire (identifiants d'éléments, port `IPublishedCatalogItems` pour vérifier qu'un élément est publié ; événements de retrait ou de fusion, qui n'existent pas encore), Identité → Répertoire (`PractitionerId`), Répertoire → Génération de flow (`IMasteredItemsSource`). Il a été choisi plutôt qu'Identité ou que le Catalogue : donnée personnelle, privée, à son propre cycle de vie (« Pourquoi un contexte Répertoire »).
- **Glossaire** : Pratiquant, Répertoire, Maîtrise (« par rôle : non tranché »), Déclarer maîtriser / retirer une maîtrise (`DeclareMastery` / `WithdrawMastery`, « cocher » réservé à l'interface), Duo, Flow pour un duo.
- **Questions ouvertes** (« Répertoire et duo ») : maîtrise par rôle **[bloquant]** ; règle du duo ; composition du duo ; élément modifié, fusionné ou retiré ; visibilité ; implication transition → poses ; flow pour un seul pratiquant.
- **Génération de flow** (story 9) : anonyme et sans état ; flow pour un duo et répertoire hors périmètre (Q202) ; « pratiquant » réservé à l'utilisateur qui tient un répertoire (Q210).
- **Site** : catalogue en cartes (`/`) ; page d'une pose (`/poses/:id`) avec ses sections « Transitions depuis » et « Transitions vers » ; **aucune page propre à une transition** ; aucune page « Mon compte » à l'écran. **Application** : générateur de flow seulement, sans compte ni catalogue (story 9b).
- **Données personnelles** : la politique de confidentialité liste les données et leur durée ; la suppression d'un compte se fait à la main (Q274, `docs/deploiement.md`).
- **Aucun retrait ni aucune fusion** d'élément publié n'existe ; une pose se modifie (story 6, renommage compris) ; une transition ne se modifie pas encore.

**Règles et exemples** (Alice et Chloé utilisatrices, Bruno validateur, Paul administrateur ; poses Throne, Bird, Star ; transitions Throne → Bird sans nom et Ninja Star de Star vers Star)
- **M1. Un pratiquant déclare maîtriser une pose publiée en base, en flyer, ou les deux** (Q335, Q336).
  - Alice déclare Bird en base : son répertoire contient Bird, en base oui, en flyer non. En flyer : l'inverse.
  - Alice, qui maîtrise Bird en base, la déclare en flyer : oui / oui.
- **M2. Un pratiquant déclare maîtriser une transition publiée en base, en flyer, ou les deux.**
  - Throne → Bird en flyer ; Ninja Star (washing machine) en base, comme toute transition.
  - Transition où les rôles s'échangent (rare en L-basing, plus courant en standing) : « en base » et « en flyer » désignent le rôle tenu **au départ** (acroyoga-expert). Le catalogue devra le dire quand il décrira de telles transitions ; sans scénario ici.
- **M3. Un pratiquant retire une maîtrise pour un rôle, sans toucher à l'autre.**
  - Bird en base et en flyer, retrait en flyer : reste en base. Retrait des deux : Bird quitte le répertoire ; répertoire vide.
- **M4. Déclarer une maîtrise déjà déclarée, ou retirer une maîtrise absente, est sans effet** (Q343).
  - Bird en base déclarée deux fois : une seule maîtrise. Retirer Bird en flyer jamais déclarée : rien ne change, aucune erreur.
- **M5. Maîtriser une transition n'implique pas de maîtriser ses poses, ni l'inverse** (Q342).
  - Alice déclare Throne → Bird en base : son répertoire ne contient ni Throne ni Bird.
  - Sur le site, une suggestion propose de cocher les poses (M15) ; la règle du domaine ne change pas.
- **M6. Seule une personne connectée déclare ou retire une maîtrise** (Q338).
  - Bruno (validateur) et Paul (administrateur) tiennent aussi un répertoire.
  - Un visiteur : il faut être connecté. Un compte supprimé depuis la connexion : se reconnecter.
- **M7. Seuls une pose ou une transition publiées se déclarent** (Q340).
  - « High Bird », proposée par Chloé et en attente : pose introuvable. Bird → Star, proposée et en attente : transition introuvable.
- **M8. Une modification de la pose ne change pas sa maîtrise** (Q341).
  - Alice maîtrise Bird en flyer ; une modification passe sa difficulté flyer à « intermédiaire » : Alice la maîtrise toujours en flyer.
- **M9. Sur le site, une personne connectée déclare et retire ses maîtrises depuis la page d'une pose** (Q344, Q350, Q351, UX-72 à UX-77, UX-81, UX-84, UX-85, décisions 1 et 2).
  - Un bloc « Je sais faire » (`fieldset`, légende visible) avec deux cases en pastilles « en base » et « en flyer » : celui de la pose en haut du corps de la page (sous le ciel, avant la photo principale) ; celui de chaque transition des deux sections juste après ses difficultés. Aucune définition près des cases.
  - Enregistrées dès qu'on coche, sans bouton ni annonce de succès ; une seule aide, sous la légende du bloc de la pose : « Enregistré dès que tu coches. » (décision C).
  - Alice coche Bird en base : à la visite suivante, Bird est cochée en base, pas en flyer.
  - Alice coche Throne → Bird en flyer depuis la page de Throne : la page de Bird la présente cochée en flyer dans « Transitions vers Bird ».
  - Alice décoche Bird en base : plus rien n'est coché.
  - Sur la page de Star, Alice coche Ninja Star en base dans « Transitions depuis Star » : elle est aussi cochée en base dans « Transitions vers Star » (UX-81).
- **M10. Sur le site, un visiteur est invité une seule fois, sur la page d'une pose, à se connecter pour noter ce qu'il sait faire** (décision 4, remplace la recommandation Q339).
  - « Connecte-toi pour noter les poses et les transitions que tu sais faire. » et « Se connecter », à l'emplacement du bloc de la pose ; aucune case, aucune invitation par transition.
  - Après la connexion, retour sur la même page, avec les cases.
- **M11. Sur le site, une maîtrise qui n'a pas pu être enregistrée n'est pas présentée comme déclarée** (Q351, UX-78, UX-80).
  - AcroFunJam injoignable en cochant : la case revient décochée ; sous le bloc : « Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. » (transition : « … que tu sais faire la transition de Throne vers Bird en flyer… »).
  - En décochant : la case revient cochée ; « Impossible de retirer Bird en base de ce que tu sais faire : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. ».
  - Session expirée ou compte supprimé : comportement habituel du site (bandeau « session expirée », en-tête en mode visiteur, focus sur le lien du bandeau) ; le bandeau dit « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. » ; aucune autre annonce ; les cases disparaissent (décision A, scénario réécrit).
  - Pose ou transition plus publiée, site périmé : libellés de la décision D.
- **M15. Sur le site, cocher une transition suggère de cocher aussi ses poses, sans les cocher à sa place** (décision 3).
  - Alice coche Throne → Bird en base depuis la page de Throne : sous le bloc de la transition, « Et ses poses, tu sais les faire en base ? » avec le bouton « Cocher aussi Throne et Bird en base » ; Throne n'est pas cochée pour autant.
  - Throne déjà cochée en base : « Cocher aussi Bird en base ». Les deux déjà cochées dans ce rôle : aucune suggestion. Ninja Star en base : « Cocher aussi Star en base ».
  - Le bouton coche les poses dans ce rôle (la case de Throne en haut de la page aussi) ; la suggestion disparaît alors, ou quand Alice décoche la transition, ou en quittant la page. Jamais présentée au chargement de la page.
- **M16. Sur le site, une case n'est présentée que si le répertoire est connu** (UX-79).
  - Les cases n'apparaissent qu'une fois la session et le répertoire chargés (une case vide affichée trop tôt serait fausse) ; en attendant, une silhouette inerte, sans case, réserve la place du cadre de la pose (décision B).
  - Répertoire impossible à charger : aucune case dans la page ; à la place du bloc de la pose, « Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie. » et « Réessayer » ; le reste de la page s'affiche normalement.
- **M12. Le pratiquant consulte son répertoire : chaque élément maîtrisé, sous son nom actuel, avec les rôles où il le maîtrise** (API ; la page « Mon répertoire » est la story 15b).
  - Ordre : les poses dans l'ordre du catalogue, puis les transitions dans l'ordre du catalogue sur la pose de départ, puis sur la pose d'arrivée, puis sur le nom, sans nom en premier (recommandation, alignée sur la page d'une pose).
  - Répertoire vide. « Foldd Leaf » renommée « Folded Leaf » : présentée « Folded Leaf ». Un visiteur : il faut être connecté.
- **M13. Le répertoire est privé : chacun ne voit que ses propres maîtrises** (Q337).
  - Alice maîtrise Bird en base ; Chloé consulte son répertoire : vide ; sur la page de Bird, rien n'est coché pour Chloé.
- **M14. Sur le site, la carte d'une pose du catalogue indique si on la maîtrise, et dans quel rôle** (Q344).
  - Repère en lecture seule, une ligne de texte (icône coche décorative) après les difficultés et les étiquettes : « Tu sais la faire en base », « Tu sais la faire en flyer », « Tu sais la faire en base et en flyer » (UX-82) ; aucun repère pour une pose non maîtrisée, ni pour un visiteur.
  - Répertoire impossible à charger sur le catalogue : aucun repère et aucune erreur (enrichissement).
- **Politique de confidentialité** (Q348) : le répertoire (« les poses et les transitions qu'on déclare savoir faire ») n'est présenté qu'à son titulaire ; conservé jusqu'à ce qu'on décoche chaque élément ou à la suppression du compte.

**Décisions du 2026-11-30** (le porteur du produit retient toutes les recommandations, sauf Q339 et le libellé de Q350, remplacés par ses décisions 1 et 4)
- **Q334** Contexte **Répertoire** (déjà prévu), dossier `specs/features/repertoire/` ; ni Identité, ni nouveau contexte « Progression ».
- **Q335** Maîtrise **binaire**, sans niveaux ; une liste « je travaille » (terme de la communauté : **travailler** un élément) pourra venir à part.
- **Q336** Maîtrise **par rôle de pratique**, en base et en flyer, indépendamment (confirmée par l'acroyoga-expert).
- **Q337** Répertoire **privé** : ni les autres utilisateurs, ni les validateurs, ni les administrateurs ; le partage viendra avec le duo (15e), avec accord.
- **Q338** **Toute personne connectée** tient un répertoire, vide au départ ; capacité dédiée ou simple authentification : au domain-expert.
- **Q339** Remplacée par la décision 4 : une invitation unique par page de pose pour le visiteur (M10).
- **Q340** **Publié seulement** : une pose ou une transition en attente, ou inconnue, est introuvable.
- **Q341** Élément **modifié** : la maîtrise reste, nom actuel ; **retiré ou fusionné** (n'existe pas encore) : maîtrise retirée avec l'élément, reportée sur l'élément gardé en cas de fusion, à la story qui l'introduira.
- **Q342** **Aucune implication** transition → poses côté domaine ; sur le site, une suggestion (décision 3, M15) ; l'exigence des poses dans un flow « dans mon répertoire » se tranchera en 15d (l'acroyoga-expert recommande de les exiger).
- **Q343** Déclaration répétée ou retrait d'une maîtrise absente : **sans effet**.
- **Q344** Cases sur la **page d'une pose** (la pose et chaque transition des deux sections) ; **repère** en lecture seule sur la carte du catalogue ; cocher depuis le catalogue : 15b.
- **Q345** Filtre du catalogue : **story 15c**.
- **Q346** Génération : **15d** « Générer un flow dans mon répertoire » (seul, en choisissant son rôle), **15e** « Générer un flow pour un duo » ; garder le rappel du spotter dans ces flows (acroyoga-expert : un répertoire déclaratif ne remplace pas un spotter).
- **Q347** **Site et API** seulement ; le répertoire sur mobile viendra avec la connexion dans l'application.
- **Q348** **Politique de confidentialité** mise à jour avec la story ; la procédure de suppression du compte (`docs/deploiement.md`) supprime aussi le répertoire.
- **Q349** **Date de déclaration enregistrée** (`MasteryDeclared` / `MasteryWithdrawn`), **jamais présentée** ; pas d'historique. Un rappel « toujours d'actualité ? » (une maîtrise se perd : blessure, pause) est noté pour plus tard.
- **Q350** Libellés : **« Je sais faire »** (décision 1), cases « en base » / « en flyer », repère « Tu sais la faire… » ; jamais « Je maîtrise » à l'écran ni « valider ».
- **Q351** Enregistrement **dès qu'on coche**, sans bouton ; en cas d'échec, la case revient à son état enregistré et le site le signale (M11).
- **Q352** Découpage : **15** (page d'une pose, API du répertoire, repère, politique de confidentialité) ; **15b** page « Mon répertoire » (liste, cocher en série : le moyen rapide de remplir son répertoire) ; **15c** filtre ; **15d** flow dans mon répertoire ; **15e** flow pour un duo ; plus tard, l'application.
- **Q353** **Aucune limite** au nombre de maîtrises.

**Décisions UX (revue de l'ux-expert, toutes retenues)**
- **UX-72** Bloc de la pose en haut du corps de la page, sous le ciel, avant la photo principale (pas dans le ciel : contrastes non vérifiés).
- **UX-73** Bloc de chaque transition juste après ses lignes de difficulté, avant étiquettes, description et vidéos ; distinct du pied de gestion des validateurs.
- **UX-74** Un `fieldset` de légende visible « Je sais faire », deux vraies cases en pastilles (`groupe-cases-pastilles.md`), 44 px de haut ; à 320 px, légende au-dessus, pastilles sur une ligne, à la ligne au zoom ; couleur de rôle pour l'état coché à étudier par le ui-designer.
- **UX-75** Noms accessibles par un préfixe masqué dans le `label` (jamais `aria-label`) : « Je sais faire Bird en base », « Je sais faire la transition de Throne vers Bird en flyer », « Je sais faire la transition Ninja Star en base ».
- **UX-76** Case mise à jour tout de suite, jamais désactivée pendant l'envoi ; clics rapides : seul le dernier état voulu est envoyé ; requête jamais annulée en quittant la page ; répertoire rechargé après un succès.
- **UX-77** Succès silencieux (pas de toast ni d'annonce) ; une seule aide sous la légende de la pose, reliée par `aria-describedby`.
- **UX-78** Injoignable : case revenue à son état, message d'erreur (`role="alert"`) sous le bloc, nommant l'élément et le rôle, focus gardé, message effacé au prochain succès du bloc.
- **UX-79** Cases présentées seulement une fois la session et le répertoire connus ; répertoire impossible à charger : un message et « Réessayer » à la place du bloc de la pose, aucune case (M16).
- **UX-80** Session expirée ou compte supprimé : bandeau habituel, en-tête en mode visiteur, cases disparues, focus sur le bandeau, annonce `assertive` de ce qui n'a pas été enregistré, retour sur la même page après la reconnexion (scénario M11 réécrit). **Remplacé en partie par la décision A** : c'est le bandeau qui dit ce qui n'a pas été enregistré, sans annonce `assertive`.
- **UX-81** Washing machine présente dans les deux sections : ses deux blocs partagent le même état (scénario ajouté).
- **UX-82** Repère du catalogue : ligne de texte avec icône coche décorative, après difficultés et étiquettes, ni pastille ni case ni arrêt de tabulation ; répertoire non chargé sur le catalogue : aucun repère, aucune erreur.
- **UX-83** Visiteur : au plus une phrase par page, à l'emplacement du bloc de la pose (retenue, décision 4).
- **UX-84** Ordre de tabulation : dans une transition, lien de l'autre pose, « en base », « en flyer », puis vidéos et gestion ; le bloc de la pose est le premier contrôle après le lien « Catalogue » ; focus visible autour de toute la pastille.
- **UX-85** Rien par la seule couleur : coche, bordure de 2 px, semi-gras ; repère en texte ; couleurs forcées `Highlight` et `CanvasText`.

**Suggestion des poses (décision 3) : forme recommandée** (à confirmer par l'ux-expert et le ui-designer lors de la maquette)
- Juste sous le bloc de la transition qu'on vient de cocher, une phrase et **un seul bouton** (pas un lien : il agit sur la page) : « Et ses poses, tu sais les faire en base ? » + « Cocher aussi Throne et Bird en base ». Le bouton ne nomme que les poses pas encore cochées dans ce rôle (« Cocher aussi Bird en base » ; washing machine : « Cocher aussi Star en base ») ; aucune suggestion si elles le sont déjà.
- Pas de bouton « Non merci » : ignorer la suggestion suffit ; elle disparaît quand on l'utilise, quand on décoche la transition ou en quittant la page, et n'est jamais présentée au chargement.
- Annoncée une fois en `polite` (le texte du bouton suffit) ; placée juste après les cases dans l'ordre de tabulation ; le bouton déclare chaque pose comme une case (mêmes messages d'échec), et la case de la pose de la page se coche aussi.
- Une seule suggestion par transition, pour le dernier rôle coché.

**Exclusions assumées (acroyoga-expert)** : côté gauche ou droit (une variante du catalogue, jamais une case de plus) ; **spotter** non couvert comme rôle de pratique ; **partenaire** non modélisé (on sait faire un élément avec un partenaire donné, pas dans l'absolu : à garder en tête pour 15e) ; transitions où les rôles s'échangent : le rôle de pratique désigne celui tenu **au départ**.

**Glossaire** : termes validés le 2026-11-30, section « Répertoire du pratiquant » : Pratiquant, Répertoire, Maîtrise, Rôle de pratique, Déclarer maîtriser / retirer une maîtrise, Consulter son répertoire, Repère de maîtrise ; ajouts : « Je sais faire » (libellé d'interface de la maîtrise), Suggestion des poses (d'une transition) ; Spotter précisé (pas un rôle de pratique). Noms de code (`PracticeRole`, `GetMyRepertoire`) : au domain-expert.

**Hors périmètre** : page « Mon répertoire » (15b) ; filtre du catalogue (15c) ; génération de flow dans son répertoire (15d) ou pour un duo (15e) ; niveaux de maîtrise ; liste « je travaille » ; partage du répertoire (piste notée par la décision C : plus tard, ses contacts ou amis pourront peut-être voir ce qu'une personne sait faire ; à cadrer avec 15e et la politique de confidentialité) ; application mobile ; retrait ou fusion d'un élément du catalogue ; définition affichée de la maîtrise (décision 2) ; côté gauche ou droit ; spotter ; partenaire ; rappel « toujours d'actualité ? ».

**Ordre d'implémentation conseillé** (après le modèle du domain-expert : agrégat `Repertoire`, `PractitionerId`, port `IPublishedCatalogItems`, et la création du contexte avec `/new-bounded-context`)
1. API : M1 (pose en base) avec M12 (consulter son répertoire, qui sert d'assertion), puis M3 (retrait) et M4 (sans effet).
2. API : M2 (transitions), M7 (publié seulement), M6 (personne connectée, compte supprimé).
3. API : M5 (indépendance), M13 (privé), M8 et le renommage de M12 (nom actuel), ordre de M12.
4. Site : M9 (bloc de la pose, aide, puis transitions, washing machine), M16 (répertoire non chargé), M11 (injoignable, session expirée).
5. Site : M10 (invitation du visiteur et retour après connexion), M15 (suggestion des poses).
6. Site : M14 (repère du catalogue, répertoire non chargé), M13 côté site.
7. Politique de confidentialité (Q348) **avant la mise en production**.

### Story 15b « Mon répertoire » (carte du 2026-11-30, **validée le 2026-11-30**)
Carte d'example mapping du 2026-11-30 (bdd-analyst), revue par l'acroyoga-expert et l'ux-expert (UX-86 à UX-112, D1 à D8), **validée le 2026-11-30** par le porteur du produit. Prévue par le découpage de la story 15 (Q352 : « page Mon répertoire, liste, cocher en série : le moyen rapide de remplir son répertoire »). Scénarios (tous `@wip`) : `specs/features/repertoire/remplir-ce-que-je-sais-faire.feature` (R1 à R10, R12, R13, @web) et `specs/features/catalogue/lister-les-transitions-du-catalogue.feature` (R11, @api). Contexte **Répertoire** (page) et **Catalogue** (nouvelle lecture) ; cibles @web et @api ; pas de mobile (Q347). À l'écran : « Je sais faire », jamais « maîtriser » ni « valider » (décision 1 de la story 15).

**Story** : en tant qu'utilisateur connecté, j'ouvre depuis l'en-tête une page « Ce que je sais faire » qui présente tout le catalogue publié, les poses (avec leur vignette) puis les transitions, avec leurs cases « Je sais faire » en base / en flyer ; je coche et décoche sans ouvrir la page de chaque pose, je cherche par nom, je restreins la page à ce que je sais faire et je vois, rôle par rôle, combien de poses et de transitions je sais faire, afin de remplir vite mon répertoire et d'en avoir la vue d'ensemble.

**Existant vérifié le 2026-11-30**
- **API** : `GET /repertoire` (éléments maîtrisés, nom actuel, rôles, ordre de M12), `PUT` / `DELETE /repertoire/{poses|transitions}/{id}/practice-roles/{role}` (capacité « tenir un répertoire », accordée dès le rôle utilisateur). Le chemin `/repertoire` (et `/repertoire/*`) est **réservé à l'API** et transmis par le serveur : la page du site doit en avoir un autre (Q372).
- **Catalogue** : `GET /catalog/poses` liste les poses publiées (nom, difficultés, indicateurs de flow, étiquettes, vignette : `thumbnail`, adresse de la vignette de la photo principale, absente sans photo ; vérifié le 2026-11-30, la vignette de la page ne demande aucune donnée nouvelle) ; `GET /catalog/poses/{id}` donne la page d'une pose avec ses transitions depuis et vers. **Aucune lecture ne liste toutes les transitions publiées** : il faudrait ouvrir la page de chaque pose (Q366).
- **Site** : composants de la story 15 dans `front/apps/web/src/repertoire/` (`MasteryProvider`, cases, enregistrement dès qu'on coche, une requête par case, messages d'échec, suggestion des poses, silhouette de chargement) ; le site compose le catalogue et le répertoire côté client (carte des contextes) ; repère « Tu sais la faire… » sur les cartes du catalogue.
- **En-tête** : marque, navigation « Propositions à valider » (validateurs et administrateurs, avec pastille), zone « Compte » (adresse, initiale, « Se déconnecter » ; visiteur : « Se connecter », « S'inscrire »). **Aucun menu du compte** ; « Mes propositions » s'ouvre depuis les actions du catalogue (« Générer un flow », « Proposer une pose », « Mes propositions », « Étiquettes »).
- **« Mes propositions »** (modèle de page personnelle) : `/mes-propositions` ; un visiteur est envoyé vers la connexion avec une ligne de contexte et revient ; session expirée : bloc durable « se reconnecter » ; titre de document « Mes propositions – AcroFunJam ».
- **Glossaire** : « Consulter son répertoire » annonce la page « Mon répertoire » (15b) ; à l'écran, le répertoire se dit « ce que tu sais faire » (« Impossible de charger ce que tu sais faire. »).

**Règles et exemples** (Alice et Chloé utilisatrices, Bruno validateur ; poses Bird, Star, Throne ; transitions Bird → Throne, Throne → Bird, Ninja Star de Star vers Star)
- **R1. Toute personne connectée trouve la page « Ce que je sais faire » depuis l'en-tête et depuis la page d'une pose ; un visiteur doit se connecter** (Q354, Q369, décision 1, D1, D8).
  - Utilisateur, validateur, administrateur : lien « Ce que je sais faire » dans la zone Compte ; il ouvre la page. Écran étroit : « Je sais faire » visible, nom accessible « Ce que je sais faire ». Visiteur : aucun lien.
  - Visiteur qui ouvre la page : connexion avec « Connecte-toi pour noter les poses et les transitions que tu sais faire. », puis retour sur la page.
  - Page de Bird : le lien « Tout ce que je sais faire », dans l'aide du bloc « Je sais faire », ouvre la page.
- **R2. La page présente toutes les poses, puis toutes les transitions publiées, chacune avec ses cases cochées selon le répertoire** (Q355, Q357, Q358 changée par la décision 2).
  - Poses dans l'ordre du catalogue : Bird (flyer), Star (rien), Throne (base et flyer).
  - Transitions groupées par pose de départ : « Depuis Bird » : « Vers Throne » ; « Depuis Star » : « Ninja Star, vers Star » ; « Depuis Throne » : « Vers Bird ». Une transition d'une pose vers elle-même une seule fois, sous sa pose de départ.
  - « High Bird » en attente : absente. Chaque élément présente ses difficultés base et flyer (Ninja Star : avancé / avancé) ; ni étiquette, ni description.
  - Bird, qui a une photo : vignette de sa photo principale (décorative) ; Star, sans photo : ni vignette ni espace réservé ; une transition : jamais de vignette.
- **R3. Chaque élément mène à sa page : une pose à la sienne, une transition à sa place dans la page de sa pose de départ** (Q359, D5) : Throne → Bird mène à la page de Throne, sur la transition (`#transition-<id>`, focus dessus).
- **R4. Cocher ou décocher sur la page déclare ou retire la maîtrise, comme sur la page d'une pose** (règles M1 à M8, M11 inchangées ; D7).
  - Bird cochée en base ici : cochée en base sur la page de Bird. Throne → Bird décochée en flyer : plus cochée sur la page de Throne.
  - Injoignable : la case revient, « Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie. ».
  - Session expirée : bandeau « Ta session a expiré : ton choix pour Bird en base n'a pas été enregistré. » ; le corps de la page laisse place à « Connecte-toi pour noter les poses et les transitions que tu sais faire. » et « Se connecter » (retour sur la même vue et la même recherche).
- **R5. Cocher une transition suggère de cocher aussi ses poses, sans les cocher à sa place** (M15 reprise, Q365, D3) : « Cocher aussi Throne et Bird en base » coche les cases des poses dans la section des poses ; dans la vue « Seulement ce que je sais faire », il n'insère aucune pose dans la liste.
- **R6. La vue « Seulement ce que je sais faire » ne présente que les éléments cochés dans au moins un rôle** (Q355, Q356, Q368, D2).
  - Vue présentée à l'arrivée : « Tout le catalogue ». Vue « Seulement ce que je sais faire » : Bird (flyer), Ninja Star (base).
  - Bird décochée dans cette vue : elle reste présentée, décochée, jusqu'au changement de vue, à une nouvelle recherche ou au rechargement.
  - Répertoire vide : « Tu n'as encore coché aucune pose ni aucune transition. » et « Voir tout le catalogue », qui présente la vue « Tout le catalogue ».
- **R7. La recherche par nom restreint les poses et les transitions présentées** (Q360, D3, D4).
  - « bird » : Bird ; Bird → Throne, Throne → Bird. « NINJA » : aucune pose (« Aucune pose ne correspond à « NINJA ». ») ; Ninja Star. « star » : Star ; Ninja Star.
  - « Hand to Hand » : « Aucune pose ni aucune transition ne correspond à « Hand to Hand ». ».
  - Vue restreinte (Bird et Star en base) : « bird » présente Bird seule ; Bird décochée puis « r » : Star seule (la recherche recalcule la vue).
  - Vue restreinte (Star seule), « bird » : « Aucune pose ni aucune transition que tu sais faire ne correspond à « bird ». » et « Chercher dans tout le catalogue », qui présente Bird dans la vue « Tout le catalogue ».
- **R8. La page dit, pour chaque rôle de pratique, combien de poses et de transitions la personne sait faire** (Q363, décision 3).
  - Rien : « Tu n'as encore rien coché. » Bird en base : « En base : 1 pose. En flyer : rien de coché. » Ninja Star en flyer : « En base : rien de coché. En flyer : 1 transition. » Bird dans les deux rôles : « En base : 1 pose. En flyer : 1 pose. » Bird, Star et Ninja Star en base, Bird en flyer : « En base : 2 poses et 1 transition. En flyer : 1 pose. »
  - Le compteur suit les cases (sans annonce) et porte sur tout le répertoire, même pendant une recherche ; masqué quand la vue restreinte est vide.
- **R9. La page ne présente une case que si le catalogue et le répertoire sont connus** (M16 reprise, D6) : aucune case et « Réessayer » ; répertoire impossible à charger : « Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie. » ; catalogue impossible à charger : « Impossible de charger le catalogue. Vérifie ta connexion Internet, puis réessaie. ».
- **R10. Une section sans élément le dit** : « Le catalogue ne contient encore aucune pose. », « Le catalogue ne contient encore aucune transition. » (tests unitaires, sans scénario).
- **R11. (API, Catalogue) La liste des transitions du catalogue présente chaque transition publiée, avec ses poses sous leur nom actuel et ses difficultés, dans l'ordre du catalogue** (Q366) : publique ; ordre pose de départ, pose d'arrivée, nom (sans nom en premier) ; une transition en attente n'y est pas ; « Foldd Leaf » renommée « Folded Leaf » : présentée « Folded Leaf ».
- **R12. Chaque pose dont des transitions au départ sont présentées mène à son groupe « Depuis » dans la page** (décision 4) : Bird, lien « Ses transitions » (nom accessible « Ses transitions depuis Bird ») vers « Depuis Bird » ; Folded Leaf, sans transition au départ : aucun lien ; vue restreinte où aucune transition depuis Bird n'est cochée : aucun lien.
- **R13. La vue et la recherche sont retrouvées au retour depuis la page d'une pose** (Q371, UX-92) : vue « Seulement ce que je sais faire », recherche « bird », ouverture de Bird puis retour : même vue, même recherche, même position.

**Décisions du porteur du produit (2026-11-30)**
1. **En-tête** (D1, option a) : lien direct dans la zone Compte ; libellé « Ce que je sais faire » à partir de 64em, « Je sais faire » visible en dessous avec le nom accessible complet ; avatar masqué sous 40em. **La refonte de l'en-tête (Q23) reste due avant la prochaine entrée de navigation** : aucune autre entrée ne s'ajoute sans elle.
2. **Vignette** de la photo principale pour chaque pose, pas pour les transitions (Q358 changée). `GET /catalog/poses` la fournit déjà (`thumbnail`) : aucune donnée nouvelle, aucun scénario `@api` ajouté.
3. **Compteur par rôle** : « En base : 2 poses et 1 transition. En flyer : 12 poses. » ; un rôle sans rien : « rien de coché » ; rien du tout : « Tu n'as encore rien coché. » (Q363 changée).
4. **Lien « Ses transitions »** sur chaque pose qui a des transitions au départ présentées, vers son groupe « Depuis Bird » dans la page (R12).
5. **Toutes les autres recommandations sont retenues** : celles de la carte (Q354 à Q372, ci-dessous) et celles de l'ux-expert (UX-86 à UX-112, D1 à D8 recommandés).
6. **Restent notés, non retenus maintenant** : autres noms des poses (« Chair », « l'oiseau », « H2H ») comme **dette connue**, cette page en étant le premier usage (voir « Alias / nom d'usage » au glossaire) ; état « j'apprends » ; date d'une case. Pas de définition de « je sais faire » à l'écran (décision 2 de la story 15 maintenue). « Washing machine » n'est pas employé pour toute transition X → X (remarque de l'acroyoga-expert : le terme désigne une séquence en boucle) : les textes de la story disent « transition d'une pose vers elle-même ».

**Décisions du 2026-11-30** (questions de la carte, recommandations retenues sauf mention)
- **Q354** Page « Ce que je sais faire » (« répertoire » n'apparaît pas à l'écran) ; lien direct dans la zone Compte de l'en-tête pour toute personne connectée (décision 1) ; **et** lien discret « Tout ce que je sais faire » depuis le bloc d'une pose (D8, change la recommandation).
- **Q355** Les deux : vues « Tout le catalogue » et « Seulement ce que je sais faire » (libellé D2).
- **Q356** Toujours « Tout le catalogue » à l'arrivée ; vue gardée dans l'adresse.
- **Q357** Poses, puis transitions groupées par pose de départ (« Depuis Throne »), ordre de M12 ; une transition d'une pose vers elle-même une fois ; raccourci « Ses transitions » (décision 4) pour compenser la distance entre une pose et ses transitions.
- **Q358** Nom, difficultés base et flyer, cases ; **vignette pour chaque pose** (décision 2), aucune pour les transitions ; ni étiquette, ni description, ni vidéo.
- **Q359** Une pose mène à sa page ; une transition à la page de sa pose de départ, **ancrée sur la transition** (D5).
- **Q360** Recherche par nom, un seul champ, sur les deux sections ; nom de la transition ou de ses poses ; sans casse, accents ni traits d'union ; recalcule la vue restreinte (D3).
- **Q361** Pas de filtre par difficulté ou par étiquette : 15c.
- **Q362** Pas de filtre « pas encore coché » ; à reconsidérer à l'usage.
- **Q363** Compteur **par rôle** (décision 3), sans « sur N », sur tout le répertoire, jamais annoncé.
- **Q364** Pas de cochage en masse (confirmé par l'acroyoga-expert : risque de sécurité pour les flows de 15d, 15e).
- **Q365** Suggestion des poses reprise ; elle n'insère rien dans la vue restreinte (D3).
- **Q366** `GET /catalog/transitions`, publique, dans le Catalogue (R11) ; à consigner dans un ADR court ou en complément de l'ADR 0043.
- **Q367** Trois lectures au chargement, ni pagination ni virtualisation (UX-96) ; une requête par case.
- **Q368** Élément décoché gardé dans la vue restreinte jusqu'au changement de vue, à une nouvelle recherche ou au rechargement.
- **Q369** Visiteur : aucun lien, connexion avec ligne de contexte puis retour ; session expirée : bandeau et invitation à la place du corps (D7).
- **Q370** Site seulement ; partage hors périmètre.
- **Q371** Vue et recherche dans l'adresse (`replaceState`), position gardée au retour (UX-92) ; un scénario ajouté (R13).
- **Q372** Adresse `/je-sais-faire`.

**Décisions UX (revue de l'ux-expert, toutes retenues)**
- **UX-86** Sous 40em, avatar retiré quand le lien est présent ; l'en-tête passe à la ligne au zoom, sans défilement horizontal.
- **UX-87** « Ce que je sais faire » visible à partir de 64em ; « Je sais faire » visible en dessous (`aria-hidden`), nom accessible complet dans le lien, sans `aria-label`.
- **UX-88** Page courante marquée (`aria-current`, soulignement) ; lien absent pour un visiteur et tant que la session est en attente ; titre « Ce que je sais faire – AcroFunJam ».
- **UX-89** Ordre : h1, compteur, aide « Coche ce que tu sais faire, en base et en flyer. Enregistré dès que tu coches. », recherche, vues, « Aller aux transitions », h2 « Poses », h2 « Transitions » et h3 « Depuis Bird ».
- **UX-90** Vues en boutons radio, légende « Afficher » ; ni onglets ni case unique.
- **UX-91** Champ « Rechercher une pose ou une transition », filtrage pendant la frappe, « Entrée » ferme le clavier, « Effacer la recherche » visible, « Échap » efface ; pas de recherche collante.
- **UX-92** Vue et recherche dans l'adresse par `replaceState` ; position de défilement rétablie au retour.
- **UX-93** Une rangée par élément, sans carte (variante `mastery--row` pour le ui-designer) : nom, difficultés compactes avec le rôle écrit, pastilles ; légende « Je sais faire » masquée visuellement.
- **UX-94** Sous « Depuis Bird » : « Vers Throne », « Ninja Star, vers Star » ; nom accessible des cases complet.
- **UX-95** Titres pour la navigation, « Aller aux transitions » en haut, « Revenir à la recherche » en fin de section ; pas d'index alphabétique.
- **UX-96** Pas de virtualisation ; `content-visibility: auto` au-delà de quelques centaines d'éléments ; tout d'un bloc après les trois lectures.
- **UX-97** Lien d'une transition ancré `#transition-<id>` sur la page de sa pose de départ, focus sur la transition.
- **UX-98** Cases comme à la story 15 ; échec sous la rangée, focus sur la case ; alertes empilées hors ligne acceptées, à revoir à l'usage.
- **UX-99** Un échec d'enregistrement en cours quand on quitte la page n'est pas perdu en silence (`MasteryProvider` au-dessus des routes ou échec dit au retour) ; à vérifier à l'implémentation.
- **UX-100** Suggestion sous la rangée de la transition ; accepter ne fait rien défiler, focus sur la case de la transition, annonce existante.
- **UX-101** Recherche annoncée environ 500 ms après la dernière frappe : « 1 pose et 2 transitions correspondent. ».
- **UX-102** Changement de vue annoncé : « Seulement ce que je sais faire : 2 poses et 1 transition. » ; focus sur le bouton radio.
- **UX-103** Élément décoché dans la vue restreinte sans rendu propre.
- **UX-104** Liste de la vue restreinte figée ; la recherche recalcule, la suggestion n'insère rien (D3).
- **UX-105** « Voir tout le catalogue » bascule la vue, focus sur « Tout le catalogue » ; compteur masqué quand la vue restreinte est vide.
- **UX-106** Vue restreinte sans résultat : « Aucune pose ni aucune transition que tu sais faire ne correspond à « x ». » et « Chercher dans tout le catalogue » (D4).
- **UX-107** Une section vidée par la recherche garde son titre et dit « Aucune pose ne correspond à « NINJA ». » (ou « Aucune transition… »).
- **UX-108** Chargement : h1, silhouette inerte sans contrôle ; au-delà d'environ 1 s, « Chargement de ce que tu sais faire… » (`role="status"`).
- **UX-109** Échec de chargement : un message, « Réessayer », focus sur le h2 « Poses » après une nouvelle tentative réussie ; message propre au catalogue (D6).
- **UX-110** Session expirée : bandeau, en-tête visiteur, corps remplacé par l'invitation, retour avec la vue et la recherche (D7).
- **UX-111** `ul` par section, `fieldset` par élément (légende masquée « Je sais faire Bird »), cibles de 44 px, rien par la seule couleur, 320 px et zoom 400 %, annonces de statut.
- **UX-112** Site à 320 px : clavier fermé par « Entrée », aucun défilement horizontal, pas de barre collante ; pas d'application mobile.

**Décisions D1 à D8 (ux-expert, recommandations retenues)** : D1 lien direct (option a), refonte Q23 due avant la prochaine entrée ; D2 « Seulement ce que je sais faire » ; D3 la recherche recalcule, la suggestion n'insère rien ; D4 « Chercher dans tout le catalogue » ; D5 lien ancré sur la transition ; D6 message propre à la source qui échoue ; D7 invitation à la place du corps quand la session expire ; D8 lien discret « Tout ce que je sais faire » depuis le bloc d'une pose.

**Revue de l'acroyoga-expert** : confirme une page à cases, poses puis transitions groupées « Depuis », transition d'une pose vers elle-même une fois, pas de cochage en masse, compteur sans « sur N », cases par rôle, suggestion des poses. Challenges traités : vignette (décision 2), raccourci vers les transitions (décision 4), compteur par rôle (décision 3), suggestion en série (déjà absente si les poses sont cochées, M15). Notés : autres noms des poses, « j'apprends », compétence qui se perd (date d'une case), définition de « je sais faire » (non retenue).

**Glossaire** : termes validés le 2026-11-30 : « Ce que je sais faire » (page), « Vue (de la page Ce que je sais faire) », « Compteur de ce que je sais faire » (par rôle), « Liste des transitions du catalogue » ; « Alias / nom d'usage » : dette connue, premier usage sur cette page ; « Washing machine » : remarque de l'acroyoga-expert notée.

**Hors périmètre** : filtre par difficulté ou par étiquette (15c) ; cocher en masse ; partage du répertoire ; application mobile ; étiquettes et descriptions dans la page, vignette des transitions ; autres noms des poses ; état « j'apprends » ; date d'une case ; définition affichée de « je sais faire » ; flow dans son répertoire (15d) ou pour un duo (15e) ; refonte de l'en-tête (Q23, due avant la prochaine entrée).

**Ordre d'implémentation conseillé**
1. API : R11 (liste des transitions publiées, ordre, en attente exclue, nom actuel).
2. Site : R1 (lien de l'en-tête et ouverture, visiteur), R2 (poses puis transitions groupées, cases, difficultés), R9 (chargement, échec du répertoire, échec du catalogue).
3. Site : R4 (cocher, décocher, injoignable, session expirée, en réutilisant les composants de la story 15), R3 (liens, ancre de la transition).
4. Site : R8 (compteur par rôle), R6 (vues, vue vide), R7 (recherche, sections vides, vue restreinte, « Chercher dans tout le catalogue »).
5. Site : R2 (vignette), R12 (« Ses transitions »), R13 (retour), R1 (écran étroit, lien depuis la page d'une pose).
6. Site : R5 (suggestion des poses, dans la vue restreinte), R10 (sections vides).

### Découpage des stories suivantes (décidé le 2026-11-02)
1. **Comptes et rôles** (Identité) : s’inscrire, se connecter, un administrateur attribue ou retire un rôle.
2. **Proposer une pose** (Contribution) : reprend les règles de contenu de `specs/features/catalogue/publier-une-pose.feature` (brouillon) ; publication directe pour un validateur ou un administrateur.
3. **Valider une proposition** (Contribution → Catalogue) : accepter (publication), au besoin avec ajustements, ou refuser.
4. **Proposer une modification** d’une pose publiée.

Révision du 2026-11-04 : la story 5 **« Suivre mes propositions »** (Contribution) est livrée dans la **même mise en production** que « Valider une proposition ». Le contributeur y voit le statut de chacune de ses propositions (en attente, acceptée, acceptée avec ajustements, refusée), les ajustements et le motif de refus. Scénarios à écrire.

### Vocabulaire écarté
- « figure », « posture » : remplacés par **pose**, ou **élément** quand il s'agit d'une pose ou d'une transition ;
- « catégorie » : remplacé par **étiquette** ;
- « passage », « mouvement » : remplacés par **transition** ;
- « voltigeur », « porteur » : remplacés par **flyer** et **base** ;
- « trio » : hors catalogue (le catalogue ne décrit que des poses à deux) ; une photo de trio n'est pas admise (story 10) ;
- « modèles » (pour les personnes sur une photo) : remplacé par **personnes photographiées** (story 10) ;
- « lier une vidéo », « hébergeur de vidéos » : sans objet depuis que les vidéos sont téléversées (story 12, 2026-11-26) ; on dit **ajouter une vidéo**.

## Questions ouvertes

Le marqueur **[bloquant]** signale une question à trancher avant la story concernée.

### Catalogue
- **[bloquant : création d'une pose]** Le nom d'une pose est-il unique ? Faut-il une casse et une normalisation (« high bird » = « High Bird ») ? Peut-on avoir des alias de nom ?
- **[bloquant : création d'une pose]** Quels champs sont obligatoires : description, au moins une photo, les deux difficultés ?
- Convention de nommage des variantes (« Front Bird », « Hand-to-Hand (L-base) ») et orthographe canonique d’un nom : qui la fixe ?
- Ordre alphabétique : faut-il aussi ignorer les accents (« Étoile » avec les E) et les autres signes (parenthèses, apostrophes) ? En attendant, la règle retenue est la suivante : on retire les traits d'union, on compare sans tenir compte de la casse et sans culture, et le nom exact sert à départager deux noms équivalents.
- Lien variante → pose principale : faut-il le modéliser ? Est-ce utile pour la recherche ou l'affichage ?
- Autres noms des poses (« Chair » pour Throne, « l'oiseau », « H2H ») : dette connue depuis la story 15b (2026-11-30), dont la recherche de la page « Ce que je sais faire » est le premier usage ; une story à ouvrir quand le manque se fera sentir.
- « Washing machine » (remarque de l'acroyoga-expert, story 15b) : le terme désigne une séquence en boucle ; une transition d'une pose vers elle-même n'en est pas forcément une. Le site la marque pourtant « washing machine » dans un flow (`IsWashingMachine` = même pose). Faut-il revoir ce marquage ? Non bloquant.
- Que devient une pose retirée ou fusionnée qui a des transitions ? Peut-on retirer un élément publié ?
- ~~Que devient une étiquette retirée de la liste alors que des transitions la portent ?~~ Tranché (story 8, 2026-11-13) : le retrait est impossible tant qu'une transition publiée ou une proposition en attente la porte ; le refus les liste.
- ~~Une transition doit-elle porter au moins une étiquette ?~~ Tranché (story 8, 2026-11-13) : non, de 0 à n, sans exigence d'étiquetage complet, même avant le générateur.
- ~~Les étiquettes s'appliquent-elles aussi aux poses ?~~ Tranché (story 9a, 2026-11-18) : oui, selon le champ d'application de chaque étiquette ; à l'amorçage, « inversion » et « lunaire » s'appliquent aux poses et aux transitions, les autres aux transitions seulement.

### Génération de flow
Tranché par la story 9 (2026-11-19), voir « Story 9 Générer un flow » ci-dessus.
- ~~Que signifie le critère « difficulté » ?~~ Tranché (Q186) : deux plafonds « au plus », base et flyer, sur chaque pose et chaque transition ; une plage, plus tard si besoin.
- ~~Quelle est l'unité de longueur ?~~ Tranché (Q184) : nombre exact de transitions, de 1 à 10.
- ~~Le filtrage par étiquettes fonctionne-t-il en OU ou en ET ?~~ Tranché (Q187, Q188) : OU ; chaque étape porte l'une des étiquettes demandées, sur sa transition ou sur sa pose d'arrivée. Style / technique : plus tard (Q203).
- ~~Quelle limite de répétition ?~~ Tranché (Q191, Q192) : une pose peut revenir, une transition (washing machine comprise) au plus une fois. Tours de washing machine : plus tard (Q205).
- ~~Peut-on sauvegarder, partager ou rejouer un flow généré ? Une graine ?~~ Tranché (Q195, Q196) : pas de graine ; « Générer un autre flow » rejoue les critères ; sauvegarder et partager hors périmètre.
- ~~Un flow de longueur zéro est-il possible ?~~ Tranché (Q184) : non.

### Répertoire et duo
Story 15 « Déclarer ce que je maîtrise » validée le 2026-11-30 (Q334 à Q353).
- ~~La maîtrise se déclare-t-elle par rôle ?~~ Tranché (Q336) : oui, en base et en flyer, indépendamment.
- **[bloquant : flow pour un duo]** La restriction porte-t-elle sur les éléments maîtrisés par les **deux** pratiquants, ou par chacun **dans son rôle** (la base maîtrise l'élément en base, le flyer en flyer) ?
- **[bloquant : flow pour un duo]** Le duo est-il composé de deux comptes de l'application, ce qui exigerait un accord ou une relation entre eux, ou d'un compte et d'un profil saisi localement ?
- ~~Que devient une maîtrise si la pose ou la transition est modifiée, fusionnée ou retirée ?~~ Tranché (Q341) : modifiée, elle reste ; retirée ou fusionnée, règle proposée pour la story qui l'introduira.
- ~~La maîtrise est-elle privée ou visible par d'autres ?~~ Tranché (Q337) : privée ; partage avec accord, avec le duo (15e).
- ~~Maîtriser une transition implique-t-il de maîtriser ses poses ?~~ Tranché (Q342, décision 3) : non, mais le site suggère de cocher les poses. **Reste ouvert (15d, 15e)** : un flow dans son répertoire ou pour un duo exige-t-il aussi les poses ? (L'acroyoga-expert recommande oui.)
- ~~Peut-on générer un flow pour un seul pratiquant ?~~ Prévu (Q346) : story 15d, en choisissant son rôle.

### Contribution et validation
- ~~Une modification est-elle visible (par son auteur, par tous) avant validation ?~~ Tranché (story 6, 2026-11-12) : non, la pose publiée reste inchangée jusqu'à l'acceptation, même pour son contributeur.
- ~~Faut-il un historique des versions d'un élément ?~~ Tranché (story 6, 2026-11-12) : pas d'historique consultable ; la proposition de modification garde la valeur d'avant pour la traçabilité.
- Plusieurs modifications en attente d'une même pose : une seule pour l'instant (story 6), règle à revoir peut-être plus tard.
- ~~Que deviennent les propositions en attente d'un compte supprimé (Q11) ?~~ Tranché (story 6, 2026-11-12) : elles restent dans la file de validation, de pose comme de modification ; un validateur les refuse.
- Définitions concrètes des niveaux de difficulté (Q52) : à rédiger avec l'expert acroyoga, non bloquant.
- ~~Qui devient validateur ? Faut-il distinguer validateur et administrateur ?~~ Tranché : un administrateur attribue les rôles ; validateur et administrateur sont distincts.
- ~~Un validateur peut-il accepter sa propre proposition ?~~ Tranché : sa proposition est publiée directement, sans validation (idem pour un administrateur).
- ~~Peut-on proposer une transition vers une pose elle-même encore en attente de validation ? Faut-il des propositions groupées ?~~ Tranché (story 7, 2026-11-13) : non, une transition relie deux poses publiées ; pas de propositions groupées.
- Modifier ou retirer une transition publiée : story ultérieure, symétrique de la story 6.
- Charte de validation des transitions (quand découper un mouvement qui traverse une position de passage, nom en usage entre d'autres poses) : à rédiger avec l'expert acroyoga, non bloquant.
- Refus : un motif est-il obligatoire ? L'auteur peut-il amender puis resoumettre ?
- Fusion de doublons : qui la fait et comment, avec quelles conséquences sur les transitions ?
- Photos : consentement des personnes photographiées, crédit de l'auteur, procédure de retrait, formats et taille. Tranché par la story 10 « Photos des poses » (validée le 2026-11-20) : case des droits, crédit de l'auteur, charte des photos, Q251 à Q258, Q267 ; reste l'ADR de stockage des photos, à rédiger avant l'implémentation.

### Identité et présentation
- ~~Un compte est-il obligatoire pour générer un flow ?~~ Tranché (story 9, Q183) : non, le visiteur génère aussi. Et pour proposer ? (Consulter : non, cf. story 1.)
- Où afficher l'avertissement de responsabilité : à l'inscription, sur chaque flow, en pied de page ? Déjà sur le catalogue (story 3) et sur la page d'une pose, sous la légende, avec un rappel propre aux transitions (story 7).
- Quelles langues pour les contenus : noms en anglais (usage communautaire), descriptions multilingues ?
