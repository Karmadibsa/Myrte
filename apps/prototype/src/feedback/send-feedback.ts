/* Envoi d'un retour « Bug ou idée ? » : fichier local en local, Netlify Forms en ligne,
   et toujours une copie dans le navigateur (lue par la vue chercheur, onglet Tests). */
import type { DemoFeedback } from '../app/demo-frame';
import type { UiState } from '../app/model';
import {
  encodeNetlifyFormBody,
  saveFeedbackRecord,
  type SubmittedFeedbackRecord,
} from './feedback-types';

/* Niveaux du formulaire de l'application. */
const SEVERITY: Readonly<Record<string, string>> = {
  blocking: 'Bloquant',
  annoying: 'Gênant',
  minor: 'Mineur',
};
const APP_VERSION = 'maquette-v5.0';

export async function sendFeedback(
  feedback: DemoFeedback,
  ui: UiState,
): Promise<SubmittedFeedbackRecord['deliveryStatus']> {
  const severity =
    feedback.kind === 'bug' ? (SEVERITY[feedback.severity] ?? feedback.severity) : 'Idée';
  const fields = {
    'bot-field': '',
    feedback_type: feedback.kind,
    title: feedback.title,
    description: feedback.message,
    details: '',
    severity,
    tester_name: '',
    target_screen: feedback.screen,
    target_type: feedback.category,
    target_label: feedback.element,
    target_selector: '',
    target_rect: '',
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
  };
  const record: SubmittedFeedbackRecord = {
    id: `fb-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    deliveryStatus: 'local-only',
    feedback_type: feedback.kind,
    title: fields.title,
    description: fields.description,
    details: '',
    severity,
    target_screen: fields.target_screen,
    target_type: fields.target_type,
    target_label: fields.target_label,
    target_breadcrumb: `${fields.target_screen} → ${fields.target_label}`,
    viewport_mode: fields.viewport_mode,
    theme: ui.theme,
    persona: ui.persona,
    app_version: fields.app_version,
  };
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  try {
    const response = local
      ? await fetch('/__local-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'feedback', record }),
        })
      : await fetch('/__forms.html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encodeNetlifyFormBody(fields),
        });
    const accepted =
      response.ok &&
      (!local || (response.headers.get('content-type') ?? '').includes('application/json'));
    if (accepted) record.deliveryStatus = local ? 'local-file' : 'netlify';
  } catch {
    /* hors ligne : la copie du navigateur reste la source */
  }
  saveFeedbackRecord(record);
  return record.deliveryStatus;
}
