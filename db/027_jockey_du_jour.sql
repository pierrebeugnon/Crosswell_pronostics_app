-- =============================================================================
-- 027 — LE JOCKEY DU JOUR dans l'app (2026-12-04)
--
-- Demande du propriétaire (04/12) : « ajoute le jockey du jour dans l'app ».
-- L'app montrait le jockey de la DERNIÈRE course (fiche cheval). La matinée écrit
-- désormais la monte du jour dans modele_prediction_engagement.predictions_log
-- .jockey (internal-tools, migration 043) : celle que les modèles lisent sur la
-- page des partants France Galop.
--
-- Ce fichier ajoute `jockey` EN DERNIÈRE COLONNE des deux vues qui la portent
-- jusqu'au client, sans rien changer d'autre :
--   · crosswell_predictions_servies (db/023) ;
--   · client_predictions (db/024).
-- Les définitions sont celles EN BASE le 04/12/2026 (pg_get_viewdef), à
-- l'identique, plus la colonne : CREATE OR REPLACE VIEW n'accepte que des
-- colonnes ajoutées à la fin, et les vues qui en dépendent
-- (crosswell_courses_offertes, journees_publiques, programme_public,
-- resultats_publics) ne bougent pas.
--
-- Le jockey n'est PAS masqué par `verrouille` : ce n'est pas un pronostic, c'est
-- le programme officiel, que France Galop et le PMU publient.
--
-- ⚠️ PRÉREQUIS : la migration 043 d'internal-tools (la colonne en base).
-- Droits inchangés : REVOKE / GRANT rejoués à l'identique. lock_timeout 3 s
-- (verrou_migration_app_figee) : un échec se rejoue, il ne fige pas l'app.
-- =============================================================================

SET lock_timeout = '3s';

BEGIN;

CREATE OR REPLACE VIEW public.crosswell_predictions_servies AS
SELECT id,
    reunion_date,
    hippodrome,
    course_num,
    course_nom,
    categorie,
    is_handicap,
    distance,
    field_size,
    horse_num,
    horse_name,
    id_fg,
    pred_rank,
    p_win,
    p_place,
    actual_place,
    model_version,
    created_at,
    cote,
    rapport_gagnant,
    rapport_place,
    heure_depart,
    cote_matin,
    cote_matin_le,
    cote_avant,
    cote_avant_le,
    non_partant,
    non_partant_le,
    non_partant_source,
    elo_lent,
    elo_vif,
    discipline,
    poids,
    artefact_sha,
    ecrit_le,
    jockey
   FROM ( SELECT p.id,
            p.reunion_date,
            p.hippodrome,
            p.course_num,
            p.course_nom,
            p.categorie,
            p.is_handicap,
            p.distance,
            p.field_size,
            p.horse_num,
            p.horse_name,
            p.id_fg,
            p.pred_rank,
            p.p_win,
            p.p_place,
            p.actual_place,
            p.model_version,
            p.created_at,
            p.cote,
            p.rapport_gagnant,
            p.rapport_place,
            p.heure_depart,
            p.cote_matin,
            p.cote_matin_le,
            p.cote_avant,
            p.cote_avant_le,
            p.non_partant,
            p.non_partant_le,
            p.non_partant_source,
            p.elo_lent,
            p.elo_vif,
            p.discipline,
            p.poids,
            p.artefact_sha,
            p.ecrit_le,
            p.jockey,
            m.role,
            bool_or(m.role = 'servi'::text) OVER (PARTITION BY p.reunion_date, p.hippodrome, p.course_num) AS course_servie
           FROM modele_prediction_engagement.predictions_log p
             JOIN crosswell_modele_servi m ON m.version = p.model_version) s
  WHERE role = 'servi'::text OR NOT course_servie;

REVOKE ALL ON public.crosswell_predictions_servies FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE VIEW public.client_predictions AS
WITH acces AS (
         SELECT crosswell_acces_complet() AS complet,
            (now() AT TIME ZONE 'Europe/Paris'::text)::date AS aujourdhui
        ), offertes AS (
         SELECT o.reunion_date,
            o.hippodrome,
            o.course_num
           FROM crosswell_courses_offertes o
        ), base AS (
         SELECT p.reunion_date,
            p.hippodrome,
            p.course_num,
            p.course_nom,
            p.categorie,
            p.is_handicap,
            p.distance,
            p.field_size,
            p.horse_num,
            p.horse_name,
            p.id_fg,
            p.pred_rank,
            p.p_win,
            p.p_place,
            p.actual_place,
            p.model_version,
            p.cote,
            p.rapport_gagnant,
            p.rapport_place,
            p.non_partant,
            p.heure_depart,
            p.jockey,
            q.date IS NOT NULL AS quinte,
                CASE
                    WHEN p.non_partant IS TRUE THEN NULL::bigint
                    ELSE rank() OVER (PARTITION BY p.model_version, p.reunion_date, p.hippodrome, p.course_num, (p.non_partant IS TRUE) ORDER BY p.pred_rank)
                END AS rang_calcule,
            bool_or(p.actual_place IS NOT NULL) OVER (PARTITION BY p.model_version, p.reunion_date, p.hippodrome, p.course_num) AS jugee
           FROM crosswell_predictions_servies p
             LEFT JOIN modele_prediction_engagement.quintes q ON q.date = p.reunion_date AND upper(q.hippodrome) = upper(p.hippodrome) AND q.course_num = p.course_num
          WHERE p.hippodrome IS NOT NULL AND p.hippodrome <> '?'::text
        ), marquee AS (
         SELECT b.reunion_date,
            b.hippodrome,
            b.course_num,
            b.course_nom,
            b.categorie,
            b.is_handicap,
            b.distance,
            b.field_size,
            b.horse_num,
            b.horse_name,
            b.id_fg,
            b.pred_rank,
            b.p_win,
            b.p_place,
            b.actual_place,
            b.model_version,
            b.cote,
            b.rapport_gagnant,
            b.rapport_place,
            b.non_partant,
            b.heure_depart,
            b.quinte,
            b.rang_calcule,
            b.jugee,
            NOT a.complet AND b.reunion_date >= a.aujourdhui AND NOT b.jugee AND o.course_num IS NULL AS verrou,
            o.course_num IS NOT NULL AS offerte,
            b.jockey
           FROM base b
             CROSS JOIN acces a
             LEFT JOIN offertes o ON o.reunion_date = b.reunion_date AND o.hippodrome = b.hippodrome AND o.course_num = b.course_num
        )
 SELECT reunion_date,
    hippodrome,
    course_num,
    course_nom,
    categorie,
    is_handicap,
    distance,
    field_size,
    horse_num,
    horse_name,
    id_fg,
        CASE
            WHEN verrou THEN NULL::integer
            ELSE pred_rank
        END AS pred_rank,
        CASE
            WHEN verrou THEN NULL::numeric
            ELSE p_win
        END AS p_win,
        CASE
            WHEN verrou THEN NULL::numeric
            ELSE p_place
        END AS p_place,
    actual_place,
    model_version,
    cote,
    rapport_gagnant,
    rapport_place,
    non_partant,
        CASE
            WHEN verrou THEN NULL::bigint
            ELSE rang_calcule
        END AS rang_effectif,
    heure_depart,
    verrou AS verrouille,
    quinte,
    offerte,
    jockey
   FROM marquee m;

REVOKE ALL ON public.client_predictions FROM PUBLIC, anon;
GRANT SELECT ON public.client_predictions TO authenticated;

COMMENT ON COLUMN public.client_predictions.jockey IS
  'Jockey du jour (page des partants France Galop, lue par la matinée ; predictions_log.jockey, migration 043). NULL avant le 05/12/2026 ou monte non déclarée. Non masqué par verrouille : programme officiel.';

COMMIT;
