import { describe, expect, it } from 'vitest'
import { OFFRE_ESSAI, formule } from '@/config/formules'
import { finOffreEssai, lireAcces } from '@/lib/acces'
import { libellePaiement, lignesRecapitulatif } from '@/lib/inscription'
import { DUREE_OFFRE_ESSAI_MS, offreEssaiApplicable, type LigneAbonnement } from '../../supabase/functions/_shared/regles'
import { DUREE_OFFRE_MS, PRIX_MOIS, PRIX_OFFRE } from '../../supabase/functions/_shared/emails_essai_regles'

/**
 * RÉGRESSION du 30/12/2026 : l'e-mail promettait 4,99 €, la caisse l'appliquait,
 * mais les écrans de l'app affichaient 12,99 € (« Payer 12,99 € et démarrer »).
 * Un client l'a signalé ; sur 23 destinataires de l'offre, aucun n'avait ouvert
 * la caisse. L'écran, l'e-mail et le serveur doivent dire la même chose.
 */
/** Espaces insécables ou non : même texte à la lecture. */
const lisse = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ')
const FIN = '2026-12-30T17:10:00Z'
const T = Date.parse(FIN)
const H = 3_600_000
const essai = lireAcces({ complet: true, formule: 'gratuit', statut: 'essai', acces_jusqua: FIN })
const ligne: LigneAbonnement = { user_id: 'u', formule: 'gratuit', statut: 'essai', acces_jusqua: FIN, stripe_customer_id: null, stripe_subscription_id: null }

describe('offre de fin d’essai : écran, e-mail et caisse d’accord', () => {
  it('mêmes prix et même durée', () => {
    expect(lisse(OFFRE_ESSAI.prix)).toBe(lisse(PRIX_OFFRE))
    expect(lisse(formule('mois').prix)).toBe(lisse(PRIX_MOIS))
    expect(OFFRE_ESSAI.dureeMs).toBe(DUREE_OFFRE_ESSAI_MS)
    expect(OFFRE_ESSAI.dureeMs).toBe(DUREE_OFFRE_MS)
    expect(formule('mois').prixCentimes - OFFRE_ESSAI.prixCentimes).toBe(800) // le coupon Stripe : 8 €
  })

  it('l’app affiche l’offre exactement quand la caisse l’applique', () => {
    for (const h of [-100, -1, 0, 1, 47, 47.99, 48, 49, 500]) {
      const t = T + h * H
      expect(finOffreEssai(essai, t) != null, `${h} h`).toBe(offreEssaiApplicable(ligne, 'mois', t))
    }
  })

  it('jamais hors essai', () => {
    expect(finOffreEssai(null, T)).toBeNull()
    expect(finOffreEssai(lireAcces({ complet: true, formule: 'mois', statut: 'actif', acces_jusqua: FIN }), T)).toBeNull()
  })

  it('le bouton et le récapitulatif annoncent 4,99 €, puis 12,99 €', () => {
    expect(lisse(libellePaiement('mois', true))).toBe('Payer 4,99 € et démarrer')
    expect(lisse(lignesRecapitulatif('mois', true)[0])).toBe('4,99 € le premier mois, puis 12,99 € par mois')
    expect(lisse(libellePaiement('mois'))).toBe('Payer 12,99 € et démarrer')
  })
})
