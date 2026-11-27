import { Link } from 'react-router';

export function LegalNoticePage() {
  return (
    <section aria-labelledby="legal-notice-title">
      <h1 id="legal-notice-title">Mentions légales</h1>
      <p>Dernière mise à jour : 2026-11-27</p>

      <h2>Éditeur du service</h2>
      <p>
        <strong>Myrte</strong> — Projet académique de mémoire d’innovation (MBA2 EPITECH Nancy,
        promotion 2026–2027), édité par <strong>Axel Momper</strong> (statut : [À COMPLÉTER —
        particulier à titre non professionnel ou structure éditrice]).
      </p>
      <p>
        Adresse : [À COMPLÉTER] · Courriel de contact : [À COMPLÉTER] · Téléphone : [À COMPLÉTER].
      </p>

      <h2>Directeur de la publication</h2>
      <p>Axel Momper — contact : [À COMPLÉTER].</p>

      <h2>Hébergement</h2>
      <ul>
        <li>
          <strong>Interface web (front-end) :</strong> Netlify, Inc. — [À COMPLÉTER depuis la page
          légale officielle de Netlify : adresse du siège et téléphone].
        </li>
        <li>
          <strong>Base de données et authentification :</strong> Supabase (instance configurée sur
          région [À COMPLÉTER : UE] — coordonnées de l’hébergeur à reporter depuis la page légale
          officielle de Supabase).
        </li>
      </ul>

      <h2>Propriété intellectuelle</h2>
      <p>
        Sauf mention contraire, les textes, interfaces, schémas et le code source de Myrte restent
        la propriété de leur auteur. Toute reproduction ou réutilisation non autorisée est
        interdite.
      </p>

      <h2>Données personnelles et utilisation du service</h2>
      <p>
        Les modalités de traitement des données personnelles sont détaillées dans la{' '}
        <Link to="/confidentialite">politique de confidentialité</Link>. Les règles d’usage sont
        décrites dans les <Link to="/cgu">conditions générales d’utilisation</Link>.
      </p>
    </section>
  );
}
