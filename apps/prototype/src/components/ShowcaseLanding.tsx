import type { JSX } from 'react';
import {
  ArrowRightIcon,
  BarChartIcon,
  BookOpenIcon,
  Button,
  CalendarClockIcon,
  Card,
  CheckCircleIcon,
  DisclosurePanel,
  FootprintsIcon,
  HeartHandshakeIcon,
  LightbulbIcon,
  MapPinIcon,
  MessageSquareIcon,
  MyrteLogoMark,
  RefreshCwIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
  StatusBadge,
  UsersIcon,
} from '@myrte/ui';
import type { ViewportMode } from '../state/prototype-state';

export interface ShowcaseLandingProps {
  onOpenApp: (viewport?: ViewportMode) => void;
  onOpenSurvey: () => void;
}

export function ShowcaseLanding({ onOpenApp, onOpenSurvey }: ShowcaseLandingProps): JSX.Element {
  return (
    <main className="proto-landing" data-myrte-screen="Site Vitrine">
      <section className="proto-hero">
        <div className="proto-hero__badge">
          <StatusBadge tone="brand" icon={<SparklesIcon size={14} />}>
            Mémoire MBA2 EPITECH · Prototype V2 interactif
          </StatusBadge>
        </div>

        <div className="proto-hero__title-row">
          <MyrteLogoMark size={44} />
          <h1 className="proto-hero__title">Bouger à son rythme. Observer, comprendre, ajuster.</h1>
        </div>

        <p className="proto-hero__lead">
          Myrte aide les adultes qui reprennent, stabilisent ou structurent leur activité physique à
          tenir dans la vraie vie — avec une semaine-type souple, un plan de secours activable en 1
          clic et un cercle choisi entre proches, sans injonction ni classement punitif.
        </p>

        <div className="proto-hero__actions">
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRightIcon size={18} />}
            data-myrte-screen="Site Vitrine"
            data-myrte-type="button"
            data-myrte-label="Explorer la démo interactive"
            onClick={() => onOpenApp()}
          >
            Explorer la démo interactive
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
            Tester en Vue Smartphone (390×844)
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
      </section>

      <section aria-labelledby="pillars-heading" className="proto-section">
        <div className="proto-section__header">
          <h2 id="pillars-heading" className="proto-section__title">
            Trois piliers scientifiques pour durer face aux imprévus
          </h2>
          <p className="proto-section__subtitle">
            Conçue selon une démarche d’Approche Projet (H1 sur l’ajustement autonome, H2
            exploratoire sur le soutien choisi entre proches).
          </p>
        </div>

        <div className="proto-grid proto-grid--3">
          <Card
            padding="lg"
            as="article"
            data-myrte-screen="Site Vitrine"
            data-myrte-type="card"
            data-myrte-label="Pilier Plan de secours"
          >
            <div className="proto-pillar__head">
              <StatusBadge tone="warning" icon={<CalendarClockIcon size={14} />}>
                Hypothèse H1 · Plan B
              </StatusBadge>
            </div>
            <h3 className="proto-card-title">Semaine-Type souple &amp; Plan de secours</h3>
            <p className="proto-card-text">
              Configurez vos créneaux relatifs sur 7 sports et pré-enregistrez une solution de repli
              (ex. basculer du mardi soir au jeudi midi, ou passer à 25 min d’endurance). Validation
              en 1 clic, adaptation en 3 taps max.
            </p>
          </Card>

          <Card
            padding="lg"
            as="article"
            data-myrte-screen="Site Vitrine"
            data-myrte-type="card"
            data-myrte-label="Pilier Bilan Sankey"
          >
            <div className="proto-pillar__head">
              <StatusBadge tone="success" icon={<BarChartIcon size={14} />}>
                Hypothèse H1 · Bilan explicable
              </StatusBadge>
            </div>
            <h3 className="proto-card-title">Visualiser les séances sauvées (Sankey)</h3>
            <p className="proto-card-text">
              Comparez ce qui était prévu, les conditions du jour (météo, retard, fatigue, légère
              gêne) et ce que vous avez maintenu ou adapté grâce à un diagramme de flux clair.
            </p>
          </Card>

          <Card
            padding="lg"
            as="article"
            data-myrte-screen="Site Vitrine"
            data-myrte-type="card"
            data-myrte-label="Pilier Cercle social"
          >
            <div className="proto-pillar__head">
              <StatusBadge tone="brand" icon={<UsersIcon size={14} />}>
                Hypothèse H2 · Soutien choisi
              </StatusBadge>
            </div>
            <h3 className="proto-card-title">Cercle, Sorties locales &amp; Défis 110–115 %</h3>
            <p className="proto-card-text">
              Amis mutuels, bouton SOS « Coup de mou », sorties locales filtrables par ville et
              rayon sans aucun suivi GPS, défis normalisés en % du contrat personnel et Défi
              Coopératif global.
            </p>
          </Card>
        </div>
      </section>

      <section aria-labelledby="architecture-heading" className="proto-section">
        <div className="proto-section__header">
          <h2 id="architecture-heading" className="proto-section__title">
            Ergonomie en divulgation progressive &amp; aperçu du flux Sankey
          </h2>
          <p className="proto-section__subtitle">
            Chaque écran privilégie l’action immédiate (Niveau 1) tout en gardant le réglage rapide
            (Niveau 2) et les repères pédagogiques (Niveau 3) à portée de clic.
          </p>
        </div>

        <div className="proto-grid proto-grid--2">
          <Card
            padding="lg"
            variant="default"
            data-myrte-screen="Site Vitrine"
            data-myrte-type="card"
            data-myrte-label="Divulgation progressive"
          >
            <div className="proto-pillar__head">
              <StatusBadge tone="info" icon={<BookOpenIcon size={14} />}>
                Divulgation progressive (Nielsen, 2006 ; Forsey et al., 2025)
              </StatusBadge>
            </div>
            <h3 className="proto-card-title">Vue Pratique vs Vue Comprendre</h3>
            <p className="proto-card-text">
              Exemple d’une carte de séance : l’action du jour reste claire en haut, et le repère
              pédagogique par sport s’ouvre uniquement quand vous cliquez dessus.
            </p>

            <div className="proto-preview-session">
              <div className="proto-preview-session__top">
                <span className="proto-inline-label">
                  <FootprintsIcon size={16} />
                  <span>Course à pied · EF 45 min (7 km)</span>
                </span>
                <StatusBadge tone="success" icon={<CheckCircleIcon size={13} />}>
                  Prête aujourd’hui
                </StatusBadge>
              </div>
              <DisclosurePanel
                title="Comprendre l’Endurance Fondamentale (Le saviez-vous ?)"
                icon={<LightbulbIcon size={16} />}
                badge={<StatusBadge tone="info">Course / Trail</StatusBadge>}
                data-myrte-screen="Site Vitrine"
                data-myrte-type="disclosure"
                data-myrte-label="Comprendre EF"
              >
                En Endurance Fondamentale (EF), vous devez pouvoir tenir une conversation sans être
                essoufflé. C’est l’allure qui construit la régularité et limite la fatigue d’une
                semaine sur l’autre, même après une journée de travail chargée.
              </DisclosurePanel>
            </div>
          </Card>

          <Card
            padding="lg"
            variant="default"
            data-myrte-screen="Site Vitrine"
            data-myrte-type="chart"
            data-myrte-label="Aperçu Sankey"
          >
            <div className="proto-pillar__head">
              <StatusBadge tone="success" icon={<RefreshCwIcon size={14} />}>
                Flux mensuel H1 · Du Prévu au Réalisé
              </StatusBadge>
            </div>
            <h3 className="proto-card-title">Aperçu du Diagramme de Flux Sankey</h3>
            <p className="proto-card-text">
              Sur 16 séances prévues, 7 ont rencontré un imprévu : 5 ont été maintenues ou sauvées
              grâce au Plan de secours ou à l’adaptation.
            </p>

            <svg
              viewBox="0 0 420 175"
              className="proto-mini-sankey"
              role="img"
              aria-label="Aperçu schématique du flux Sankey : 16 séances prévues, 9 créneaux normaux et 7 imprévus aboutissant à 10 maintenues, 3 sauvées par Plan B, 2 adaptées et 1 repos choisi"
            >
              {/* Col 1 -> Col 2 ribbons */}
              <path
                d="M 102 36 C 145 36, 155 44, 198 44"
                stroke="var(--color-success)"
                strokeWidth="22"
                strokeOpacity="0.28"
                fill="none"
              />
              <path
                d="M 102 92 C 145 92, 155 112, 198 112"
                stroke="var(--color-warning)"
                strokeWidth="18"
                strokeOpacity="0.32"
                fill="none"
              />

              {/* Col 2 -> Col 3 ribbons */}
              <path
                d="M 232 42 C 272 42, 278 28, 316 28"
                stroke="var(--color-success)"
                strokeWidth="18"
                strokeOpacity="0.35"
                fill="none"
              />
              <path
                d="M 232 104 C 272 104, 278 72, 316 72"
                stroke="var(--color-info)"
                strokeWidth="10"
                strokeOpacity="0.35"
                fill="none"
              />
              <path
                d="M 232 114 C 272 114, 278 112, 316 112"
                stroke="var(--color-warning)"
                strokeWidth="8"
                strokeOpacity="0.4"
                fill="none"
              />
              <path
                d="M 232 124 C 272 124, 278 150, 316 150"
                stroke="var(--color-text-muted)"
                strokeWidth="5"
                strokeOpacity="0.3"
                fill="none"
              />

              {/* Left node */}
              <rect x="10" y="22" width="92" height="92" rx="8" fill="var(--color-brand)" />
              <text x="56" y="62" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
                16 prévues
              </text>
              <text x="56" y="79" textAnchor="middle" fill="#ffffff" fontSize="10" opacity="0.9">
                Contrat S1–S4
              </text>

              {/* Middle nodes */}
              <rect x="198" y="18" width="34" height="54" rx="6" fill="var(--color-success)" />
              <text
                x="215"
                y="49"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="11"
                fontWeight="700"
              >
                9
              </text>
              <text
                x="215"
                y="12"
                textAnchor="middle"
                fill="var(--color-text-secondary)"
                fontSize="10"
              >
                Normal
              </text>

              <rect x="198" y="88" width="34" height="50" rx="6" fill="var(--color-warning)" />
              <text
                x="215"
                y="117"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="11"
                fontWeight="700"
              >
                7
              </text>
              <text
                x="215"
                y="152"
                textAnchor="middle"
                fill="var(--color-text-secondary)"
                fontSize="10"
              >
                Imprévus
              </text>

              {/* Right nodes */}
              <rect
                x="316"
                y="12"
                width="94"
                height="32"
                rx="6"
                fill="var(--color-success-soft)"
                stroke="var(--color-success)"
              />
              <text
                x="363"
                y="32"
                textAnchor="middle"
                fill="var(--color-success)"
                fontSize="11"
                fontWeight="700"
              >
                10 Fait
              </text>

              <rect
                x="316"
                y="54"
                width="94"
                height="32"
                rx="6"
                fill="var(--color-info-soft)"
                stroke="var(--color-info)"
              />
              <text
                x="363"
                y="74"
                textAnchor="middle"
                fill="var(--color-info)"
                fontSize="11"
                fontWeight="700"
              >
                3 Plan B
              </text>

              <rect
                x="316"
                y="96"
                width="94"
                height="32"
                rx="6"
                fill="var(--color-warning-soft)"
                stroke="var(--color-warning)"
              />
              <text
                x="363"
                y="116"
                textAnchor="middle"
                fill="var(--color-warning)"
                fontSize="11"
                fontWeight="700"
              >
                2 Adapté
              </text>

              <rect
                x="316"
                y="138"
                width="94"
                height="26"
                rx="6"
                fill="var(--color-neutral-soft)"
                stroke="var(--color-border-strong)"
              />
              <text
                x="363"
                y="155"
                textAnchor="middle"
                fill="var(--color-text-secondary)"
                fontSize="10"
                fontWeight="600"
              >
                1 Repos
              </text>
            </svg>
          </Card>
        </div>
      </section>

      <footer className="proto-footer">
        <div className="proto-footer__row">
          <span className="proto-inline-label">
            <ShieldCheckIcon size={16} />
            <span>
              Données sportives 100 % fictives de démonstration (« Le Cercle d’Axel ») · Aucun
              diagnostic médical ni suivi GPS.
            </span>
          </span>
          <span className="proto-inline-label">
            <HeartHandshakeIcon size={16} />
            <span>
              <MapPinIcon size={14} /> Bassin Lunéville / Nancy · MBA2 EPITECH 2026–2027
            </span>
          </span>
        </div>
      </footer>
    </main>
  );
}
