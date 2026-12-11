import { URL_INSCRIPTION } from '@/config/site'

/**
 * L'ANNONCE DE L'ESSAI, en haut de chaque page (demande du fondateur du
 * 11/12/2026). L'essai existe en base depuis le 11/12 (`db/029`) : 7 jours
 * d'accès complet à l'inscription, sans carte bancaire, puis la formule
 * Gratuit. Tout le bandeau est un lien vers l'inscription.
 */
export function BandeauEssai() {
  return (
    <a
      href={URL_INSCRIPTION}
      className="block bg-accent text-accent-ink text-center text-[0.8125rem] font-semibold leading-snug px-5 py-2.5 hover:bg-accent-hover transition-colors"
    >
      🎁 <strong className="font-extrabold">7&nbsp;jours d’accès complet offerts</strong> à l’inscription&nbsp;: toutes les
      courses, comme avec un Pass. Sans carte bancaire.{' '}
      <span className="underline underline-offset-2 whitespace-nowrap">J’en profite</span>
    </a>
  )
}
