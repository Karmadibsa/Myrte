/* Notice d'information de la liste d'attente (`notice-v2`, docs/legal/notice-liste-attente.md) :
   un résumé de 5 lignes toujours visible, la version complète à un clic. Texte légal : « vous ». */
import type { JSX } from 'react';
import { ShieldCheckIcon } from '@myrte/ui';

export function WaitlistNotice(): JSX.Element {
  return (
    <div className="legal-notice">
      <ul className="small">
        <li>
          <b>Qui :</b> Axel Momper, pour un mémoire de MBA2 EPITECH (mail@axel-momper.fr).
        </li>
        <li>
          <b>Pourquoi :</b> vous prévenir de l’ouverture de la bêta et de l’étude. Base légale :
          votre consentement.
        </li>
        <li>
          <b>Quoi :</b> votre adresse e-mail, et si vous le souhaitez votre intérêt pour l’étude.
          Rien n’est relié à vos réponses de l’étude.
        </li>
        <li>
          <b>Combien de temps :</b> jusqu’à votre désinscription (lien dans chaque message), au plus
          30 jours après le message d’ouverture.
        </li>
        <li>
          <b>Vos droits :</b> accès, effacement, retrait à tout moment sans justification,
          réclamation auprès de la CNIL.
        </li>
      </ul>
      <details className="more">
        <summary>
          <ShieldCheckIcon className="ic" size={18} /> Lire la notice complète
        </summary>
        <div className="legal small">
          <p>
            <b>Qui traite votre adresse ?</b> Axel Momper, particulier à titre non professionnel,
            dans le cadre d’un mémoire de MBA2 EPITECH. Contact : mail@axel-momper.fr.
          </p>
          <p>
            <b>Pourquoi et sur quelle base ?</b> Pour vous envoyer un message quand l’étude s’ouvre.
            Base légale : votre consentement (RGPD art. 6.1.a). Indiquer si l’étude vous intéresse
            est facultatif et sans effet sur votre inscription.
          </p>
          <p>
            <b>Quelles données ?</b> Votre adresse e-mail, la source du formulaire, votre réponse
            facultative sur l’étude, la version de cette notice et la date de votre consentement.
          </p>
          <p>
            <b>Qui les reçoit ?</b> Axel Momper. Supabase (hébergement de la base, à Francfort),
            Resend (envoi du message d’ouverture, trace conservée 30 jours aux États-Unis), Netlify
            (formulaire de secours si la base ne répond pas, avec transfert hors Union européenne
            encadré par des clauses contractuelles types). Aucune revente, aucun traceur
            publicitaire.
          </p>
          <p>
            <b>Combien de temps ?</b> Jusqu’à votre désinscription (via le lien présent dans chaque
            message, l’adresse est alors supprimée immédiatement de notre base), ou au plus tard 30
            jours après le message d’ouverture.
          </p>
          <p>
            <b>Vos droits.</b> Accès, rectification, effacement, retrait du consentement à tout
            moment sans justification, limitation, opposition. Écrire à mail@axel-momper.fr ;
            réponse sous un mois. Réclamation possible auprès de la CNIL (cnil.fr).
          </p>
        </div>
      </details>
    </div>
  );
}
