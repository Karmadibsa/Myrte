import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { serverKey } from '../_shared/server-key.ts';

// Worker serveur à serveur : vide la file `private.email_outbox` via Resend.
// Configuration (secrets de fonction, jamais côté navigateur) :
//   RESEND_API_KEY, EMAIL_FROM (ex. « Myrte <no-reply@votre-domaine.fr> »),
//   APP_BASE_URL (ex. https://app.votre-domaine.fr), ADMIN_BASE_URL (site admin), ADMIN_FEEDBACK_EMAIL,
//   NOTIFICATION_WORKER_SECRET (même secret que send-notifications).

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = serverKey();
const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';
const emailFrom = Deno.env.get('EMAIL_FROM') ?? '';
const appBaseUrl = (Deno.env.get('APP_BASE_URL') ?? '').replace(/\/+$/, '');
// L'admin est un site à part : sans cette adresse, l'e-mail de retour part sans bouton.
const adminBaseUrl = (Deno.env.get('ADMIN_BASE_URL') ?? '').replace(/\/+$/, '');
const adminFeedbackEmail = Deno.env.get('ADMIN_FEEDBACK_EMAIL') ?? '';
const workerSecret = Deno.env.get('NOTIFICATION_WORKER_SECRET') ?? '';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Claimed = {
  email_id: string;
  claim_token: string;
  kind:
    'circle_invite' | 'study_milestone' | 'feedback_admin' | 'waitlist_open' | 'inactivity_warning';
  recipient: string | null;
  payload: Record<string, unknown>;
};

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function layout(body: string, button?: { href: string; label: string }): string {
  const cta = button
    ? `<p style="margin:0 0 24px"><a href="${esc(button.href)}" style="display:inline-block;padding:14px 24px;background:#4727a8;color:#ffffff;text-decoration:none;border-radius:12px;font-size:16px">${esc(button.label)}</a></p>`
    : '';
  return `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;background:#f6f4fb;font-family:-apple-system,'Segoe UI',Arial,sans-serif;color:#1d1a2b"><table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px"><tr><td><p style="margin:0 0 16px;font-size:20px;font-weight:600;color:#4727a8">Myrte</p>${body}${cta}</td></tr></table></body></html>`;
}

function p(text: string): string {
  return `<p style="margin:0 0 16px;font-size:16px;line-height:1.5">${text}</p>`;
}

function render(item: Claimed): { to: string; subject: string; html: string } | null {
  if (item.kind === 'feedback_admin') {
    if (!adminFeedbackEmail) return null;
    const d = item.payload;
    return {
      to: adminFeedbackEmail,
      subject: `Myrte : ${d.kind === 'bug' ? 'bug' : 'idée'} (${esc(d.severity)})`,
      html: layout(
        p(`<strong>${esc(d.category)}</strong> sur <code>${esc(d.route_path)}</code>`) +
          p(esc(d.summary)),
        adminBaseUrl ? { href: `${adminBaseUrl}/retours`, label: 'Ouvrir les retours' } : undefined,
      ),
    };
  }
  if (!item.recipient) return null;
  if (item.kind === 'study_milestone') {
    return {
      to: item.recipient,
      subject: 'Ton point d’étape Myrte est disponible',
      html: layout(
        p('Ton point d’étape de 4 minutes est disponible dans Myrte.') +
          p('Tu peux y répondre quand tu veux pendant la fenêtre ouverte. Aucune obligation.'),
        { href: `${appBaseUrl}/etude`, label: 'Ouvrir Myrte' },
      ),
    };
  }
  if (item.kind === 'inactivity_warning') {
    const deleteOn = String(item.payload.delete_on ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deleteOn)) return null;
    const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(
      new Date(`${deleteOn}T00:00:00Z`),
    );
    return {
      to: item.recipient,
      subject: 'Ton compte Myrte sera bientôt supprimé',
      html: layout(
        p('Tu n’as pas ouvert Myrte depuis environ onze mois.') +
          p(
            `Nous ne gardons pas les comptes inactifs plus d’un an : le tien sera supprimé avec tes données à partir du <strong>${esc(date)}</strong>.`,
          ) +
          p(
            'Pour le garder, ouvre simplement Myrte et connecte-toi avant cette date. Tu peux aussi y télécharger tes données. Sinon, tu n’as rien à faire.',
          ) +
          p(
            'Si tu participes à l’étude, tes réponses restent sous un code, sans ton compte ni tes phrases libres, jusqu’à la date annoncée dans la notice.',
          ),
        { href: appBaseUrl, label: 'Ouvrir Myrte' },
      ),
    };
  }
  if (item.kind === 'waitlist_open') {
    const unsubscribe = String(item.payload.token ?? '');
    if (!/^[0-9a-f-]{36}$/.test(unsubscribe)) return null;
    return {
      to: item.recipient,
      subject: 'Les inscriptions à Myrte sont ouvertes',
      html: layout(
        p('Tu étais sur la liste d’attente de Myrte : les inscriptions sont maintenant ouvertes.') +
          p('Tu peux créer ton compte quand tu veux. Aucune obligation.') +
          `<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#5b5670">Tu ne veux plus recevoir de message ? <a href="${esc(`${appBaseUrl}/liste-attente/quitter#token=${unsubscribe}`)}" style="color:#4727a8">Quitter la liste d’attente</a>.</p>`,
        { href: `${appBaseUrl}/inscription`, label: 'Créer mon compte' },
      ),
    };
  }
  const token = String(item.payload.token ?? '');
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const inviter = esc(item.payload.inviter_name ?? 'Un proche');
  return {
    to: item.recipient,
    subject: `${String(item.payload.inviter_name ?? 'Un proche').slice(0, 40)} t’invite sur Myrte`,
    html: layout(
      p(`${inviter} t’invite à rejoindre son Cercle sur Myrte, pour bouger à son rythme.`) +
        p(
          'Ce lien est personnel et ne fonctionne qu’une fois. Si tu ne connais pas cette personne, ignore ce message.',
        ),
      { href: `${appBaseUrl}/cercle#invite=${token}`, label: 'Rejoindre le Cercle' },
    ),
  };
}

async function timingSafeSecretEquals(provided: string | null, expected: string): Promise<boolean> {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]).then((hashes) => hashes.map((h) => new Uint8Array(h)));
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  }
  if (!(await timingSafeSecretEquals(request.headers.get('x-myrte-worker-secret'), workerSecret))) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !emailFrom || !appBaseUrl) {
    return new Response('Worker not configured', { status: 503 });
  }

  const { data: enqueued, error: enqueueError } = await supabase.rpc(
    'enqueue_study_milestone_emails',
  );
  if (enqueueError) return Response.json({ error: 'enqueue_failed' }, { status: 500 });

  // Purge de la liste d'attente (0118) à chaque passage du worker ; sans effet tant
  // qu'aucune adresse n'a été prévenue depuis plus longtemps que la durée de conservation.
  await supabase.rpc('purge_waitlist');

  const { data: items, error: claimError } = await supabase.rpc('claim_email_outbox', {
    p_limit: 20,
  });
  if (claimError) return Response.json({ error: 'claim_failed' }, { status: 500 });

  const summary = {
    enqueuedStudy: Number(enqueued ?? 0),
    claimed: 0,
    sent: 0,
    retried: 0,
    failed: 0,
    stopped: null as string | null,
  };

  for (const item of (items ?? []) as Claimed[]) {
    summary.claimed += 1;
    const message = render(item);
    let success = false;
    let errorCode: string | null = null;
    let retryable = false;

    if (!message) {
      errorCode = 'not_deliverable';
    } else {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': item.email_id,
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [message.to],
            subject: message.subject,
            html: message.html,
          }),
        });
        success = response.ok;
        if (!success) {
          errorCode = `resend_${response.status}`;
          // Clé refusée, domaine non vérifié ou quota du jour atteint : le problème vient du service,
          // pas de cet e-mail. On s'arrête sans consommer d'essai ; la file rend ces lignes
          // après 10 minutes et l'envoi reprend quand le service répond.
          if ([401, 403, 429].includes(response.status)) {
            summary.stopped = errorCode;
            break;
          }
          retryable = response.status >= 500;
        }
      } catch {
        errorCode = 'resend_unreachable';
        retryable = true;
      }
    }

    const { data: status } = await supabase.rpc('complete_email_outbox', {
      p_email_id: item.email_id,
      p_claim_token: item.claim_token,
      p_success: success,
      p_error_code: errorCode,
      p_retryable: retryable,
    });
    if (status === 'sent') summary.sent += 1;
    else if (status === 'pending') summary.retried += 1;
    else summary.failed += 1;
  }

  return Response.json(summary);
});
