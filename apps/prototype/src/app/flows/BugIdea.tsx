/* « Bug ou idée ? » (CDC §14) : 1. sélection visuelle de l'élément (contour orange, clic intercepté,
   Échap), 2. formulaire léger avec le chemin Écran → Zone → Élément, 3. contexte d'interface seulement
   (jamais ce que la personne a saisi), 4. aperçu et confirmation, puis envoi Netlify Forms + copie locale. */
import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import {
  BugIcon,
  ChevronDownIcon,
  ChoiceChips,
  DownloadIcon,
  LightbulbIcon,
  Sheet,
} from '@myrte/ui';
import {
  BUG_SEVERITY_OPTIONS,
  anonymizeFeedbackText,
  clearFeedbackHistory,
  detectSensitivePii,
  encodeNetlifyFormBody,
  exportFeedbackHistoryJson,
  loadFeedbackHistory,
  saveFeedbackRecord,
  type BugSeverity,
  type FeedbackKind,
  type SubmittedFeedbackRecord,
} from '../../feedback/feedback-types';
import { useMyrte } from '../model';

const APP_VERSION = 'maquette-v4.0';

export interface Target {
  screen: string;
  zone: string;
  element: string;
  rect: string;
}

const CHROME_TEXT_SELECTOR =
  'button, a, summary, [role="button"], [role="tab"], [role="option"], [role="switch"], h1, h2, h3';

export function describe(el: Element, root: Element): Target {
  const screen =
    el.closest('[data-feedback-screen]')?.getAttribute('data-feedback-screen') ?? 'Application';
  const zoneEl = el.closest('[data-myrte-label]');
  const zone = zoneEl?.getAttribute('data-myrte-label') ?? 'Écran';
  const tag = el.tagName.toLowerCase();
  const r = el.getBoundingClientRect();
  const rr = root.getBoundingClientRect();
  const rect = `${Math.round(r.left - rr.left)},${Math.round(r.top - rr.top)} ${Math.round(r.width)}×${Math.round(r.height)}`;

  if (el.closest('[data-myrte-private]')) {
    return { screen, zone, element: 'Zone privée', rect };
  }

  let element: string;
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    const labelSpan = el.closest('label')?.querySelector(':scope > span');
    const safeSpan =
      labelSpan && !labelSpan.closest('[data-myrte-private]')
        ? labelSpan.textContent?.replace(/\s+/g, ' ').trim()
        : undefined;
    const raw =
      el.getAttribute('data-myrte-label') ??
      safeSpan ??
      el.getAttribute('aria-label') ??
      'sans nom';
    element = `Champ « ${raw.slice(0, 50)} »`;
  } else {
    const own = el.closest(CHROME_TEXT_SELECTOR) ?? el;
    const staticLabel =
      own.getAttribute('data-myrte-label') ??
      own.getAttribute('aria-label') ??
      own.getAttribute('title');
    if (staticLabel?.trim()) {
      element = staticLabel.replace(/\s+/g, ' ').trim().slice(0, 60);
    } else if (own.matches(CHROME_TEXT_SELECTOR) && !own.closest('[data-myrte-private]')) {
      const txt = (own.textContent ?? '').replace(/\s+/g, ' ').trim();
      element = txt ? txt.slice(0, 60) : `${zone} (${own.tagName.toLowerCase()})`;
    } else {
      element = zone !== 'Écran' ? `${zone} (${tag})` : tag;
    }
  }
  return { screen, zone, element, rect };
}

export function BugIdea({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): JSX.Element | null {
  const { ui, persona, emit } = useMyrte();
  const anchor = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<'select' | 'form' | 'preview' | 'sent'>('select');
  const [hover, setHover] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [title, setTitle] = useState('');
  const [msg, setMsg] = useState('');
  const [severity, setSeverity] = useState<BugSeverity>('annoying');
  const [name, setName] = useState('');
  const [delivery, setDelivery] = useState<
    SubmittedFeedbackRecord['deliveryStatus'] | 'sending' | 'error'
  >('sending');
  const [history, setHistory] = useState<SubmittedFeedbackRecord[]>(() => loadFeedbackHistory());

  const reset = useCallback(() => {
    setMode('select');
    setHover(null);
    setTarget(null);
    setTitle('');
    setMsg('');
  }, []);
  const close = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  useEffect(() => {
    if (!open || mode !== 'select') return undefined;
    const root = anchor.current?.closest('.mv-app');
    if (!root) return undefined;
    const ignore = (el: Element | null): boolean =>
      !el || Boolean(el.closest('[data-feedback-ignore]'));
    const over = (e: PointerEvent): void => {
      const el = e.target as Element;
      if (ignore(el)) return setHover(null);
      const box = (
        el.closest('button, a, input, textarea, [data-myrte-label], h1, h2, li') ?? el
      ).getBoundingClientRect();
      const rr = root.getBoundingClientRect();
      setHover({ x: box.left - rr.left, y: box.top - rr.top, w: box.width, h: box.height });
    };
    const click = (e: MouseEvent): void => {
      const el = e.target as Element;
      if (ignore(el)) return;
      e.preventDefault();
      e.stopPropagation();
      setTarget(describe(el, root));
      setMode('form');
    };
    const key = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
    };
    root.addEventListener('pointerover', over as EventListener);
    root.addEventListener('click', click as EventListener, true);
    window.addEventListener('keydown', key);
    /* Signale le mode sélection au suivi des tests : ces touchers ne sont pas des zones inertes. */
    document.documentElement.dataset.fbSelect = '1';
    return () => {
      delete document.documentElement.dataset.fbSelect;
      root.removeEventListener('pointerover', over as EventListener);
      root.removeEventListener('click', click as EventListener, true);
      window.removeEventListener('keydown', key);
    };
  }, [open, mode, close]);

  const fields = (): Record<string, string> => ({
    'bot-field': '',
    feedback_type: kind,
    title: title.trim(),
    description: msg.trim(),
    details: '',
    severity:
      kind === 'bug' ? (BUG_SEVERITY_OPTIONS.find((o) => o.id === severity)?.label ?? '') : 'Idée',
    tester_name: name.trim(),
    target_screen: target?.screen ?? 'Application',
    target_type: target ? target.zone : 'general',
    target_label: target?.element ?? 'Pas d’élément précis',
    target_selector: '',
    target_rect: target?.rect ?? '',
    click_point: '',
    screenshot_included: 'Non',
    viewport_mode:
      ui.viewport === 'phone'
        ? 'Téléphone 390×844'
        : `Ordinateur ${window.innerWidth}×${window.innerHeight}`,
    theme: ui.theme,
    persona: ui.persona,
    diagnostics_summary: '',
    app_version: `${APP_VERSION} · ${ui.edition}`,
  });

  const send = async (): Promise<void> => {
    setMode('sent');
    setDelivery('sending');
    const f = fields();
    const base: SubmittedFeedbackRecord = {
      id: `fb-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      deliveryStatus: 'local-only',
      feedback_type: kind,
      title: f.title!,
      description: f.description!,
      details: '',
      severity: f.severity!,
      ...(f.tester_name ? { tester_name: f.tester_name } : {}),
      target_screen: f.target_screen!,
      target_type: f.target_type!,
      target_label: f.target_label!,
      target_breadcrumb: `${f.target_screen} → ${f.target_type} → ${f.target_label}`,
      viewport_mode: f.viewport_mode!,
      theme: ui.theme,
      persona: ui.persona === 'admin' ? 'admin' : persona,
      app_version: f.app_version!,
    };
    let status: SubmittedFeedbackRecord['deliveryStatus'] = 'local-only';
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
    try {
      if (local) {
        const r = await fetch('/__local-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'feedback', record: base }),
        });
        if (r.ok && (r.headers.get('content-type') ?? '').includes('application/json')) {
          status = 'local-file';
        }
      } else {
        const r = await fetch('/__forms.html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encodeNetlifyFormBody(f),
        });
        if (r.ok) status = 'netlify';
      }
    } catch {
      status = 'local-only';
    }
    setHistory(saveFeedbackRecord({ ...base, deliveryStatus: status }));
    setDelivery(status);
    emit('feedback.sent');
  };

  if (!open) return <span ref={anchor} hidden />;

  if (mode === 'select')
    return (
      <>
        <span ref={anchor} hidden />
        <div
          className="fb-bar fade"
          data-feedback-ignore="true"
          role="dialog"
          aria-label="Bug ou idée : sélection"
        >
          <BugIcon className="ic" size={20} />
          <p>
            <b>Touche l’élément concerné.</b> <span>Rien ne se déclenche pendant ce mode.</span>
          </p>
          <button type="button" className="btn soft" onClick={() => setMode('form')}>
            Pas d’élément précis
          </button>
          <button type="button" className="btn line" onClick={close}>
            Annuler
          </button>
        </div>
        {hover ? (
          <div
            className="fb-outline"
            style={{ left: hover.x - 3, top: hover.y - 3, width: hover.w + 6, height: hover.h + 6 }}
            aria-hidden="true"
          />
        ) : null}
      </>
    );

  const pii = detectSensitivePii(`${title}\n${msg}`);
  const hasPii = pii.hasEmail || pii.hasPhone;
  const piiBanner = hasPii ? (
    <div className="note warn pii-warn" role="status">
      <p>
        Ton message semble contenir un e-mail ou un numéro. Retire-le ou masque-le avant d’envoyer.
      </p>
      <button
        type="button"
        className="btn soft"
        onClick={() => {
          setTitle((t) => anonymizeFeedbackText(t));
          setMsg((m) => anonymizeFeedbackText(m));
        }}
      >
        Masquer automatiquement
      </button>
    </div>
  ) : null;

  const crumb = target
    ? `${target.screen} → ${target.zone} → ${target.element}`
    : 'Retour général, sans élément précis';
  const f = mode === 'preview' ? fields() : null;
  return (
    <>
      <span ref={anchor} hidden />
      <div data-feedback-ignore="true">
        <Sheet
          open
          onClose={close}
          kicker="Bug ou idée ?"
          title={
            mode === 'sent'
              ? 'Merci !'
              : mode === 'preview'
                ? 'Vérifie avant d’envoyer'
                : 'Ton retour'
          }
          footer={
            mode === 'form' ? (
              <>
                <button type="button" className="btn soft" onClick={() => setMode('select')}>
                  Choisir un autre élément
                </button>
                <button
                  type="button"
                  className="btn now"
                  disabled={!msg.trim()}
                  onClick={() => setMode('preview')}
                >
                  Aperçu
                </button>
              </>
            ) : mode === 'preview' ? (
              <>
                <button type="button" className="btn soft" onClick={() => setMode('form')}>
                  Modifier
                </button>
                <button type="button" className="btn now" onClick={() => void send()}>
                  Envoyer
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn soft" onClick={reset}>
                  Un autre retour
                </button>
                <button type="button" className="btn" onClick={close}>
                  Fermer
                </button>
              </>
            )
          }
        >
          {mode === 'form' ? (
            <>
              <p className="crumb">{crumb}</p>
              <ChoiceChips
                options={[
                  { id: 'bug', label: 'Un bug', icon: <BugIcon className="ic" size={16} /> },
                  {
                    id: 'idea',
                    label: 'Une idée',
                    icon: <LightbulbIcon className="ic" size={16} />,
                  },
                ]}
                value={kind}
                onChange={(v) => setKind((v as FeedbackKind) ?? 'idea')}
                label="Type de retour"
              />
              <label className="field">
                <span>Titre court (facultatif)</span>
                <input
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="field">
                <span>{kind === 'bug' ? 'Que s’est-il passé ?' : 'Ton idée'}</span>
                <textarea
                  className="input"
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  maxLength={1200}
                  data-autofocus
                />
                <small>Tu peux dicter. N’écris ni mail, ni téléphone, ni donnée de santé.</small>
              </label>
              {piiBanner}
              <details className="more">
                <summary>
                  <ChevronDownIcon className="ic" size={18} /> Préciser (facultatif)
                </summary>
                <div>
                  {kind === 'bug' ? (
                    <ChoiceChips
                      options={BUG_SEVERITY_OPTIONS}
                      value={severity}
                      onChange={(v) => setSeverity((v as BugSeverity) ?? 'annoying')}
                      label="Gravité"
                    />
                  ) : null}
                  <label className="field">
                    <span>Ton prénom (pour te remercier)</span>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                      autoComplete="given-name"
                    />
                  </label>
                </div>
              </details>
            </>
          ) : mode === 'preview' && f ? (
            <>
              <p className="lead">
                Voici exactement ce qui sera envoyé. Aucune donnée saisie dans l’application n’est
                jointe.
              </p>
              {piiBanner}
              <dl className="preview">
                <dt>Type</dt>
                <dd>{kind === 'bug' ? 'Bug' : 'Idée'}</dd>
                <dt>Élément</dt>
                <dd>{crumb}</dd>
                {f.title ? (
                  <>
                    <dt>Titre</dt>
                    <dd>{f.title}</dd>
                  </>
                ) : null}
                <dt>Message</dt>
                <dd>{f.description}</dd>
                <dt>Contexte</dt>
                <dd>
                  {f.viewport_mode} · thème {f.theme === 'dark' ? 'soir' : 'clair'} · profil de démo{' '}
                  {f.persona} · {f.app_version}
                </dd>
              </dl>
            </>
          ) : (
            <>
              <p className="note ok" role="status">
                {delivery === 'sending'
                  ? 'Envoi en cours…'
                  : delivery === 'netlify'
                    ? 'Reçu. Axel lira ton retour.'
                    : delivery === 'local-file'
                      ? 'Enregistré dans .local-feedback (mode local).'
                      : 'Pas de réseau : gardé sur cet appareil. Tu peux l’exporter.'}
              </p>
              <details className="more">
                <summary>
                  <ChevronDownIcon className="ic" size={18} /> Mes retours envoyés ({history.length}
                  )
                </summary>
                <div>
                  <ul className="rows">
                    {history.slice(0, 8).map((h) => (
                      <li key={h.id}>
                        {h.feedback_type === 'bug' ? (
                          <BugIcon className="ic" size={18} />
                        ) : (
                          <LightbulbIcon className="ic" size={18} />
                        )}
                        <span>
                          <b>{h.title || h.description.slice(0, 50)}</b>
                          <small className="muted block">{h.target_breadcrumb}</small>
                        </span>
                        <span className="tag">
                          {h.deliveryStatus === 'netlify' ? 'Envoyé' : 'Local'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn soft"
                      disabled={!history.length}
                      onClick={() => {
                        const blob = new Blob([exportFeedbackHistoryJson(history)], {
                          type: 'application/json',
                        });
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = 'myrte-retours.json';
                        a.click();
                        URL.revokeObjectURL(a.href);
                      }}
                    >
                      <DownloadIcon className="ic" size={16} /> Exporter en JSON
                    </button>
                    {history.length ? (
                      <button
                        type="button"
                        className="btn line"
                        onClick={() => {
                          clearFeedbackHistory();
                          setHistory([]);
                        }}
                      >
                        Effacer l’historique local
                      </button>
                    ) : null}
                  </div>
                </div>
              </details>
            </>
          )}
        </Sheet>
      </div>
    </>
  );
}
