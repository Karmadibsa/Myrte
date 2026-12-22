import { Link } from '../app/Link';

export function TermsPage() {
  return (
    <section className="ak-page ak-text" aria-labelledby="terms-title">
      <h1 id="terms-title" className="h1">
        Conditions générales d’utilisation (CGU)
      </h1>
      <p>Dernière mise à jour : 27 novembre 2026</p>

      <h2>1. Objet du service</h2>
      <p>
        Myrte est une application gratuite d’organisation, d’adaptation et de soutien choisi autour
        de l’activité physique. Myrte ne fournit aucun diagnostic médical, aucun programme
        d’entraînement prescriptif et ne se substitue pas à l’avis d’un professionnel de santé.
      </p>

      <h2>2. Compte utilisateur et accès</h2>
      <p>
        L’accès nécessite un compte personnel protégé par mot de passe. Vous êtes responsable de la
        confidentialité de vos identifiants. La participation à l’étude pilote de 4 semaines est
        entièrement facultative et indépendante de l’utilisation de l’application.
      </p>

      <h2>3. Cercle choisi et règles de respect</h2>
      <p>
        Les relations au sein du Cercle reposent sur un accord mutuel. Vous pouvez ajuster vos
        permissions de partage, retirer une relation ou bloquer un compte à tout moment. Tout
        comportement abusif, harcèlement ou contenu illicite est interdit.
      </p>

      <h2>4. Mode hors-ligne et disponibilité</h2>
      <p>
        Les brouillons et saisies enregistrés hors-ligne restent sur votre appareil pendant 7 jours
        maximum et sont supprimés lors de la déconnexion. Vous pouvez exporter une copie locale ou
        serveur depuis « Mes données ».
      </p>

      <h2>5. Résiliation et suppression</h2>
      <p>
        Vous pouvez vous retirer de l’étude pilote ou demander la suppression complète de votre
        compte à tout moment. Ces deux démarches sont indépendantes.
      </p>

      <h2>6. Données personnelles et droit applicable</h2>
      <p className="prose">
        Le traitement de vos données est régi par la{' '}
        <Link to="/confidentialite">politique de confidentialité</Link>. Les présentes CGU sont
        soumises au droit français. Voir également les{' '}
        <Link to="/mentions-legales">mentions légales</Link>.
      </p>
    </section>
  );
}
