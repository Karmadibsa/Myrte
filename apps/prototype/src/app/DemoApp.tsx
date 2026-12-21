/* La vraie application, dans son cadre : mêmes écrans et mêmes styles que ceux des participants,
   avec des données fictives. Le cadre garde ses propres styles et sa propre largeur, donc la vue
   téléphone montre exactement la version téléphone. */
import { useEffect, useRef, useState, type JSX } from 'react';
import { sendFeedback } from '../feedback/send-feedback';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import {
  DEMO_APP_PATH,
  announceFrameLoaded,
  demoWindow,
  eventOf,
  feedbackOf,
  frameName,
  isDemoMessage,
  presetTheme,
  startPath,
} from './demo-frame';
import { useMyrte } from './model';

const NOTES: Readonly<Record<string, string>> = {
  '/connexion': 'Démo : invente une adresse et un mot de passe, tout est accepté.',
  '/inscription':
    'Démo : invente une adresse et un mot de passe. Aucun e-mail n’est envoyé, connecte-toi juste après.',
};

export function DemoApp({ persona }: { persona: ActivePersonaId }): JSX.Element {
  const { ui, setUi, emit, path, setPath, toast } = useMyrte();
  const [src] = useState(() => {
    presetTheme(ui.theme);
    return `${DEMO_APP_PATH}${startPath(persona)}`;
  });
  const uiRef = useRef(ui);
  uiRef.current = ui;

  useEffect(() => {
    const onMessage = (event: MessageEvent): void => {
      if (event.origin !== window.location.origin || event.source !== demoWindow()) return;
      if (!isDemoMessage(event.data)) return;
      const { name, args } = event.data;
      if (name === 'route') setPath(String(args.path));
      else if (name === 'theme') setUi({ theme: args.theme === 'dark' ? 'dark' : 'light' });
      else if (name === 'submit_feedback_report')
        void sendFeedback(feedbackOf(event.data), uiRef.current).then((delivery) => {
          if (delivery === 'local-only')
            toast('Pas de réseau : ton retour est gardé sur cet appareil.');
          emit('feedback.sent');
        });
      else {
        const found = eventOf(event.data);
        if (found) emit(found.event, found.detail);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [emit, setPath, setUi, toast]);

  useEffect(() => {
    presetTheme(ui.theme);
    const frame = demoWindow();
    if (frame?.document.documentElement.dataset.theme !== ui.theme)
      frame?.myrteDemo?.theme(ui.theme);
  }, [ui.theme]);

  const note = NOTES[path];
  return (
    <div className="demo-app">
      <iframe
        name={frameName(persona)}
        src={src}
        title="Application Myrte, données fictives"
        onLoad={announceFrameLoaded}
      />
      {note ? (
        <p className="demo-note" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}
