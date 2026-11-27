import { Link } from 'react-router';

export function PrivacyPolicyPage() {
  return (
    <section aria-labelledby="privacy-policy-title">
      <h1 id="privacy-policy-title">Politique de confidentialité</h1>
      <p>Dernière mise à jour : 2026-11-27</p>

      <h2>1. Responsable du traitement</h2>
      <p>
        Le responsable du traitement est <strong>Axel Momper</strong> (projet de mémoire MBA2
        EPITECH Nancy — Myrte). Contact pour toute demande relative à vos données : [À COMPLÉTER :
        adresse e-mail dédiée].
      </p>

      <h2>2. Données collectées, finalités, bases légales et durées</h2>
      <ul>
        <li>
          <strong>Compte et authentification :</strong> adresse e-mail et identifiants techniques de
          session. Base légale : exécution du service demandé (RGPD art. 6.1.b). Conservation :
          durée de vie du compte, puis suppression à la clôture.
        </li>
        <li>
          <strong>Organisation et suivi d’activité physique :</strong> objectifs, semaine-type,
          séances réalisées ou adaptées, ressenti et raisons de contexte. Base légale : exécution du
          service (RGPD art. 6.1.b). Les brouillons hors-ligne stockés sur votre appareil expirent
          automatiquement au bout de 7 jours et sont effacés à la déconnexion.
        </li>
        <li>
          <strong>Cercle choisi :</strong> relations acceptées mutuellement et réglages granulaires
          de partage. Base légale : exécution du service (RGPD art. 6.1.b). Aucune géolocalisation
          GPS n’est collectée.
        </li>
        <li>
          <strong>Notifications Web Push (facultatives) :</strong> abonnement technique du
          navigateur et préférences d’horaires calmes. Base légale : consentement (RGPD art. 6.1.a),
          révocable à tout moment depuis les réglages.
        </li>
        <li>
          <strong>Étude pilote de 4 semaines (facultative et séparée du compte) :</strong> données
          d’usage et questionnaires pseudonymisés. Base légale : consentement explicite distinct
          (RGPD art. 6.1.a). Le retrait de l’étude est possible à tout moment sans perdre votre
          compte.
        </li>
      </ul>

      <h2>3. Destinataires et sous-traitants</h2>
      <p>
        Vos données ne sont ni vendues ni partagées à des fins publicitaires. Elles sont traitées
        uniquement par l’éditeur et les prestataires techniques strictement nécessaires :{' '}
        <strong>Netlify</strong> (hébergement front-end) et <strong>Supabase</strong> (base de
        données PostgreSQL isolée par Row Level Security et authentification). En cas de transfert
        hors Union européenne, les garanties prévues au RGPD (décision d’adéquation ou clauses
        contractuelles types) s’appliquent — [À COMPLÉTER avec la région retenue].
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
        directives post mortem. Vous pouvez exercer ces droits en écrivant à [À COMPLÉTER] (réponse
        sous un mois). Vous disposez également du droit d’introduire une réclamation auprès de la{' '}
        <strong>CNIL</strong> (www.cnil.fr).
      </p>

      <p>
        Voir aussi les <Link to="/mentions-legales">mentions légales</Link> et les{' '}
        <Link to="/cgu">conditions générales d’utilisation</Link>.
      </p>
    </section>
  );
}
