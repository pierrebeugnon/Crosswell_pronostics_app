import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { distance as formatDistance, hippodrome as formatHippodrome, jourLong, moisLong } from '@/lib/format'
import { useDonneesInitiales } from '@/lib/donnees-initiales'
import { cheminPrix, discipline, niveau, nomPrix, teteCalendrier, type LigneCalendrier } from '@/lib/prix'
import { useTitre } from '@/lib/useTitre'
import { chargerCalendrier } from '@/services/prix'

/**
 * LE CALENDRIER DES COURSES À VENIR — `/prix`.
 *
 * Tout le programme France Galop publié (environ trois mois), mois par mois,
 * jour par jour, réunion par réunion. Chaque course renvoie à la page de son
 * prix. C'est la page qui relie toutes les autres : sans elle, les pages des
 * prix n'auraient de lien entrant que le sitemap.
 */

interface Reunion {
  hippodrome: string
  courses: LigneCalendrier[]
}
interface Jour {
  date: string
  reunions: Reunion[]
}
interface Mois {
  mois: string
  jours: Jour[]
  nombre: number
}

function regrouper(lignes: LigneCalendrier[]): Mois[] {
  const mois: Mois[] = []
  for (const l of lignes) {
    const m = l.date.slice(0, 7)
    let dernierMois = mois[mois.length - 1]
    if (!dernierMois || dernierMois.mois !== m) {
      dernierMois = { mois: m, jours: [], nombre: 0 }
      mois.push(dernierMois)
    }
    dernierMois.nombre++
    let jour = dernierMois.jours[dernierMois.jours.length - 1]
    if (!jour || jour.date !== l.date) {
      jour = { date: l.date, reunions: [] }
      dernierMois.jours.push(jour)
    }
    let reunion = jour.reunions.find((r) => r.hippodrome === l.hippodrome)
    if (!reunion) {
      reunion = { hippodrome: l.hippodrome, courses: [] }
      jour.reunions.push(reunion)
    }
    reunion.courses.push(l)
  }
  return mois
}

export default function CalendrierPrix() {
  const semees = useDonneesInitiales()?.calendrier
  const [lignes, setLignes] = useState<LigneCalendrier[] | null>(semees ?? null)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    if (semees) return
    let vivant = true
    chargerCalendrier()
      .then((l) => vivant && setLignes(l))
      .catch(() => vivant && setErreur(true))
    return () => {
      vivant = false
    }
  }, [semees])

  const tete = useMemo(() => teteCalendrier('', lignes ?? undefined), [lignes])
  useTitre(tete.titre, { suffixe: false })
  const mois = useMemo(() => (lignes ? regrouper(lignes) : []), [lignes])

  const cadre = 'w-full max-w-[60rem] mx-auto px-5 lg:px-10 pt-7 lg:pt-12 pb-14 lg:pb-24 flex flex-col gap-7'

  return (
    <div className={cadre}>
      <div className="flex flex-col gap-3">
        <h1 className="text-[1.75rem] lg:text-[2.3125rem] font-extrabold tracking-[-0.03em] leading-[1.05]">
          Calendrier des courses de galop à venir
        </h1>
        <p className="text-[1rem] leading-relaxed text-muted">
          Le programme officiel des courses de plat et d’obstacle en France, publié environ trois mois à
          l’avance. Chaque prix a sa page&nbsp;: date, hippodrome, distance, conditions et allocation. Les arrivées
          des courses déjà courues sont dans les{' '}
          <Link to="/resultats" className="text-accent">
            résultats
          </Link>
          .
        </p>
      </div>

      {erreur && (
        <p className="text-[0.9375rem] leading-relaxed text-muted">Le calendrier n’est pas joignable pour le moment.</p>
      )}
      {!erreur && !lignes && (
        <p className="text-[0.9375rem] text-faint" role="status">
          Chargement du calendrier…
        </p>
      )}

      {mois.length > 1 && (
        <nav aria-label="Mois" className="flex flex-wrap gap-2">
          {mois.map((m) => (
            <a
              key={m.mois}
              href={`#${m.mois}`}
              className="num px-3.5 h-10 rounded-full bg-surface border border-line flex items-center text-[0.8125rem] font-semibold text-soft hover:border-line-hover transition-colors"
            >
              {moisLong(m.mois)} · {m.nombre}
            </a>
          ))}
        </nav>
      )}

      {mois.map((m) => (
        <section key={m.mois} id={m.mois} className="flex flex-col gap-5 scroll-mt-24">
          <h2 className="text-[1.375rem] lg:text-[1.625rem] font-extrabold tracking-[-0.02em] first-letter:uppercase">
            {moisLong(m.mois)}
          </h2>
          {m.jours.map((j) => (
            <div key={j.date} className="flex flex-col gap-3">
              <h3 className="text-[1.0625rem] font-bold first-letter:uppercase">{jourLong(j.date)}</h3>
              {j.reunions.map((r) => (
                <div key={r.hippodrome} className="flex flex-col gap-1.5 px-4 py-3 rounded-xl bg-surface border border-line">
                  <span className="text-[0.75rem] font-bold uppercase tracking-[0.08em] text-faint">
                    {formatHippodrome(r.hippodrome)}
                  </span>
                  <ul className="flex flex-col">
                    {r.courses.map((c) => {
                      const n = niveau(c.categorie)
                      return (
                        <li key={c.numero} className="flex items-baseline gap-3 py-1">
                          <span className="num w-7 shrink-0 text-xs font-semibold text-faint">C{c.numero}</span>
                          <Link
                            to={cheminPrix(c.slug)}
                            className="flex-1 min-w-0 text-[0.9375rem] font-semibold hover:text-accent"
                          >
                            {nomPrix(c.nom)}
                            {n && <span className="ml-2 text-xs font-bold text-accent">{n}</span>}
                          </Link>
                          <span className="num hidden sm:inline shrink-0 text-xs font-medium text-faint">
                            {[discipline(c.discipline), c.distance != null ? formatDistance(c.distance) : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
