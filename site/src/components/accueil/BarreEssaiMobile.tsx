import { useEffect, useState } from 'react'
import { URL_INSCRIPTION } from '@/config/site'

/**
 * LA BARRE D'ESSAI FIXE, SUR TÉLÉPHONE SEULEMENT (proposition validée par le
 * fondateur le 18/12/2026) : 40 % des visiteurs du site sont sur mobile, et
 * le bouton du héros disparaît dès le premier défilement. La barre apparaît
 * quand ce bouton (`id` passé en `cible`) est sorti de l'écran PAR LE HAUT,
 * et disparaît quand on remonte jusqu'à lui.
 *
 * Rendue cachée au serveur et au premier affichage : elle ne s'allume qu'après
 * la mesure, dans le navigateur. Elle se retire aussi quand le pied de page
 * arrive à l'écran, pour ne jamais en masquer les liens légaux.
 */
export function BarreEssaiMobile({ cible }: { cible: string }) {
  const [heroPasse, setHeroPasse] = useState(false)
  const [piedVisible, setPiedVisible] = useState(false)
  const visible = heroPasse && !piedVisible

  useEffect(() => {
    const el = document.getElementById(cible)
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(([e]) => setHeroPasse(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    obs.observe(el)
    const pied = document.querySelector('footer')
    const obsPied = pied ? new IntersectionObserver(([e]) => setPiedVisible(e.isIntersecting), { threshold: 0 }) : null
    if (pied && obsPied) obsPied.observe(pied)
    return () => {
      obs.disconnect()
      obsPied?.disconnect()
    }
  }, [cible])

  return (
    <div
      aria-hidden={!visible}
      className={`lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 backdrop-blur px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] transition-transform duration-300 ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <a
        href={URL_INSCRIPTION}
        tabIndex={visible ? 0 : -1}
        className="h-[3.25rem] rounded-full bg-accent text-accent-ink flex items-center justify-center text-[0.9375rem] font-bold hover:bg-accent-hover transition-colors"
      >
        Essayer 7 jours gratuitement
      </a>
      <p className="mt-1.5 text-center text-[0.75rem] font-medium text-faint">Sans carte bancaire · rien ne se renouvelle</p>
    </div>
  )
}
