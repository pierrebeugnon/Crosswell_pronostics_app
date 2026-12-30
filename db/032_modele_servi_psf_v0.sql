-- =============================================================================
-- 032 — PSF.v0 SERVI AUX CLIENTS, REPLI SUR M12, DERNIER SECOURS M9ter
--
-- À appliquer après 031. Décisions du fondateur le 28/12/2026 : « Mets PSF-V0
-- sur le modèle client. Il est devant tous les modèles niveau PSF », puis
-- « Mets M12 en replis ». Seuils de confiance inchangés (46 / 27 %).
-- APPLIQUÉE LE 28/12/2026 À 22 h 04 (Paris), après la dernière course (départ
-- 21 h 17) : l'app promet une seule publication par jour. L'application avait
-- été promue en production à 21 h 57 ; vérifié dans les journaux de l'API
-- (filtre `model_version` à quatre noms depuis crosswell-pronostics.vercel.app)
-- AVANT d'appliquer. ⚠️ Un push sur `refonte-arrivee` ne met PAS à jour cette
-- adresse : il faut promouvoir le déploiement en production dans Vercel.
--
-- ## Ce que dit la mesure (live apparié du 01/11 au 27/12 contre TS.remplace)
--
-- 961 courses : victoire du 1er 26,5 % contre 26,0 % (255 contre 250), 1er
-- dans les trois premiers 59,0 % contre 57,3 %. Hors handicap, 589 courses :
-- 186 gagnants contre 179 (PSF.v0 seul 23 fois, TS.remplace seul 16 fois).
-- Plat sur sable fibré, 418 courses : 101 gagnants chacun, 230 contre 216
-- dans les trois premiers. En faveur de PSF.v0 ; sur les gagnants, rien de
-- significatif. Les probabilités sont à la même échelle (rang 1 à 26,9 % en
-- moyenne contre 27,2 %).
--
-- ⚠️ PSF.v0 est l'essai d'hiver du pipeline (crosswell-internal-tools,
-- pipeline/modeles/psf/critere_hiver.md) : son critère figé ne se juge qu'au
-- 31/03/2027, et le servir ne change pas sa mesure. Le pipeline ne le sert
-- que du 01/11/2026 au 31/03/2027 (`servi_jusqu_a`) : si cette date n'est pas
-- repoussée, toutes les courses passent en repli M12 le 01/04/2027.
--
-- ## Le repli, sur deux étages
--
-- Une course n'a jamais qu'UN modèle : PSF.v0 s'il l'a prédite, sinon M12
-- (rôle « repli »), sinon M9ter (rôle « secours »).
--
-- M12 est la base de PSF.v0, à la même échelle : il couvre les matins où
-- seule l'étape PSF tombe. Du 01/11 au 28/12, 16 courses n'ont pas eu
-- PSF.v0 (toutes le 19/12) : M12 en avait 13, M9ter les 16.
--
-- POURQUOI M9ter RESTE, EN DERNIER. PSF.v0 lit le vecteur de M12 : quand M12
-- manque (écarté par son essai du matin, hors budget), les deux manquent
-- ENSEMBLE, et un repli sur M12 seul laisserait l'application vide ces
-- matins-là. M9ter tient sans eux. Il porte aussi l'historique d'avant le
-- 19/10/2026, premier jour de M12 : sans lui, « Nos résultats », le calendrier
-- et les résultats publics perdraient 857 courses (11/09 → 18/10).
--
-- ## Ce qui change ensemble, sinon l'application se vide
--
-- 1. `crosswell_modele_client()` → PSF.v0 ; `crosswell_modele_repli()` → M12 ;
--    `crosswell_modele_secours()` (nouvelle) → M9ter ; la table miroir porte
--    les trois rôles ;
-- 2. `crosswell_predictions_servies` rend, course par course, le modèle du
--    meilleur rôle présent ; les quatre vues client_* qui nomment les
--    fonctions acceptent aussi le secours ;
-- 3. l'application filtre `model_version IN (MODELE_CLIENT, MODELE_REPLI,
--    MODELE_SECOURS, MODELE_PRECEDENT)` et doit être DÉPLOYÉE AVANT cette
--    migration (elle lit aussi bien l'ancien état). L'ancienne version de
--    l'application n'accepte que TS.remplace et M9ter : après cette migration
--    elle n'afficherait plus que les courses en dernier secours.
--
-- TOUT EST DANS UNE SEULE TRANSACTION : entre le changement des rôles et celui
-- de la vue, l'ancienne vue rendrait DEUX modèles sur une course sans PSF.v0.
--
-- ## Ce qui ne change pas
--
-- `public.pro_course` et `public.pro_engagements` (lecture des professionnels,
-- forecast des engagés) nomment TS.remplace en dur : c'est un autre produit,
-- servi par un autre calcul, et il reste sur TS.remplace.
--
-- ## L'historique public
--
-- « Nos résultats » devient : PSF.v0 à partir du 01/11/2026 (1 004 courses au
-- 28/12) ; M12 du 19/10 au 31/10 et sur les courses que PSF.v0 n'a pas
-- prédites (285) ; M9ter avant le 19/10 et sur le reste (857). Aucune course
-- ne sort de l'historique, aucune n'a deux modèles (vérifié en lecture seule
-- le 28/12 avant application). Date du changement affichée
-- (DATE_CHANGEMENT_MODELE). Les probabilités de l'historique mêlent donc
-- trois échelles.
--
-- Les vues sont recopiées de `pg_get_viewdef` du 28/12/2026 : seule la
-- condition sur le modèle change. Ne rien toucher d'autre en passant.
--
-- ## Retour arrière
--
-- Dans une transaction : fonctions client → 'TS.remplace', repli →
-- 'M9ter.etranger', table miroir ramenée à ces deux lignes (retirer la ligne
-- « secours » AVANT de changer les rôles n'est pas nécessaire : la vue ci-
-- dessous lit n'importe quel jeu de rôles). L'application déployée lit les
-- deux états.
-- =============================================================================

SET lock_timeout = '3s';

BEGIN;

-- ##### BLOC A — le modèle servi, son repli, le dernier secours, la table miroir #####

-- La contrainte de la table miroir compare chaque ligne à sa fonction : on la
-- lève le temps de changer l'ensemble, puis on la repose.
ALTER TABLE public.crosswell_modele_servi DROP CONSTRAINT IF EXISTS crosswell_modele_servi_accord_fonction;

CREATE OR REPLACE FUNCTION public.crosswell_modele_client()
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path = ''
AS $$
  SELECT 'PSF.v0'::text
$$;

COMMENT ON FUNCTION public.crosswell_modele_client() IS
  'Version de modèle servie aux clients (PSF.v0 depuis le 28/12/2026, repli M12 puis M9ter course par course ; TS.remplace du 09/11 au 28/12, M9ter.etranger du 02/11 au 09/11, M9bis.niveau du 03/10 au 02/11). Doit concorder avec MODELE_CLIENT dans src/config/app.ts : une divergence vide l''application.';

CREATE OR REPLACE FUNCTION public.crosswell_modele_repli()
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path = ''
AS $$
  SELECT 'M12.vitesse-tendances'::text
$$;

COMMENT ON FUNCTION public.crosswell_modele_repli() IS
  'Modèle de REPLI (db/023, db/032) : sert une course que le modèle client n''a pas prédite. M12.vitesse-tendances depuis le 28/12/2026, M9ter.etranger avant. Doit concorder avec MODELE_REPLI (src/config/app.ts).';

CREATE OR REPLACE FUNCTION public.crosswell_modele_secours()
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path = ''
AS $$
  SELECT 'M9ter.etranger'::text
$$;

COMMENT ON FUNCTION public.crosswell_modele_secours() IS
  'DERNIER SECOURS (db/032) : sert une course que ni le modèle client ni le repli n''ont prédite, et l''historique d''avant le repli. Doit concorder avec MODELE_SECOURS (src/config/app.ts).';

REVOKE ALL ON FUNCTION public.crosswell_modele_secours() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crosswell_modele_secours() TO authenticated, service_role;

-- La table miroir porte désormais TROIS lignes, chacune tenue par sa fonction.
DELETE FROM public.crosswell_modele_servi;
INSERT INTO public.crosswell_modele_servi (version, role) VALUES
  (public.crosswell_modele_client(), 'servi'),
  (public.crosswell_modele_repli(), 'repli'),
  (public.crosswell_modele_secours(), 'secours');

ALTER TABLE public.crosswell_modele_servi ADD CONSTRAINT crosswell_modele_servi_accord_fonction
  CHECK ((role = 'servi' AND version = public.crosswell_modele_client())
      OR (role = 'repli' AND version = public.crosswell_modele_repli())
      OR (role = 'secours' AND version = public.crosswell_modele_secours()));

-- ##### BLOC B — la source servie : le meilleur rôle présent, course par course #####

CREATE OR REPLACE VIEW public.crosswell_predictions_servies AS
SELECT id, reunion_date, hippodrome, course_num, course_nom, categorie, is_handicap, distance, field_size, horse_num, horse_name, id_fg, pred_rank, p_win, p_place, actual_place, model_version, created_at, cote, rapport_gagnant, rapport_place, heure_depart, cote_matin, cote_matin_le, cote_avant, cote_avant_le, non_partant, non_partant_le, non_partant_source, elo_lent, elo_vif, discipline, poids, artefact_sha, ecrit_le, jockey
  FROM (
    SELECT p.*,
           CASE m.role WHEN 'servi' THEN 1 WHEN 'repli' THEN 2 ELSE 3 END AS priorite,
           min(CASE m.role WHEN 'servi' THEN 1 WHEN 'repli' THEN 2 ELSE 3 END)
             OVER (PARTITION BY p.reunion_date, p.hippodrome, p.course_num) AS meilleure
      FROM modele_prediction_engagement.predictions_log p
      JOIN public.crosswell_modele_servi m ON m.version = p.model_version
  ) s
 WHERE s.priorite = s.meilleure;

COMMENT ON VIEW public.crosswell_predictions_servies IS
  'Les lignes servies (db/023, db/032) : sur chaque course, le modèle du meilleur rôle présent — servi, sinon repli, sinon secours. Lue par les vues client_* et publiques, jamais exposée à l''API.';

-- ##### BLOC C — les vues qui nomment les fonctions acceptent aussi le secours #####

CREATE OR REPLACE VIEW public.client_chevaux AS
 SELECT "ID_FG" AS id_fg,
    nom,
    sexe,
    robe,
    date_naissance,
    pere,
    mere,
    eleveur,
    proprietaire
   FROM chevaux.profile p
  WHERE (EXISTS ( SELECT 1
           FROM modele_prediction_engagement.predictions_log l
          WHERE l.id_fg = p."ID_FG" AND (l.model_version = public.crosswell_modele_client() OR l.model_version = public.crosswell_modele_repli() OR l.model_version = public.crosswell_modele_secours())));

CREATE OR REPLACE VIEW public.client_cotes AS
 SELECT reunion_date,
    hippodrome,
    course_num,
    horse_num,
    to_char((releve_le AT TIME ZONE 'Europe/Paris'::text), 'HH24:MI'::text) AS heure,
    releve_le,
    cote
   FROM modele_prediction_engagement.cotes_jour c
  WHERE cote IS NOT NULL AND cote > 1::numeric AND (EXISTS ( SELECT 1
           FROM modele_prediction_engagement.predictions_log l
          WHERE (l.model_version = public.crosswell_modele_client() OR l.model_version = public.crosswell_modele_repli() OR l.model_version = public.crosswell_modele_secours()) AND l.reunion_date = c.reunion_date AND l.hippodrome = c.hippodrome AND l.course_num = c.course_num));

CREATE OR REPLACE VIEW public.client_entourage_du_jour AS
 SELECT DISTINCT ON (cheval_id) cheval_id AS id_fg,
    entraineurs AS entraineur,
    jockey,
    date AS derniere_course
   FROM chevaux.performances f
  WHERE (EXISTS ( SELECT 1
           FROM modele_prediction_engagement.predictions_log l
          WHERE l.id_fg = f.cheval_id AND (l.model_version = public.crosswell_modele_client() OR l.model_version = public.crosswell_modele_repli() OR l.model_version = public.crosswell_modele_secours()) AND l.reunion_date >= CURRENT_DATE)) AND ( SELECT public.crosswell_acces_complet() AS crosswell_acces_complet)
  ORDER BY cheval_id, date DESC;

CREATE OR REPLACE VIEW public.client_performances AS
 SELECT cheval_id AS id_fg,
    date,
    hippodrome,
    place,
    distance,
    specialite,
    categorie,
    poids,
    jockey,
    entraineurs AS entraineur,
    gains
   FROM chevaux.performances f
  WHERE (EXISTS ( SELECT 1
           FROM modele_prediction_engagement.predictions_log l
          WHERE l.id_fg = f.cheval_id AND (l.model_version = public.crosswell_modele_client() OR l.model_version = public.crosswell_modele_repli() OR l.model_version = public.crosswell_modele_secours())));

COMMIT;

-- Les journées publiques sont une vue matérialisée (017), rafraîchie toutes les
-- 10 min : on la rafraîchit tout de suite pour que le site ne serve pas
-- l'ancien modèle jusque-là.
REFRESH MATERIALIZED VIEW CONCURRENTLY public.journees_publiques;

-- ## Vérifications, après application
--
--   SELECT public.crosswell_modele_client(), public.crosswell_modele_repli(),
--          public.crosswell_modele_secours();
--     → PSF.v0 | M12.vitesse-tendances | M9ter.etranger
--   SELECT role, version FROM public.crosswell_modele_servi ORDER BY role;
--     → repli M12.vitesse-tendances · secours M9ter.etranger · servi PSF.v0
--   SELECT model_version, count(DISTINCT (reunion_date, hippodrome, course_num))
--     FROM public.crosswell_predictions_servies GROUP BY 1;
--     → PSF.v0 1 004 · M12.vitesse-tendances 285 · M9ter.etranger 857 (au 28/12)
--   (constaté à l'application : 1 004 · 285 · 857, 109 journées publiques du
--   11/09 au 28/12, les 18 courses du 28/12 sur PSF.v0)
--   Aucune course à deux modèles :
--   SELECT count(*) FROM (SELECT 1 FROM public.crosswell_predictions_servies
--     GROUP BY reunion_date, hippodrome, course_num
--     HAVING count(DISTINCT model_version) > 1) x;   → 0
