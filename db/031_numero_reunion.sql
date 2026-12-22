-- 031 — LE NUMÉRO DE RÉUNION (« R3 » de « R3C8 ») DANS LES VUES PUBLIQUES.
--
-- Pourquoi : la Search Console (90 jours au 20/12/2026) montre 79 requêtes du
-- type « r3c8 aujourd'hui », « arrivée r4c9 aujourd hui » (327 impressions,
-- 2 clics). Nos pages de course portent « C8 » mais pas la réunion : elle
-- manquait à près de la moitié des courses (151 sur 335 en décembre), parce
-- que `pmu_courses` ne couvre qu'une partie des réunions (Pau, Cagnes, Auteuil
-- souvent absents) et écrit « PONT DE VIVAUX » là où nous écrivons
-- « MAR.P VIVAUX ».
--
-- Repli : `pmu_reunions_jour` (une ligne par réunion PMU du jour, remplie vers
-- 7 h 20, depuis le 09/11/2026), sur le nom d'hippodrome, avec l'alias de
-- Marseille-Vivaux. Mesuré le 22/12/2026 : décembre passe de 151 à 34 courses
-- sans réunion (les restantes sont des réunions hors PMU, sans numéro) ; zéro
-- désaccord avec `pmu_courses` là où les deux répondent. Avant le 09/11 aucune
-- source n'a le numéro : ces pages gardent « C8 » seul.
--
-- PROPRIÉTAIRE de `public.programme_public` et `public.resultats_publics`
-- depuis ce fichier : leurs définitions ont été retirées de 023 (un objet, un
-- fichier). Mêmes colonnes, même ordre : CREATE OR REPLACE suffit.

SET lock_timeout = '3s';

CREATE OR REPLACE VIEW public.programme_public AS
 SELECT p.reunion_date,
    p.hippodrome,
    p.course_num,
    max(p.course_nom) AS course_nom,
    max(p.categorie) AS categorie,
    bool_or(p.is_handicap) AS is_handicap,
    max(p.discipline) AS discipline,
    max(p.distance) AS distance,
    max(p.field_size) AS field_size,
    max(p.heure_depart) AS heure_depart,
    COALESCE(max(pc.reunion_num), max(rj.reunion_num)) AS reunion,
    max(pc.montant_prix) AS allocation,
    max(pc.terrain) AS terrain,
    count(*) FILTER (WHERE p.non_partant IS NOT TRUE) AS partants,
    count(*) FILTER (WHERE p.non_partant IS TRUE) AS non_partants,
    bool_or(q.date IS NOT NULL) AS quinte
   FROM public.crosswell_predictions_servies p
     LEFT JOIN modele_prediction_engagement.pmu_courses pc ON pc.date = p.reunion_date AND upper(pc.hippodrome) = upper(p.hippodrome) AND pc.course_num = p.course_num
     LEFT JOIN modele_prediction_engagement.pmu_reunions_jour rj ON rj.reunion_date = p.reunion_date AND upper(rj.hippodrome) = upper(CASE WHEN p.hippodrome = 'MAR.P VIVAUX' THEN 'PONT DE VIVAUX' ELSE p.hippodrome END)
     LEFT JOIN modele_prediction_engagement.quintes q ON q.date = p.reunion_date AND upper(q.hippodrome) = upper(p.hippodrome) AND q.course_num = p.course_num
  WHERE p.hippodrome IS NOT NULL AND p.hippodrome <> '?'::text
  GROUP BY p.reunion_date, p.hippodrome, p.course_num
 HAVING NOT bool_or(p.actual_place IS NOT NULL);

CREATE OR REPLACE VIEW public.resultats_publics AS
 WITH base AS (
         SELECT p.reunion_date,
            p.hippodrome,
            p.course_num,
            p.course_nom,
            p.categorie,
            p.is_handicap,
            p.discipline,
            p.distance,
            p.field_size,
            p.heure_depart,
            p.horse_num,
            p.horse_name,
            p.id_fg,
            p.poids,
            p.p_win,
            p.p_place,
            p.actual_place,
            p.cote,
            p.non_partant,
                CASE
                    WHEN p.non_partant IS TRUE THEN NULL::bigint
                    ELSE rank() OVER (PARTITION BY p.reunion_date, p.hippodrome, p.course_num, (p.non_partant IS TRUE) ORDER BY p.pred_rank)
                END AS rang,
            bool_or(p.actual_place IS NOT NULL) OVER (PARTITION BY p.reunion_date, p.hippodrome, p.course_num) AS jugee
           FROM public.crosswell_predictions_servies p
          WHERE p.hippodrome IS NOT NULL AND p.hippodrome <> '?'::text
        )
 SELECT b.reunion_date,
    b.hippodrome,
    b.course_num,
    b.course_nom,
    b.categorie,
    b.is_handicap,
    b.discipline,
    b.distance,
    b.field_size,
    b.heure_depart,
    COALESCE(pc.reunion_num, rj.reunion_num) AS reunion,
    pc.montant_prix AS allocation,
    pc.terrain,
    b.horse_num,
    b.horse_name,
    b.rang,
    b.p_win,
    b.p_place,
    b.actual_place,
    b.cote,
    b.non_partant,
    b.poids,
    perf.jockey,
    perf.entraineurs AS entraineur,
    prof.sexe,
        CASE
            WHEN prof.date_naissance IS NOT NULL THEN EXTRACT(year FROM age(b.reunion_date::timestamp with time zone, prof.date_naissance::timestamp with time zone))::integer
            ELSE NULL::integer
        END AS age,
    prof.pere,
    prof.mere,
    q.date IS NOT NULL AS quinte
   FROM base b
     LEFT JOIN chevaux.performances perf ON perf.cheval_id = b.id_fg AND perf.date = b.reunion_date
     LEFT JOIN chevaux.profile prof ON prof."ID_FG" = b.id_fg
     LEFT JOIN modele_prediction_engagement.pmu_courses pc ON pc.date = b.reunion_date AND upper(pc.hippodrome) = upper(b.hippodrome) AND pc.course_num = b.course_num
     LEFT JOIN modele_prediction_engagement.pmu_reunions_jour rj ON rj.reunion_date = b.reunion_date AND upper(rj.hippodrome) = upper(CASE WHEN b.hippodrome = 'MAR.P VIVAUX' THEN 'PONT DE VIVAUX' ELSE b.hippodrome END)
     LEFT JOIN modele_prediction_engagement.quintes q ON q.date = b.reunion_date AND upper(q.hippodrome) = upper(b.hippodrome) AND q.course_num = b.course_num
  WHERE b.jugee;
