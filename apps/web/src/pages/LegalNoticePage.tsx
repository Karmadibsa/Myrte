import { Link } from 'react-router';

export function LegalNoticePage() {
  return (
    <section aria-labelledby="legal-notice-title">
      <h1 id="legal-notice-title">Mentions légales</h1>
      <p>Dernière mise à jour : 2026-12-04</p>

      <h2>Éditeur du service</h2>
      <p>
        <strong>Myrte</strong> (<code>https://myrte-app.axel-momper.fr</code>, rattaché au domaine{' '}
        <code>axel-momper.fr</code>) — Projet académique de mémoire d’innovation (MBA2 EPITECH
        Nancy, promotion 2026–2027), édité par <strong>Axel Momper</strong>, particulier à titre
        non professionnel. Conformément à l’article 6 III-2 de la loi n° 2004-575 du 21 juin 2004
        pour la confiance dans l’économie numérique (LCEN), les coordonnées postales et
        téléphoniques personnelles de l’éditeur ne sont pas publiées ; elles sont communiquées à
        l’hébergeur.
      </p>
      <p>Courriel de contact : momper.axel.99@gmail.com.</p>

      <h2>Directeur de la publication</h2>
      <p>Axel Momper — contact : momper.axel.99@gmail.com.</p>

      <h2>Hébergement</h2>
      <ul>
        <li>
          <strong>Interface web (front-end) :</strong> Netlify, Inc. — 101 2nd Street, San
          Francisco, CA 94105, États-Unis (politique de confidentialité et mentions légales :
          https://www.netlify.com/privacy/).
        </li>
        <li>
          <strong>Base de données et authentification :</strong> Supabase Pte. Ltd. — 65 Chulia
          Street #38-02/03, OCBC Centre, Singapore 049513 (instance de production prévue en région
          Union européenne — région exacte confirmée lors du provisionnement avant l’ouverture J0 ;
          politique de confidentialité : https://supabase.com/privacy).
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
