import { Link } from 'react-router-dom'
import { Encadre, H2, Illustration, Liste, P } from '@/components/blog/Corps'
import { FORMULES, NOM_SCORE, RYTHME_PUBLICATION_COURT, inscrireAvec } from '@/config/site'

/**
 * MINI-ARTICLE N°5 DE LA SÉRIE « FONCTIONNALITÉS » — les chances de victoire et
 * de place de chaque partant.
 *
 * Demandé par le fondateur le 22/12/2026, cinquième du plan du 08/11 après la
 * course offerte, le comparateur, le niveau de confiance et l'arrivée prédite.
 * Même consigne : VENDRE la fonctionnalité, écrans à l'appui. L'angle : là où
 * l'arrivée prédite montre nos cinq premiers, ici CHAQUE partant a ses deux
 * chiffres, du favori au dernier.
 *
 * À NE PAS CONFONDRE avec l'article du 15/10
 * (`probabilite-victoire-cheval-analyser-course-hippique`), pédagogique :
 * comment on estime une probabilité. Celui-ci reste un article produit — ce
 * qu'on voit dans l'application et ce que ça apporte — et renvoie à l'autre
 * pour la théorie. Deux recherches différentes (« comment estimer la
 * probabilité » / « pronostic chances de victoire et de place »).
 *
 * AUCUN TAUX DANS LE TEXTE (règle du blog). Les seuls chiffres sont ceux,
 * FICTIFS, des captures (légendées comme telles).
 *
 * D'OÙ VIENT CHAQUE FAIT
 * - La liste : `../src/components/courses/ListePartants.tsx`. Sur ordinateur,
 *   un tableau « Tous les partants » : Préd. (notre rang, en vert pour nos trois
 *   premiers), N°, cheval et jockey, « Chances de victoire » (barre + %),
 *   « Placé » (%). La barre est à l'échelle du meilleur partant (`BarreProba`).
 *   Un non-partant reste en bas, estompé, sans pourcentage. Sur téléphone, la
 *   liste garde le rang, le numéro, le nom, la barre et le % de victoire : le %
 *   de place est sur la fiche — d'où la capture de fiche pour le téléphone.
 * - « Placé » = finir dans les trois premiers, toujours plus élevé que la
 *   victoire : page Méthode (`pages/Methode.tsx`, « % placé ») et article du
 *   comparateur.
 * - La fiche : `FicheCheval.tsx`, bloc « Pronostic pour cette course » (rang
 *   prédit, Victoire, Placé) et « Sa place dans le peloton » (tous les
 *   partants, à l'échelle du meilleur d'entre eux).
 * - Cases à cocher de la liste → comparateur (article n°2).
 * - Résultats : chaque page de course publique montre l'arrivée et la
 *   probabilité annoncée le matin pour chaque partant (titre des pages de
 *   journée, `resultats-seo.ts`).
 *
 * CE QUI N'EST PAS ÉCRIT, ET POURQUOI
 * - La cote et le marqueur d'écart au marché : la liste les affiche ; ils sont
 *   hors des captures (colonne coupée, marqueurs et phrase sur la cote retirés),
 *   consigne du 08/11/2026.
 * - Que les chances de victoire « font 100 % » : vrai au départ, faux une fois
 *   les non-partants retirés (somme mesurée de 0,80 à 1,00 en décembre 2026).
 * - Aucun nom de pari pour la place ou la victoire ; ni « jouer », ni « parier ».
 *
 * PUBLIÉ le 22/12/2026 à la demande du fondateur, lié depuis le pilier
 * (section « Les chances de victoire et de place » de `comprendre-crosswell.tsx`).
 *
 * LES CAPTURES viennent de l'application EN MODE DÉMONSTRATION (Le Touquet, C1,
 * « Prix Hégrove », course fictive), prises le 22/12/2026 par Chrome sans
 * fenêtre (`capture-chances.mjs`, scratchpad de la session). Couverture :
 * photo Unsplash de Jeff Griffith (`QAJ2H_nJqLo`, licence Unsplash, créditée) :
 * tout le peloton étiré dans un tournant, comme « tous les partants ».
 */

export default function ChancesVictoirePlace() {
  const passJour = FORMULES.find((f) => f.cle === 'jour')

  return (
    <>
      <P>
        Le favori, tout le monde le connaît. Mais le quatrième&nbsp;? Le septième&nbsp;? Celui qui arrive avec une
        musique quelconque et un jockey qui monte pour la première fois&nbsp;? Sur Crosswell, chaque partant de chaque
        course de galop a ses chances chiffrées, du premier au dernier&nbsp;: ses chances de victoire, et ses chances de
        finir dans les trois premiers. Deux pourcentages par cheval, et toute la course se lit d’un regard.
      </P>

      <H2 id="tous-les-partants">Tous les partants, deux chiffres chacun</H2>
      <P>
        Sous l’<Link to="/blog/arrivee-predite-pronostic-hippique">arrivée prédite</Link>, qui ne montre que nos cinq
        premiers, la page de chaque course déroule tous les partants, rangés selon le {NOM_SCORE}.
      </P>
      <Illustration
        src="/media/chances-partants-bureau.png"
        alt={
          'Le tableau «\u00a0Tous les partants\u00a0» d’une course dans l’application Crosswell sur ordinateur\u00a0: pour chaque cheval, notre rang prédit, son numéro, son nom et son jockey, une barre et un pourcentage de chances de victoire, puis un pourcentage de chances d’être placé\u00a0; les trois premiers rangs sont en vert.'
        }
        largeur={1510}
        hauteur={1087}
        legende={'Tous les partants d’une course sur ordinateur. Chevaux et chiffres fictifs, pour illustration.'}
      />
      <P>Chaque ligne se lit de gauche à droite&nbsp;:</P>
      <Liste
        points={[
          <>
            <strong>notre rang prédit</strong>, en vert pour nos trois premiers&nbsp;;
          </>,
          <>
            <strong>le numéro, le nom et le jockey du jour</strong>&nbsp;;
          </>,
          <>
            <strong>les chances de victoire</strong>, en pourcentage et en barre. La barre se mesure au meilleur partant
            de la course&nbsp;: d’un coup d’œil, on voit qui se détache et qui se tient dans un mouchoir&nbsp;;
          </>,
          <>
            <strong>les chances d’être placé</strong>, c’est-à-dire de finir dans les trois premiers.
          </>,
        ]}
      />

      <H2 id="victoire-ou-place">Gagner ou finir dans les trois&nbsp;: deux questions différentes</H2>
      <P>
        Les deux chiffres ne répondent pas à la même question. La victoire, c’est passer le poteau en tête, et un seul y
        parvient. La place, c’est être dans les trois premiers&nbsp;: elle est donc toujours plus probable que la
        victoire, et c’est l’écart entre les deux qui raconte le cheval.
      </P>
      <P>
        Un cheval à 26&nbsp;% de victoire et 65&nbsp;% de place, comme le premier de notre exemple, a plus d’une chance
        sur deux de finir sur le podium, même s’il n’est pas certain de gagner. Un autre, loin derrière en victoire,
        peut garder une vraie chance de place&nbsp;: c’est le profil du cheval régulier, qui court bien sans souvent
        s’imposer. Et un outsider à quelques pourcents des deux côtés vous dit franchement ce qu’il est.
      </P>
      <P>
        Les pourcentages se lisent aussi les uns par rapport aux autres. Un premier à 26&nbsp;% devant un deuxième à
        19&nbsp;%, ce n’est pas la même course qu’un premier à 40&nbsp;% seul en tête. Le{' '}
        <Link to="/blog/niveau-confiance-pronostic-hippique">niveau de confiance</Link>, affiché en haut de la course,
        résume cet écart en un mot.
      </P>

      <H2 id="personne-oublie">Personne n’est oublié</H2>
      <P>
        Le sixième, le dixième, le dernier&nbsp;: chacun a sa ligne et ses deux chiffres, calculés avec la même méthode
        que le favori. Pas de liste coupée après les cinq premiers, pas de «&nbsp;divers&nbsp;» en bas de page. Un
        cheval déclaré non-partant reste visible, estompé, sans pourcentage, pour qu’on ne le cherche pas.
      </P>
      <P>
        Deux chevaux vous font hésiter&nbsp;? Cochez-les dans la liste et le{' '}
        <Link to="/blog/comparateur-chevaux-courses-hippiques">comparateur</Link> les met face à face, critère par
        critère.
      </P>

      <H2 id="sur-la-fiche">Sur la fiche du cheval</H2>
      <Illustration
        src="/media/chances-fiche-mobile.png"
        alt={
          'Le bloc «\u00a0Pronostic pour cette course\u00a0» de la fiche d’un cheval dans l’application Crosswell sur téléphone\u00a0: le nom de la course et son heure, puis trois chiffres côte à côte\u00a0: le rang prédit, les chances de victoire en vert et les chances d’être placé.'
        }
        largeur={748}
        hauteur={367}
        legende={'Les chances d’un cheval sur sa fiche, sur téléphone. Chiffres fictifs, pour illustration.'}
        etroite
      />
      <P>
        Touchez un cheval, et sa fiche s’ouvre sur la course du jour&nbsp;: son rang prédit, ses chances de victoire et
        ses chances de place, en grand. Plus bas, «&nbsp;Sa place dans le peloton&nbsp;» le replace parmi tous les
        partants, à l’échelle du meilleur d’entre eux. Entre les deux, sa musique, ses dernières courses, son
        entraîneur et ses origines&nbsp;: de quoi comprendre d’où viennent ses chiffres.
      </P>

      <H2 id="matin-et-soir">Publiés le matin, confrontés le soir</H2>
      <P>
        {RYTHME_PUBLICATION_COURT} Les chances de chaque partant ne bougent plus une fois publiées. Le soir, nos pages{' '}
        <Link to="/resultats">Résultats</Link> mettent l’arrivée de chaque course en face des pourcentages annoncés le
        matin, partant par partant, en accès libre.
      </P>
      <P>
        Vous voulez savoir comment ces pourcentages sont estimés&nbsp;? Notre article{' '}
        <Link to="/blog/probabilite-victoire-cheval-analyser-course-hippique">
          sur la probabilité de victoire d’un cheval
        </Link>{' '}
        détaille les questions posées à chaque partant, et la page <Link to="/methode">Comment ça marche</Link> résume
        la méthode.
      </P>

      <H2 id="toutes-les-courses">Pour toutes les courses du jour</H2>
      <P>
        Avec un compte gratuit, la <Link to="/blog/pronostic-hippique-gratuit-course-offerte">course offerte du jour</Link>{' '}
        est ouverte en entier&nbsp;: tous ses partants, avec leurs chances de victoire et de place. Et à l’inscription,
        vous avez 7&nbsp;jours d’accès complet, exactement ce qu’ouvre un Pass&nbsp;: toutes les courses, toutes les
        fiches et le comparateur.
      </P>
      <P>
        Ensuite, un Pass ouvre chaque course de la journée&nbsp;: le {passJour?.nom}, à {passJour?.prix}, sans
        abonnement. Toute l’offre est détaillée dans notre{' '}
        <Link to="/blog/comprendre-crosswell-pronostics-hippiques-statistiques">présentation de l’application</Link>.
      </P>
      <Encadre titre="À savoir">
        Les chances de victoire et de place sont des probabilités estimées avant le départ. Une probabilité n’est pas une
        certitude&nbsp;: aucun résultat n’est garanti, et les performances passées ne préjugent pas des résultats futurs.
      </Encadre>
      <P>
        Ouvrir un compte ne demande aucune carte bancaire.{' '}
        <a href={inscrireAvec('gratuit')} rel="noopener noreferrer">
          Commencer mes 7 jours gratuits
        </a>
        &nbsp;: demain matin, chaque partant de chaque course a ses chances chiffrées.
      </P>
    </>
  )
}
