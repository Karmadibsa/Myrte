import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ActionButton, MyrteFlower } from '@myrte/ui';

/** Trois idées avant de créer un compte (décision d'Axel du 20/12/2026). */
const SLIDES = [
  {
    title: 'Vous prévoyez votre semaine',
    text: 'Vous choisissez vos séances, les jours et les durées. Myrte les garde en vue.',
    state: 'Prévue',
  },
  {
    title: 'Un imprévu ? Votre Plan B prend le relais',
    text: 'Une version courte, préparée à l’avance. Elle compte comme une séance faite.',
    state: 'Plan B',
  },
  {
    title: 'Vos proches vous soutiennent, personne n’est classé',
    text: 'Le cercle est facultatif. On voit qui a bougé, pas qui est premier.',
    state: 'Faite',
  },
] as const;

export function WelcomePage() {
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const current = SLIDES[slide]!;
  const last = slide === SLIDES.length - 1;
  return (
    <section className="auth" aria-labelledby="welcome-title">
      <MyrteFlower size={48} />
      <p className="auth-fine" aria-label="Progression">
        {slide + 1} sur {SLIDES.length}
      </p>
      <p className="prose" aria-hidden="true">
        <b>Course à pied · 45 min</b> · {current.state}
      </p>
      <h1 id="welcome-title">{current.title}</h1>
      <p className="auth-lead" aria-live="polite">
        {current.text}
      </p>
      <div className="auth-links">
        {slide > 0 ? (
          <ActionButton type="button" variant="secondary" onClick={() => setSlide(slide - 1)}>
            Retour
          </ActionButton>
        ) : (
          <Link to="/connexion" state={location.state}>
            Déjà inscrit ? Se connecter
          </Link>
        )}
        <ActionButton
          type="button"
          variant="primary"
          onClick={() =>
            last ? navigate('/inscription', { state: location.state }) : setSlide(slide + 1)
          }
        >
          {last ? 'Créer mon compte' : 'Suivant'}
        </ActionButton>
      </div>
    </section>
  );
}
