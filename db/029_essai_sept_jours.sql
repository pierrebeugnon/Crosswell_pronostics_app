-- =============================================================================
-- 029 — L'ESSAI DE 7 JOURS (2026-12-11)
--
-- À appliquer après 028. Idempotent. Décision du fondateur le 11/12/2026 :
-- chaque inscription aux pronostics reçoit 7 jours d'accès complet, sans carte
-- bancaire ; les inscrits existants aussi (bloc B, à part).
--
-- POURQUOI : sur les 16 premiers inscrits (hors compte interne), 8 ne sont
-- venus qu'une journée et aucun n'a payé. La formule Gratuit (une course par
-- jour) ne leur montre pas ce qu'un Pass apporte.
--
-- ## Un statut à part : `essai`
--
-- Pas `offert` : `offert` est l'accès ouvert à la main par l'équipe, que le
-- webhook Stripe protège quand il est sans échéance (`regles.ts`,
-- accesOffertSansEcheance) et que la page Compte présente comme tel. Un essai a
-- toujours une échéance, s'efface devant tout achat (le webhook réécrit la
-- ligne) et se lit autrement à l'écran (« Essai gratuit jusqu'au… », puis
-- « Votre essai est terminé »).
--
-- À l'échéance, rien à faire : `crosswell_acces_complet()` compare déjà
-- `acces_jusqua` à maintenant. La ligne reste `essai` avec une date passée :
-- c'est ainsi que l'app sait que l'essai a eu lieu.
--
-- ## À l'inscription
--
-- Un déclencheur sur auth.users, seulement pour le module « prono » (une
-- inscription Pro ou Élevage n'en reçoit pas). Nommé `zz_…` pour passer APRÈS
-- `on_auth_user_created` (les déclencheurs d'un même moment s'exécutent par
-- ordre alphabétique) : le profil existe alors, et `copier_formule` y recopie
-- l'essai. Comme `acces_a_l_inscription`, il ne bloque jamais une inscription.
-- =============================================================================

SET lock_timeout = '3s';

-- ##### BLOC A — le statut, l'accès, le déclencheur #####
BEGIN;

ALTER TABLE public.abonnements DROP CONSTRAINT IF EXISTS abonnements_statut_check;
ALTER TABLE public.abonnements ADD CONSTRAINT abonnements_statut_check
  CHECK (statut = ANY (ARRAY['aucun', 'offert', 'essai', 'actif', 'resiliation_programmee', 'impaye', 'expire']));

CREATE OR REPLACE FUNCTION public.crosswell_acces_complet()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT CASE
           WHEN coalesce(auth.role(), '') = 'anon' THEN false
           WHEN coalesce(auth.role(), '') <> 'authenticated' THEN true
           ELSE EXISTS (
             SELECT 1 FROM public.abonnements a
              WHERE a.user_id = auth.uid()
                AND (a.acces_jusqua IS NULL OR a.acces_jusqua > now())
                AND (a.statut = 'offert'
                     OR (a.statut = 'essai' AND a.acces_jusqua IS NOT NULL)
                     OR (a.formule IN ('jour', 'mois', 'an')
                         AND a.statut IN ('actif', 'resiliation_programmee'))))
         END
$function$;

CREATE OR REPLACE FUNCTION users.essai_a_l_inscription()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF coalesce(nullif(NEW.raw_user_meta_data->>'module', ''), 'prono') = 'prono' THEN
    INSERT INTO public.abonnements (user_id, formule, statut, acces_jusqua)
    VALUES (NEW.id, 'gratuit', 'essai', now() + interval '7 days')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- jamais bloquer une inscription pour un essai
  RAISE LOG 'essai_a_l_inscription : %', SQLERRM;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS zz_essai_a_l_inscription ON auth.users;
CREATE TRIGGER zz_essai_a_l_inscription
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION users.essai_a_l_inscription();

COMMIT;

-- ##### BLOC B — les inscrits existants (à lancer APRÈS le déploiement de l'app) #####
-- 7 jours à partir de maintenant pour les comptes qui n'ont jamais eu d'accès
-- (pas de ligne, ou gratuit / aucun), hors comptes internes. Un compte qui a
-- payé, a un accès offert ou a déjà eu un essai n'est pas touché.
--
-- INSERT INTO public.abonnements (user_id, formule, statut, acces_jusqua)
-- SELECT u.id, 'gratuit', 'essai', now() + interval '7 days'
--   FROM auth.users u
--  WHERE NOT EXISTS (SELECT 1 FROM public.comptes_internes ci WHERE ci.user_id = u.id)
--    AND coalesce(nullif(u.raw_user_meta_data->>'module', ''), 'prono') = 'prono'
-- ON CONFLICT (user_id) DO UPDATE
--    SET statut = 'essai', acces_jusqua = EXCLUDED.acces_jusqua, mis_a_jour_le = now()
--  WHERE public.abonnements.formule = 'gratuit' AND public.abonnements.statut = 'aucun';
