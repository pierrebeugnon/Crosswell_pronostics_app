import { CHEMIN_PRIX, chargerCalendrier, cheminPrix } from '../dist-serveur/entree-serveur.js'

/**
 * LE SITEMAP DES PRIX — le calendrier et une adresse par prix AU PROGRAMME.
 *
 * Seuls les prix qui ont une édition à venir y figurent : ce sont les pages que
 * l'on cherche avant la course. Les prix dont la seule édition est passée ont
 * toujours leur page (liée depuis l'arrivée), mais ne sont pas déclarés ici.
 */

/** Même valeur que dans `api/resultats.ts` et `scripts/apres-build.mjs`. */
const ORIGINE = (process.env.VITE_URL_SITE ?? 'https://prono.crosswell.io').replace(/\/+$/, '')

const entree = (chemin: string) => `  <url>\n    <loc>${ORIGINE}${chemin}</loc>\n  </url>`

async function servir(): Promise<Response> {
  try {
    const lignes = await chargerCalendrier()
    const slugs = [...new Set(lignes.map((l) => l.slug))]
    const entrees = [entree(CHEMIN_PRIX), ...slugs.map((s) => entree(cheminPrix(s)))].join('\n')

    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entrees}\n</urlset>\n`,
      {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
        },
      },
    )
  } catch (e) {
    console.error('api/sitemap-prix', e)
    return new Response('Indisponible', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}

/** La forme `{ fetch }` : voir le commentaire en bas de `api/resultats.ts`. */
export default { fetch: servir }
