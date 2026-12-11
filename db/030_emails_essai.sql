-- =============================================================================
-- 030 — LES E-MAILS DE L'ESSAI (2026-12-11)
--
-- À appliquer après 029. Idempotent. Décision du fondateur le 11/12/2026 : une
-- suite de 5 e-mails pendant et après l'essai de 7 jours, avec une offre de fin
-- d'essai (Pass mensuel à 4,99 € le premier mois, jusqu'à 48 h après la fin).
--
-- ## Les cinq étapes (début = fin de l'essai − 7 jours)
--
--   j0  « vos 7 jours sont ouverts »      début        → début + 2 j
--   j3  « votre semaine en chiffres »     début + 3 j  → début + 5 j
--   j5  « plus que 2 jours »              fin − 2 j    → fin − 1 j
--   j7  « dernier jour »                  fin − 1 j    → fin
--   j8  « votre essai est terminé »       fin          → fin + 2 j
--
-- Les fenêtres ne se chevauchent pas : un compte reçoit au plus une étape par
-- passage. Une fenêtre manquée (adresse confirmée tard, minuteur arrêté) n'est
-- pas rattrapée : on n'envoie pas « plus que 2 jours » la veille de la fin.
--
-- ## Qui les reçoit
--
-- Un compte en `essai` (db/029), adresse CONFIRMÉE, hors comptes internes, non
-- désinscrit. Un compte qui a pris un Pass n'est plus en `essai` : il ne reçoit
-- plus rien. Chaque étape part une seule fois (`emails_essai`, unique).
--
-- ## Les chiffres de j3
--
-- Depuis le début de l'essai jusqu'à maintenant, sur le classement servi
-- (crosswell_predictions_servies) : courses jugées, victoires et places dans
-- les 3 de notre 1er, et sa plus belle victoire à la cote FINALE. Un 1er absent
-- de l'arrivée publiée compte comme perdu (predictions_log_lecture).
-- =============================================================================

SET lock_timeout = '3s';

BEGIN;

CREATE TABLE IF NOT EXISTS public.emails_essai (
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  etape       text        NOT NULL CHECK (etape IN ('j0', 'j3', 'j5', 'j7', 'j8')),
  statut      text        NOT NULL CHECK (statut IN ('en_cours', 'envoye', 'erreur')),
  id_externe  text,
  erreur      text,
  cree_le     timestamptz NOT NULL DEFAULT now(),
  envoye_le   timestamptz,
  PRIMARY KEY (user_id, etape)
);
COMMENT ON TABLE public.emails_essai IS
  'Journal des e-mails de l''essai (db/030) : une ligne par compte et par étape, réservée avant l''envoi. Rôle de service seulement.';
ALTER TABLE public.emails_essai ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emails_essai FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.emails_desinscriptions (
  user_id  uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  cree_le  timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.emails_desinscriptions IS
  'Comptes qui ne veulent plus des e-mails de l''essai (lien de désinscription, db/030). Rôle de service seulement.';
ALTER TABLE public.emails_desinscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emails_desinscriptions FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.crosswell_emails_essai_dus()
 RETURNS TABLE(user_id uuid, email text, prenom text, etape text, debut timestamptz, fin timestamptz, chiffres jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  WITH comptes AS (
    SELECT u.id AS user_id, u.email::text AS email,
           nullif(trim(u.raw_user_meta_data->>'prenom'), '') AS prenom,
           a.acces_jusqua - interval '7 days' AS debut,
           a.acces_jusqua AS fin
      FROM public.abonnements a
      JOIN auth.users u ON u.id = a.user_id
     WHERE a.statut = 'essai'
       AND a.acces_jusqua IS NOT NULL
       AND u.email IS NOT NULL
       AND u.email_confirmed_at IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.comptes_internes ci WHERE ci.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM public.emails_desinscriptions d WHERE d.user_id = u.id)
  ), etapes AS (
    SELECT c.*,
           CASE
             WHEN now() >= c.debut                       AND now() < c.debut + interval '2 days' THEN 'j0'
             WHEN now() >= c.debut + interval '3 days'   AND now() < c.debut + interval '5 days' THEN 'j3'
             WHEN now() >= c.fin - interval '2 days'     AND now() < c.fin - interval '1 day'    THEN 'j5'
             WHEN now() >= c.fin - interval '1 day'      AND now() < c.fin                       THEN 'j7'
             WHEN now() >= c.fin                         AND now() < c.fin + interval '2 days'   THEN 'j8'
           END AS etape
      FROM comptes c
  ), dues AS (
    SELECT e.* FROM etapes e
     WHERE e.etape IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.emails_essai j WHERE j.user_id = e.user_id AND j.etape = e.etape)
  ), periode AS (
    SELECT min(d.debut) AS depuis FROM dues d WHERE d.etape = 'j3'
  ), premiers AS (
    -- Notre 1er au départ de chaque course jugée depuis le plus ancien début.
    SELECT DISTINCT ON (s.reunion_date, s.hippodrome, s.course_num)
           s.reunion_date, s.hippodrome, s.course_num, s.horse_num, s.horse_name,
           s.actual_place, s.cote,
           bool_or(s.actual_place = 1) OVER (PARTITION BY s.reunion_date, s.hippodrome, s.course_num) AS jugee
      FROM public.crosswell_predictions_servies s, periode p
     WHERE p.depuis IS NOT NULL
       AND s.reunion_date >= (p.depuis AT TIME ZONE 'Europe/Paris')::date
       AND s.hippodrome IS NOT NULL AND s.hippodrome <> '?'
       AND s.non_partant IS NOT TRUE
     ORDER BY s.reunion_date, s.hippodrome, s.course_num, s.pred_rank
  )
  SELECT d.user_id, d.email, d.prenom, d.etape, d.debut, d.fin,
         CASE WHEN d.etape = 'j3' THEN (
           SELECT jsonb_build_object(
                    'courses',    count(*),
                    'victoires',  count(*) FILTER (WHERE p.actual_place = 1),
                    'places',     count(*) FILTER (WHERE p.actual_place BETWEEN 1 AND 3),
                    'belle', (SELECT jsonb_build_object('cheval', b.horse_name, 'numero', b.horse_num,
                                                        'hippodrome', b.hippodrome, 'cote', b.cote,
                                                        'jour', b.reunion_date)
                                FROM premiers b
                               WHERE b.jugee AND b.actual_place = 1 AND b.cote IS NOT NULL
                                 AND b.reunion_date >= (d.debut AT TIME ZONE 'Europe/Paris')::date
                               ORDER BY b.cote DESC LIMIT 1))
             FROM premiers p
            WHERE p.jugee AND p.reunion_date >= (d.debut AT TIME ZONE 'Europe/Paris')::date
         ) END AS chiffres
    FROM dues d
$function$;

COMMENT ON FUNCTION public.crosswell_emails_essai_dus() IS
  'E-mails de l''essai dus maintenant (db/030), un par compte au plus, avec les chiffres de la semaine pour l''étape j3. Rôle de service seulement.';
REVOKE ALL ON FUNCTION public.crosswell_emails_essai_dus() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crosswell_emails_essai_dus() TO service_role;

COMMIT;
