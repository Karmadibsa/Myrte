import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Link } from '../app/Link';
import { StatusMark, UsersIcon } from '@myrte/ui';

/** Trois idées avant de créer un compte (décision d'Axel du 20/12/2026). */
const SLIDES = [
  {
    title: 'Vous prévoyez votre semaine',
    text: 'Vous choisissez vos séances, les jours et les durées. Myrte les garde en vue.',
    kick: 'Jeudi · 18 h',
    duration: '45 min',
    note: 'Prévue',
    mark: 'planned',
  },
  {
    title: 'Un imprévu ? Votre Plan B prend le relais',
    text: 'Une version courte, préparée à l’avance. Elle compte comme une séance faite.',
    kick: 'Jeudi · il pleut',
    duration: '15 min',
    note: 'Plan B',
    mark: 'planb',
  },
  {
    title: 'Vos proches vous soutiennent, personne n’est classé',
    text: 'Le cercle est facultatif. On voit qui a bougé, pas qui est premier.',
    kick: 'Jeudi · c’est fait',
    duration: '15 min',
    note: 'Faite',
    mark: 'done',
  },
] as const;

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

/** Un exemple de séance qui évolue d'un écran à l'autre : prévue, adaptée, puis faite. */
function Scene({ slide }: { slide: number }) {
  const current = SLIDES[slide]!;
  return (
    <div className="ak-scene" data-slide={slide} aria-hidden="true">
      <div className="ak-scene-week">
        {DAYS.map((day, index) => (
          <span key={index} data-on={index === 3}>
            {day}
            <StatusMark state={index === 3 ? current.mark : index === 0 ? 'done' : 'off'} />
          </span>
        ))}
      </div>
      <div className="ak-scene-card">
        <p className="kick">{current.kick}</p>
        <p className="poster">Course à pied</p>
        <p className="ak-scene-line" key={slide}>
          <b>{current.duration}</b>
          <span>{current.note}</span>
        </p>
      </div>
      <p className="ak-scene-friend" data-on={slide === 2}>
        <UsersIcon size={18} />
        <span>Un proche vous envoie « Bravo »</span>
      </p>
    </div>
  );
}

export function WelcomePage() {
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const current = SLIDES[slide]!;
  const last = slide === SLIDES.length - 1;
  return (
    <section className="ak-gate ak-welcome" aria-labelledby="welcome-title">
      <Scene slide={slide} />
      <div className="ak-welcome-text">
        <p className="ak-dots">
          <span className="k-sr">
            {slide + 1} sur {SLIDES.length}
          </span>
          {SLIDES.map((item, index) => (
            <i key={item.title} data-on={index === slide} aria-hidden="true" />
          ))}
        </p>
        <div aria-live="polite" className="ak-welcome-words">
          <h1 id="welcome-title" className="h1">
            {current.title}
          </h1>
          <p className="ak-gate-lead">{current.text}</p>
        </div>
        <div className="ak-gate-actions">
          <button
            type="button"
            className="btn now big wide"
            onClick={() =>
              last ? navigate('/inscription', { state: location.state }) : setSlide(slide + 1)
            }
          >
            {last ? 'Créer mon compte' : 'Suivant'}
          </button>
          {slide > 0 ? (
            <button type="button" className="btn soft big wide" onClick={() => setSlide(slide - 1)}>
              Retour
            </button>
          ) : (
            <Link className="btn soft big wide" to="/connexion" state={location.state}>
              Déjà inscrit ? Se connecter
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
