/**
 * Réglages produit — le seul endroit à modifier quand la R&D avance.
 *
 * LE MODÈLE N'EST PAS UN CHOIX DU CLIENT. La base en contient onze, en cours
 * d'évaluation ; les exposer reviendrait à demander à l'utilisateur un
 * arbitrage qu'il n'a pas les moyens de faire, et à publier la R&D interne.
 * L'application affiche donc UNE prédiction, le « Score Crosswell », et ce
 * fichier dit lequel des modèles le porte. Le jour où un autre modèle gagne,
 * une ligne suffit — aucune page n'a besoin d'être touchée.
 */

/**
 * Version du modèle servie aux clients. Doit exister dans `model_version`, et
 * surtout CONCORDER avec `crosswell_modele_client()` en base (`db/012`) : si
 * les deux divergent, l'intersection des filtres est vide et l'application
 * s'affiche sans aucune course, sans lever la moindre erreur.
 *
 * `PSF.v0` depuis le 28/12/2026 au soir (décision du fondateur : « Mets
 * PSF-V0 sur le modèle client. Il est devant tous les modèles niveau PSF »),
 * après `TS.remplace` (09/11 → 28/12), `M9ter.etranger` (02/11 → 09/11),
 * `M9bis.niveau` (03/10 → 02/11) et `rating+forme.v1`. Mesure live appariée
 * du 01/11 au 27/12 contre TS.remplace, 961 courses : victoire du 1er
 * 26,5 % contre 26,0 % (255 contre 250), 1er dans les trois premiers 59,0 %
 * contre 57,3 % ; hors handicap 186 gagnants contre 179 sur 589 courses ;
 * plat sur sable fibré, 418 courses : 101 gagnants chacun, 230 contre 216
 * dans les trois premiers. En sa faveur ; sur les gagnants, rien de
 * significatif. ⚠️ PSF.v0 est l'essai d'hiver du pipeline : son critère figé
 * (pipeline/modeles/psf/critere_hiver.md) ne se juge qu'au 31/03/2027, et le
 * pipeline ne le sert que jusqu'à cette date tant que `servi_jusqu_a` n'est
 * pas repoussé — au-delà, toutes les courses passeraient en repli.
 */
export const MODELE_CLIENT = 'PSF.v0'

/**
 * LE MODÈLE PRÉCÉDENT, ACCEPTÉ LE TEMPS DE LA BASCULE (son repli, M9ter, est
 * déjà dans la liste : c'est `MODELE_SECOURS`). L'application filtre
 * `model_version` (services/predictions.ts) ; la base ne rend qu'un modèle par
 * course. Déployée AVANT la migration `db/032`, cette version doit lire aussi
 * bien l'ancien état (TS.remplace servi) que le nouveau (PSF.v0 servi) : sans
 * cette tolérance, l'écran serait vide entre le déploiement et la migration.
 * Après la migration la base ne rend plus jamais ce modèle : la ligne ne
 * coûte rien, et se retire au prochain changement.
 */
export const MODELE_PRECEDENT = 'TS.remplace'

/**
 * LE REPLI, COURSE PAR COURSE (db/023, db/032), SUR DEUX ÉTAGES. Une course n'a
 * jamais qu'UN modèle, que `model_version` nomme : PSF.v0 s'il l'a prédite,
 * sinon M12 (`MODELE_REPLI`), sinon M9ter (`MODELE_SECOURS`).
 *
 * M12 EN REPLI depuis le 28/12/2026 (décision du fondateur : « Mets M12 en
 * replis »). C'est la base de PSF.v0, à la même échelle de probabilités : il
 * couvre les matins où seule l'étape PSF tombe (13 des 16 courses sans PSF.v0
 * du 01/11 au 28/12). Doit concorder avec `crosswell_modele_repli()`.
 */
export const MODELE_REPLI = 'M12.vitesse-tendances'

/**
 * LE DERNIER SECOURS. PSF.v0 lit le vecteur de M12 : quand M12 manque (écarté
 * par son essai du matin, hors budget), les deux manquent ENSEMBLE, et un repli
 * sur M12 seul laisserait l'application vide. M9ter tient sans eux. Il porte
 * aussi l'historique d'avant le 19/10/2026, premier jour de M12 : sans lui,
 * « Nos résultats » et le calendrier public perdraient 857 courses (11/09 →
 * 18/10). Doit concorder avec `crosswell_modele_secours()`.
 */
export const MODELE_SECOURS = 'M9ter.etranger'

/** Nom public du modèle. Le client ne voit jamais `rating+forme.v1`. */
export const NOM_SCORE = 'Score Crosswell'

/**
 * LES SEUILS DE LECTURE — tous ici, et nulle part ailleurs.
 *
 * Chacun est une promesse publique : le site vitrine et la page Méthode les
 * citent. Un seuil recopié en dur dans une page finit toujours par diverger du
 * texte qui l'annonce ; d'où cette liste unique.
 */

/**
 * Sous ce nombre de courses jugées, un taux affiché n'est qu'un accident
 * d'échantillon. Les pages de statistiques le disent au lieu de le taire.
 */
export const SEUIL_ECHANTILLON = 100

/**
 * Sous ce nombre de points, une tranche de calibration ou de confiance n'est
 * pas commentée : l'intervalle y couvre plus de vingt points.
 */
export const SEUIL_TRANCHE = 20

/**
 * LA CONFIANCE D'UNE COURSE — à quel point notre rang 1 se détache. Elle ne
 * dépend que de sa probabilité de victoire : « Élevée » à partir de 46 %,
 * « Moyenne » de 27 à 46 %, « Faible » en dessous. La page Méthode les cite.
 *
 * INCHANGÉS AU 28/12/2026 : PSF.v0 annonce ses chances à la même échelle que
 * TS.remplace (rang 1 à 26,9 % en moyenne contre 27,2 %, du 01/11 au 27/12,
 * ~990 courses). « Élevée » : 5,8 % des courses, son favori y gagne 45,6 %
 * (TS.remplace : 6,7 % et 42,4 %) ; « Moyenne » 36 %, il y gagne 33 % ;
 * « Faible » 58 %, il y gagne 20 %.
 *
 * 46 / 27 DEPUIS LE 09/11/2026 (TS.remplace annonce des chances un peu plus
 * franches que M9ter : rang 1 à 30,2 % en moyenne contre 28,3 %, du 31/10 au
 * 08/11 ; ces seuils gardent « Élevée » à ~11 % des courses).
 * 41 / 25 du 02/11 au 09/11, 28 / 18 AVANT. M9ter annonce ses chances à la
 * température de son contrat, plus franche que celle de M9bis (rang 1 à
 * 26,5 % en moyenne contre 19,1 %). Aux anciens seuils, « Élevée » serait
 * passée de 10 % à 35 % des courses et n'aurait plus rien distingué. Les
 * nouveaux gardent les mêmes parts de courses (mesure du 20/10 au 01/11,
 * 273 courses : « Élevée » 10 %, son favori y gagne ~46 %).
 */
export const SEUILS_CONFIANCE = { elevee: 0.46, moyenne: 0.27 } as const

/**
 * « PELOTON TRÈS OUVERT » (22/11/2026) : sous ce seuil, la course est signalée
 * en plus de sa confiance « Faible ». Mesure : notre rang 1 y gagne 10 % (M12)
 * à 13 % (TS-R) en live du 19/10 au 21/11 (une course sur six), 14 % hors
 * ligne sur 12 748 courses de 2024 et 2026. La probabilité du rang 1 trie
 * mieux que la taille du peloton ou le handicap, qui n'ajoutent rien à
 * probabilité égale. Même seuil pour M12 et TS-R. PSF.v0 (28/12/2026) : une
 * course sur cinq sous le seuil, son rang 1 y gagne 13 % (01/11 au 27/12).
 */
export const SEUIL_PELOTON_OUVERT = 0.18

/**
 * CE QUE L'ON SAIT D'UN NON-PARTANT, ET QUAND — une seule formulation, reprise
 * à l'identique partout où l'interface en parle. Deux pages voisines disaient
 * « le soir, parfois le lendemain » et « le matin ou le soir » : un client lit
 * les deux et ne sait plus rien. Faits : le statut est posé par la prédiction
 * (cheval disparu du peloton) ou par le relevé PMU du soir ; en septembre 2026,
 * tous les statuts étaient posés entre 14 h et 20 h le jour de la course ; les
 * réunions sans cote n'ont pas de relevé PMU (d'où « sur certaines réunions »).
 */
export const NOTE_NON_PARTANTS =
  'Un non-partant est signalé dès que nos relevés le connaissent, dans la journée de la course et au plus tard au relevé du soir — jamais en temps réel. Sur certaines réunions, ce statut n’est généralement pas vérifié : vérifiez la liste officielle.'

/**
 * LE RYTHME DE PUBLICATION — une seule formulation, reprise telle quelle par
 * toutes les pages (accueil, réunion, course, compte, connexion, Méthode).
 *
 * DÉCISION DU 20 SEPTEMBRE 2026 : le pipeline N'EST PAS reprogrammé, et il ne
 * le sera pas — « on n'a pas reprogrammé le runner et c'est très bien comme ça »
 * (fondateur). Il calcule le jour même, vers 7 h, les courses de la journée.
 *
 * CES TEXTES DISAIENT L'INVERSE. Écrits le 17 septembre EN AVANCE sur une
 * reprogrammation alors prévue, ils annonçaient « publiés dès la veille de la
 * course » et « vous avez toujours ceux d'aujourd'hui et ceux de demain ».
 * Tant que la reprogrammation était attendue, c'était une promesse en avance ;
 * l'abandonner en a fait une promesse FAUSSE — affichée à huit endroits, dont
 * la page de connexion et la FAQ, donc lue AVANT l'achat. Corrigé le
 * 20 septembre, à l'ouverture du paiement.
 *
 * Aucune heure n'est écrite, et c'est délibéré : une heure recopiée devient une
 * promesse fausse dès qu'elle glisse — ce fichier en a déjà fait l'expérience
 * deux fois (19 h, puis « la veille »). Si une heure est un jour garantie,
 * c'est ici seulement qu'elle s'ajoute.
 */
export const RYTHME_PUBLICATION_COURT =
  'Nos pronostics sont calculés chaque nuit et publiés le matin même, pour les courses du jour.'

/**
 * La phrase complète. Elle dérive de la version courte pour que les deux ne
 * divergent jamais, et ajoute ce que la courte laisse ouvert : il n'y a QU'UNE
 * publication par jour. C'est ce qui fait comprendre, sur la page d'une course,
 * pourquoi un retrait de dernière minute ne change pas les pourcentages.
 *
 * Les ÉTATS VIDES n'affichent que la version courte : la précision, posée sous
 * un titre qui constate l'absence, se contredirait dans le même panneau.
 */
export const RYTHME_PUBLICATION = `${RYTHME_PUBLICATION_COURT.slice(0, -1)} : une seule publication par jour, sans mise à jour en cours de journée.`

/**
 * Heure (Paris) approximative du relevé du soir, qui COMPLÈTE les arrivées du
 * jour. Les arrivées elles-mêmes sont lues le jour même, au fil de l'après-midi
 * (toutes les trente minutes environ depuis septembre 2026) ; le passage du
 * soir ajoute les places au-delà du 5e et les cotes de clôture, sur les seules
 * réunions cotées. Les textes qui décrivent ce calendrier lisent l'heure ici :
 * écrire « le lendemain » ou « 22 h » en clair a déjà produit une promesse
 * fausse sur le moment des arrivées.
 */
export const HEURE_RELEVE_SOIR = 22

/**
 * Tous les jours de l'application sont des jours de PARIS. Les réunions sont
 * datées en heure française ; un client en voyage ou une machine d'intégration
 * en UTC ne doit pas voir « aujourd'hui » glisser d'un jour entre minuit et 2 h.
 */
export const FUSEAU = 'Europe/Paris'

/**
 * Date de la correction du socle de mesure (non-partants, calibration, repère
 * du hasard, fenêtres). Publiée telle quelle sur « Nos résultats » et dans
 * Méthode : des chiffres qui baissent sans explication datée ressemblent à une
 * retouche, jamais à de la rigueur.
 */
export const DATE_CORRECTION_MESURE = '2026-09-14'

/**
 * Date du changement de modèle servi (`MODELE_CLIENT`), publiée pour la même
 * raison que ci-dessus : « Nos résultats » recalcule tout sur le modèle en
 * cours, donc les taux affichés ont changé ce jour-là. Le 09/11/2026,
 * l'historique devient : M9ter jusqu'au 30/10, TS.remplace depuis le 31/10
 * (sa mise en service interne), M9ter sur toute course que TS.remplace n'a pas
 * prédite (02/11/2026 pour M9ter, 03/10/2026 pour M9bis). Des chiffres qui
 * bougent sans explication datée ressemblent à une retouche.
 *
 * Le 28/12/2026, l'historique devient : PSF.v0 depuis le 01/11 (sa mise en
 * service interne, `DATE_DEBUT_MODELE`) ; M12 du 19/10 au 31/10 et sur toute
 * course que PSF.v0 n'a pas prédite ; M9ter avant le 19/10 et sur toute course
 * que ni l'un ni l'autre n'a prédite. ⚠️ C'est la date de la MIGRATION `db/032` : si elle
 * est appliquée un autre soir, cette date suit.
 */
export const DATE_CHANGEMENT_MODELE = '2026-12-28'

/**
 * Premier jour où le modèle servi calculait déjà, en interne : l'historique de
 * « Nos résultats » porte sur lui depuis ce jour, sur le repli avant. La page
 * le dit en clair, à côté de `DATE_CHANGEMENT_MODELE`.
 */
export const DATE_DEBUT_MODELE = '2026-11-01'

/**
 * Écart minimal entre notre probabilité et celle du marché pour qu'un partant
 * soit marqué « Écart + » : 10 POINTS de probabilité (0,25 contre 0,15), et
 * non plus 10 % en relatif.
 *
 * EN POINTS DEPUIS LE 23/12/2026. La règle relative (p > 1,1 × marché)
 * marquait 45 % des partants, dans 99 % des courses : des outsiders à 27 de
 * cote en moyenne, qui gagnaient 6,0 % du temps quand nous annoncions 10,0 %
 * et le marché 6,6 % (836 courses cotées de TS.remplace, du 31/10 au 22/12).
 * Un point d'écart sur un cheval à 5 % suffisait. En points, le marqueur
 * tombe à 2 % des partants, une course sur cinq, des chevaux à 8 de cote en
 * moyenne : il redevient un signalement.
 *
 * CE QU'IL NE DIT TOUJOURS PAS : que nous avons raison. Les chevaux marqués à
 * 10 points gagnent 18,9 % du temps, pour 30,5 % annoncés par nous et 16,5 %
 * par le marché. C'est un désaccord, pas un avantage (187 chevaux, trop peu
 * pour conclure dans un sens). Doit rester égal à `MARGE_ECART` du site.
 */
export const MARGE_VALUE = 0.1

/**
 * La fenêtre de consultation par défaut, en jours. La définition qui fait foi
 * pour les chiffres est `PERIODE_FENETRE` dans `lib/periodes.ts` (contexte de
 * données, « Nos résultats ») ; cette valeur sert aux TEXTES de l'accueil et de
 * la page Réunions, et au site vitrine, dont `FENETRE_JOURS`
 * (`site/src/config/site.ts`) doit lui rester égal.
 */
export const FENETRE_JOURS = 30

/**
 * L'adresse de l'équipe : assistance, données personnelles et gestion de
 * l'abonnement. Une seule écriture, reprise par la page Compte : deux adresses
 * recopiées finissent par diverger.
 */
export const CONTACT = 'contact@crosswell.io'

/**
 * Le site vitrine (`site/`), où vivent les pages légales que l'inscription fait
 * accepter : conditions générales (à rédiger) et confidentialité. `VITE_URL_SITE`
 * en production ; en développement, le serveur local du site. Vide : les liens
 * s'affichent sans adresse plutôt que vers une page qui n'existe pas.
 */
export const URL_SITE: string =
  import.meta.env.VITE_URL_SITE ?? (import.meta.env.DEV ? 'http://localhost:5195' : '')

/** Mode démonstration : jeu fictif, aucun appel réseau, bandeau permanent. */
export const DEMO = import.meta.env.VITE_DEMO === '1'

/**
 * L'ÉVOLUTION DE LA COTE EST RÉELLE depuis le 25/09/2026 : les relevés sont
 * enregistrés toutes les 30 minutes et servis par `client_cotes`
 * (`db/008_cotes_historique.sql`, `services/cotes.ts`). Seule la
 * DÉMONSTRATION, qui n'a pas de base, garde la courbe simulée de `lib/cotes.ts`,
 * et le dit à chaque écran (pastille « Simulée »).
 */
export const COTES_SIMULEES = DEMO

/**
 * LE MARQUEUR D'ÉCART AU MARCHÉ — un seul libellé, partout où un partant est
 * signalé au-delà de MARGE_VALUE (course, fiche, accueil, Méthode). Les
 * maquettes de la refonte disent « Value » ; le mot est banni (voir
 * AVERTISSEMENT et le README, « Positionnement ») tant que le positionnement
 * n'est pas tranché (design/INTEGRATION.md, A8). S'il l'est, c'est ici seulement.
 */
export const LIBELLE_ECART = 'Écart +'
export const TITRE_ECARTS = 'Écarts au marché'

/**
 * Positionnement, et il est STRICT : Crosswell publie des analyses
 * statistiques sur les courses hippiques. Ce n'est ni un opérateur de jeux ni
 * un service de conseil en mise — un secteur réglementé dans lequel nous
 * n'entrons pas. Le vocabulaire du jeu d'argent (pari, mise, gain, rendement)
 * est donc banni de l'interface : le produit mesure la justesse de ses
 * probabilités, il ne valorise rien en euros et ne recommande aucune action.
 * Toute nouvelle page doit tenir cette ligne.
 */
export const AVERTISSEMENT = {
  texte:
    'Nos probabilités sont des analyses statistiques, publiées à titre d’information. Elles ne constituent ni un conseil ni une incitation.',
  ageMinimum: 18,
} as const

/**
 * LES NOTIFICATIONS PUSH (db/021, 08/11/2026) : « pronostics du jour » et
 * « confiance Élevée ».
 *
 * La clé PUBLIQUE d'envoi (VAPID) : le navigateur s'abonne avec elle, et seule
 * la fonction `notifications-push`, qui détient la clé privée (secret
 * Supabase), peut lui écrire. Elle n'a rien de secret — elle est publiée par
 * construction. La changer désabonne tous les appareils.
 */
export const VAPID_CLE_PUBLIQUE =
  'BHu9XXruJp95ejZCpa2HZ24EmIMhmCh2KWCdnTal0rV7pNc4qfjgNVRGxF-4pz82JU8sqK9buhzsi4zmvkMSlBc'

/**
 * Le réglage n'est montré qu'aux comptes qui l'ont ouvert par `?notifications=1`
 * (retenu sur l'appareil), tant que le fondateur ne l'a pas essayé sur son
 * téléphone. Passer à `true` l'ouvre à tous les clients.
 */
export const NOTIFICATIONS_OUVERTES = false
