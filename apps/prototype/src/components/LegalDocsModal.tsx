import { useRef, type JSX } from 'react';
import { createPortal } from 'react-dom';
import {
  Button,
  Card,
  CrosshairIcon,
  FileTextIcon,
  HelpCircleIcon,
  LockIcon,
  ShieldCheckIcon,
  XIcon,
} from '@myrte/ui';
import { useDialogFocusTrap, useTablistKeyDown } from '../utils/a11y-hooks';

export type LegalDocTabId = 'mentions' | 'privacy' | 'terms' | 'notice' | 'help';

export interface LegalDocsModalProps {
  open: boolean;
  activeDoc: LegalDocTabId;
  onChangeDoc: (next: LegalDocTabId) => void;
  onClose: () => void;
  onStartBugFeedback: () => void;
}

const DOC_TABS: readonly { id: LegalDocTabId; label: string }[] = [
  { id: 'mentions', label: 'Mentions légales' },
  { id: 'privacy', label: 'Confidentialité' },
  { id: 'terms', label: 'CGU' },
  { id: 'notice', label: 'Notice étude' },
  { id: 'help', label: 'Aide / FAQ' },
];

export function LegalDocsModal({
  open,
  activeDoc,
  onChangeDoc,
  onClose,
  onStartBugFeedback,
}: LegalDocsModalProps): JSX.Element | null {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);
  const handleTabKeyDown = useTablistKeyDown(
    DOC_TABS.map((t) => t.id),
    activeDoc,
    onChangeDoc,
  );

  if (!open) return null;

  const modal = (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer la fenêtre d'information"
        onClick={onClose}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card proto-modal-card--wide"
        as="section"
        aria-label="Documents légaux, notice d'étude et aide Myrte"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-doc-modal-title"
        >
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              {activeDoc === 'help' ? <HelpCircleIcon size={18} /> : <FileTextIcon size={18} />}
              <h2 id="legal-doc-modal-title" className="proto-modal-title">
                {DOC_TABS.find((t) => t.id === activeDoc)?.label ?? 'Informations Myrte'}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={16} />}
              aria-label="Fermer les informations"
              onClick={onClose}
            >
              Fermer
            </Button>
          </div>

          <div className="proto-legal-tabs" role="tablist" aria-label="Rubriques d'information">
            {DOC_TABS.map((tab) => {
              const active = activeDoc === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`legal-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`legal-panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  className={`proto-chip ${active ? 'proto-chip--active' : ''}`.trim()}
                  onKeyDown={handleTabKeyDown}
                  onClick={() => onChangeDoc(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            id={`legal-panel-${activeDoc}`}
            role="tabpanel"
            aria-labelledby={`legal-tab-${activeDoc}`}
            className="proto-modal-body"
          >
            {activeDoc === 'mentions' ? (
              <div className="proto-legal-article">
                <p className="proto-card-text">
                  Conformément à l’article 6 de la loi n° 2004-575 du 21 juin 2004 (LCEN), voici les
                  informations d’édition et d’hébergement de l’application <strong>Myrte</strong>.
                </p>
                <div className="proto-legal-block">
                  <h3>1. Éditeur (personne physique non professionnelle)</h3>
                  <ul className="proto-clean-list">
                    <li>
                      <strong>Nom :</strong> Axel Momper — projet académique MBA2 EPITECH (à but non
                      lucratif, sans publicité ni revente de données)
                    </li>
                    <li>
                      <strong>Domaine cible :</strong> <code>https://myrte-app.axel-momper.fr</code>
                    </li>
                    <li>
                      <strong>Contact :</strong>{' '}
                      <a href="mailto:momper.axel.99@gmail.com">momper.axel.99@gmail.com</a>
                    </li>
                    <li>
                      <strong>Coordonnées postales &amp; téléphone :</strong> communiqués aux
                      hébergeurs Netlify et Supabase conformément à l’art. 6 III-2 LCEN.
                    </li>
                  </ul>
                </div>
                <div className="proto-legal-block">
                  <h3>2. Hébergement et infrastructure</h3>
                  <ul className="proto-clean-list">
                    <li>
                      <strong>Interface Web &amp; formulaires :</strong> Netlify, Inc. (San
                      Francisco, CA, USA — transfert encadré par DPA et Clauses Contractuelles Types
                      UE).
                    </li>
                    <li>
                      <strong>Base de données &amp; authentification :</strong> Supabase, Inc. —
                      instance provisionnée dans l’Union européenne (Paris / Francfort).
                    </li>
                  </ul>
                </div>
                <div className="proto-legal-block">
                  <h3>3. Finalité non médicale</h3>
                  <p className="proto-card-text">
                    Myrte est un outil personnel d’organisation sportive et de suivi de régularité.
                    Il ne constitue en aucun cas un dispositif médical ni un avis de santé.
                  </p>
                </div>
              </div>
            ) : null}

            {activeDoc === 'privacy' ? (
              <div className="proto-legal-article">
                <div className="proto-callout proto-callout--info">
                  <div className="proto-inline-label">
                    <ShieldCheckIcon size={16} />
                    <strong>
                      Aucune publicité, aucun traceur tiers, aucune géolocalisation GPS.
                    </strong>
                  </div>
                </div>
                <div className="proto-legal-block">
                  <h3>1. Responsable du traitement</h3>
                  <p className="proto-card-text">
                    Axel Momper — contact RGPD dédié :{' '}
                    <a href="mailto:momper.axel.99@gmail.com">momper.axel.99@gmail.com</a> (réponse
                    sous 1 mois maximum).
                  </p>
                </div>
                <div className="proto-legal-block">
                  <h3>2. Traitements, bases légales et durées dissociées</h3>
                  <ul className="proto-clean-list">
                    <li>
                      <strong>Compte &amp; journal de séances :</strong> exécution du service (art.
                      6.1.b RGPD). Conservé tant que le compte est actif, ou supprimé après 12 mois
                      d’inactivité / sur simple demande.
                    </li>
                    <li>
                      <strong>Suivi corporel privé (poids kg / mensurations cm) :</strong>{' '}
                      consentement explicite facultatif et révocable à tout moment (art. 9.2.a
                      RGPD), jamais partagé aux tiers ni calculé en IMC médical.
                    </li>
                    <li>
                      <strong>Participation à l’étude pilote 4 semaines :</strong> consentement
                      explicite séparé (art. 6.1.a &amp; 9.2.a). Pseudonymisation dès l’export (
                      <code>P01..P15</code>), conservé 6 mois après soutenance ou 12 mois après
                      clôture.
                    </li>
                    <li>
                      <strong>Cache hors-ligne local :</strong> maximal 7 jours dans le navigateur,
                      purgé automatiquement à la déconnexion.
                    </li>
                  </ul>
                </div>
                <div className="proto-legal-block">
                  <h3>3. Vos droits (art. 15 à 22 RGPD)</h3>
                  <p className="proto-card-text">
                    Accès, rectification, portabilité (export JSON/CSV dans Profil), retrait
                    indépendant de l’étude et suppression définitive du compte en autonomie. En cas
                    de désaccord, réclamation possible auprès de la CNIL (cnil.fr).
                  </p>
                </div>
              </div>
            ) : null}

            {activeDoc === 'terms' ? (
              <div className="proto-legal-article">
                <div className="proto-legal-block">
                  <h3>1. Objet et caractère non médical</h3>
                  <p className="proto-card-text">
                    Myrte accompagne la régularité physique via la planification flexible (Plan B)
                    et le soutien entre proches choisis. En cas de douleur ou de doute physique,
                    consultez un professionnel de santé et privilégiez le « Repos choisi ».
                  </p>
                </div>
                <div className="proto-legal-block">
                  <h3>2. Indépendance Compte / Étude</h3>
                  <p className="proto-card-text">
                    L’utilisation de Myrte n’impose jamais de participer à l’étude académique. Vous
                    pouvez vous retirer de l’étude tout en conservant votre compte personnel intact.
                  </p>
                </div>
                <div className="proto-legal-block">
                  <h3>3. Règles du Cercle &amp; Modération</h3>
                  <p className="proto-card-text">
                    Les échanges (messages, photos, commentaires privés ou en salon) reposent sur la
                    bienveillance entre proches. Vous disposez à tout moment d’outils pour retirer
                    un ami, bloquer un compte, cloisonner les commentaires, supprimer une réaction
                    ou signaler un contenu abusif.
                  </p>
                </div>
                <div className="proto-legal-block">
                  <h3>4. Hors-ligne &amp; Suppression</h3>
                  <p className="proto-card-text">
                    Les brouillons hors-ligne restent conservés jusqu’à 7 jours sur votre appareil.
                    Vous pouvez clôturer et effacer définitivement votre compte depuis Profil → Zone
                    danger.
                  </p>
                </div>
              </div>
            ) : null}

            {activeDoc === 'notice' ? (
              <div className="proto-legal-article">
                <div className="proto-callout proto-callout--info">
                  <div className="proto-inline-label">
                    <LockIcon size={16} />
                    <strong>
                      Étude pilote MBA2 EPITECH · Maximum 15 participants adultes volontaires (18+)
                    </strong>
                  </div>
                </div>
                <div className="proto-legal-block">
                  <h3>Objectif scientifique</h3>
                  <p className="proto-card-text">
                    Évaluer sur 4 semaines continues (inclusions jusqu’au 29 mars 2027, clôture 30
                    avril 2027) comment le Plan de secours pré-configuré (Plan B), la lecture
                    transparente des adaptations et le soutien social choisi influencent la tenue
                    d’un rythme physique réel.
                  </p>
                </div>
                <div className="proto-legal-block">
                  <h3>Ce qui est demandé (et facultatif)</h3>
                  <ul className="proto-clean-list">
                    <li>
                      <strong>J0 (2–3 min) :</strong> questionnaire initial T0 intégré à la
                      création.
                    </li>
                    <li>
                      <strong>J14–J18 et J28–J32 (4–6 min) :</strong> bilans de ressenti intégrés (1
                      rappel possible le lendemain ; suivi continu J42+ facultatif ensuite).
                    </li>
                    <li>
                      <strong>Volet E (30 s) :</strong> micro-formulaire sans donnée médicale si
                      l’application reste inutilisée 14 jours.
                    </li>
                  </ul>
                </div>
                <div className="proto-legal-block">
                  <h3>Confidentialité, pseudonymisation &amp; retrait libre</h3>
                  <p className="proto-card-text">
                    Vos données sont pseudonymisées (<code>P01..P15</code>) dans les jeux d’analyse.
                    Vous pouvez vous retirer de l’étude à tout moment depuis{' '}
                    <strong>Profil → Participation à l’étude</strong> : vos questionnaires futurs
                    cessent aussitôt, votre compte reste utilisable et vous choisissez si les
                    réponses déjà saisies doivent être purgées avant publication.
                  </p>
                </div>
              </div>
            ) : null}

            {activeDoc === 'help' ? (
              <div className="proto-legal-article">
                <div className="proto-legal-block">
                  <h3>Questions fréquentes</h3>
                  <ul className="proto-clean-list">
                    <li>
                      <strong>Que devient mon rythme si je choisis « Repos choisi » ?</strong> Le
                      repos choisi est retiré du dénominateur actif : il n’abaisse pas votre taux de
                      tenue hebdomadaire et n’entraîne aucune pénalité.
                    </li>
                    <li>
                      <strong>À quoi sert le Plan B ?</strong> Préparé à froid (ex. 20 min maison),
                      il s’active en 1 clic quand une réunion, la pluie ou la fatigue bloquent la
                      séance prévue.
                    </li>
                    <li>
                      <strong>Pourquoi pas de GPS ni d’import Strava ?</strong> Pour éviter la
                      surveillance de tracés et préserver l’accès à 0 €. Les sorties collectives
                      fonctionnent par ville et rayon manuel.
                    </li>
                    <li>
                      <strong>Comment signaler un bug ou proposer une idée ?</strong> Cliquez sur «
                      Bug / Idée » dans la barre supérieure pour pointer directement l’élément
                      concerné sur l’écran.
                    </li>
                  </ul>
                </div>
                <div className="proto-actions-row">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<CrosshairIcon size={15} />}
                    data-myrte-feedback-ui="true"
                    onClick={() => {
                      onClose();
                      onStartBugFeedback();
                    }}
                  >
                    Signaler un bug ou proposer une idée
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="proto-modal-footer">
            <span className="proto-history-meta">
              Contact : momper.axel.99@gmail.com · myrte-app.axel-momper.fr
            </span>
            <Button variant="primary" size="sm" onClick={onClose}>
              Fermer
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
