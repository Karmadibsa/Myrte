/* Profil (CDC §8.5, §9, §10) : identité, apparence, notifications sobres, confidentialité,
   participation à l'étude (retrait en 1 clic), mes données (portabilité), compte. */
import { useState, type JSX, type MouseEvent } from 'react';
import {
  BellIcon,
  ChoiceChips,
  DownloadIcon,
  FileTextIcon,
  LogOutIcon,
  MoonIcon,
  Sheet,
  Segmented,
  ShieldCheckIcon,
  SunIcon,
  Switch,
  TrashIcon,
} from '@myrte/ui';
import {
  deleteAccountDemo,
  getPersonaStudy,
  reEnrollInStudy,
  signOutDemo,
  updateProfileIdentity,
  withdrawFromStudy,
  type PrototypeStoreState,
} from '../../state/prototype-store';
import { downloadPersonalExportCsv, downloadPersonalExportJson } from '../../utils/personal-export';
import { initials, useMyrte } from '../model';
import { QuestionnaireLauncher } from '../flows/Questionnaires';
import { OptionList } from '@myrte/ui';
import { EmailPreviewSheet, LegalSheet, PasswordSheet } from '../flows/AccountPages';
import {
  askNotificationPermission,
  notificationState,
  showDemoNotification,
} from '../notifications';

export function ProfileScreen(): JSX.Element {
  const { store, persona, apply, ui, setUi, emit, nm, toast } = useMyrte();
  const me = store.profileOverrides[persona];
  const study = getPersonaStudy(store, persona);
  const [pane, setPane] = useState<'alerts' | 'privacy' | 'account'>('alerts');
  const pc = (p: typeof pane): string => `pane${pane === p ? ' on' : ''}`;
  const [editing, setEditing] = useState(false);
  const [dataChoice, setDataChoice] = useState<
    'purge_before_publication' | 'keep_anonymized' | null
  >(null);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [mailsOpen, setMailsOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  const [del, setDel] = useState(false);
  const [notif, setNotif] = useState(notificationState());
  const prefs = store.notificationPrefs;
  const priv = store.privacyDefaults;
  const setPrefs = (patch: Partial<PrototypeStoreState['notificationPrefs']>): void =>
    apply((s) => ({ ...s, notificationPrefs: { ...s.notificationPrefs, ...patch } }));
  const setPriv = (patch: Partial<PrototypeStoreState['privacyDefaults']>): void =>
    apply((s) => ({ ...s, privacyDefaults: { ...s.privacyDefaults, ...patch } }));

  /* Bascule de thème : révélation circulaire ancrée au bouton cliqué. */
  const toggleTheme = (e: MouseEvent<HTMLButtonElement>): void => {
    const next = ui.theme === 'dark' ? 'light' : 'dark';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    emit('theme.changed');
    if (!doc.startViewTransition || reduce) {
      setUi({ theme: next });
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.dataset.vt = 'theme';
    const vt = doc.startViewTransition(() => setUi({ theme: next }));
    void vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        {
          duration: 520,
          easing: 'cubic-bezier(.22,1,.36,1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
      window.setTimeout(() => delete document.documentElement.dataset.vt, 600);
    });
  };

  return (
    <div className="profile">
      <header className="head rv" style={{ ['--i' as string]: 0 }}>
        <div className="who-me">
          <span className="av now big">{initials(`${me.firstName} ${me.lastName}`)}</span>
          <div>
            <h1 className="h1">
              {me.firstName} {me.lastName}
            </h1>
            <p className="lead">
              {me.city} · {me.radiusKm} km · {store.authDemo.email || `${me.handle}@exemple.fr`}
            </p>
          </div>
        </div>
        <button type="button" className="btn soft" onClick={() => setEditing(true)}>
          Modifier
        </button>
      </header>

      <Segmented
        className="only-m rv"
        value={pane}
        onChange={setPane}
        label="Vue du profil"
        options={[
          { id: 'alerts', label: 'Alertes' },
          { id: 'privacy', label: 'Confidentialité' },
          { id: 'account', label: 'Compte' },
        ]}
      />

      <div className="prof-grid" data-defile>
        <section
          className={`glass pad rv ${pc('account')}`}
          style={{ ['--i' as string]: 1 }}
          aria-labelledby="ap"
          data-myrte-label="Apparence"
        >
          <h2 className="h2" id="ap">
            Apparence
          </h2>
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={ui.theme === 'dark'}
            onClick={toggleTheme}
          >
            <span className="txt">
              <b>Thème du soir</b>
              <small>
                {ui.theme === 'dark'
                  ? 'Activé : plus doux pour les yeux le soir'
                  : 'Désactivé : thème clair'}
              </small>
            </span>
            <span className="knob" aria-hidden="true" />
          </button>
          <p className="hint">
            {ui.theme === 'dark' ? (
              <MoonIcon className="ic inline" size={14} />
            ) : (
              <SunIcon className="ic inline" size={14} />
            )}{' '}
            Le même contenu, les mêmes couleurs de sens.
          </p>
        </section>

        <section
          className={`glass pad rv ${pc('alerts')}`}
          style={{ ['--i' as string]: 2 }}
          aria-labelledby="nt"
          data-myrte-label="Notifications"
        >
          <h2 className="h2" id="nt">
            Notifications
          </h2>
          <p className="lead">Trois seulement, jamais de rappel culpabilisant.</p>
          <div className="note">
            <BellIcon className="ic" size={18} />
            {notif === 'granted'
              ? 'Autorisées sur cet appareil.'
              : notif === 'denied'
                ? 'Bloquées dans le navigateur : à réactiver dans ses réglages.'
                : notif === 'unsupported'
                  ? 'Installe Myrte sur l’écran d’accueil pour les recevoir.'
                  : 'Pas encore autorisées.'}
          </div>
          {notif === 'default' ? (
            <button
              type="button"
              className="btn now"
              onClick={async () => {
                setNotif(await askNotificationPermission());
                emit('notif.asked');
              }}
            >
              <BellIcon className="ic" size={18} /> Autoriser les notifications
            </button>
          ) : null}
          <Switch
            checked={prefs.sosCloseFriends}
            onChange={(v) => setPrefs({ sosCloseFriends: v })}
            title="Coups de mou de mes proches"
            hint="Et les mots reçus en retour"
          />
          <Switch
            checked={prefs.sundayWrapUp}
            onChange={(v) => setPrefs({ sundayWrapUp: v })}
            title="Rappel doux du dimanche soir"
            hint="Seulement s’il reste des séances à noter"
          />
          <Switch
            checked={store.emailPrefs.studyMilestones}
            onChange={(v) =>
              apply((s) => ({ ...s, emailPrefs: { ...s.emailPrefs, studyMilestones: v } }))
            }
            title="Points d’étape de l’étude"
            hint="J14, J28, puis toutes les deux semaines"
          />
          <div className="field">
            <span>Heures calmes</span>
            <ChoiceChips
              options={[
                { id: '21:30 - 07:30', label: '21 h 30 → 7 h 30' },
                { id: '22:00 - 08:00', label: '22 h → 8 h' },
                { id: 'off', label: 'Aucune' },
              ]}
              value={prefs.quietHours}
              onChange={(v) => setPrefs({ quietHours: (v as typeof prefs.quietHours) ?? 'off' })}
              label="Heures calmes"
            />
            {prefs.quietHours === 'off' ? null : (
              <div className="steps">
                {(['De', 'À'] as const).map((label, i) => (
                  <label key={label} className="field">
                    <span>{label}</span>
                    <input
                      className="input"
                      type="time"
                      value={prefs.quietHours.split(' - ')[i] ?? ''}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const [from = '21:30', to = '07:30'] = prefs.quietHours.split(' - ');
                        setPrefs({
                          quietHours:
                            i === 0 ? `${e.target.value} - ${to}` : `${from} - ${e.target.value}`,
                        });
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
          {notif === 'granted' ? (
            <button
              type="button"
              className="btn soft"
              onClick={() =>
                void showDemoNotification(
                  nm('Prisca a un coup de mou'),
                  '« Pas la forme ce soir, un mot me ferait du bien »',
                )
              }
            >
              Recevoir une notification de test
            </button>
          ) : null}
        </section>

        <section
          className={`glass pad rv ${pc('privacy')}`}
          style={{ ['--i' as string]: 3 }}
          aria-labelledby="cf"
          data-myrte-label="Confidentialité"
        >
          <h2 className="h2" id="cf">
            Ce que voit ton cercle
          </h2>
          <div className="field">
            <span>Visibilité par défaut de mes séances</span>
            <ChoiceChips
              options={[
                { id: 'private', label: 'Moi seul' },
                { id: 'close_friends', label: 'Amis proches' },
                { id: 'friends', label: 'Tous mes amis' },
              ]}
              value={priv.defaultVisibility}
              onChange={(v) => setPriv({ defaultVisibility: (v as 'private') ?? 'private' })}
              label="Visibilité par défaut"
            />
          </div>
          <Switch
            checked={priv.friendsCanSeeGoals}
            onChange={(v) => setPriv({ friendsCanSeeGoals: v })}
            title="Mes amis voient mes objectifs"
          />
          <Switch
            checked={priv.friendsCanSeePlanB}
            onChange={(v) => setPriv({ friendsCanSeePlanB: v })}
            title="Mes amis voient quand j’active un Plan B"
          />
          <Switch
            checked={priv.closeFriendsCanReceiveSos}
            onChange={(v) => setPriv({ closeFriendsCanReceiveSos: v })}
            title="Mes amis proches reçoivent mes coups de mou"
          />
          <p className="hint">Le poids n’est jamais partagé, quel que soit ce réglage.</p>
        </section>

        <section
          className={`glass pad rv ${pc('privacy')}`}
          style={{ ['--i' as string]: 4 }}
          aria-labelledby="st"
          data-myrte-label="Participation à l'étude"
        >
          <h2 className="h2" id="st">
            L’étude Myrte
          </h2>
          <p className="lead">
            {study.status === 'active'
              ? 'Tu participes à l’étude. Tes réponses sont pseudonymisées (P01, P02…) avant toute analyse.'
              : study.status === 'withdrawn'
                ? 'Tu t’es retiré de l’étude. L’application reste entièrement à toi.'
                : 'Tu utilises Myrte sans participer à l’étude. Aucun questionnaire ne te sera proposé.'}
          </p>
          <p className="tag st-now">
            <ShieldCheckIcon className="ic" size={14} /> Hors étude, rien n’est collecté pour la
            recherche.
          </p>
          {study.status === 'active' ? (
            <>
              <QuestionnaireLauncher />
              <button type="button" className="btn line" onClick={() => setWithdraw(true)}>
                Me retirer de l’étude
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn soft"
              onClick={() =>
                apply((s) => reEnrollInStudy(s, persona), {
                  toast: 'Participation réactivée.',
                  undo: true,
                })
              }
            >
              Rejoindre l’étude
            </button>
          )}
        </section>

        <section
          className={`glass pad rv ${pc('account')}`}
          style={{ ['--i' as string]: 5 }}
          aria-labelledby="dt"
          data-myrte-label="Mes données"
        >
          <h2 className="h2" id="dt">
            Mes données
          </h2>
          <p className="lead">Tout ce que Myrte garde sur toi, dans un fichier.</p>
          <div className="pair">
            <button
              type="button"
              className="btn soft"
              onClick={() => downloadPersonalExportJson(persona, store)}
            >
              <DownloadIcon className="ic" size={16} /> JSON
            </button>
            <button
              type="button"
              className="btn soft"
              onClick={() => downloadPersonalExportCsv(persona, store)}
            >
              <DownloadIcon className="ic" size={16} /> Tableur CSV
            </button>
          </div>
          <details className="more">
            <summary>
              <FileTextIcon className="ic" size={18} /> Mentions et confidentialité
            </summary>
            <div className="legal">
              <p>
                Maquette d’étude MBA2 Epitech. Responsable : Axel Momper. Données fictives, aucun
                serveur : tout reste dans ce navigateur.
              </p>
              <p>
                Version réelle : hébergement Supabase (UE) et Netlify, clauses contractuelles types,
                droits d’accès, de rectification, d’effacement et de réclamation auprès de la CNIL.
              </p>
            </div>
          </details>
        </section>

        <section
          className={`glass pad rv ${pc('account')}`}
          style={{ ['--i' as string]: 6 }}
          aria-labelledby="ac"
          data-myrte-label="Compte"
        >
          <h2 className="h2" id="ac">
            Compte
          </h2>
          <button type="button" className="btn soft wide" onClick={() => setPwdOpen(true)}>
            Changer mon mot de passe
          </button>
          <button type="button" className="btn soft wide" onClick={() => setMailsOpen(true)}>
            Voir les e-mails de Myrte
          </button>
          <button type="button" className="btn soft wide" onClick={() => setLegalOpen(true)}>
            Mentions légales, données et étude
          </button>
          <button
            type="button"
            className="btn soft wide"
            onClick={() => apply((s) => signOutDemo(s), { event: 'auth.signout' })}
          >
            <LogOutIcon className="ic" size={18} /> Me déconnecter
          </button>
          <button type="button" className="btn danger wide" onClick={() => setDel(true)}>
            <TrashIcon className="ic" size={18} /> Supprimer mon compte
          </button>
        </section>
      </div>

      <PasswordSheet
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        onDone={() => {
          setPwdOpen(false);
          toast('Mot de passe changé (simulé : rien n’est gardé).');
        }}
      />
      <EmailPreviewSheet open={mailsOpen} onClose={() => setMailsOpen(false)} email="" />
      <LegalSheet open={legalOpen} onClose={() => setLegalOpen(false)} />
      <IdentitySheet open={editing} onClose={() => setEditing(false)} />
      <Sheet
        open={withdraw}
        onClose={() => setWithdraw(false)}
        kicker="Étude"
        title="Te retirer de l’étude ?"
        footer={
          <>
            <button type="button" className="btn soft" onClick={() => setWithdraw(false)}>
              Rester
            </button>
            <button
              type="button"
              className="btn"
              disabled={!dataChoice}
              onClick={() => {
                if (!dataChoice) return;
                apply((s) => withdrawFromStudy(s, dataChoice, undefined, persona), {
                  toast: 'Retrait enregistré.',
                  undo: true,
                });
                setWithdraw(false);
                setDataChoice(null);
              }}
            >
              Me retirer
            </button>
          </>
        }
      >
        <p className="lead">
          Tu gardes l’application et toutes tes séances. Aucune justification n’est demandée. Une
          seule question : que veux-tu faire des réponses déjà données ?
        </p>
        <OptionList
          label="Mes réponses déjà données"
          value={dataChoice}
          onChange={setDataChoice}
          options={[
            {
              id: 'purge_before_publication',
              label: 'Les supprimer des analyses',
              hint: 'Elles sont retirées avant toute publication.',
            },
            {
              id: 'keep_anonymized',
              label: 'Les garder, anonymisées',
              hint: 'Elles restent utiles à la recherche, sans aucun lien avec toi.',
            },
          ]}
        />
      </Sheet>
      <Sheet
        open={del}
        onClose={() => setDel(false)}
        kicker="Action définitive"
        title="Supprimer ton compte ?"
        footer={
          <>
            <button type="button" className="btn soft" onClick={() => setDel(false)}>
              Annuler
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                apply((s) => deleteAccountDemo(s));
                setDel(false);
              }}
            >
              <TrashIcon className="ic" size={18} /> Supprimer définitivement
            </button>
          </>
        }
      >
        <p className="lead">
          Séances, objectifs, cercle et réponses seront effacés. Cette action ne peut pas être
          annulée.
        </p>
      </Sheet>
    </div>
  );
}

function IdentitySheet({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const me = store.profileOverrides[persona];
  const [first, setFirst] = useState(me.firstName);
  const [last, setLast] = useState(me.lastName);
  const [why, setWhy] = useState(me.whyText);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Profil"
      title="Modifier mon profil"
      footer={
        <button
          type="button"
          className="btn now"
          onClick={() => {
            apply(
              (s) =>
                updateProfileIdentity(s, persona, {
                  firstName: first.trim() || me.firstName,
                  lastName: last.trim(),
                  whyText: why,
                }),
              { toast: 'Profil mis à jour.', undo: true },
            );
            onClose();
          }}
        >
          Enregistrer
        </button>
      }
    >
      <label className="field">
        <span>Prénom</span>
        <input
          className="input"
          value={first}
          onChange={(e) => setFirst(e.target.value)}
          autoComplete="given-name"
        />
      </label>
      <label className="field">
        <span>Nom</span>
        <input
          className="input"
          value={last}
          onChange={(e) => setLast(e.target.value)}
          autoComplete="family-name"
        />
      </label>
      <label className="field">
        <span>Pourquoi je bouge</span>
        <textarea
          className="input"
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          maxLength={160}
        />
        <small>Visible seulement par toi. Il t’est rappelé les semaines difficiles.</small>
      </label>
    </Sheet>
  );
}
