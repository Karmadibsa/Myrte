import { useState, type JSX } from 'react';
import {
  ArrowRightIcon,
  BookOpenIcon,
  Button,
  CalendarClockIcon,
  CheckCircleIcon,
  ClockIcon,
  DisclosurePanel,
  FootprintsIcon,
  HeartHandshakeIcon,
  LightbulbIcon,
  MapPinIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StatusBadge,
  UsersIcon,
} from '@myrte/ui';
import type { ViewportMode } from '../state/prototype-state';

export interface ShowcaseLandingProps {
  onOpenApp: (viewport?: ViewportMode) => void;
  onOpenSurvey: () => void;
}

type HeroPreviewMode = 'planned' | 'plan_b' | 'understand';

export function ShowcaseLanding({ onOpenApp, onOpenSurvey }: ShowcaseLandingProps): JSX.Element {
  const [previewMode, setPreviewMode] = useState<HeroPreviewMode>('planned');

  return (
    <main id="main-content" className="proto-landing" data-myrte-screen="Site Vitrine">
      {/* SECTION 1 — HERO ÉDITORIAL + APERÇU PRODUIT INTERACTIF */}
      <section className="proto-hero-split" aria-label="Présentation de Myrte">
        <div className="proto-hero-copy">
          <h1 className="proto-hero-display">
            Bouger à son rythme, <em>même quand la semaine déraille.</em>
          </h1>

          <p className="proto-hero__lead">
            Myrte remplace les programmes rigides par une semaine-type souple, un plan de secours
            activable en un geste et un cercle choisi entre proches — sans classement punitif ni
            culpabilité.
          </p>

          <div className="proto-hero__actions">
            <Button
              variant="primary"
              size="lg"
              icon={<ArrowRightIcon size={18} />}
              data-myrte-screen="Site Vitrine"
              data-myrte-type="button"
              data-myrte-label="Ouvrir l’application"
              onClick={() => onOpenApp()}
            >
              Ouvrir l’application
            </Button>
            <Button
              variant="secondary"
              size="lg"
              icon={<SmartphoneIcon size={18} />}
              data-myrte-screen="Site Vitrine"
              data-myrte-type="button"
              data-myrte-label="Tester en Vue Smartphone"
              onClick={() => onOpenApp('mobile')}
            >
              Vue Smartphone
            </Button>
            <Button
              variant="ghost"
              size="lg"
              icon={<MessageSquareIcon size={18} />}
              data-myrte-screen="Site Vitrine"
              data-myrte-type="button"
              data-myrte-label="Donner mon avis (3 min)"
              onClick={onOpenSurvey}
            >
              Donner mon avis (3 min)
            </Button>
          </div>
        </div>

        <aside
          className="proto-hero-stage"
          aria-label="Simulation interactive d’une séance Myrte"
          data-myrte-screen="Site Vitrine"
          data-myrte-type="card"
          data-myrte-label="Aperçu interactif séance"
        >
          <div
            className="proto-segment proto-segment--full"
            role="tablist"
            aria-label="États de démonstration"
          >
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'planned'}
              className={`proto-segment__btn ${previewMode === 'planned' ? 'proto-segment__btn--active' : ''}`.trim()}
              onClick={() => setPreviewMode('planned')}
            >
              Séance prévue
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'plan_b'}
              className={`proto-segment__btn ${previewMode === 'plan_b' ? 'proto-segment__btn--active' : ''}`.trim()}
              onClick={() => setPreviewMode('plan_b')}
            >
              Plan B activé
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewMode === 'understand'}
              className={`proto-segment__btn ${previewMode === 'understand' ? 'proto-segment__btn--active' : ''}`.trim()}
              onClick={() => setPreviewMode('understand')}
            >
              Comprendre
            </button>
          </div>

          <div className="proto-hero-stage__card">
            {previewMode === 'planned' ? (
              <div className="proto-stage-body">
                <div className="proto-inline-between">
                  <h2 className="proto-stage-title">Sortie Endurance Fondamentale</h2>
                  <StatusBadge tone="success" icon={<CheckCircleIcon size={13} />}>
                    Prête aujourd’hui
                  </StatusBadge>
                </div>
                <span className="proto-stage-meta">
                  Mercredi · Après le travail · Course à pied
                </span>
                <div className="proto-metric-strip myrte-tabular">
                  <span className="proto-metric-item">
                    <ClockIcon size={14} /> 45 min
                  </span>
                  <span className="proto-metric-item">
                    <FootprintsIcon size={14} /> 7,0 km
                  </span>
                  <span className="proto-metric-item">
                    <UsersIcon size={14} /> En groupe
                  </span>
                </div>
                <div className="proto-planb-strip">
                  <CalendarClockIcon size={15} />
                  <span>
                    <strong>Plan B prêt :</strong> Jeudi pause midi · 25 min EF autour du bureau
                  </span>
                </div>
                <div className="proto-stage-actions">
                  <Button variant="primary" size="md" onClick={() => onOpenApp()}>
                    Fait comme prévu
                  </Button>
                  <Button variant="secondary" size="md" onClick={() => setPreviewMode('plan_b')}>
                    Tester le Plan B
                  </Button>
                </div>
              </div>
            ) : null}

            {previewMode === 'plan_b' ? (
              <div className="proto-stage-body" aria-live="polite">
                <div className="proto-inline-between">
                  <h2 className="proto-stage-title">Footing souple sauvegardé (25 min)</h2>
                  <StatusBadge tone="warning" icon={<CalendarClockIcon size={13} />}>
                    Sauvée · Plan B
                  </StatusBadge>
                </div>
                <span className="proto-stage-meta">Jeudi · 12h30 · Créneau de repli</span>
                <p className="proto-card-text">
                  Plutôt que d’annuler un soir chargé, votre séance a basculé automatiquement sur
                  votre solution de repli à moindre effort.
                </p>
                <div className="proto-metric-strip myrte-tabular">
                  <span className="proto-metric-item">25 min · 3,8 km</span>
                  <span className="proto-metric-item">Régularité S4 préservée</span>
                </div>
                <div className="proto-stage-actions">
                  <Button variant="secondary" size="sm" onClick={() => setPreviewMode('planned')}>
                    Revenir à l’état initial
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onOpenApp()}>
                    Essayer dans l’app
                  </Button>
                </div>
              </div>
            ) : null}

            {previewMode === 'understand' ? (
              <div className="proto-stage-body" aria-live="polite">
                <div className="proto-inline-between">
                  <h2 className="proto-stage-title">Pourquoi courir en aisance respiratoire ?</h2>
                  <StatusBadge tone="info" icon={<LightbulbIcon size={13} />}>
                    Niveau 3 · Repère EF
                  </StatusBadge>
                </div>
                <span className="proto-stage-meta">
                  Course à pied / Trail · Endurance Fondamentale
                </span>
                <p className="proto-card-text">
                  <strong>Test de la parole :</strong> vous devez pouvoir prononcer une phrase
                  complète sans haleter. Environ 75 à 80 % du volume hebdomadaire à cette allure
                  consolide la régularité sans épuisement mental.
                </p>
                <p className="proto-card-text">
                  Cette fiche reste repliée tant que vous n’en avez pas besoin : Niveau 1 pour agir,
                  Niveau 3 pour approfondir.
                </p>
              </div>
            ) : null}
          </div>
        </aside>
      </section>

      {/* SECTION 2 — ARCHITECTURE UX EN 3 NIVEAUX */}
      <section aria-labelledby="architecture-heading" className="proto-section">
        <div className="proto-section__header">
          <h2 id="architecture-heading" className="proto-section__title">
            Voir l’essentiel sans chercher, ajuster en un geste
          </h2>
          <p className="proto-section__subtitle">
            Chaque écran applique une divulgation progressive stricte pour éviter la surcharge dès
            l’ouverture sur téléphone.
          </p>
        </div>

        <div className="proto-editorial-strip">
          <article className="proto-editorial-col">
            <span className="proto-step-index myrte-tabular">01</span>
            <h3 className="proto-card-title">Agir en 3 secondes</h3>
            <p className="proto-card-text">
              Au plus 4 repères clés visibles d’un coup d’œil et une hiérarchie claire : un bouton
              principal pour valider, un accès direct au Plan de secours.
            </p>
          </article>

          <article className="proto-editorial-col">
            <span className="proto-step-index myrte-tabular">02</span>
            <h3 className="proto-card-title">Ajuster sans friction</h3>
            <p className="proto-card-text">
              Fatigue, pluie ou retard au travail : choisissez votre adaptation en 3 taps maximum,
              directement dans la zone du pouce sur mobile.
            </p>
          </article>

          <article className="proto-editorial-col">
            <span className="proto-step-index myrte-tabular">03</span>
            <h3 className="proto-card-title">Comprendre à la demande</h3>
            <p className="proto-card-text">
              Les explications par sport (« Le saviez-vous ? ») et les filtres détaillés du Bilan
              restent discrets tant que vous ne les ouvrez pas.
            </p>
          </article>
        </div>

        <DisclosurePanel
          title="Appuis scientifiques UX/UI & psychologie comportementale"
          icon={<BookOpenIcon size={16} />}
          data-myrte-screen="Site Vitrine"
          data-myrte-type="disclosure"
          data-myrte-label="Fondements scientifiques UX"
        >
          <ul className="proto-science-list">
            <li>
              <strong>Divulgation progressive :</strong> Jakob Nielsen (2006) &amp; Forsey et al.
              (2025, <code>10.1177/10648046241273291</code>) — hiérarchiser pratique vs théorie.
            </li>
            <li>
              <strong>Charge cognitive &amp; limite 4±1 :</strong> Cowan (2001,{' '}
              <code>10.1017/s0140525x01003922</code>) &amp; Sweller (1988,{' '}
              <code>10.1207/s15516709cog1202_4</code>) — limiter les signaux simultanés par vue.
            </li>
            <li>
              <strong>Décision rapide &amp; ergonomie tactile :</strong> Hick (1952,{' '}
              <code>10.1080/17470215208416600</code>) &amp; Fitts (1954,{' '}
              <code>10.1037/h0055392</code>) — cibles ≥ 44 px et un CTA dominant.
            </li>
            <li>
              <strong>Déclencheur Plan B &amp; clôture positive :</strong> Fogg (2009,{' '}
              <code>10.1145/1541948.1541999</code>) &amp; Kahneman et al. (1993,{' '}
              <code>10.1111/j.1467-9280.1993.tb00589.x</code>).
            </li>
          </ul>
        </DisclosurePanel>
      </section>

      {/* SECTION 3 — APERÇU DU FLUX SANKEY & ENGAGEMENTS */}
      <section aria-labelledby="sankey-preview-heading" className="proto-section">
        <div className="proto-proof-band">
          <div className="proto-proof-band__chart">
            <h2 id="sankey-preview-heading" className="proto-section__title">
              Lire l’effet réel du Plan B sur un mois
            </h2>
            <p className="proto-card-text">
              Sur 16 séances prévues dans la démo, 7 ont croisé un imprévu : 5 ont été maintenues ou
              sauvées sans pression inutile.
            </p>

            <svg
              viewBox="0 0 460 166"
              className="proto-mini-sankey"
              role="img"
              aria-label="Aperçu schématique du flux Sankey : 16 séances prévues, 9 créneaux normaux et 7 imprévus aboutissant à 10 maintenues, 3 sauvées par Plan B, 2 adaptées et 1 repos choisi"
            >
              <path
                d="M 88 46 C 148 46, 160 40, 212 40"
                stroke="var(--color-success)"
                strokeWidth="22"
                strokeOpacity="0.24"
                fill="none"
              />
              <path
                d="M 88 98 C 148 98, 160 112, 212 112"
                stroke="var(--color-warning)"
                strokeWidth="16"
                strokeOpacity="0.26"
                fill="none"
              />
              <path
                d="M 222 38 C 276 38, 286 24, 340 24"
                stroke="var(--color-success)"
                strokeWidth="18"
                strokeOpacity="0.32"
                fill="none"
              />
              <path
                d="M 222 104 C 276 104, 286 64, 340 64"
                stroke="var(--color-info)"
                strokeWidth="10"
                strokeOpacity="0.34"
                fill="none"
              />
              <path
                d="M 222 114 C 276 114, 286 104, 340 104"
                stroke="var(--color-warning)"
                strokeWidth="8"
                strokeOpacity="0.34"
                fill="none"
              />
              <path
                d="M 222 124 C 276 124, 286 142, 340 142"
                stroke="var(--color-text-muted)"
                strokeWidth="4"
                strokeOpacity="0.26"
                fill="none"
              />

              {/* Col 1 thin editorial bar */}
              <rect x="78" y="22" width="10" height="114" rx="4" fill="var(--color-brand)" />
              <text
                x="68"
                y="72"
                textAnchor="end"
                fill="var(--color-text-primary)"
                fontSize="13"
                fontWeight="700"
              >
                16 prévues
              </text>
              <text x="68" y="88" textAnchor="end" fill="var(--color-text-muted)" fontSize="10.5">
                Contrat S1–S4
              </text>

              {/* Col 2 thin bars */}
              <rect x="212" y="18" width="10" height="50" rx="4" fill="var(--color-success)" />
              <text
                x="217"
                y="12"
                textAnchor="middle"
                fill="var(--color-text-secondary)"
                fontSize="10.5"
                fontWeight="600"
              >
                9 Normal
              </text>

              <rect x="212" y="84" width="10" height="56" rx="4" fill="var(--color-warning)" />
              <text
                x="217"
                y="156"
                textAnchor="middle"
                fill="var(--color-text-secondary)"
                fontSize="10.5"
                fontWeight="600"
              >
                7 Imprévus
              </text>

              {/* Col 3 anchors + labels */}
              <circle cx="344" cy="24" r="5" fill="var(--color-success)" />
              <text
                x="356"
                y="28"
                fill="var(--color-text-primary)"
                fontSize="11.5"
                fontWeight="600"
              >
                10 Maintenues
              </text>

              <circle cx="344" cy="64" r="5" fill="var(--color-info)" />
              <text
                x="356"
                y="68"
                fill="var(--color-text-primary)"
                fontSize="11.5"
                fontWeight="600"
              >
                3 Sauvées · Plan B
              </text>

              <circle cx="344" cy="104" r="5" fill="var(--color-warning)" />
              <text
                x="356"
                y="108"
                fill="var(--color-text-primary)"
                fontSize="11.5"
                fontWeight="600"
              >
                2 Adaptées
              </text>

              <circle cx="344" cy="142" r="5" fill="var(--color-text-muted)" />
              <text x="356" y="146" fill="var(--color-text-secondary)" fontSize="11.5">
                1 Repos choisi
              </text>
            </svg>
          </div>

          <div className="proto-proof-band__facts">
            <h3 className="proto-card-title">Principes garantis dès la maquette</h3>
            <ul className="proto-clean-list">
              <li>
                <strong>Zéro suivi GPS :</strong> sorties locales par ville et rayon uniquement,
                aucune trace de trajet en arrière-plan.
              </li>
              <li>
                <strong>Cercle bienveillant :</strong> soutien mutuel, bouton SOS « Coup de mou » et
                défis normalisés sur votre propre objectif.
              </li>
              <li>
                <strong>Jeu de données fictif :</strong> 3 profils réalistes (« Le Cercle d’Axel »)
                modifiables librement sans créer de compte.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="proto-footer">
        <div className="proto-footer__row">
          <span className="proto-inline-label">
            <ShieldCheckIcon size={15} />
            <span>Données fictives de démonstration · Aucun diagnostic médical ni suivi GPS.</span>
          </span>
          <span className="proto-inline-label">
            <HeartHandshakeIcon size={15} />
            <span>
              <MapPinIcon size={14} /> Bassin Lunéville / Nancy · MBA2 EPITECH 2026–2027
            </span>
          </span>
        </div>
      </footer>
    </main>
  );
}
