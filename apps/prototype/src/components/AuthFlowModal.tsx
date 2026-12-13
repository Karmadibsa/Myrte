import { useEffect, useId, useRef, useState, type FormEvent, type JSX } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRightIcon,
  Button,
  Card,
  CheckCircleIcon,
  LockIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  XIcon,
} from '@myrte/ui';
import type { LegalDocTabId } from './LegalDocsModal';
import { useDialogFocusTrap } from '../utils/a11y-hooks';

export type AuthModalMode = 'signin' | 'signup' | 'forgot' | 'reset' | 'change_password';

export interface AuthFlowModalProps {
  open: boolean;
  mode: AuthModalMode;
  defaultEmail?: string;
  onChangeMode: (next: AuthModalMode) => void;
  onClose: () => void;
  onSignedIn: (email: string) => void;
  onSignedUp: (payload: { firstName: string; lastName: string; email: string }) => void;
  onPasswordChanged?: () => void;
  onContinueDemoAxel: () => void;
  onOpenLegalDoc: (doc: LegalDocTabId) => void;
}

export function AuthFlowModal({
  open,
  mode,
  defaultEmail = 'camille.demo@exemple.fr',
  onChangeMode,
  onClose,
  onSignedIn,
  onSignedUp,
  onPasswordChanged,
  onContinueDemoAxel,
  onOpenLegalDoc,
}: AuthFlowModalProps): JSX.Element | null {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('myrte-demo-2027');
  const [firstName, setFirstName] = useState('Camille');
  const [lastName, setLastName] = useState('Laurent');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [isAdult, setIsAdult] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const preserveNextStatusRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const emailId = useId();
  const passId = useId();
  const firstId = useId();
  const lastId = useId();

  useDialogFocusTrap(open, dialogRef, onClose);

  useEffect(() => {
    setErrorMessage(null);
    if (preserveNextStatusRef.current) {
      preserveNextStatusRef.current = false;
    } else {
      setStatusMessage(null);
    }
    if (mode !== 'forgot') {
      setForgotSent(false);
    }
    if (mode === 'change_password' || mode === 'reset') {
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [mode, open]);

  if (!open) return null;

  const handleSignInSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Merci d’indiquer un e-mail et un mot de passe.');
      return;
    }
    onSignedIn(email.trim());
    onClose();
  };

  const handleSignUpSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!firstName.trim()) {
      setErrorMessage('Merci d’indiquer votre prénom (ou un pseudonyme).');
      return;
    }
    if (!signupEmail.includes('@')) {
      setErrorMessage('Merci d’indiquer une adresse e-mail valide.');
      return;
    }
    if (signupPassword.length < 10) {
      setErrorMessage('Le mot de passe doit contenir au moins 10 caractères.');
      return;
    }
    if (!isAdult) {
      setErrorMessage('L’accès à Myrte est réservé aux personnes majeures (18+).');
      return;
    }
    onSignedUp({
      firstName: firstName.trim(),
      lastName: lastName.trim() || 'M.',
      email: signupEmail.trim(),
    });
    onClose();
  };

  const handleForgotSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!email.includes('@')) {
      setErrorMessage('Merci d’indiquer votre adresse e-mail.');
      return;
    }
    setErrorMessage(null);
    setForgotSent(true);
  };

  const handleResetSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (newPassword.length < 10) {
      setErrorMessage('Le nouveau mot de passe doit contenir au moins 10 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setErrorMessage(null);
    setPassword(newPassword);
    setNewPassword('');
    setConfirmPassword('');
    onPasswordChanged?.();
    if (mode === 'change_password') {
      setStatusMessage('Mot de passe mis à jour avec succès sur votre compte.');
      return;
    }
    preserveNextStatusRef.current = true;
    setStatusMessage('Mot de passe mis à jour. Vous pouvez maintenant vous connecter.');
    onChangeMode('signin');
  };

  const modal = (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer la fenêtre d'accès"
        onClick={onClose}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card"
        as="section"
        aria-label="Authentification Myrte"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              {mode === 'signup' ? <UserPlusIcon size={18} /> : <LockIcon size={18} />}
              <h2 id="auth-modal-title" className="proto-modal-title">
                {mode === 'signin'
                  ? 'Se connecter à Myrte'
                  : mode === 'signup'
                    ? 'Créer un compte Myrte'
                    : mode === 'forgot'
                      ? 'Mot de passe oublié'
                      : mode === 'change_password'
                        ? 'Modifier mon mot de passe'
                        : 'Définir un nouveau mot de passe'}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={16} />}
              aria-label="Fermer la fenêtre de connexion"
              onClick={onClose}
            >
              Fermer
            </Button>
          </div>

          <div className="proto-modal-body">
            {statusMessage ? (
              <div className="proto-callout proto-callout--success" role="status">
                <div className="proto-inline-label">
                  <CheckCircleIcon size={16} />
                  <span>{statusMessage}</span>
                </div>
              </div>
            ) : null}

            {errorMessage ? (
              <div className="proto-inline-error" role="alert">
                {errorMessage}
              </div>
            ) : null}

            {mode === 'signin' ? (
              <form className="proto-stack-sm" onSubmit={handleSignInSubmit}>
                <div className="proto-field">
                  <label htmlFor={emailId} className="proto-field__label">
                    Adresse e-mail
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    className="proto-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="proto-field">
                  <label htmlFor={passId} className="proto-field__label">
                    Mot de passe
                  </label>
                  <input
                    id={passId}
                    type="password"
                    autoComplete="current-password"
                    className="proto-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <div className="proto-inline-between">
                  <button
                    type="button"
                    className="proto-link-action"
                    onClick={() => onChangeMode('forgot')}
                  >
                    Mot de passe oublié ?
                  </button>
                  <button
                    type="button"
                    className="proto-link-action"
                    onClick={() => onChangeMode('signup')}
                  >
                    Créer un compte
                  </button>
                </div>

                <div className="proto-actions-row proto-mt-2">
                  <Button type="submit" variant="primary" icon={<ArrowRightIcon size={16} />}>
                    Se connecter
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      onContinueDemoAxel();
                      onClose();
                    }}
                  >
                    Explorer directement (Axel démo)
                  </Button>
                </div>
              </form>
            ) : null}

            {mode === 'signup' ? (
              <form className="proto-stack-sm" onSubmit={handleSignUpSubmit}>
                <p className="proto-card-text">
                  Votre compte personnel reste strictement séparé de la participation facultative à
                  l’étude pilote de 4 semaines.
                </p>

                <div className="proto-two-cols">
                  <div className="proto-field">
                    <label htmlFor={firstId} className="proto-field__label">
                      Prénom *
                    </label>
                    <input
                      id={firstId}
                      type="text"
                      className="proto-input"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div className="proto-field">
                    <label htmlFor={lastId} className="proto-field__label">
                      Nom ou initiale
                    </label>
                    <input
                      id={lastId}
                      type="text"
                      className="proto-input"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="proto-field">
                  <label htmlFor={`${emailId}-up`} className="proto-field__label">
                    Adresse e-mail *
                  </label>
                  <input
                    id={`${emailId}-up`}
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    className="proto-input"
                    placeholder="prenom.nom@exemple.fr"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                  />
                </div>

                <div className="proto-field">
                  <label htmlFor={`${passId}-up`} className="proto-field__label">
                    Mot de passe (10 caractères minimum) *
                  </label>
                  <input
                    id={`${passId}-up`}
                    type="password"
                    autoComplete="new-password"
                    className="proto-input"
                    placeholder="Minimum 10 caractères"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                  />
                  <span className="proto-history-meta">
                    Longueur actuelle : {signupPassword.length} / 10 caractères minimum
                  </span>
                </div>

                <label className="proto-check-row">
                  <input
                    type="checkbox"
                    checked={isAdult}
                    onChange={(e) => setIsAdult(e.target.checked)}
                  />
                  <span>Je certifie être majeur(e) (18 ans ou plus).</span>
                </label>

                <div className="proto-callout proto-callout--info">
                  <div className="proto-inline-label">
                    <ShieldCheckIcon size={16} />
                    <span>E-mail n°1 : confirmation sécurisée avant accès à l’onboarding J0.</span>
                  </div>
                  <div className="proto-legal-inline-links proto-mt-2">
                    <button
                      type="button"
                      className="proto-link-action"
                      onClick={() => onOpenLegalDoc('privacy')}
                    >
                      Confidentialité
                    </button>
                    <button
                      type="button"
                      className="proto-link-action"
                      onClick={() => onOpenLegalDoc('terms')}
                    >
                      CGU
                    </button>
                    <button
                      type="button"
                      className="proto-link-action"
                      onClick={() => onOpenLegalDoc('notice')}
                    >
                      Notice étude
                    </button>
                  </div>
                </div>

                <div className="proto-modal-footer">
                  <Button type="button" variant="ghost" onClick={() => onChangeMode('signin')}>
                    Déjà un compte ?
                  </Button>
                  <Button type="submit" variant="primary" icon={<ArrowRightIcon size={16} />}>
                    Créer et démarrer J0
                  </Button>
                </div>
              </form>
            ) : null}

            {mode === 'forgot' ? (
              <form className="proto-stack-sm" onSubmit={handleForgotSubmit}>
                <p className="proto-card-text">
                  Entrez votre adresse e-mail : si un compte existe, un lien temporaire de
                  réinitialisation vous est envoyé (réponse neutre anti-énumération).
                </p>
                <div className="proto-field">
                  <label htmlFor={`${emailId}-forgot`} className="proto-field__label">
                    Adresse e-mail
                  </label>
                  <input
                    id={`${emailId}-forgot`}
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    className="proto-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {forgotSent ? (
                  <div className="proto-callout proto-callout--success" role="status">
                    <p className="proto-card-text">
                      Si un compte est associé à <strong>{email}</strong>, un e-mail contenant un
                      lien valable 1 heure vient d’être envoyé.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="proto-mt-2"
                      onClick={() => onChangeMode('reset')}
                    >
                      Simuler le clic sur le lien reçu
                    </Button>
                  </div>
                ) : null}
                <div className="proto-modal-footer">
                  <Button type="button" variant="ghost" onClick={() => onChangeMode('signin')}>
                    Retour connexion
                  </Button>
                  <Button type="submit" variant="primary">
                    Envoyer le lien
                  </Button>
                </div>
              </form>
            ) : null}

            {mode === 'reset' || mode === 'change_password' ? (
              <form className="proto-stack-sm" onSubmit={handleResetSubmit}>
                <div className="proto-field">
                  <label htmlFor={`${passId}-new`} className="proto-field__label">
                    Nouveau mot de passe (10 caractères min.)
                  </label>
                  <input
                    id={`${passId}-new`}
                    type="password"
                    autoComplete="new-password"
                    className="proto-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="proto-field">
                  <label htmlFor={`${passId}-confirm`} className="proto-field__label">
                    Confirmer le mot de passe
                  </label>
                  <input
                    id={`${passId}-confirm`}
                    type="password"
                    autoComplete="new-password"
                    className="proto-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <div className="proto-modal-footer">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      mode === 'change_password' ? onClose() : onChangeMode('signin')
                    }
                  >
                    {mode === 'change_password' && statusMessage ? 'Fermer' : 'Annuler'}
                  </Button>
                  <Button type="submit" variant="primary">
                    Enregistrer le mot de passe
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      </Card>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
