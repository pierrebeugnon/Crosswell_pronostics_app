import { describe, expect, it } from 'vitest'
import {
  dateHeure,
  finOffre,
  jourParis,
  rediger,
  signature,
  signatureValide,
  type EmailDu,
  type Etape,
} from '../../supabase/functions/_shared/emails_essai_regles'
import { offreEssaiApplicable, type LigneAbonnement } from '../../supabase/functions/_shared/regles'

const FIN = '2026-12-18T15:41:00Z' // 16 h 41 à Paris
const du = (etape: Etape, o: Partial<EmailDu> = {}): EmailDu => ({
  user_id: '11111111-2222-3333-4444-555555555555',
  email: 'test@example.invalid',
  prenom: 'Camille',
  etape,
  debut: '2026-12-11T15:41:00Z',
  fin: FIN,
  chiffres: { courses: 68, victoires: 18, places: 43, belle: { cheval: 'ILDOUCE FLECHOIS', numero: 4, hippodrome: 'CRAON', cote: 12, jour: '2026-12-05' } },
  ...o,
})
const ctx = { app: 'https://app.test', desinscription: 'https://x.test/desinscrire', offre: true }

/** Le vocabulaire banni (site/CLAUDE.md), la promesse interdite et le jargon de l'outil. */
const INTERDIT = /\b(pari|parier|paris|mise|miser|jouer|jouez|gain|gains|rendement|roi|bankroll|sûre?s?|plus forte chance|confiance\s*:)/i

describe('e-mails de l’essai : les textes', () => {
  it('la date de fin à l’heure de Paris', () => {
    expect(dateHeure(FIN)).toBe('vendredi 18 décembre à 16 h 41')
    expect(jourParis('2026-12-10T23:30:00Z')).toBe('2026-12-11')
  })

  it('j0 : la fin de l’essai, le lien marqué, la désinscription', () => {
    const e = rediger(du('j0'), ctx)
    expect(e.sujet).toContain('7 jours')
    expect(e.html).toContain('Bonjour Camille,')
    expect(e.html).toContain('vendredi 18 décembre à 16')
    expect(e.html).toContain('https://app.test/?utm_source=email&amp;utm_medium=email&amp;utm_campaign=essai_j0')
    expect(e.html).toContain('https://x.test/desinscrire')
    expect(e.texte).toContain('Ne plus recevoir ces e-mails : https://x.test/desinscrire')
  })

  it('j3 : les chiffres avec leur effectif, la plus belle victoire à la cote finale', () => {
    const e = rediger(du('j3'), ctx)
    expect(e.sujet).toBe('Votre semaine Crosswell : 43 favoris dans les 3 sur 68 courses')
    expect(e.texte).toContain('Depuis le 11 décembre, sur 68 courses de galop courues, notre favori a fini 43 fois dans les 3 premiers et en a remporté 18.')
    expect(e.texte).toContain('n°4 ILDOUCE FLECHOIS, notre favori à Craon le 5 décembre, gagnant à la cote finale de 12.')
  })

  it('j3 sans course jugée : pas de chiffre inventé', () => {
    const e = rediger(du('j3', { chiffres: { courses: 0, victoires: 0, places: 0, belle: null } }), ctx)
    expect(e.sujet).toBe('Votre semaine Crosswell')
    expect(e.texte).not.toMatch(/\d+ courses/)
  })

  it('j5, j7, j8 : l’offre et sa date limite (fin + 48 h) quand le coupon existe', () => {
    for (const etape of ['j5', 'j7', 'j8'] as const) {
      const e = rediger(du(etape), ctx)
      expect(e.texte).toContain('le Pass mensuel à 4,99 € le premier mois, au lieu de 12,99 €')
      expect(e.texte).toContain(`Valable jusqu’au ${dateHeure(finOffre(FIN))}`)
      expect(e.html).toContain('formule=mois')
    }
    expect(dateHeure(finOffre(FIN))).toBe('dimanche 20 décembre à 16 h 41')
  })

  it('sans coupon, aucune offre annoncée : le prix normal', () => {
    for (const etape of ['j5', 'j7', 'j8'] as const) {
      const e = rediger(du(etape), { ...ctx, offre: false })
      expect(e.texte).not.toContain('4,99 € le premier mois')
      expect(e.texte).toContain('12,99 €')
    }
  })

  it('aucun e-mail n’emploie le vocabulaire du jeu, ni « sûre », ni le jargon', () => {
    for (const etape of ['j0', 'j3', 'j5', 'j7', 'j8'] as const) {
      for (const offre of [true, false]) {
        const e = rediger(du(etape), { ...ctx, offre })
        expect(e.texte, etape).not.toMatch(INTERDIT)
        expect(e.sujet, etape).not.toMatch(INTERDIT)
      }
    }
  })

  it('sans prénom, « Bonjour, » ; un prénom est échappé', () => {
    expect(rediger(du('j0', { prenom: null }), ctx).html).toContain('Bonjour,')
    expect(rediger(du('j0', { prenom: '<b>x' }), ctx).html).toContain('Bonjour &lt;b&gt;x,')
  })
})

describe('e-mails de l’essai : la désinscription signée', () => {
  it('une signature vaut pour son compte seulement', async () => {
    const s = await signature('compte-a', 'secret')
    expect(s).toHaveLength(32)
    expect(await signatureValide('compte-a', s, 'secret')).toBe(true)
    expect(await signatureValide('compte-b', s, 'secret')).toBe(false)
    expect(await signatureValide('compte-a', s, 'autre')).toBe(false)
  })
})

describe('l’offre de fin d’essai à la caisse', () => {
  const T = Date.parse(FIN)
  const essai: LigneAbonnement = {
    user_id: 'u1',
    formule: 'gratuit',
    statut: 'essai',
    acces_jusqua: FIN,
    stripe_customer_id: null,
    stripe_subscription_id: null,
  }

  it('Pass mensuel, pendant l’essai et jusqu’à 48 h après', () => {
    expect(offreEssaiApplicable(essai, 'mois', T - 86_400_000)).toBe(true)
    expect(offreEssaiApplicable(essai, 'mois', T + 47 * 3_600_000)).toBe(true)
    expect(offreEssaiApplicable(essai, 'mois', T + 49 * 3_600_000)).toBe(false)
  })

  it('jamais sur un autre Pass, ni hors essai', () => {
    expect(offreEssaiApplicable(essai, 'jour', T)).toBe(false)
    expect(offreEssaiApplicable(essai, 'an', T)).toBe(false)
    expect(offreEssaiApplicable({ ...essai, statut: 'expire', formule: 'mois' }, 'mois', T)).toBe(false)
    expect(offreEssaiApplicable({ ...essai, statut: 'aucun' }, 'mois', T)).toBe(false)
    expect(offreEssaiApplicable(null, 'mois', T)).toBe(false)
  })
})
