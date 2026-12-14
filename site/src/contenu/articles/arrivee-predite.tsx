import { Link } from 'react-router-dom'
import { Chiffre, Encadre, H2, Illustration, Liste, P } from '@/components/blog/Corps'
import { FORMULES, NOM_SCORE, RYTHME_PUBLICATION_COURT, inscrireAvec } from '@/config/site'

/**
 * MINI-ARTICLE N°4 DE LA SÉRIE « FONCTIONNALITÉS » — l'arrivée prédite.
 *
 * Demandé par le fondateur le 14/12/2026 (« écrit l'article sur la prédiction
 * d'arrivée »), quatrième du plan du 08/11 après la course offerte, le
 * comparateur et le niveau de confiance. Consigne : VENDRE la fonctionnalité,
 * écrans à l'appui, comme les trois précédents ; ni pédagogique ni technique.
 * L'angle : chaque matin, pour chaque course de galop du jour, l'ordre le plus
 * probable, d'un coup d'œil — et une seule publication, jamais retouchée, que
 * l'arrivée vient confronter le soir.
 *
 * AUCUN TAUX DANS LE TEXTE (règle du blog) : aucune phrase ne dit combien de
 * fois notre premier gagne. Les seuls chiffres sont des pourcentages FICTIFS lus
 * sur les captures (légendées « chiffres fictifs ») et le volume de courses.
 * La confrontation à l'arrivée n'est qu'esquissée : elle aura son propre
 * mini-article (n°8 du plan, « l'arrivée en face de notre annonce + nos
 * résultats »).
 *
 * D'OÙ VIENT CHAQUE FAIT
 * - Les cinq cartes : `../src/components/courses/ArriveePredite.tsx`. Sur
 *   ordinateur, cinq cartes côte à côte, la première en aplat vert, légende
 *   « Ordre le plus probable · % = chances de victoire » ; chaque carte porte le
 *   rang, le numéro, le nom, le jockey du jour (db/027, relevé par la matinée)
 *   ou à défaut la chance d'être placé, et les chances de victoire. Sur
 *   téléphone, « 1er prédit » en grande carte verte, les quatre suivants en
 *   vignettes (rang, numéro, pourcentage). Chaque carte est un lien vers la fiche
 *   du partant (`lienPartant`) ; la fiche montre jockey du jour, entraîneur,
 *   père, mère, musique, carrière et dernières courses (lue en démonstration
 *   le 14/12/2026).
 * - L'ordre : `arriveePredite()` de `../src/lib/programme.ts`, nos cinq
 *   premiers au départ, dans l'ordre de notre classement.
 * - Dessous : `ListePartants` (tous les partants, classés, chances de victoire
 *   et de place) — d'où le lien vers le comparateur, qui part de cette liste.
 * - La carte « Prochaine course » de l'accueil (`ProchaineCourse.tsx`) montre
 *   nos cinq premiers et, une fois l'arrivée relevée, la place réelle de chacun.
 *   Écrit « sur ordinateur » par prudence, comme dans l'article sur la confiance.
 * - Après la course, la même place de la page affiche « Pronostic face à
 *   l'arrivée » (`FaceArrivee`, `Courses.tsx`) : nos cinq en face des cinq
 *   premiers réels, avec « Bonne place », « Dans les 5 premiers, autre place »
 *   et « Absent ». Lu sur l'app en mode démonstration le 14/12/2026.
 * - Le volume : `resultats_publics`, du 14/11 au 13/12/2026, 548 courses jugées
 *   sur 30 journées, 18,3 par journée en moyenne. D'où « près de vingt » et le
 *   chiffre daté.
 * - Gratuit, essai et Pass : vue `client_predictions` (db/023) — la course
 *   offerte est complète, arrivée prédite comprise ; les autres courses à venir
 *   affichent la carte « Avec un Pass ». L'essai de 7 jours à l'inscription
 *   (db/029, 11/12/2026) ouvre tout, exactement comme un Pass : même formulation
 *   que la FAQ de l'accueil (`pages/Accueil.tsx`). Si l'essai est retiré, c'est
 *   la phrase à couper dans la dernière section.
 *
 * CE QUI N'EST PAS ÉCRIT, ET POURQUOI
 * - Les cotes : la démonstration en affiche sous les cartes ; elles ont été
 *   retirées des captures, comme sur une vraie course à venir, où la vue n'en
 *   porte pas encore (cotes de clôture). Ni marché, ni écart (consigne du
 *   08/11/2026).
 * - Le mot « tiercé », « quarté », « quinté » ou tout nom de pari pour un ordre
 *   de cinq chevaux ; ni « jouer », ni « parier ».
 * - Que la course offerte est la plus sûre (consigne du fondateur).
 *
 * PUBLIÉ le 14/12/2026 à la demande du fondateur, lié depuis le pilier
 * (section « L'arrivée prédite » de `comprendre-crosswell.tsx`).
 *
 * LES CAPTURES viennent de l'application EN MODE DÉMONSTRATION (Clairefontaine,
 * C1, « Prix Perwood », course fictive pas encore courue), prises le
 * 14/12/2026 par Chrome sans fenêtre (`capture-arrivee.mjs`, scratchpad de la
 * session), cotes retirées du cadre. Couverture : photo Unsplash de Mathew
 * Schwartz (`5qRWQEdK7Sg`, licence Unsplash, créditée), téléchargée le
 * 14/12/2026 avec l'accord du fondateur, qui avait demandé de changer la
 * première image proposée (`course-tete.jpg`).
 */

export default function ArriveePredite() {
  const passJour = FORMULES.find((f) => f.cle === 'jour')

  return (
    <>
      <P>
        Une course de galop, c’est huit, douze, parfois vingt partants, et une seule question avant le départ&nbsp;: dans
        quel ordre vont-ils finir&nbsp;? Sur Crosswell, la réponse vous attend chaque matin en haut de chaque course,
        sous un titre qui dit tout&nbsp;: l’arrivée prédite. Nos cinq premiers, dans l’ordre, avec les chances de
        victoire de chacun. Pas un nom isolé, pas une liste à décoder&nbsp;: l’ordre le plus probable, lisible en
        une seconde.
      </P>

      <H2 id="cinq-premiers">Nos cinq premiers, dans l’ordre</H2>
      <P>
        Le {NOM_SCORE} classe tous les partants de la course. L’arrivée prédite en retient les cinq premiers et les
        présente comme une arrivée&nbsp;: 1er, 2e, 3e, 4e, 5e.
      </P>
      <Illustration
        src="/media/arrivee-predite-bureau.png"
        alt={
          'La page d’une course dans l’application Crosswell sur ordinateur : en haut, le nom de la course, sa distance, son nombre de partants et l’encart de confiance ; dessous, le titre « Arrivée prédite » et cinq cartes côte à côte, de la 1re à la 5e place, chacune avec le numéro du cheval, son nom, son jockey et ses chances de victoire ; la première carte est en vert.'
        }
        largeur={1944}
        hauteur={826}
        legende={'L’arrivée prédite sur ordinateur. Chevaux et chiffres fictifs, pour illustration.'}
      />
      <P>Chaque carte dit l’essentiel, sans rien à déplier&nbsp;:</P>
      <Liste
        points={[
          <>
            <strong>la place prédite</strong>, de la 1re à la 5e, le premier en vert pour qu’on ne le cherche pas&nbsp;;
          </>,
          <>
            <strong>le numéro et le nom du cheval</strong>, ceux du programme officiel&nbsp;;
          </>,
          <>
            <strong>le jockey du jour</strong>, celui qui le monte dans cette course&nbsp;;
          </>,
          <>
            <strong>ses chances de victoire</strong>, en pourcentage&nbsp;: un 28&nbsp;% et un 8&nbsp;% ne racontent pas
            la même course.
          </>,
        ]}
      />
      <P>
        C’est ce dernier chiffre qui fait la différence avec un simple ordre d’arrivée. Un premier très au-dessus des
        autres, et la course se lit autour de lui&nbsp;; cinq chevaux à quelques points d’écart, et vous savez que
        tout reste ouvert. Le{' '}
        <Link to="/blog/niveau-confiance-pronostic-hippique">niveau de confiance</Link>, affiché juste au-dessus, le
        résume en un mot.
      </P>

      <H2 id="sur-telephone">Sur téléphone, le premier en grand</H2>
      <Illustration
        src="/media/arrivee-predite-mobile.png"
        alt={
          'L’arrivée prédite dans l’application Crosswell sur téléphone : une grande carte verte « 1er prédit » avec le numéro, le nom du cheval, son jockey et ses chances de victoire, puis quatre vignettes pour les 2e, 3e, 4e et 5e, chacune avec son numéro et son pourcentage.'
        }
        largeur={764}
        hauteur={672}
        legende={'La même arrivée prédite sur téléphone. Chevaux et chiffres fictifs, pour illustration.'}
        etroite
      />
      <P>
        Sur téléphone, l’arrivée prédite se plie à l’écran&nbsp;: notre premier en grande carte verte, avec son nom,
        son jockey et ses chances, puis les quatre suivants en vignettes, numéro et pourcentage. Au bord de la piste
        comme dans le métro, l’ordre se lit sans zoomer.
      </P>
      <P>
        Sur ordinateur, vous n’avez même pas à ouvrir la course&nbsp;: la carte «&nbsp;Prochaine course&nbsp;» de
        l’accueil affiche nos cinq premiers à côté du compte à rebours du départ.
      </P>

      <H2 id="derriere-les-cinq">Un clic, et le cheval s’ouvre</H2>
      <P>
        Chaque carte est une porte. Touchez-la, et la fiche du cheval s’ouvre sur la course&nbsp;: sa musique, ses
        dernières courses, son jockey du jour, son entraîneur, ses origines. Juste dessous, tous les partants sont rangés dans le même ordre, avec
        leurs chances de victoire et de place, du premier au dernier&nbsp;: le sixième, le septième, celui que
        personne n’attend.
      </P>
      <P>
        Deux chevaux vous font hésiter&nbsp;? Cochez-les dans la liste et le{' '}
        <Link to="/blog/comparateur-chevaux-courses-hippiques">comparateur</Link> les met face à face, critère par
        critère.
      </P>

      <H2 id="publiee-le-matin">Publiée le matin, jamais retouchée</H2>
      <P>
        {RYTHME_PUBLICATION_COURT} L’arrivée prédite part avec eux, avant la première course, et ne bouge plus de la
        journée. Pas de mise à jour en douce après un départ, pas d’ordre réécrit une fois la course courue.
      </P>
      <P>
        C’est ce qui la rend vérifiable. Une fois l’arrivée relevée, la même place de la page change de titre&nbsp;:
        «&nbsp;Pronostic face à l’arrivée&nbsp;». Nos cinq premiers s’alignent en face des cinq premiers réels, et
        chaque cheval dit s’il était à la bonne place, dans les cinq premiers à une autre place, ou absent. Les
        arrivées de toutes les courses, avec ce que nous avions annoncé le matin, sont aussi publiques sur notre page{' '}
        <Link to="/resultats">Résultats</Link>, sans compte.
      </P>
      <Chiffre
        valeur="≈ 18"
        source="Courses de galop jugées sur Crosswell du 14 novembre au 13 décembre 2026 : 548 courses en 30 journées."
      >
        courses par jour en moyenne sur les trente derniers jours, chacune avec son arrivée prédite, publiée le matin
        même.
      </Chiffre>

      <H2 id="toutes-les-courses">Pour toutes les courses du jour</H2>
      <P>
        Avec un compte gratuit, la <Link to="/blog/pronostic-hippique-gratuit-course-offerte">course offerte du jour</Link>{' '}
        est ouverte en entier, arrivée prédite comprise. Et à l’inscription, vous avez 7&nbsp;jours d’accès complet,
        exactement ce qu’ouvre un Pass&nbsp;: l’arrivée prédite de toutes les courses, tous les partants, les fiches et
        le comparateur.
      </P>
      <P>
        Ensuite, un Pass l’affiche sur chaque course de la journée, de la première à la dernière&nbsp;: le{' '}
        {passJour?.nom}, à {passJour?.prix}, sans abonnement. Toute l’offre est détaillée dans notre{' '}
        <Link to="/blog/comprendre-crosswell-pronostics-hippiques-statistiques">présentation de l’application</Link>.
      </P>
      <Encadre titre="À savoir">
        L’arrivée prédite est l’ordre que nos probabilités jugent le plus probable avant le départ. Une probabilité est
        une estimation&nbsp;: aucun résultat n’est garanti, et les performances passées ne préjugent pas des résultats
        futurs.
      </Encadre>
      <P>
        Ouvrir un compte ne demande aucune carte bancaire.{' '}
        <a href={inscrireAvec('gratuit')} rel="noopener noreferrer">
          Commencer mes 7 jours gratuits
        </a>
        &nbsp;: demain matin, l’arrivée prédite de chaque course vous attend.
      </P>
    </>
  )
}
