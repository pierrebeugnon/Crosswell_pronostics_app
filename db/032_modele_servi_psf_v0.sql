-- =============================================================================
-- 032 — PSF.v0 SERVI AUX CLIENTS, REPLI INCHANGÉ SUR M9ter COURSE PAR COURSE
--
-- À appliquer après 031. Décision du fondateur le 28/12/2026 (« Mets PSF-V0
-- sur le modèle client. Il est devant tous les modèles niveau PSF »). Seuils
-- de confiance inchangés (46 / 27 %). À APPLIQUER LE SOIR, après la dernière
-- course : l'app promet une seule publication par jour.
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
-- repoussée, TOUTES les courses passent en repli M9ter le 01/04/2027.
--
-- ## Le repli
--
-- PSF.v0 lit le vecteur de M12 : il s'abstient quand M12 manque, comme
-- TS.remplace avant lui. M9ter tient sans eux et reste le repli. Du 01/11 au
-- 28/12, PSF.v0 a prédit 1 004 courses, TS.remplace 1 008, M9ter 1 020.
--
-- ## Ce qui change ensemble, sinon l'application se vide
--
-- 1. `crosswell_modele_client()` → PSF.v0, et la ligne « servi » de la table
--    miroir ; `crosswell_modele_repli()` ne bouge pas ;
-- 2. l'application filtre `model_version IN (MODELE_CLIENT, MODELE_REPLI,
--    MODELE_PRECEDENT)` et doit être DÉPLOYÉE AVANT cette migration (elle lit
--    aussi bien l'ancien état). L'ancienne version de l'application, elle,
--    n'accepte que TS.remplace et M9ter : après cette migration elle
--    n'afficherait plus que les courses en repli.
-- 3. Aucune vue n'est recréée : toutes lisent `crosswell_predictions_servies`
--    ou les deux fonctions (db/023).
--
-- ## Ce qui ne change pas
--
-- `public.pro_course` et `public.pro_engagements` (lecture des professionnels,
-- forecast des engagés) nomment TS.remplace en dur : c'est un autre produit,
-- servi par un autre calcul, et il reste sur TS.remplace.
--
-- ## L'historique public
--
-- « Nos résultats » devient : PSF.v0 à partir du 01/11/2026 (sa mise en
-- service interne), M9ter avant et sur toute course que PSF.v0 n'a pas
-- prédite. Date du changement affichée (DATE_CHANGEMENT_MODELE).
--
-- ## Retour arrière
--
-- Le même bloc avec 'TS.remplace' à la place de 'PSF.v0'. L'application
-- déployée lit les deux états.
-- =============================================================================

SET lock_timeout = '3s';

BEGIN;

-- La contrainte de la table miroir compare chaque ligne à sa fonction : on la
-- lève le temps de changer les deux ensemble, puis on la repose.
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
  'Version de modèle servie aux clients (PSF.v0 depuis le 28/12/2026, repli M9ter.etranger course par course ; TS.remplace du 09/11 au 28/12, M9ter.etranger du 02/11 au 09/11, M9bis.niveau du 03/10 au 02/11). Doit concorder avec MODELE_CLIENT dans src/config/app.ts : une divergence vide l''application.';

UPDATE public.crosswell_modele_servi
   SET version = public.crosswell_modele_client()
 WHERE role = 'servi';

ALTER TABLE public.crosswell_modele_servi ADD CONSTRAINT crosswell_modele_servi_accord_fonction
  CHECK ((role = 'servi' AND version = public.crosswell_modele_client())
      OR (role = 'repli' AND version = public.crosswell_modele_repli()));

COMMIT;

-- Les journées publiques sont une vue matérialisée (017), rafraîchie toutes les
-- 10 min : on la rafraîchit tout de suite pour que le site ne serve pas
-- l'ancien modèle jusque-là.
REFRESH MATERIALIZED VIEW CONCURRENTLY public.journees_publiques;

-- ## Vérifications, après application
--
--   SELECT public.crosswell_modele_client(), public.crosswell_modele_repli();
--     → PSF.v0 | M9ter.etranger
--   SELECT role, version FROM public.crosswell_modele_servi ORDER BY role;
--     → repli M9ter.etranger · servi PSF.v0
--   SELECT model_version, count(DISTINCT (hippodrome, course_num))
--     FROM public.crosswell_predictions_servies
--    WHERE reunion_date = (now() AT TIME ZONE 'Europe/Paris')::date GROUP BY 1;
--     → PSF.v0 sur les courses qu'il a prédites, M9ter.etranger sur les autres,
--       jamais TS.remplace.
