/* Pages de compte et de courrier de la maquette (CDC §10.2, §16.1) : mot de passe oublié de bout
   en bout, changement de mot de passe, aperçu des 4 e-mails de Myrte, pages légales.
   Aucun e-mail n'est envoyé et aucun mot de passe n'est gardé : chaque écran le dit. */
import { useState, type JSX, type ReactNode } from 'react';
import {
  ActionButton,
  FormGroup,
  InlineNotice,
  MyrteFlower,
  SegmentedControl,
  Sheet,
  TextFieldRow,
} from '@myrte/ui';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Bandeau « ça ne marche pas dans la maquette, et c'est normal ». */
export function DemoNotice({
  title = 'Simulé dans la maquette',
  children,
}: {
  title?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <InlineNotice tone="info" title={title}>
      {children}
    </InlineNotice>
  );
}

/* ---------- Mot de passe : règles et saisie ---------- */

export function passwordProblems(pwd: string, confirm: string): string[] {
  const out: string[] = [];
  if (pwd.length < 12) out.push('12 caractères au minimum');
  if (!/[a-zà-ÿ]/.test(pwd) || !/[A-ZÀ-Ý]/.test(pwd)) out.push('une majuscule et une minuscule');
  if (!/\d/.test(pwd)) out.push('un chiffre');
  if (confirm && pwd !== confirm) out.push('les deux saisies identiques');
  return out;
}

function NewPasswordFields({
  pwd,
  confirm,
  setPwd,
  setConfirm,
}: {
  pwd: string;
  confirm: string;
  setPwd: (v: string) => void;
  setConfirm: (v: string) => void;
}): JSX.Element {
  const problems = passwordProblems(pwd, confirm);
  return (
    <FormGroup
      footer={
        pwd
          ? problems.length
            ? `Il manque : ${problems.join(', ')}.`
            : 'Ce mot de passe convient.'
          : 'Au moins 12 caractères, avec majuscule, minuscule et chiffre.'
      }
    >
      <TextFieldRow
        id="np-new"
        label="Nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        value={pwd}
        onChange={setPwd}
      />
      <TextFieldRow
        id="np-confirm"
        label="Même mot de passe, encore une fois"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />
    </FormGroup>
  );
}

/* ---------- Mot de passe oublié : e-mail → boîte de réception → nouveau mot de passe ---------- */

type ForgotStep = 'ask' | 'sent' | 'mail' | 'reset' | 'done';

export function ForgotPasswordFlow({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: () => void;
}): JSX.Element {
  const [step, setStep] = useState<ForgotStep>('ask');
  const [email, setEmail] = useState(initialEmail);
  const [err, setErr] = useState('');
  const [pwd, setPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [open, setOpen] = useState(false);
  const valid = passwordProblems(pwd, confirm).length === 0 && confirm.length > 0;

  if (step === 'ask')
    return (
      <form
        className="stack"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!EMAIL.test(email.trim())) {
            setErr('Cette adresse ne semble pas valide.');
            return;
          }
          setErr('');
          setStep('sent');
        }}
      >
        <h1 className="h1">Mot de passe oublié</h1>
        <p className="lead">
          Indique ton adresse : on t’envoie un lien pour en choisir un nouveau.
        </p>
        <FormGroup>
          <TextFieldRow
            id="fp-email"
            label="Ton e-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            {...(err ? { error: err } : {})}
          />
        </FormGroup>
        <ActionButton variant="primary" size="l" type="submit">
          Envoyer le lien
        </ActionButton>
        <button type="button" className="link" onClick={onBack}>
          Retour à la connexion
        </button>
      </form>
    );

  if (step === 'sent')
    return (
      <div className="stack">
        <h1 className="h1">Regarde ta boîte mail</h1>
        <p className="lead">
          Si un compte existe pour cette adresse, un lien de réinitialisation vient de partir. Il
          reste valable une heure. Pense à regarder dans les courriers indésirables.
        </p>
        <DemoNotice>
          Aucun e-mail n’est réellement envoyé : c’est normal. Pour tester la suite, ouvre l’e-mail
          que tu aurais reçu.
        </DemoNotice>
        <ActionButton variant="primary" size="l" onClick={() => setStep('mail')}>
          Voir l’e-mail reçu
        </ActionButton>
        <button type="button" className="link" onClick={onBack}>
          Retour à la connexion
        </button>
      </div>
    );

  if (step === 'mail')
    return (
      <div className="stack">
        <EmailCard mail={EMAILS[0]!} email={email.trim()} onLink={() => setStep('reset')} />
        <button type="button" className="link" onClick={onBack}>
          Retour à la connexion
        </button>
      </div>
    );

  if (step === 'reset')
    return (
      <form
        className="stack"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) setStep('done');
        }}
      >
        <h1 className="h1">Nouveau mot de passe</h1>
        <p className="lead">Choisis-en un que tu n’utilises nulle part ailleurs.</p>
        <NewPasswordFields pwd={pwd} confirm={confirm} setPwd={setPwd} setConfirm={setConfirm} />
        <DemoNotice>
          Rien n’est enregistré : ce que tu tapes ici disparaît à la fermeture.
        </DemoNotice>
        <ActionButton variant="primary" size="l" type="submit" disabled={!valid}>
          Enregistrer le mot de passe
        </ActionButton>
      </form>
    );

  return (
    <div className="stack">
      <MyrteFlower size={40} anim="enter" />
      <h1 className="h1">C’est fait.</h1>
      <p className="lead">
        Ton mot de passe est changé. Pour ta sécurité, les autres appareils sont déconnectés.
      </p>
      <ActionButton variant="primary" size="l" onClick={onBack}>
        Me connecter
      </ActionButton>
      <button type="button" className="link" onClick={() => setOpen(true)}>
        Que se passe-t-il si le lien a expiré ?
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} kicker="Aide" title="Lien expiré">
        <p>
          Un lien dure une heure et ne sert qu’une fois. S’il a expiré, demande-en un nouveau depuis
          l’écran de connexion : l’ancien devient inutilisable.
        </p>
      </Sheet>
    </div>
  );
}

/* ---------- Changer mon mot de passe (Profil) ---------- */

export function PasswordSheet({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}): JSX.Element {
  const [current, setCurrent] = useState('');
  const [pwd, setPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const valid = current.length > 0 && passwordProblems(pwd, confirm).length === 0 && !!confirm;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Sécurité"
      title="Changer mon mot de passe"
      footer={
        <ActionButton
          variant="primary"
          size="l"
          disabled={!valid}
          onClick={() => {
            setCurrent('');
            setPwd('');
            setConfirm('');
            onDone();
          }}
        >
          Enregistrer
        </ActionButton>
      }
    >
      <FormGroup>
        <TextFieldRow
          id="pw-current"
          label="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={setCurrent}
        />
      </FormGroup>
      <NewPasswordFields pwd={pwd} confirm={confirm} setPwd={setPwd} setConfirm={setConfirm} />
      <DemoNotice>
        Dans la vraie appli, un e-mail te prévient du changement. Ici, rien n’est envoyé ni gardé.
      </DemoNotice>
    </Sheet>
  );
}

/* ---------- Les 4 e-mails de Myrte (CDC §16.1) ---------- */

export interface MailModel {
  id: string;
  label: string;
  subject: string;
  preheader: string;
  body: string[];
  cta: string;
  foot: string;
}

export const EMAILS: readonly MailModel[] = [
  {
    id: 'auth',
    label: 'Mot de passe et confirmation',
    subject: 'Choisis un nouveau mot de passe pour Myrte',
    preheader: 'Ce lien est valable une heure.',
    body: [
      'Bonjour,',
      'Tu as demandé à changer ton mot de passe. Touche le bouton ci-dessous pour en choisir un nouveau. Le lien est valable une heure et ne sert qu’une fois.',
      'Tu n’as rien demandé ? Ignore ce message : ton mot de passe actuel reste valable.',
    ],
    cta: 'Choisir un nouveau mot de passe',
    foot: 'E-mail de sécurité, envoyé uniquement à ta demande.',
  },
  {
    id: 'invite',
    label: 'Invitation au Cercle',
    subject: 'Marie t’invite à rejoindre son Cercle sur Myrte',
    preheader: 'Une demande d’ami est déjà prête.',
    body: [
      'Bonjour,',
      'Marie utilise Myrte pour garder son rythme sportif et aimerait t’avoir dans son Cercle. Ton lien pré-remplit la demande : rien n’est activé sans ton accord.',
      'Myrte, ce n’est ni classement ni pression : un Plan B pour chaque séance, et des proches qui encouragent.',
    ],
    cta: 'Voir l’invitation',
    foot: 'Marie t’a invité(e) en le demandant explicitement. Tu ne recevras pas d’autre message sans ton accord.',
  },
  {
    id: 'milestone',
    label: 'Point d’étape de l’étude',
    subject: 'Ton point d’étape de 4 minutes est disponible',
    preheader: 'Quand tu veux, sans urgence.',
    body: [
      'Bonjour,',
      'Ton point à deux semaines est ouvert dans Myrte. Il prend environ 4 minutes, il n’y a ni bonne ni mauvaise réponse, et tu peux le reprendre plus tard.',
      'Ce message n’est envoyé qu’aux personnes qui participent à l’étude. Tu peux t’en retirer à tout moment depuis ton profil.',
    ],
    cta: 'Ouvrir Myrte',
    foot: 'Un seul rappel par jalon, jamais de relance quotidienne.',
  },
  {
    id: 'feedback',
    label: 'Bug ou idée (pour l’équipe)',
    subject: 'Nouveau retour testeur : une idée sur « Aujourd’hui → Carte séance »',
    preheader: 'Écran, élément visé et message.',
    body: [
      'Un testeur vient d’envoyer une idée.',
      'Écran : Aujourd’hui. Élément : Carte séance → J’ai bougé. Vue : téléphone, thème clair.',
      '« J’aurais aimé voir le Plan B avant de valider. »',
    ],
    cta: 'Ouvrir dans la console chercheur',
    foot: 'Envoyé à l’équipe uniquement. Aucune donnée personnelle saisie n’est jointe.',
  },
];

export function EmailCard({
  mail,
  email,
  onLink,
}: {
  mail: MailModel;
  email: string;
  onLink?: () => void;
}): JSX.Element {
  return (
    <article className="mail" aria-label={`Aperçu de l’e-mail : ${mail.subject}`}>
      <header className="mail-head">
        <p className="mail-meta">
          <span>De</span> Myrte
        </p>
        <p className="mail-meta">
          <span>À</span> {email || 'ton adresse'}
        </p>
        <h2 className="mail-subject">{mail.subject}</h2>
        <p className="mail-pre">{mail.preheader}</p>
      </header>
      <div className="mail-body">
        <div className="mail-brand">
          <MyrteFlower size={28} />
          <b>Myrte</b>
        </div>
        {mail.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <button type="button" className="mail-cta" onClick={onLink}>
          {mail.cta}
        </button>
        <p className="mail-foot">{mail.foot}</p>
      </div>
    </article>
  );
}

export function EmailPreviewSheet({
  open,
  onClose,
  email,
}: {
  open: boolean;
  onClose: () => void;
  email: string;
}): JSX.Element {
  const [id, setId] = useState(EMAILS[0]!.id);
  const mail = EMAILS.find((m) => m.id === id) ?? EMAILS[0]!;
  return (
    <Sheet open={open} onClose={onClose} kicker="Courriers" title="Les 4 e-mails de Myrte" wide>
      <p className="lead">
        Myrte n’envoie que quatre sortes d’e-mails, jamais de rappel quotidien ni de message
        culpabilisant.
      </p>
      <DemoNotice>Ce sont des aperçus : la maquette n’envoie aucun e-mail.</DemoNotice>
      <FormGroup title="Choisir un e-mail" titleAs="h3">
        {EMAILS.map((m) => (
          <button
            key={m.id}
            type="button"
            className="mail-pick"
            aria-pressed={m.id === id}
            onClick={() => setId(m.id)}
          >
            {m.label}
          </button>
        ))}
      </FormGroup>
      <EmailCard mail={mail} email={email} />
    </Sheet>
  );
}

/* ---------- Pages légales ---------- */

type LegalTab = 'legal' | 'privacy' | 'study' | 'cookies';
const LEGAL_TABS = [
  { id: 'legal', label: 'Mentions' },
  { id: 'privacy', label: 'Données' },
  { id: 'study', label: 'Étude' },
  { id: 'cookies', label: 'Cookies' },
] as const;

const LEGAL: Record<LegalTab, { title: string; paras: string[] }> = {
  legal: {
    title: 'Mentions légales',
    paras: [
      'Myrte est un projet de recherche mené dans le cadre d’un MBA2 à EPITECH. Responsable de publication : Axel Momper.',
      'La maquette est hébergée sur Netlify. L’application réelle utilisera Supabase, hébergé dans l’Union européenne.',
      'Contact : via le bouton « Bug ou idée ? » ou par e-mail depuis la page d’accueil.',
    ],
  },
  privacy: {
    title: 'Confidentialité et données',
    paras: [
      'Dans la maquette, toutes les données sont fictives et restent dans ton navigateur. Rien n’est envoyé à un serveur, sauf ce que tu choisis d’envoyer : un retour « Bug ou idée ? », tes réponses de test ou ton adresse pour la liste d’attente.',
      'Poids et mensurations sont des données de santé : privés par défaut, masqués, jamais visibles par tes amis.',
      'Tes droits : accès, rectification, effacement, limitation, portabilité (export JSON ou CSV dans ton profil), et réclamation auprès de la CNIL.',
    ],
  },
  study: {
    title: 'Notice de l’étude',
    paras: [
      'L’étude dure quatre semaines et elle est facultative. Elle cherche à savoir si un Plan B préparé à l’avance et des séances adaptées aident à tenir un rythme sportif.',
      'Si tu acceptes, quelques questionnaires courts te sont proposés (à l’arrivée, vers J14, vers J28). Tes réponses sont pseudonymisées (P01, P02…) avant toute analyse.',
      'Tu peux te retirer en un geste depuis ton profil, sans justification. L’application reste à toi.',
    ],
  },
  cookies: {
    title: 'Cookies et stockage',
    paras: [
      'Myrte n’utilise aucun cookie publicitaire ni de mesure d’audience tierce.',
      'Le stockage local du navigateur sert uniquement à garder ta session et tes données fictives sur cet appareil. Tu peux tout effacer avec « Remettre à zéro ».',
    ],
  },
};

export function LegalSheet({
  open,
  onClose,
  initial = 'legal',
}: {
  open: boolean;
  onClose: () => void;
  initial?: LegalTab;
}): JSX.Element {
  const [tab, setTab] = useState<LegalTab>(initial);
  const page = LEGAL[tab];
  return (
    <Sheet open={open} onClose={onClose} kicker="Informations" title={page.title}>
      <SegmentedControl label="Page" options={LEGAL_TABS} value={tab} onChange={setTab} />
      {page.paras.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </Sheet>
  );
}
