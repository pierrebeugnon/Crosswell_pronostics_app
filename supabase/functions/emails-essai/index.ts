// LES E-MAILS DE L'ESSAI (db/030), envoyés par Resend. Appelée par pg_cron
// toutes les heures ; n'envoie rien hors de 9 h – 20 h (Paris).
//
// Entrées :
//   - POST { "mode": "tournee" } + en-tête `x-crosswell-cron` = NOTIFS_CRON_SECRET :
//     lit les e-mails dus (crosswell_emails_essai_dus), réserve chacun dans
//     emails_essai (une seule fois par compte et par étape), puis l'envoie ;
//   - POST { "mode": "apercu" } + le même en-tête : rend les e-mails qui
//     partiraient maintenant, sans rien envoyer ni enregistrer ;
//   - POST { "mode": "exemple", "a": "adresse", "etape": "j0"… } + le même
//     en-tête : envoie un exemple de l'étape à une adresse, pour relecture ;
//   - GET ou POST ?desinscrire=<user_id>&s=<signature> : la désinscription en
//     un clic (lien en pied d'e-mail et en-tête List-Unsubscribe).
//
// Secrets : RESEND_API_KEY ; EMAIL_EXPEDITEUR (« Crosswell Pronostics
// <contact@crosswell.io> » par défaut, domaine vérifié chez Resend) ;
// STRIPE_COUPON_ESSAI (si posé, les e-mails annoncent l'offre — le même secret
// fait appliquer la remise par paiement-session) ; NOTIFS_CRON_SECRET. La
// signature de désinscription est un HMAC de la clé de service.
//
// Déployée SANS vérification de JWT (`verify_jwt` faux) : la tournée
// s'authentifie par son secret, la désinscription par sa signature.

import { createClient } from 'npm:@supabase/supabase-js@2.45.0'
import { heureParis } from '../_shared/notifications_regles.ts'
import { rediger, signature, signatureValide, type EmailDu, type Etape } from '../_shared/emails_essai_regles.ts'

const env = (n: string) => Deno.env.get(n) ?? ''
const SECRET = env('NOTIFS_CRON_SECRET')
const CLE_SERVICE = env('SUPABASE_SERVICE_ROLE_KEY')
const RESEND = env('RESEND_API_KEY')
const EXPEDITEUR = env('EMAIL_EXPEDITEUR') || 'Crosswell Pronostics <contact@crosswell.io>'
const REPONDRE_A = 'contact@crosswell.io'
const OFFRE = Boolean(env('STRIPE_COUPON_ESSAI'))
const APP = (env('APP_URL').split(',')[0] || 'https://crosswell-pronostics.vercel.app').trim().replace(/\/$/, '')
const SOI = `${env('SUPABASE_URL').replace(/\/$/, '')}/functions/v1/emails-essai`

const admin = createClient(env('SUPABASE_URL'), CLE_SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })

const json = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { 'Content-Type': 'application/json' } })

function egal(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

async function lienDesinscription(userId: string): Promise<string> {
  return `${SOI}?desinscrire=${encodeURIComponent(userId)}&s=${await signature(userId, CLE_SERVICE)}`
}

async function envoyer(a: string, du: EmailDu, sujetPrefixe = ''): Promise<string> {
  const desinscription = await lienDesinscription(du.user_id)
  const e = rediger(du, { app: APP, desinscription, offre: OFFRE })
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: EXPEDITEUR,
      to: [a],
      reply_to: REPONDRE_A,
      subject: `${sujetPrefixe}${e.sujet}`,
      html: e.html,
      text: e.texte,
      headers: { 'List-Unsubscribe': `<${desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      tags: [{ name: 'campagne', value: `essai_${du.etape}` }],
    }),
  })
  const corps = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Resend ${r.status} : ${JSON.stringify(corps).slice(0, 300)}`)
  return String(corps?.id ?? '')
}

async function dus(): Promise<EmailDu[]> {
  const { data, error } = await admin.rpc('crosswell_emails_essai_dus')
  if (error) throw error
  return (data ?? []) as EmailDu[]
}

async function tournee(): Promise<unknown> {
  const h = heureParis(new Date())
  if (h < 9 || h >= 20) return { envoyes: [], motif: `hors des heures d'envoi (${h}h)` }
  const faits = []
  for (const du of await dus()) {
    // LA RÉSERVATION AVANT L'ENVOI : deux appels qui se croisent n'envoient pas deux fois.
    const { data: reserve, error } = await admin
      .from('emails_essai')
      .upsert({ user_id: du.user_id, etape: du.etape, statut: 'en_cours' }, { onConflict: 'user_id,etape', ignoreDuplicates: true })
      .select('etape')
    if (error) throw error
    if (!reserve?.length) continue
    try {
      const id = await envoyer(du.email, du)
      await admin.from('emails_essai').update({ statut: 'envoye', id_externe: id, envoye_le: new Date().toISOString() }).eq('user_id', du.user_id).eq('etape', du.etape)
      faits.push({ etape: du.etape, statut: 'envoye' })
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      console.error(`emails-essai ${du.etape} :`, message)
      await admin.from('emails_essai').update({ statut: 'erreur', erreur: message }).eq('user_id', du.user_id).eq('etape', du.etape)
      faits.push({ etape: du.etape, statut: 'erreur' })
    }
  }
  return { offre: OFFRE, envoyes: faits }
}

async function apercu(): Promise<unknown> {
  const liste = await dus()
  return {
    offre: OFFRE,
    resend: Boolean(RESEND),
    dus: liste.map((du) => ({ etape: du.etape, sujet: rediger(du, { app: APP, desinscription: '#', offre: OFFRE }).sujet })),
  }
}

/** Un exemple de chaque étape, sur des données de démonstration, pour relire l'e-mail tel qu'il arrive. */
async function exemple(a: string, etape: Etape): Promise<unknown> {
  const maintenant = Date.now()
  const debut = new Date(maintenant - (etape === 'j0' ? 0 : etape === 'j3' ? 3 : etape === 'j5' ? 5 : etape === 'j7' ? 6.5 : 7.5) * 86_400_000)
  const du: EmailDu = {
    user_id: '00000000-0000-0000-0000-000000000000',
    email: a,
    prenom: 'Camille',
    etape,
    debut: debut.toISOString(),
    fin: new Date(debut.getTime() + 7 * 86_400_000).toISOString(),
    chiffres: { courses: 68, victoires: 18, places: 43, belle: { cheval: 'ILDOUCE FLECHOIS', numero: 4, hippodrome: 'CRAON', cote: 12, jour: '2026-12-05' } },
  }
  return { id: await envoyer(a, du, '[Exemple] ') }
}

const PAGE = (titre: string, texte: string) =>
  new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titre}</title></head><body style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;color:#1d2420"><h1 style="font-size:22px">${titre}</h1><p style="font-size:15px;line-height:1.55">${texte}</p><p><a href="${APP}" style="color:#16a865">Revenir sur Crosswell</a></p></body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )

async function desinscrire(url: URL): Promise<Response> {
  const userId = url.searchParams.get('desinscrire') ?? ''
  const sig = url.searchParams.get('s') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !(await signatureValide(userId, sig, CLE_SERVICE))) {
    return PAGE('Lien invalide', 'Ce lien de désinscription n’est pas valide. Écrivez-nous à contact@crosswell.io, nous vous retirerons à la main.')
  }
  const { error } = await admin.from('emails_desinscriptions').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (error) {
    console.error('emails-essai désinscription', error)
    return PAGE('Un souci', 'La désinscription n’a pas pu être enregistrée. Réessayez dans un instant, ou écrivez-nous à contact@crosswell.io.')
  }
  return PAGE('C’est noté', 'Vous ne recevrez plus nos e-mails sur votre essai. Votre compte reste ouvert.')
}

Deno.serve(async (req) => {
  const url = new URL(req.url)
  if (url.searchParams.has('desinscrire')) return await desinscrire(url)
  if (req.method !== 'POST') return json({ message: 'Méthode non permise.' }, 405)
  if (!SECRET || !CLE_SERVICE) return json({ message: 'Configuration du serveur incomplète.' }, 503)
  if (!egal(req.headers.get('x-crosswell-cron') ?? '', SECRET)) return json({ message: 'Refusé.' }, 401)
  try {
    const corps = await req.json().catch(() => ({}))
    if (corps?.mode === 'apercu') return json(await apercu())
    if (!RESEND) return json({ message: 'RESEND_API_KEY absent : rien ne peut partir.' }, 503)
    if (corps?.mode === 'tournee') return json(await tournee())
    if (corps?.mode === 'exemple' && typeof corps.a === 'string' && ['j0', 'j3', 'j5', 'j7', 'j8'].includes(corps.etape)) {
      return json(await exemple(corps.a, corps.etape))
    }
    return json({ message: 'Mode inconnu.' }, 400)
  } catch (e) {
    console.error('emails-essai', e)
    return json({ message: e instanceof Error ? e.message : 'Erreur.' }, 500)
  }
})
