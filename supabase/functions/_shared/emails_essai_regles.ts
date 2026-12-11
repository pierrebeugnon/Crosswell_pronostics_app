/**
 * LES E-MAILS DE L'ESSAI (db/030), SANS ENTRÉE-SORTIE.
 *
 * Ce fichier n'importe rien : il est lu par la fonction Edge `emails-essai`
 * (Deno) et par les tests de l'application (vitest, `tests/emails/`).
 *
 * CE QUE LES TEXTES RESPECTENT (consignes du fondateur) :
 * - la langue des turfistes, pas le jargon de l'outil (« se détache », « dans
 *   les 3 premiers », jamais « Confiance : Moyenne ») — langue_turfistes ;
 * - aucun vocabulaire du jeu (pari, mise, miser, jouer, gain, rendement…) ;
 * - jamais « notre course la plus sûre » ;
 * - chaque chiffre avec son effectif et sa période ; la cote est la cote FINALE ;
 * - l'offre n'est annoncée que si elle existe vraiment (coupon Stripe posé).
 */

export type Etape = 'j0' | 'j3' | 'j5' | 'j7' | 'j8'

export interface Chiffres {
  courses: number
  victoires: number
  places: number
  belle: { cheval: string | null; numero: number; hippodrome: string; cote: number; jour: string } | null
}

/** Une ligne de `crosswell_emails_essai_dus()`. */
export interface EmailDu {
  user_id: string
  email: string
  prenom: string | null
  etape: Etape
  debut: string
  fin: string
  chiffres: Chiffres | null
}

export interface Contexte {
  /** L'application, sans barre finale. */
  app: string
  /** L'adresse de désinscription de CE compte. */
  desinscription: string
  /** Vrai si l'offre de fin d'essai est en place (coupon Stripe posé). */
  offre: boolean
}

export interface Email {
  sujet: string
  html: string
  texte: string
}

/** Le Pass mensuel, et l'offre : premier mois à 4,99 € au lieu de 12,99 €. */
export const PRIX_MOIS = '12,99 €'
export const PRIX_OFFRE = '4,99 €'
export const PRIX_JOUR = '4,99 €'
/** L'offre court jusqu'à 48 h après la fin de l'essai. */
export const DUREE_OFFRE_MS = 48 * 3_600_000

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** « vendredi 18 décembre à 16 h 41 », heure de Paris. */
export function dateHeure(iso: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris',
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  )
  const jour = JOURS[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)]
  return `${jour} ${Number(parts.day)} ${MOIS[Number(parts.month) - 1]} à ${parts.hour} h ${parts.minute}`
}

/** Le jour de Paris (AAAA-MM-JJ) d'un instant ISO. */
export function jourParis(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

/** « 5 décembre », d'une date AAAA-MM-JJ. */
export function jourCourt(jour: string): string {
  const [, m, j] = jour.split('-').map(Number)
  return `${j} ${MOIS[m - 1]}`
}

/** « LYON PARILLY » → « Lyon-Parilly ». */
export function hippodrome(nom: string): string {
  const petits = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'sur', 'en', 'et', 'd', 'l'])
  return nom
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((m, i) => (i > 0 && petits.has(m) ? m : m.charAt(0).toUpperCase() + m.slice(1)))
    .join('-')
}

/** 12 → « 12 » ; 3,25 → « 3,3 ». */
export function cote(c: number): string {
  const a = Math.round(c * 10) / 10
  return Number.isInteger(a) ? String(a) : a.toFixed(1).replace('.', ',')
}

/** La fin de l'offre : fin de l'essai + 48 h. */
export function finOffre(fin: string): string {
  return new Date(new Date(fin).getTime() + DUREE_OFFRE_MS).toISOString()
}

export function echapper(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Un lien de l'app, marqué pour savoir quel e-mail a fait venir le client. */
export function lien(ctx: Contexte, chemin: string, etape: Etape): string {
  const sep = chemin.includes('?') ? '&' : '?'
  return `${ctx.app}${chemin}${sep}utm_source=email&utm_medium=email&utm_campaign=essai_${etape}`
}

/** Le chemin qui mène au paiement du Pass mensuel (l'offre s'y applique seule). */
export const CHEMIN_PASS_MOIS = '/inscription?etape=formule&formule=mois'
export const CHEMIN_PASS_JOUR = '/inscription?etape=formule&formule=jour'

/** Un e-mail, en blocs : le rendu HTML et texte se fait d'une seule source. */
type Bloc = { p: string } | { bouton: string; href: string } | { liste: string[] } | { encadre: string }

interface Contenu {
  sujet: string
  /** Texte d'aperçu, affiché après le sujet dans la boîte de réception. */
  apercu: string
  blocs: Bloc[]
}

function offreBloc(ctx: Contexte, du: EmailDu, etape: Etape): Bloc[] {
  if (!ctx.offre) {
    return [
      { p: `Pour garder toutes les courses, le Pass mensuel est à ${PRIX_MOIS}, sans engagement. Pour un seul jour de courses, le Pass 1 jour est à ${PRIX_JOUR}.` },
      { bouton: 'Choisir mon Pass', href: lien(ctx, CHEMIN_PASS_MOIS, etape) },
    ]
  }
  return [
    {
      encadre: `Votre offre de fin d’essai : le Pass mensuel à ${PRIX_OFFRE} le premier mois, au lieu de ${PRIX_MOIS}. Un mois complet de courses pour le prix d’une seule journée. Valable jusqu’au ${dateHeure(finOffre(du.fin))}.`,
    },
    { bouton: `Profiter de l’offre à ${PRIX_OFFRE}`, href: lien(ctx, CHEMIN_PASS_MOIS, etape) },
    { p: 'Sans engagement : vous résiliez en ligne, depuis votre compte, quand vous voulez.' },
  ]
}

function contenu(du: EmailDu, ctx: Contexte): Contenu {
  const bonjour = du.prenom ? `Bonjour ${echapper(du.prenom)},` : 'Bonjour,'
  const fin = dateHeure(du.fin)

  switch (du.etape) {
    case 'j0':
      return {
        sujet: '🏇 Vos 7 jours d’accès complet sont ouverts',
        apercu: `Toutes les courses de galop, tous les partants, jusqu’au ${fin}.`,
        blocs: [
          { p: bonjour },
          { p: `Votre essai Crosswell est ouvert : jusqu’au <strong>${fin}</strong>, vous avez les pronos de toutes les courses de galop, comme avec un Pass. Sans carte bancaire, rien ne se renouvelle.` },
          { p: 'Pour en profiter dès aujourd’hui :' },
          {
            liste: [
              'Chaque matin, les pronos du jour sont en ligne : favori, outsiders, chances de chaque partant.',
              'Pour chaque course, l’app vous dit si notre favori se détache ou si la course reste ouverte.',
              'Activez les alertes sur votre téléphone (page Compte) : on vous prévient avant les courses où notre favori se détache.',
            ],
          },
          { bouton: 'Voir les pronos du jour', href: lien(ctx, '/', 'j0') },
          { p: 'Bonnes courses,<br>L’équipe Crosswell' },
        ],
      }

    case 'j3': {
      const c = du.chiffres
      const depuis = jourCourt(jourParis(du.debut))
      const lignes: Bloc[] = c && c.courses > 0
        ? [
            { p: `Depuis le ${depuis}, sur <strong>${c.courses} courses</strong> de galop courues, notre favori a fini <strong>${c.places} fois dans les 3 premiers</strong> et en a remporté <strong>${c.victoires}</strong>.` },
            ...(c.belle
              ? [{ p: `Plus belle réussite : n°${c.belle.numero}${c.belle.cheval ? ` ${echapper(c.belle.cheval)}` : ''}, notre favori à ${hippodrome(c.belle.hippodrome)} le ${jourCourt(c.belle.jour)}, gagnant à la cote finale de <strong>${cote(c.belle.cote)}</strong>.` } as Bloc]
              : []),
          ]
        : [{ p: 'Les courses de la semaine sont toutes en ligne, en face de l’arrivée.' }]
      return {
        sujet: c && c.courses > 0 ? `Votre semaine Crosswell : ${c.places} favoris dans les 3 sur ${c.courses} courses` : 'Votre semaine Crosswell',
        apercu: `Votre accès complet court jusqu’au ${fin}.`,
        blocs: [
          { p: bonjour },
          ...lignes,
          { p: `Votre accès complet court encore jusqu’au <strong>${fin}</strong> : tous les pronos sont en ligne chaque matin.` },
          { bouton: 'Voir les résultats et les pronos', href: lien(ctx, '/resultats', 'j3') },
          { p: 'Bonnes courses,<br>L’équipe Crosswell' },
        ],
      }
    }

    case 'j5':
      return {
        sujet: 'Plus que 2 jours d’accès complet',
        apercu: ctx.offre ? `Et une offre pour garder toutes les courses : ${PRIX_OFFRE} le premier mois.` : 'Gardez toutes les courses avec un Pass.',
        blocs: [
          { p: bonjour },
          { p: `Votre essai se termine le <strong>${fin}</strong>. Ensuite, votre compte reste ouvert avec une course offerte chaque jour, mais les pronos des autres courses se ferment.` },
          ...offreBloc(ctx, du, 'j5'),
          { p: 'Bonnes courses,<br>L’équipe Crosswell' },
        ],
      }

    case 'j7':
      return {
        sujet: ctx.offre ? `Dernier jour : gardez toutes les courses pour ${PRIX_OFFRE}` : 'Dernier jour de votre essai',
        apercu: `Votre accès complet se termine le ${fin}.`,
        blocs: [
          { p: bonjour },
          { p: `C’est votre dernier jour d’accès complet : il se termine le <strong>${fin}</strong>.` },
          ...offreBloc(ctx, du, 'j7'),
          { p: 'Bonnes courses,<br>L’équipe Crosswell' },
        ],
      }

    case 'j8':
      return {
        sujet: ctx.offre ? `Votre essai est terminé : l’offre à ${PRIX_OFFRE} tient encore un peu` : 'Votre essai est terminé',
        apercu: 'Votre course offerte vous attend chaque matin.',
        blocs: [
          { p: bonjour },
          { p: 'Votre semaine d’accès complet est terminée. Votre compte reste ouvert : chaque matin, une course offerte vous attend, pronostic complet.' },
          ...offreBloc(ctx, du, 'j8'),
          { p: 'Merci d’avoir essayé Crosswell,<br>L’équipe Crosswell' },
        ],
      }
  }
}

const enTexte = (html: string) =>
  html
    .replace(/<br>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')

/**
 * LA CHARTE DU SITE (demande du fondateur du 11/12/2026 : « en noir », avec la
 * typographie du site) : les jetons de `site/src/index.css` — fond #0A0C0B,
 * cartes #0F1311, texte #EEF2EF, accent #2EE58F — et Montserrat 400 à 800.
 */
const C = {
  fond: '#0A0C0B',
  carte: '#0F1311',
  ligne: '#1F2622',
  encre: '#EEF2EF',
  doux: '#B7C2BC',
  pale: '#8C9A92',
  eteint: '#6F7C75',
  accent: '#2EE58F',
  encreAccent: '#07120C',
  accentProfond: '#0F2219',
  accentSourd: '#2C6A4D',
}
const POLICE = "Montserrat,'Segoe UI',Arial,sans-serif"
const STYLE_P = `margin:0 0 16px;font-family:${POLICE};font-size:15px;font-weight:500;line-height:1.6;color:${C.doux}`

function blocHtml(b: Bloc): string {
  if ('p' in b) return `<p style="${STYLE_P}">${b.p.replace(/<strong>/g, `<strong style="color:${C.encre};font-weight:700">`)}</p>`
  if ('liste' in b)
    return `<ul style="margin:0 0 16px;padding-left:20px;font-family:${POLICE};font-size:15px;font-weight:500;line-height:1.6;color:${C.doux}">${b.liste.map((l) => `<li style="margin:0 0 8px">${l}</li>`).join('')}</ul>`
  if ('encadre' in b)
    return `<p style="margin:0 0 18px;padding:16px 18px;border-radius:16px;background:${C.accentProfond};border:1px solid ${C.accentSourd};font-family:${POLICE};font-size:15px;font-weight:700;line-height:1.55;color:${C.encre}">${b.encadre}</p>`
  return `<p style="margin:8px 0 24px"><a href="${echapper(b.href)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:${C.accent};color:${C.encreAccent};font-family:${POLICE};font-weight:700;font-size:15px;text-decoration:none">${b.bouton}</a></p>`
}

/** Le logo du site : le monogramme (l'icône de l'app, fond noir) et « Crosswell / PRONOSTICS ». */
function logo(app: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:middle"><img src="${echapper(app)}/icone-192.png" width="34" height="34" alt="" style="display:block;border:0;border-radius:8px"></td>
<td style="vertical-align:middle;font-family:${POLICE};line-height:1">
<div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:${C.encre}">Crosswell</div>
<div style="margin-top:5px;font-size:9px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${C.pale}">Pronostics</div>
</td></tr></table>`
}

function blocTexte(b: Bloc): string {
  if ('p' in b) return enTexte(b.p)
  if ('liste' in b) return b.liste.map((l) => `- ${enTexte(l)}`).join('\n')
  if ('encadre' in b) return enTexte(b.encadre)
  return `${b.bouton} : ${b.href}`
}

/** L'e-mail complet d'une étape : sujet, HTML (styles en ligne), texte brut. */
export function rediger(du: EmailDu, ctx: Contexte): Email {
  const c = contenu(du, ctx)
  const pied = `Vous recevez cet e-mail parce que vous avez créé un compte Crosswell Pronostics. Nos probabilités sont des analyses statistiques, publiées à titre d’information. Accès réservé aux plus de 18 ans.`
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700;800&display=swap" rel="stylesheet"><title>${echapper(c.sujet)}</title></head>
<body style="margin:0;padding:0;background:${C.fond}">
<span style="display:none;max-height:0;overflow:hidden">${echapper(c.apercu)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fond}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 8px 20px">${logo(ctx.app)}</td></tr>
<tr><td style="padding:28px 28px 12px;background:${C.carte};border:1px solid ${C.ligne};border-radius:24px">${c.blocs.map(blocHtml).join('\n')}</td></tr>
</table>
<p style="max-width:560px;margin:18px auto 0;padding:0 8px;font-family:${POLICE};font-size:12px;font-weight:500;line-height:1.6;color:${C.eteint}">${pied}<br><a href="${echapper(ctx.desinscription)}" style="color:${C.pale}">Ne plus recevoir ces e-mails</a></p>
</td></tr></table></body></html>`
  const texte = `${c.blocs.map(blocTexte).join('\n\n')}\n\n--\n${pied}\nNe plus recevoir ces e-mails : ${ctx.desinscription}\n`
  return { sujet: c.sujet, html, texte }
}

// ---------------------------------------------------------------------------
// La désinscription : un lien signé, sans connexion. La signature (HMAC-SHA256
// de l'identifiant du compte) empêche de désinscrire quelqu'un d'autre.
// ---------------------------------------------------------------------------

function hex(octets: ArrayBuffer): string {
  return [...new Uint8Array(octets)].map((o) => o.toString(16).padStart(2, '0')).join('')
}

export async function signature(userId: string, secret: string): Promise<string> {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(`desinscription:${userId}`))).slice(0, 32)
}

export async function signatureValide(userId: string, sig: string, secret: string): Promise<boolean> {
  const attendue = await signature(userId, secret)
  if (sig.length !== attendue.length) return false
  let d = 0
  for (let i = 0; i < sig.length; i++) d |= sig.charCodeAt(i) ^ attendue.charCodeAt(i)
  return d === 0
}
