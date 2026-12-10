-- =============================================================================
-- 028 — LES PRIX, POUR LES PAGES PUBLIQUES DU SITE (2026-12-10)
--
-- Demande du fondateur (10/12) : « commence les pages des prix à venir ». La
-- Search Console montre des recherches sur le NOM des prix (« prix de machecoul
-- 2026 », « prix du bourbonnais 2026 », « prix cambacérès »…) que le site ne
-- sert pas : il n'a que des résultats, une fois la course courue.
--
-- Décisions du fondateur (10/12) : UNE PAGE PAR PRIX, à adresse stable
-- (`/prix/<slug>`), pour TOUTES les courses françaises du programme ; la vue est
-- appliquée par Claude.
--
-- CE QUE CE FICHIER OUVRE À `anon`, et rien d'autre :
--   · public.slug_prix(text)       — l'identifiant d'un prix, tiré de son nom ;
--   · public.prix_a_venir_public   — une ligne par COURSE à venir du programme
--     France Galop (schéma `programme`, d'internal-tools), réunions françaises ;
--   · public.prix_editions_public  — une ligne par course DÉJÀ COURUE en 2026
--     (`programme.editions`), pour lister les éditions passées d'un prix.
--
-- CE QU'IL N'OUVRE PAS :
--   · AUCUN engagé, aucun partant nommé : la règle de db/013 tient — « un
--     visiteur sans compte n'a pas à connaître la composition d'une course à
--     venir ». Seuls les NOMBRES d'engagés et de partants sortent ;
--   · aucune probabilité, aucun rang, aucun forecast (`programme.forecast`) ;
--   · ni l'URL France Galop, ni les jetons, ni les dates de lecture.
-- Le schéma `programme` reste fermé : comme `resultats_publics`, ces vues
-- s'exécutent avec les droits de leur PROPRIÉTAIRE (pas de security_invoker),
-- c'est ce qui ouvre le sous-ensemble sans ouvrir les tables.
--
-- LE SLUG. Le nom COMPLET, minuscules, sans accent, tout le reste en tirets.
-- Une première version retirait ce qui est entre parenthèses ; corrigée le jour
-- même, avant toute mise en ligne, car elle fusionnait des courses différentes
-- sous le nom du partenaire (« #JOCKEYSTAR (PRIX DES PEUPLIERS) » → `jockeystar`)
-- et rendait un slug VIDE sur une parenthèse mal fermée. Vérifié le 10/12 : 1 868
-- arrivées publiées sur 1 872 depuis le 11/09 retrouvent leur fiche par ce slug,
-- aucun slug vide. LA MÊME RÈGLE est
-- écrite en TypeScript dans `site/src/lib/prix.ts` (`slugPrix`) : les deux
-- doivent rester identiques, sinon une page ne retrouve plus ses courses.
-- `translate` plutôt que `unaccent` : l'extension n'est pas installée.
--
-- lock_timeout 3 s (verrou_migration_app_figee) : un échec se rejoue.
-- =============================================================================

SET lock_timeout = '3s';

BEGIN;

CREATE OR REPLACE FUNCTION public.slug_prix(nom text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $$
  SELECT trim(both '-' from
    regexp_replace(
      translate(
        lower(coalesce(nom, '')),
        'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ',
        'aaaaaaceeeeiiiinooooouuuuyyoa'
      ),
      '[^a-z0-9]+', '-', 'g'
    )
  )
$$;

COMMENT ON FUNCTION public.slug_prix(text) IS
  'Identifiant d''un prix tiré de son nom COMPLET (minuscules, sans accent, tirets). Même règle que slugPrix() dans site/src/lib/prix.ts.';

-- Les courses À VENIR (et celles du jour), réunions françaises, non retirées.
-- La date est lue à l'heure de Paris : à minuit UTC, une course du soir n'a pas
-- à disparaître avant d'être courue.
CREATE OR REPLACE VIEW public.prix_a_venir_public AS
SELECT
  public.slug_prix(c.nom)   AS slug,
  c.nom,
  c.date,
  c.hippodrome,
  c.numero,
  c.heure_depart,
  c.discipline,
  c.distance,
  c.surface,
  c.corde,
  c.type_course,
  c.sous_type,
  c.categorie_liste,
  c.conditions,
  c.ages,
  c.poids_base_kg,
  c.allocation,
  c.allocation_repartition,
  c.premium,
  c.nb_engages,
  c.nb_partants
FROM programme.courses c
JOIN programme.reunions r ON r.id = c.reunion_id
WHERE r.francaise
  AND c.statut <> 'retiree'
  AND c.nom IS NOT NULL
  AND c.date >= (now() AT TIME ZONE 'Europe/Paris')::date;

COMMENT ON VIEW public.prix_a_venir_public IS
  'Programme France Galop à venir, réunions françaises, pour les pages /prix du site. Aucun engagé nommé, aucune probabilité (db/028).';

-- Les éditions DÉJÀ COURUES (fiches lues après coup par sync_editions).
CREATE OR REPLACE VIEW public.prix_editions_public AS
SELECT
  public.slug_prix(e.nom)   AS slug,
  e.nom,
  e.date,
  e.hippodrome,
  e.numero,
  e.discipline,
  e.distance,
  e.type_course,
  e.sous_type,
  e.ages,
  e.allocation,
  e.nb_partants
FROM programme.editions e
WHERE e.nom IS NOT NULL
  AND e.date < (now() AT TIME ZONE 'Europe/Paris')::date;

COMMENT ON VIEW public.prix_editions_public IS
  'Éditions passées des prix (programme.editions), pour les pages /prix du site (db/028).';

-- La recherche se fait par slug : sur ~1 400 et ~6 400 lignes, un index
-- d'expression évite de calculer le slug de toute la table à chaque page.
CREATE INDEX IF NOT EXISTS courses_slug_prix_idx  ON programme.courses  (public.slug_prix(nom));
CREATE INDEX IF NOT EXISTS editions_slug_prix_idx ON programme.editions (public.slug_prix(nom));

REVOKE ALL ON public.prix_a_venir_public, public.prix_editions_public FROM PUBLIC;
GRANT SELECT ON public.prix_a_venir_public  TO anon, authenticated;
GRANT SELECT ON public.prix_editions_public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.slug_prix(text) TO anon, authenticated;

COMMIT;
