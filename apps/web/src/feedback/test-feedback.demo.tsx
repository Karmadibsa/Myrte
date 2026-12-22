import { useState } from 'react';
import { useLocation } from 'react-router';
import { BugIcon } from '@myrte/ui';
import { useAuth } from '../auth/AuthProvider';
import { ElementPicker } from './ElementPicker';
import { WebBugIdeaModal } from './WebBugIdeaModal';

/** « Bug ou idée ? » de la maquette : sélection de l'élément, formulaire, envoi (CDC §14). */
export function TestFeedback() {
  const { user } = useAuth();
  const location = useLocation();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickedPath, setPickedPath] = useState<string | null>(null);

  return (
    <>
      {user ? (
        <button
          type="button"
          className="web-bug-btn"
          aria-label="Bug ou idée ?"
          onClick={() => {
            setPickedPath(null);
            setPicking(true);
          }}
        >
          <BugIcon className="ic" size={16} />
          <span className="web-bug-long">Bug ou idée ?</span>
          <span className="web-bug-short">Idée ?</span>
        </button>
      ) : null}
      {picking ? (
        <ElementPicker
          routePath={location.pathname}
          onPick={(path) => {
            setPickedPath(path);
            setPicking(false);
            setFeedbackOpen(true);
          }}
          onCancel={() => setPicking(false)}
        />
      ) : null}
      <WebBugIdeaModal
        open={feedbackOpen}
        elementPath={pickedPath}
        routePath={location.pathname}
        onClose={() => setFeedbackOpen(false)}
      />
    </>
  );
}
