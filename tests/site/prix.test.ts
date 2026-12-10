import { describe, expect, it } from 'vitest'
import { analyserPrix, slugPrix, tetePrix, type PagePrix } from '../../site/src/lib/prix'

const BANNIS = /\b(pari|paris|parier|mise|miser|jouer|joueur|gain|gains|rendement|rentable|bankroll|value|tuyau|bon plan|coup sûr)\b/i

describe('slugPrix', () => {
  // Sorties de `public.slug_prix` (db/028), relevées en base le 10/12/2026.
  // Si l'une diverge, une page de prix ne retrouve plus ses courses.
  const SQL: [string, string][] = [
    ["(PRIX DE L'HIPPODROME DES HUNAUDIERES (HARAS DES HAUTES MOTTES)", 'prix-de-l-hippodrome-des-hunaudieres-haras-des-hautes-mottes'],
    ['#JOCKEYSTAR (PRIX DES PEUPLIERS)', 'jockeystar-prix-des-peupliers'],
    ['PRIX BG ENVIRONNEMENT (PRIX DU VIEUX NICE)', 'prix-bg-environnement-prix-du-vieux-nice'],
    ['PRIX CAMBACERES - GRANDE COURSE DE HAIES DES 3 ANS', 'prix-cambaceres-grande-course-de-haies-des-3-ans'],
    ["PRIX DE L'UNION", 'prix-de-l-union'],
    ['Prix Cambacérès', 'prix-cambaceres'],
    ['PRIX DE LA CÔTE D’AZUR', 'prix-de-la-cote-d-azur'],
    ["AL SHIRA'AA RACING PRIX VANTEAUX", 'al-shira-aa-racing-prix-vanteaux'],
    ['NIRANO H.AQ.', 'nirano-h-aq'],
  ]
  it.each(SQL)('%s → la même sortie que le SQL', (nom, attendu) => {
    expect(slugPrix(nom)).toBe(attendu)
  })
})

describe('analyserPrix', () => {
  it('reconnaît le calendrier et un prix, redresse la casse', () => {
    expect(analyserPrix('/prix')).toEqual({ calendrier: true })
    expect(analyserPrix('/prix/')).toEqual({ calendrier: true })
    expect(analyserPrix('/prix/Prix-de-MACHECOUL')).toEqual({ slug: 'prix-de-machecoul' })
    expect(analyserPrix('/prix/prix-cambac%C3%A9r%C3%A8s')).toEqual({ slug: 'prix-cambaceres' })
  })
  it('refuse le reste', () => {
    expect(analyserPrix('/prix/a/b')).toBeNull()
    expect(analyserPrix('/prix/---')).toBeNull()
    expect(analyserPrix('/resultats')).toBeNull()
  })
})

describe('tetePrix', () => {
  const avenir: PagePrix = {
    slug: 'prix-bg-environnement-prix-du-vieux-nice',
    nom: 'PRIX BG ENVIRONNEMENT (PRIX DU VIEUX NICE)',
    aVenir: [
      {
        nom: 'PRIX BG ENVIRONNEMENT (PRIX DU VIEUX NICE)', date: '2026-12-11', hippodrome: 'CAGNES-SUR-MER', numero: 4,
        heureDepart: '13:08', discipline: 'HAIES', distance: 3400, surface: null, corde: null,
        typeCourse: 'COURSE A CONDITIONS', sousType: 'Classe 2', categorie: null, conditions: 'Pour tous…', ages: '4 ans',
        poidsBase: 67, allocation: 37000, repartition: [17020, 8510], nbEngages: 11, nbPartants: 9,
      },
    ],
    editions: [],
  }
  const passee: PagePrix = {
    slug: 'prix-du-bourbonnais',
    nom: 'PRIX DU BOURBONNAIS',
    aVenir: [],
    editions: [
      {
        nom: 'PRIX DU BOURBONNAIS', date: '2026-10-08', hippodrome: 'SAINT-CLOUD', numero: 5, discipline: 'PLAT',
        distance: 2000, typeCourse: null, allocation: 25000, nbPartants: 10,
        arrivee: '/resultats/2026-10-08/saint-cloud/r1c5-prix-du-bourbonnais', gagnant: 'NIRANO DE PALMA H.AQ.',
      },
    ],
  }

  it.each([avenir, passee])('titre ≤ 60, description ≤ 155, année dans le titre, aucun mot banni', (page) => {
    const t = tetePrix(page)
    expect(t.titre.length).toBeLessThanOrEqual(60)
    expect(t.description.length).toBeLessThanOrEqual(155)
    expect(t.titre).toMatch(/2026/)
    expect(`${t.titre} ${t.description}`).not.toMatch(BANNIS)
    expect(t.description).not.toMatch(/\.\./)
    expect(t.canonique).toBe(`/prix/${page.slug}`)
  })

  it('un SportsEvent par édition à venir, aucun pour une édition passée', () => {
    const evenements = (p: PagePrix) => tetePrix(p).donneesStructurees.filter((d) => d.includes('SportsEvent')).length
    expect(evenements(avenir)).toBe(1)
    expect(evenements(passee)).toBe(0)
  })
})
