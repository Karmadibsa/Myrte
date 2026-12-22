import { Link } from '../app/Link';

export function PrivacyPolicyPage() {
  return (
    <section className="ak-page ak-text" aria-labelledby="privacy-policy-title">
      <h1 id="privacy-policy-title" className="h1">
        Politique de confidentialité
      </h1>
      <p>Dernière mise à jour : 21 décembre 2026</p>

      <h2>1. Responsable du traitement</h2>
      <p>
        Le responsable du traitement est <strong>Axel Momper</strong>, particulier à titre non
        professionnel (projet de mémoire MBA2 EPITECH Nancy — Myrte). Contact pour toute demande
        relative à vos données : mail@axel-momper.fr.
      </p>

      <h2>2. Données collectées, finalités, bases légales et durées</h2>
      <ul>
        <li>
          <strong>Compte et authentification :</strong> adresse e-mail, identifiants techniques de
          session et jour de votre dernière activité (un seul jour, sans historique). Base légale :
          exécution du service demandé (RGPD art. 6.1.b). Conservation : durée de vie du compte,
          puis suppression à la clôture en 1 clic ou après 12 mois d’inactivité totale. Dans ce
          dernier cas, un e-mail vous prévient au moins 30 jours avant ; ouvrir Myrte et vous
          connecter suffit à garder votre compte.
        </li>
        <li>
          <strong>Organisation et suivi d’activité physique :</strong> objectifs, semaine-type,
          séances réalisées ou adaptées avec leur type, leur durée, leur distance et leur dénivelé,
          ressenti et raisons de contexte. Base légale : exécution du service (RGPD art. 6.1.b). Les
          brouillons hors-ligne stockés sur votre appareil expirent automatiquement au bout de 7
          jours et sont effacés à la déconnexion.
        </li>
        <li>
          <strong>Cercle choisi :</strong> relations acceptées mutuellement, réglages de partage,
          choix de qui voit chaque séance (rien n’est montré tant que vous ne partagez rien),
          encouragements, photo de profil facultative, publications, réactions, photos, accord
          facultatif pour être trouvé par son nom (vos recherches ne sont pas enregistrées),
          commentaires, sorties (commune choisie dans une liste) et défis. Base légale : exécution
          du service (RGPD art. 6.1.b). Aucune géolocalisation GPS n’est collectée. Pour la
          modération, l’éditeur peut lire le texte des publications et des commentaires partagés,
          sous un code à la place du nom ; il ne voit ni les contenus que vous gardez pour vous, ni
          les commentaires réservés à l’auteur d’une publication, ni les photos. Une sortie que vous
          rendez publique est visible de tous les membres. Conservation : jusqu’à ce que vous
          supprimiez le contenu ou votre compte.
        </li>
        <li>
          <strong>Poids (facultatif) :</strong> poids en kg et date de saisie. C’est une donnée de
          santé : elle n’est traitée qu’avec votre consentement explicite et séparé (RGPD art.
          9.2.a). Vous seul·e la voyez ; elle n’est ni partagée, ni visible de l’espace chercheur,
          ni reprise dans l’export de recherche. Retirer votre consentement supprime aussitôt toutes
          vos mesures.
        </li>
        <li>
          <strong>Liste d’attente :</strong> adresse e-mail, page d’origine, intérêt éventuel pour
          l’étude, version de la notice et date d’accord. Base légale : consentement (RGPD art.
          6.1.a). Conservation : jusqu’à votre désinscription, au plus tard 30 jours après le
          message d’ouverture.
        </li>
        <li>
          <strong>Retours des testeurs (formulaire « Bug ou idée ? ») :</strong> votre texte, la
          page et l’élément concernés. Base légale : intérêt légitime à corriger le service (RGPD
          art. 6.1.f). Conservation : durée de vie du compte.
        </li>
        <li>
          <strong>Courriels envoyés à mail@axel-momper.fr :</strong> votre adresse et le contenu de
          votre message, pour vous répondre. Base légale : intérêt légitime à répondre à votre
          demande (RGPD art. 6.1.f). Conservation : le temps de traiter votre demande.
        </li>
        <li>
          <strong>Installation sur téléphone :</strong> un total par jour, sans identifiant ni
          adresse IP enregistrée. Ce n’est pas une donnée personnelle.
        </li>
        <li>
          <strong>Notifications Web Push (facultatives) :</strong> abonnement technique du
          navigateur et préférences d’horaires calmes. Base légale : consentement (RGPD art. 6.1.a),
          révocable à tout moment depuis les réglages.
        </li>
        <li>
          <strong>Étude pilote de 4 semaines (facultative et séparée du compte) :</strong> données
          d’usage, réponses aux questionnaires, intitulé des objectifs concernés, réponse à « Avec
          qui ? » (seul, à deux, en groupe), noms des étiquettes et des sports créés (lisibles
          seulement si trois participants ont créé le même) et jour de la dernière visite, sous un
          code qui remplace votre nom. Base légale : consentement explicite distinct (RGPD art.
          6.1.a et 9.2.a). Le retrait de l’étude est possible à tout moment sans perdre votre compte
          et arrête aussitôt l’utilisation de vos données pour l’étude. Vous choisissez alors de
          supprimer vos réponses aux questionnaires ou de les laisser sous un code, sans vos phrases
          libres ni l’intitulé de vos objectifs ; sans choix de votre part, elles sont supprimées au
          bout de 30 jours. Conservation : suppression des données pseudonymisées de l’étude au plus
          tard à la première des deux échéances suivantes — 6 mois après la soutenance prévue en
          septembre 2027, ou 12 mois après la fin de la collecte. Si votre compte est supprimé pour
          inactivité avant cette date, vos réponses restent sous leur code, sans vos phrases libres
          ni l’intitulé de vos objectifs ; si vous supprimez vous-même votre compte, elles sont
          supprimées avec lui.
        </li>
      </ul>
      <p>
        <strong>Sauvegardes :</strong> pour réparer une panne, l’éditeur garde des copies chiffrées
        de la base sur son ordinateur, pendant 30 jours au plus. Une donnée supprimée de Myrte peut
        donc y rester jusqu’à 30 jours. Si une copie doit être restaurée, les suppressions faites
        entre-temps sont appliquées de nouveau.
      </p>

      <h2>3. Destinataires et sous-traitants</h2>
      <p>
        Vos données ne sont ni vendues ni partagées à des fins publicitaires. Elles sont traitées
        uniquement par l’éditeur et les prestataires techniques strictement nécessaires :{' '}
        <strong>Netlify, Inc.</strong> (hébergement front-end, encadré par les Clauses
        Contractuelles Types de la Commission européenne et le Data Privacy Framework) et{' '}
        <strong>Supabase Pte. Ltd.</strong> (base de données PostgreSQL isolée par Row Level
        Security et authentification ; base hébergée dans l’Union européenne, à Francfort, encadrée
        par le DPA art. 28). L’envoi de tous les e-mails (confirmation d’adresse, mot de passe
        oublié, invitation, point d’étape de l’étude, ouverture des inscriptions, avertissement
        avant la suppression d’un compte inactif, retours) passe par <strong>Resend</strong> (Plus
        Five Five, Inc.), qui conserve aux États-Unis l’adresse, le contenu et la trace d’envoi
        pendant 30 jours, sous Clauses Contractuelles Types. Les adresses et le contenu de ces
        e-mails sont effacés de notre propre file dès l’envoi. La base Supabase reste dans la région
        européenne choisie ; des journaux techniques, ou un accès du support à notre demande,
        peuvent être traités hors de cette région, sous les mêmes clauses.
      </p>

      <h2>4. Stockage local et traceurs</h2>
      <p>
        Myrte n’utilise aucun cookie publicitaire ni outil de mesure d’audience tiers. Les seuls
        stockages locaux utilisés (session d’authentification, file hors-ligne et préférences
        d’affichage) sont strictement nécessaires au fonctionnement du service demandé (loi
        Informatique et Libertés, article 82).
      </p>

      <h2>5. Vos droits</h2>
      <p>
        Conformément au RGPD (articles 15 à 22) et à la loi Informatique et Libertés, vous disposez
        des droits d’accès, de rectification, d’effacement, de limitation, d’opposition, de
        portabilité (export JSON intégré dans « Mes données »), de retrait du consentement et de
        directives post mortem. Vous pouvez exercer ces droits en écrivant à mail@axel-momper.fr
        (réponse sous un mois). Vous disposez également du droit d’introduire une réclamation auprès
        de la <strong>CNIL</strong> (www.cnil.fr).
      </p>

      <p className="prose">
        Voir aussi les <Link to="/mentions-legales">mentions légales</Link> et les{' '}
        <Link to="/cgu">conditions générales d’utilisation</Link>.
      </p>
    </section>
  );
}
