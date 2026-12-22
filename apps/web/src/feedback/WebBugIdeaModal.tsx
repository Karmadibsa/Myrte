import { useEffect, useState, type FormEvent } from 'react';
import { usePresence } from '@myrte/ui';
import {
  getMyFeedbackReports,
  submitFeedbackReport,
  type FeedbackKind,
  type FeedbackReportRow,
  type FeedbackSeverity,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import {
  WEB_FEEDBACK_CATEGORIES,
  WEB_FEEDBACK_SEVERITIES,
  FEEDBACK_STEPS_MAX,
  FEEDBACK_SUMMARY_MAX,
  FEEDBACK_TITLE_MAX,
  composeFeedbackSummary,
  guessFeedbackCategory,
  sanitizeRoutePath,
  detectFeedbackPiiWarnings,
  validateFeedbackDraft,
} from './web-feedback';
import { FEEDBACK_DRAFT_KEY as DRAFT_KEY, FEEDBACK_TITLE_KEY as TITLE_KEY } from './draft-storage';

function readStored(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

interface WebBugIdeaModalProps {
  open: boolean;
  routePath: string;
  elementPath?: string | null;
  onClose: () => void;
}

export function WebBugIdeaModal({
  open,
  routePath,
  elementPath = null,
  onClose,
}: WebBugIdeaModalProps) {
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [category, setCategory] = useState<string>(() => guessFeedbackCategory(routePath));
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [severity, setSeverity] = useState<FeedbackSeverity>('annoying');
  // Le brouillon survit à une fermeture accidentelle (même onglet seulement, jamais envoyé).
  const [summary, setSummary] = useState(() => {
    try {
      return sessionStorage.getItem(DRAFT_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [title, setTitle] = useState(() => readStored(TITLE_KEY));
  const [reproduce, setReproduce] = useState('');
  const [step, setStep] = useState<'write' | 'preview'>('write');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [recent, setRecent] = useState<FeedbackReportRow[]>([]);
  const presence = usePresence(open, 220);

  useEffect(() => {
    if (!categoryTouched) setCategory(guessFeedbackCategory(routePath));
  }, [routePath, categoryTouched]);

  useEffect(() => {
    try {
      if (summary) sessionStorage.setItem(DRAFT_KEY, summary);
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // stockage indisponible : le brouillon reste seulement en mémoire
    }
  }, [summary]);

  useEffect(() => {
    try {
      if (title) sessionStorage.setItem(TITLE_KEY, title);
      else sessionStorage.removeItem(TITLE_KEY);
    } catch {
      // stockage indisponible
    }
  }, [title]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);
    setSentMessage(null);
    setStep('write');

    void (async () => {
      try {
        const res = await getMyFeedbackReports(supabase, 5);
        if (!cancelled && !res.error && Array.isArray(res.data)) {
          setRecent(res.data as FeedbackReportRow[]);
        }
      } catch {
        // Non-fatal history read inside feedback drawer
      }
    })();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!presence.mounted) return null;

  // « Comment reproduire » n'a de sens que pour un bug.
  const steps = kind === 'bug' ? reproduce.trim() : '';
  const fullSummary = composeFeedbackSummary(title, summary, steps);
  const piiWarnings = detectFeedbackPiiWarnings(`${summary}\n${steps}`);

  function onPreview(event: FormEvent) {
    event.preventDefault();
    const problem =
      title.trim().length < 3
        ? 'Donnez un titre court à votre retour (au moins 3 caractères).'
        : (validateFeedbackDraft({ kind, routePath, category, severity, summary }) ??
          (fullSummary.length > FEEDBACK_SUMMARY_MAX
            ? `Votre retour est trop long de ${fullSummary.length - FEEDBACK_SUMMARY_MAX} caractères. Raccourcissez-le un peu.`
            : null));
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep('preview');
  }

  async function onSubmit() {
    const validation = validateFeedbackDraft({
      kind,
      routePath,
      category,
      severity,
      summary,
    });
    if (validation) {
      setError(validation);
      return;
    }

    setBusy(true);
    setError(null);
    setSentMessage(null);
    try {
      const result = await submitFeedbackReport(supabase, {
        kind,
        routePath: sanitizeRoutePath(routePath),
        category,
        severity,
        summary: fullSummary,
        metadata: {
          title: title.trim().slice(0, FEEDBACK_TITLE_MAX),
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          ...(elementPath ? { element_path: elementPath.slice(0, 160) } : {}),
        },
      });
      if (result.error) throw result.error;
      const inserted = result.data as FeedbackReportRow | null;
      if (inserted) {
        setRecent((prev) => [inserted, ...prev].slice(0, 5));
      }
      setSummary('');
      setTitle('');
      setReproduce('');
      setStep('write');
      try {
        sessionStorage.removeItem(DRAFT_KEY);
        sessionStorage.removeItem(TITLE_KEY);
      } catch {
        // sans importance
      }
      setSentMessage('Merci ! Votre retour a bien été enregistré.');
    } catch (cause) {
      setError(publicErrorMessage(cause, 'profile'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fb-backdrop" data-presence={presence.state}>
      <button
        type="button"
        className="fb-scrim"
        aria-label="Fermer la fenêtre de retour"
        onClick={() => {
          // Pas de fermeture accidentelle pendant la rédaction.
          if (!summary.trim() && !title.trim()) onClose();
        }}
      />
      <div
        className="fb-dialog"
        data-presence={presence.state}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fb-modal-title"
      >
        <div className="fb-dialog-head">
          <h2 id="fb-modal-title">Bug ou idée ?</h2>
          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Fermer la fenêtre de retour"
          >
            Fermer
          </button>
        </div>

        <p className="muted">
          {elementPath ? (
            <>
              Élément choisi : <strong>{elementPath}</strong>
            </>
          ) : (
            'Aucun élément précis : seul l’écran où vous êtes sera joint.'
          )}
        </p>

        {step === 'preview' ? (
          <div className="fb-form">
            <h3>Vérifiez avant d’envoyer</h3>
            <dl className="fb-preview">
              <dt>Nature</dt>
              <dd>{kind === 'bug' ? 'Un bug' : 'Une idée'}</dd>
              <dt>Titre</dt>
              <dd>{title.trim()}</dd>
              <dt>Message</dt>
              <dd className="fb-preview-body">{summary.trim()}</dd>
              {steps ? (
                <>
                  <dt>Comment reproduire</dt>
                  <dd className="fb-preview-body">{steps}</dd>
                </>
              ) : null}
              <dt>Zone</dt>
              <dd>{category}</dd>
              <dt>Joint automatiquement</dt>
              <dd>
                {elementPath ?? 'Aucun élément précis'} · taille d’écran. Aucune donnée personnelle.
              </dd>
            </dl>
            {error ? <p role="alert">{error}</p> : null}
            {sentMessage ? <p role="status">{sentMessage}</p> : null}
            <div className="fb-actions">
              <button type="button" className="btn-ghost" onClick={() => setStep('write')}>
                Modifier
              </button>
              <button
                type="button"
                className="btn now"
                disabled={busy}
                onClick={() => void onSubmit()}
              >
                {busy ? 'Envoi en cours…' : 'Envoyer le retour'}
              </button>
            </div>
          </div>
        ) : null}

        <form noValidate onSubmit={onPreview} className="fb-form" hidden={step === 'preview'}>
          <fieldset className="fb-fieldset">
            <legend>Nature du retour</legend>
            <div className="fb-pills">
              <button
                type="button"
                className={kind === 'bug' ? 'pill active' : 'pill'}
                aria-pressed={kind === 'bug'}
                onClick={() => {
                  setKind('bug');
                  if (severity === 'suggestion') setSeverity('annoying');
                }}
              >
                Un bug
              </button>
              <button
                type="button"
                className={kind === 'idea' ? 'pill active' : 'pill'}
                aria-pressed={kind === 'idea'}
                onClick={() => {
                  setKind('idea');
                  setSeverity('suggestion');
                }}
              >
                Une idée
              </button>
            </div>
          </fieldset>

          <label className="fb-label">
            <span>Titre court</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FEEDBACK_TITLE_MAX}
              placeholder="Ex. : Bouton Plan B difficile à trouver"
              aria-required="true"
            />
          </label>

          <label className="fb-label">
            <span>Qu’avez-vous remarqué ou qu’est-ce qui aiderait ?</span>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ex. : Sur mobile, j’aimerais pouvoir basculer vers mon Plan B en un geste."
              maxLength={1000}
              aria-required="true"
            />
          </label>

          <details className="more-details">
            <summary>Préciser (facultatif)</summary>
            <fieldset className="fb-fieldset">
              <legend>Zone de l’application</legend>
              <div className="fb-pills">
                {WEB_FEEDBACK_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={category === item ? 'pill active' : 'pill'}
                    aria-pressed={category === item}
                    onClick={() => {
                      setCategory(item);
                      setCategoryTouched(true);
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="fb-fieldset">
              <legend>Gravité</legend>
              <div className="fb-pills">
                {WEB_FEEDBACK_SEVERITIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={severity === item.value ? 'pill active' : 'pill'}
                    aria-pressed={severity === item.value}
                    onClick={() => setSeverity(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {kind === 'bug' ? (
              <label className="fb-label">
                <span>Comment reproduire ?</span>
                <textarea
                  rows={2}
                  value={reproduce}
                  onChange={(e) => setReproduce(e.target.value)}
                  placeholder="Ex. : Ma semaine, puis Semaine suivante, puis retour."
                  maxLength={FEEDBACK_STEPS_MAX}
                />
              </label>
            ) : null}
          </details>

          {piiWarnings.length > 0 ? (
            <div className="fb-warn" role="status">
              {piiWarnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          ) : null}

          {error ? <p role="alert">{error}</p> : null}
          {sentMessage ? <p role="status">{sentMessage}</p> : null}

          <div className="fb-actions">
            <button type="submit" className="btn now">
              Voir l’aperçu
            </button>
          </div>
        </form>

        {recent.length > 0 ? (
          <details className="fb-recent more-details">
            <summary>Mes retours ({recent.length})</summary>
            <ul>
              {recent.map((item) => (
                <li key={item.id}>
                  <strong>{item.kind === 'bug' ? 'Bug' : 'Idée'}</strong> ({item.category}) :{' '}
                  {item.summary}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </div>
  );
}
