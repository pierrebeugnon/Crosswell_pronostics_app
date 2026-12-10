// Imports RELATIFS : les tests de la racine (`tests/site`) résolvent `@/` vers
// le `src/` de l'application, pas vers celui du site.
import {
  casseDeTitre,
  distance as formatDistance,
  hippodrome as formatHippodrome,
  jourLong,
  jourSansSemaine,
  nomCourse,
} from './format'
import type { Tete } from './resultats-seo'

/**
 * LES PAGES DES PRIX — `/prix` (le calendrier) et `/prix/<slug>` (un prix).
 *
 * Demande du fondateur, 10/12/2026 : la Search Console montrait des recherches
 * sur le NOM des prix (« prix de machecoul 2026 », « prix du bourbonnais
 * 2026 », « fg calendrier des courses ») auxquelles le site ne répondait pas —
 * il n'avait que des arrivées, une fois la course courue.
 *
 * UNE PAGE PAR PRIX, À ADRESSE STABLE (décision du 10/12) : un même prix revient
 * chaque année, et une adresse qui sert toutes les éditions gagne en ancienneté
 * au lieu de repartir de zéro. Elle montre les prochaines éditions (programme
 * France Galop, publié ~3 mois à l'avance) puis les éditions passées, avec un
 * lien vers l'arrivée quand nous l'avons publiée.
 *
 * LA SOURCE : deux vues publiques de db/028 — `prix_a_venir_public` et
 * `prix_editions_public`. Aucun engagé nommé, aucune probabilité : un visiteur
 * sans compte n'a pas à connaître la composition d'une course à venir (règle de
 * db/013). Le verrou est en SQL, pas ici.
 */

export const CHEMIN_PRIX = '/prix'

/**
 * « 37 000 € ». Même écriture que `allocation` de `lib/resultats`, recopiée :
 * ce module-là lit `@/config/site`, que les tests de la racine ne résolvent pas.
 */
export const allocation = (euros: number | null) =>
  euros == null ? null : `${euros.toLocaleString('fr-FR')} €`

/**
 * L'identifiant d'un prix tiré de son nom COMPLET. LA MÊME RÈGLE que
 * `public.slug_prix` (db/028) : minuscules, sans accent, tout le reste en
 * tirets. Les parenthèses sont GARDÉES : les retirer fusionnait des courses
 * différentes sous le nom d'un partenaire (`#JOCKEYSTAR (PRIX DES PEUPLIERS)`). Si les deux
 * divergent, une page ne retrouve plus ses courses — d'où le test qui les
 * compare sur des noms réels.
 */
export function slugPrix(nom: string): string {
  return nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'o')
    .replace(/æ/g, 'a')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const cheminPrix = (slug: string) => `${CHEMIN_PRIX}/${slug}`

/** Une course à venir du programme, telle que la page d'un prix la montre. */
export interface CourseAVenir {
  nom: string
  date: string
  hippodrome: string
  numero: number
  heureDepart: string | null
  discipline: string | null
  distance: number | null
  surface: string | null
  corde: string | null
  typeCourse: string | null
  sousType: string | null
  categorie: string | null
  conditions: string | null
  ages: string | null
  poidsBase: number | null
  allocation: number | null
  repartition: number[] | null
  nbEngages: number | null
  nbPartants: number | null
}

/** Une édition déjà courue, et son arrivée quand nous l'avons publiée. */
export interface EditionPassee {
  nom: string
  date: string
  hippodrome: string
  numero: number
  discipline: string | null
  distance: number | null
  typeCourse: string | null
  allocation: number | null
  nbPartants: number | null
  /** Le chemin de notre page d'arrivée — `null` avant le 11/09/2026. */
  arrivee: string | null
  gagnant: string | null
}

export interface PagePrix {
  slug: string
  /** Le nom tel que la source l'écrit, de l'édition la plus proche. */
  nom: string
  aVenir: CourseAVenir[]
  editions: EditionPassee[]
}

/** Une ligne du calendrier `/prix`. */
export interface LigneCalendrier {
  slug: string
  nom: string
  date: string
  hippodrome: string
  numero: number
  discipline: string | null
  distance: number | null
  categorie: string | null
}

/** 'STEEPLE-CHASE' → 'Steeple-chase', 'CROSS COUNTRY' → 'Cross-country'. */
export function discipline(d: string | null): string | null {
  if (!d) return null
  if (d === 'CROSS COUNTRY') return 'Cross-country'
  const t = d.toLocaleLowerCase('fr')
  return t.charAt(0).toLocaleUpperCase('fr') + t.slice(1)
}

const TYPES: Record<string, string> = {
  'COURSE A CONDITIONS': 'Course à conditions',
  'COURSE A COND. QUALIF. HP': 'Course à conditions qualificative',
  'A RECLAMER': 'Course à réclamer',
  'A RECLAMER VALEUR HAND.': 'Course à réclamer (valeur handicap)',
  HANDICAP: 'Handicap',
  'HANDICAP DIVISE': 'Handicap divisé',
  'HANDICAP DE CATEGORIE': 'Handicap de catégorie',
  'HANDICAP CATEG DIVISE': 'Handicap de catégorie divisé',
  'GROUPE I': 'Groupe I',
  'GROUPE II': 'Groupe II',
  'GROUPE III': 'Groupe III',
  'GROUPE III AQPS': 'Groupe III AQPS',
}

/** Le type de course, en toutes lettres — la source l'écrit en capitales abrégées. */
export function typeCourse(t: string | null): string | null {
  if (!t) return null
  return TYPES[t] ?? casseDeTitre(t)
}

/** 'GR.III' → 'Groupe III', 'Listed' → 'Listed' ; rien pour les handicaps et réclamers. */
export function niveau(categorie: string | null): string | null {
  if (!categorie) return null
  const g = categorie.match(/^GR\.(I{1,3})/)
  if (g) return `Groupe ${g[1]}`
  if (/^listed/i.test(categorie)) return 'Listed'
  return null
}

/** Le nom affiché : « Prix de Machecoul ». */
export const nomPrix = (nom: string) => nomCourse(nom, 0)

/** L'année de l'édition que la page met en avant. */
export function editionPhare(page: PagePrix): { date: string; hippodrome: string } | null {
  const a = page.aVenir[0] ?? page.editions[0]
  return a ? { date: a.date, hippodrome: a.hippodrome } : null
}

/** Le premier libellé qui tient dans la limite — sinon le dernier, coupé. */
function premierQuiTient(candidats: string[], limite: number): string {
  const ok = candidats.find((c) => c.length <= limite)
  if (ok) return ok
  const dernier = candidats[candidats.length - 1]
  return `${dernier.slice(0, limite - 1).trimEnd()}…`
}

const ORIGINE_VIDE = ''

/**
 * La tête d'une page de prix. L'ANNÉE EST DANS LE TITRE : c'est ainsi que la
 * recherche est tapée (« prix de machecoul 2026 »), et c'est l'année de
 * l'édition mise en avant — la prochaine, ou à défaut la dernière courue.
 */
export function tetePrix(page: PagePrix, origine = ORIGINE_VIDE): Tete {
  const nom = nomPrix(page.nom)
  const phare = editionPhare(page)
  const annee = phare ? phare.date.slice(0, 4) : ''
  const lieu = phare ? formatHippodrome(phare.hippodrome) : ''
  const prochaine = page.aVenir[0]

  const titre = premierQuiTient(
    [
      `${nom} ${annee} à ${lieu} : date et conditions`,
      `${nom} ${annee} à ${lieu}`,
      `${nom} ${annee}`,
      nom,
    ],
    60,
  )

  let description: string
  if (prochaine) {
    const traits = [
      discipline(prochaine.discipline),
      prochaine.distance != null ? formatDistance(prochaine.distance) : null,
      allocation(prochaine.allocation),
    ]
      .filter(Boolean)
      .join(', ')
    description = premierQuiTient(
      [
        `${nom} le ${jourLong(prochaine.date)} à ${lieu} : ${traits}. Conditions de course, allocation et éditions passées.`,
        `${nom} le ${jourLong(prochaine.date)} à ${lieu} : ${traits}. Conditions et allocation.`,
        `${nom} le ${jourLong(prochaine.date)} à ${lieu} : ${traits}.`,
      ],
      155,
    )
  } else {
    const derniere = page.editions[0]
    description = premierQuiTient(
      [
        `${nom} : l'édition du ${jourSansSemaine(derniere.date)} à ${lieu}${derniere.gagnant ? `, gagnée par ${derniere.gagnant}` : ''}. La prochaine édition paraîtra ici dès sa publication.`,
        `${nom} : l'édition du ${jourSansSemaine(derniere.date)} à ${lieu}. La prochaine paraîtra ici dès sa publication.`,
      ],
      155,
    )
  }

  // Les noms de la source finissent souvent par une abréviation (« H.AQ. ») :
  // « H.AQ.. » se voit dans un résultat de recherche.
  description = description.replace(/\.{2,}/g, '.')

  const url = `${origine}${cheminPrix(page.slug)}`
  const blocs: unknown[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${origine}/` },
        { '@type': 'ListItem', position: 2, name: 'Calendrier des courses', item: `${origine}${CHEMIN_PRIX}` },
        { '@type': 'ListItem', position: 3, name: nom, item: url },
      ],
    },
  ]
  // Un `SportsEvent` par édition À VENIR seulement : l'événement passé a déjà sa
  // page, celle de l'arrivée, qui porte le sien. Date seule, sans heure : voir
  // le commentaire jumeau dans `teteCourse` (le décalage d'hiver n'est pas +02:00).
  for (const c of page.aVenir) {
    const e: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: nom,
      sport: 'Courses hippiques',
      startDate: c.date,
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: formatHippodrome(c.hippodrome),
        address: { '@type': 'PostalAddress', addressCountry: 'FR' },
      },
      url,
    }
    if (c.distance) e.description = `${discipline(c.discipline) ?? 'Course'} de ${formatDistance(c.distance)}.`
    blocs.push(e)
  }

  return {
    titre,
    description,
    canonique: cheminPrix(page.slug),
    donneesStructurees: blocs.map((b) => JSON.stringify(b)),
  }
}

/** La tête du calendrier. Lue aussi par le build, pour le sitemap. */
export function teteCalendrier(origine = ORIGINE_VIDE, lignes?: LigneCalendrier[]): Tete {
  const titre = 'Calendrier des courses de galop à venir — Crosswell'
  const fin = lignes?.length ? lignes[lignes.length - 1].date : null
  const description = fin
    ? `Le programme des courses de galop en France jusqu'au ${jourSansSemaine(fin)} : chaque prix avec sa date, son hippodrome, sa distance et son allocation.`
    : `Le programme des courses de galop en France : chaque prix avec sa date, son hippodrome, sa distance et son allocation.`
  return {
    titre,
    description,
    canonique: CHEMIN_PRIX,
    donneesStructurees: [
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${origine}/` },
          { '@type': 'ListItem', position: 2, name: 'Calendrier des courses', item: `${origine}${CHEMIN_PRIX}` },
        ],
      }),
    ],
  }
}

/**
 * `/prix` → `{ calendrier }`, `/prix/<slug>` → `{ slug }`, autre chose → `null`.
 * Le slug doit déjà être propre : une adresse en capitales ou accentuée est
 * redressée par une 301 vers sa forme canonique (`slugPrix` de ce qu'on a reçu).
 */
export function analyserPrix(chemin: string): { calendrier: true } | { slug: string } | null {
  const bouts = chemin.split('?')[0].replace(/\/+$/, '').split('/').filter(Boolean)
  if (bouts[0] !== 'prix') return null
  if (bouts.length === 1) return { calendrier: true }
  if (bouts.length !== 2) return null
  let brut = bouts[1]
  try {
    brut = decodeURIComponent(brut)
  } catch {
    return null
  }
  const slug = slugPrix(brut)
  return slug ? { slug } : null
}
