import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { URL_INSCRIPTION } from '@/config/site'
import {
  distance as formatDistance,
  hippodrome as formatHippodrome,
  jourLong,
  jourSansSemaine,
} from '@/lib/format'
import { useDonneesInitiales } from '@/lib/donnees-initiales'
import {
  CHEMIN_PRIX,
  allocation,
  discipline as formatDiscipline,
  niveau,
  nomPrix,
  slugPrix,
  tetePrix,
  typeCourse,
  type CourseAVenir,
  type PagePrix,
} from '@/lib/prix'
import { useTitre } from '@/lib/useTitre'
import { chargerPrix } from '@/services/prix'

/**
 * LA PAGE D'UN PRIX — `/prix/<slug>`. Voir `lib/prix.ts` pour le pourquoi.
 *
 * Rendue par la fonction `api/resultats` (comme les arrivées) : le programme
 * bouge chaque jour (engagés, partants), un fichier figé au build mentirait.
 */

function Case({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3 rounded-xl bg-surface border border-line">
      <span className="text-[0.625rem] font-bold uppercase tracking-[0.1em] text-faint">{libelle}</span>
      <span className="num text-[0.9375rem] font-bold">{valeur}</span>
    </div>
  )
}

const RANGS = ['1er', '2e', '3e', '4e', '5e', '6e', '7e', '8e']

/** Une édition à venir : la fiche du programme, telle que France Galop la publie. */
function FicheAVenir({ c }: { c: CourseAVenir }) {
  const lieu = formatHippodrome(c.hippodrome)
  const piste = [c.surface === 'PSF' ? 'Piste en sable fibré' : null, c.corde ? `Corde à ${c.corde.toLowerCase()}` : null]
    .filter(Boolean)
    .join(' · ')
  const repartition = (c.repartition ?? []).filter((m) => m > 0)

  return (
    <article className="flex flex-col gap-5 px-5 py-6 rounded-3xl bg-surface/40 border border-line">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[1.1875rem] lg:text-[1.4375rem] font-extrabold tracking-[-0.02em] first-letter:uppercase">
          {jourLong(c.date)} à {lieu}
        </h2>
        <p className="num text-[0.9375rem] font-medium text-muted">
          {[
            `Course ${c.numero}`,
            c.heureDepart ? `départ prévu à ${c.heureDepart.replace(':', 'h')}` : null,
            niveau(c.categorie),
            typeCourse(c.typeCourse),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {c.discipline && <Case libelle="Discipline" valeur={formatDiscipline(c.discipline)!} />}
        {c.distance != null && <Case libelle="Distance" valeur={formatDistance(c.distance)} />}
        {c.allocation != null && <Case libelle="Allocation" valeur={allocation(c.allocation)!} />}
        {c.ages && <Case libelle="Âge" valeur={c.ages} />}
        {c.sousType && !/listed/i.test(c.sousType) && <Case libelle="Catégorie" valeur={c.sousType} />}
        {c.poidsBase != null && <Case libelle="Poids de base" valeur={`${String(c.poidsBase).replace('.', ',')} kg`} />}
        {c.nbEngages != null && <Case libelle="Engagés" valeur={String(c.nbEngages)} />}
        {c.nbPartants != null && c.nbPartants > 0 && <Case libelle="Partants" valeur={String(c.nbPartants)} />}
      </div>

      {piste && <p className="text-[0.875rem] font-medium text-soft">{piste}</p>}

      {c.conditions && (
        <section className="flex flex-col gap-2">
          <h3 className="text-[1rem] font-bold">Conditions de la course</h3>
          <p className="text-[0.9375rem] leading-relaxed text-muted whitespace-pre-line">{c.conditions}</p>
        </section>
      )}

      {repartition.length > 1 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-[1rem] font-bold">Répartition de l’allocation</h3>
          <ul className="flex flex-wrap gap-2">
            {repartition.map((m, i) => (
              <li
                key={i}
                className="num px-3 py-1.5 rounded-full bg-surface border border-line text-[0.8125rem] font-semibold text-soft"
              >
                {RANGS[i] ?? `${i + 1}e`} : {allocation(m)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

export default function Prix() {
  const { slug: brut } = useParams()
  const slug = brut ? slugPrix(brut) : ''

  const semee = useDonneesInitiales()?.prix
  const preparee = semee && semee.slug === slug ? semee : null

  const [page, setPage] = useState<PagePrix | null | undefined>(preparee ?? undefined)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    if (!slug || preparee) return
    let vivant = true
    chargerPrix(slug)
      .then((p) => vivant && setPage(p))
      .catch(() => vivant && setErreur(true))
    return () => {
      vivant = false
    }
  }, [slug, preparee])

  const tete = useMemo(() => (page ? tetePrix(page) : null), [page])
  useTitre(tete ? tete.titre : 'Un prix du calendrier', { suffixe: !tete })

  const cadre = 'w-full max-w-[60rem] mx-auto px-5 lg:px-10 pt-7 lg:pt-12 pb-14 lg:pb-24 flex flex-col gap-7'

  if (erreur) {
    return (
      <div className={cadre}>
        <p className="text-[0.9375rem] leading-relaxed text-muted">
          Ce prix n’est pas joignable pour le moment.{' '}
          <Link to={CHEMIN_PRIX} className="text-accent">
            Revenir au calendrier
          </Link>
          .
        </p>
      </div>
    )
  }

  if (page === undefined) {
    return (
      <div className={cadre}>
        <p className="text-[0.9375rem] text-faint" role="status">
          Chargement du prix…
        </p>
      </div>
    )
  }

  if (page === null) {
    return (
      <div className={cadre}>
        <h1 className="text-[1.75rem] font-extrabold tracking-[-0.03em]">Ce prix n’est pas au calendrier</h1>
        <p className="text-[0.9375rem] leading-relaxed text-muted">
          Nous ne trouvons ni édition à venir ni édition courue sous ce nom.{' '}
          <Link to={CHEMIN_PRIX} className="text-accent">
            Voir le calendrier des courses
          </Link>
          .
        </p>
      </div>
    )
  }

  const nom = nomPrix(page.nom)
  const prochaine = page.aVenir[0]
  const annee = (prochaine ?? page.editions[0]).date.slice(0, 4)

  return (
    <div className={cadre}>
      <nav aria-label="Fil d’Ariane" className="text-xs font-medium text-faint">
        <Link to={CHEMIN_PRIX} className="hover:text-ink">
          Calendrier des courses
        </Link>
        <span aria-hidden> / </span>
        <span className="text-soft">{nom}</span>
      </nav>

      <div className="flex flex-col gap-3">
        <h1 className="text-[1.75rem] lg:text-[2.3125rem] font-extrabold tracking-[-0.03em] leading-[1.05]">
          {nom} {annee}
        </h1>
        <p className="text-[1rem] leading-relaxed text-muted">
          {prochaine ? (
            <>
              Prochaine édition le <strong className="text-ink">{jourLong(prochaine.date)}</strong> à{' '}
              {formatHippodrome(prochaine.hippodrome)}
              {page.aVenir.length > 1 && `, puis ${page.aVenir.length - 1} autre${page.aVenir.length > 2 ? 's' : ''} au programme`}
              . Les conditions et l’allocation ci-dessous sont celles du programme officiel.
            </>
          ) : (
            <>
              La prochaine édition n’est pas encore au programme officiel. Elle paraîtra ici dès sa publication,
              environ trois mois avant la course.
            </>
          )}
        </p>
      </div>

      {page.aVenir.map((c) => (
        <FicheAVenir key={`${c.date}|${c.hippodrome}|${c.numero}`} c={c} />
      ))}

      {prochaine && (
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-[1.375rem] py-6 rounded-3xl bg-surface border border-line">
          <div className="flex flex-col gap-1.5">
            <span className="text-[1.0625rem] font-bold">Les chances de chaque partant, le matin de la course</span>
            <span className="text-[0.9375rem] font-medium text-muted">
              Le jour J, Crosswell classe tous les partants du {nom} et publie leurs chances de victoire et de place.
            </span>
          </div>
          <a
            href={URL_INSCRIPTION}
            rel="noopener noreferrer"
            className="shrink-0 h-[3.25rem] px-[1.625rem] rounded-full bg-accent text-accent-ink flex items-center justify-center text-[0.9375rem] font-bold hover:bg-accent-hover transition-colors"
          >
            Créer un compte gratuit
          </a>
        </section>
      )}

      {page.editions.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-[1.1875rem] lg:text-[1.4375rem] font-extrabold tracking-[-0.02em]">
            {page.editions.length > 1 ? 'Les éditions passées' : 'L’édition passée'}
          </h2>
          <ul className="flex flex-col gap-2.5">
            {page.editions.map((e) => (
              <li
                key={`${e.date}|${e.hippodrome}|${e.numero}`}
                className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 px-4 py-3 rounded-xl bg-surface border border-line"
              >
                <span className="flex-1 min-w-0 flex flex-col gap-[3px]">
                  <span className="text-[0.9375rem] font-semibold">
                    {jourSansSemaine(e.date)} · {formatHippodrome(e.hippodrome)}
                  </span>
                  <span className="num text-xs font-medium text-faint">
                    {[
                      formatDiscipline(e.discipline),
                      e.distance != null ? formatDistance(e.distance) : null,
                      allocation(e.allocation),
                      e.nbPartants ? `${e.nbPartants} partants` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {e.gagnant && <span className="text-[0.875rem] font-semibold text-soft">Gagnant : {e.gagnant}</span>}
                {e.arrivee && (
                  <Link to={e.arrivee} className="shrink-0 text-[0.875rem] font-bold text-accent hover:text-accent-hover">
                    Voir l’arrivée
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 rounded-2xl bg-surface border border-line">
        <span className="text-[0.9375rem] font-medium text-muted">
          Toutes les courses de galop à venir en France, jour par jour.
        </span>
        <Link to={CHEMIN_PRIX} className="shrink-0 text-[0.9375rem] font-bold text-accent hover:text-accent-hover">
          Voir le calendrier
        </Link>
      </section>
    </div>
  )
}
