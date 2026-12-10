import { supabase } from '@/lib/supabase'
import { cheminCourse } from '@/lib/resultats'
import type { CourseAVenir, EditionPassee, LigneCalendrier, PagePrix } from '@/lib/prix'

/**
 * LA LECTURE DES PRIX — les deux vues publiques de db/028, et `resultats_publics`
 * pour relier une édition passée à son arrivée.
 *
 * Rien n'est filtré ici qui ne le soit déjà en base : les vues ne portent ni
 * engagé nommé, ni probabilité.
 */

const NOMBRE = (v: unknown) => (v == null ? null : Number(v))

interface LigneAVenir {
  slug: string
  nom: string
  date: string
  hippodrome: string
  numero: number
  heure_depart: string | null
  discipline: string | null
  distance: number | null
  surface: string | null
  corde: string | null
  type_course: string | null
  sous_type: string | null
  categorie_liste: string | null
  conditions: string | null
  ages: string | null
  poids_base_kg: string | number | null
  allocation: string | number | null
  allocation_repartition: number[] | null
  nb_engages: number | null
  nb_partants: number | null
}

interface LigneEdition {
  nom: string
  date: string
  hippodrome: string
  numero: number
  discipline: string | null
  distance: number | null
  type_course: string | null
  allocation: string | number | null
  nb_partants: number | null
}

/** Un prix : ses éditions à venir et passées. `null` s'il n'en a aucune. */
export async function chargerPrix(slug: string): Promise<PagePrix | null> {
  const client = supabase
  if (!client) throw new Error('Les prix ne sont pas disponibles.')

  const [aVenir, passees] = await Promise.all([
    client.from('prix_a_venir_public').select('*').eq('slug', slug).order('date').order('hippodrome'),
    client
      .from('prix_editions_public')
      .select('nom,date,hippodrome,numero,discipline,distance,type_course,allocation,nb_partants')
      .eq('slug', slug)
      .order('date', { ascending: false })
      .limit(20),
  ])
  if (aVenir.error) throw aVenir.error
  if (passees.error) throw passees.error

  const venir = (aVenir.data ?? []) as LigneAVenir[]
  const eds = (passees.data ?? []) as LigneEdition[]
  if (!venir.length && !eds.length) return null

  // L'arrivée et le gagnant des éditions passées : une requête sur les seules
  // journées concernées, filtrée sur le gagnant — une ligne par course.
  const arrivees = new Map<string, { reunion: number | null; nom: string | null; gagnant: string | null }>()
  if (eds.length) {
    const { data, error } = await client
      .from('resultats_publics')
      .select('reunion_date,hippodrome,course_num,course_nom,reunion,horse_name')
      .in('reunion_date', [...new Set(eds.map((e) => e.date))])
      .in('hippodrome', [...new Set(eds.map((e) => e.hippodrome))])
      .eq('actual_place', 1)
    if (error) throw error
    for (const l of (data ?? []) as {
      reunion_date: string
      hippodrome: string
      course_num: number
      course_nom: string | null
      reunion: number | null
      horse_name: string | null
    }[]) {
      arrivees.set(`${l.reunion_date}|${l.hippodrome}|${l.course_num}`, {
        reunion: l.reunion,
        nom: l.course_nom,
        gagnant: l.horse_name,
      })
    }
  }

  const courses: CourseAVenir[] = venir.map((l) => ({
    nom: l.nom,
    date: l.date,
    hippodrome: l.hippodrome,
    numero: l.numero,
    heureDepart: l.heure_depart,
    discipline: l.discipline,
    distance: l.distance,
    surface: l.surface,
    corde: l.corde,
    typeCourse: l.type_course,
    sousType: l.sous_type,
    categorie: l.categorie_liste,
    conditions: l.conditions,
    ages: l.ages,
    poidsBase: NOMBRE(l.poids_base_kg),
    allocation: NOMBRE(l.allocation),
    repartition: l.allocation_repartition,
    nbEngages: l.nb_engages,
    nbPartants: l.nb_partants,
  }))

  const editions: EditionPassee[] = eds.map((e) => {
    const a = arrivees.get(`${e.date}|${e.hippodrome}|${e.numero}`)
    return {
      nom: e.nom,
      date: e.date,
      hippodrome: e.hippodrome,
      numero: e.numero,
      discipline: e.discipline,
      distance: e.distance,
      typeCourse: e.type_course,
      allocation: NOMBRE(e.allocation),
      nbPartants: e.nb_partants,
      arrivee: a
        ? cheminCourse({ date: e.date, hippodrome: e.hippodrome, reunion: a.reunion, numero: e.numero, nom: a.nom })
        : null,
      gagnant: a?.gagnant ?? null,
    }
  })

  return { slug, nom: (venir[0] ?? eds[0]).nom, aVenir: courses, editions }
}

/** Au-delà, PostgREST coupe la réponse : on lit par pages. */
const PAGE = 1000

/** Tout le programme à venir, une ligne par course, dans l'ordre du calendrier. */
export async function chargerCalendrier(): Promise<LigneCalendrier[]> {
  const client = supabase
  if (!client) throw new Error('Les prix ne sont pas disponibles.')

  const lignes: LigneCalendrier[] = []
  for (let debut = 0; ; debut += PAGE) {
    const { data, error } = await client
      .from('prix_a_venir_public')
      .select('slug,nom,date,hippodrome,numero,discipline,distance,categorie_liste')
      .order('date')
      .order('hippodrome')
      .order('numero')
      .range(debut, debut + PAGE - 1)
    if (error) throw error
    for (const l of data ?? []) {
      lignes.push({
        slug: l.slug,
        nom: l.nom,
        date: l.date,
        hippodrome: l.hippodrome,
        numero: l.numero,
        discipline: l.discipline,
        distance: l.distance,
        categorie: l.categorie_liste,
      })
    }
    if (!data || data.length < PAGE) break
  }
  return lignes
}
