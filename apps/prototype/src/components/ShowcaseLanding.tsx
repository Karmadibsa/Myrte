import { useState, type JSX } from 'react';
import {
  ArrowRightIcon,
  BarChartIcon,
  Button,
  CheckCircleIcon,
  ChevronDownIcon,
  HeartHandshakeIcon,
  LockIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
  StatusBadge,
  UsersIcon,
  ZapIcon,
} from '@myrte/ui';
import type { ViewportMode } from '../state/prototype-state';

export interface ShowcaseLandingProps {
  onOpenApp: (viewport?: ViewportMode) => void;
  onOpenSurvey: () => void;
}

type StageTabId = 'planb' | 'sankey' | 'circle';
type DemoSessionOutcome = 'planned' | 'validated' | 'plan_b';
type SankeyPreviewId = 'maintained' | 'adapted' | 'rest' | 'cancelled';

interface SankeyPreviewBranch {
  id: SankeyPreviewId;
  label: string;
  count: number;
  tone: 'success' | 'warning' | 'info' | 'danger';
  color: string;
  pathD: string;
  endY: number;
  strokeWidth: number;
  insight: string;
}

const SANKEY_PREVIEW_BRANCHES: readonly SankeyPreviewBranch[] = [
  {
    id: 'maintained',
    label: 'Maintenues (Fait)',
    count: 7,
    tone: 'success',
    color: 'var(--color-success)',
    pathD: 'M 148 84 C 240 84, 275 42, 362 42',
    endY: 42,
    strokeWidth: 16,
    insight:
      '7 séances réalisées comme prévu. Le socle hebdomadaire tient sans pression supplémentaire.',
  },
  {
    id: 'adapted',
    label: 'Sauvées · Plan B / Adaptées',
    count: 3,
    tone: 'warning',
    color: 'var(--color-warning)',
    pathD: 'M 148 110 C 240 110, 275 96, 362 96',
    endY: 96,
    strokeWidth: 9,
    insight:
      '3 séances converties en 20–25 min souples au lieu de sauter : +75 min préservées cette semaine.',
  },
  {
    id: 'rest',
    label: 'Repos choisi',
    count: 1,
    tone: 'info',
    color: 'var(--color-info)',
    pathD: 'M 148 124 C 240 124, 275 144, 362 144',
    endY: 144,
    strokeWidth: 5,
    insight:
      '1 repos assumé en phase de fatigue : neutralisé du dénominateur sans pénalité de série.',
  },
  {
    id: 'cancelled',
    label: 'Annulées',
    count: 1,
    tone: 'danger',
    color: 'var(--color-danger)',
    pathD: 'M 148 134 C 240 134, 275 182, 362 182',
    endY: 182,
    strokeWidth: 4,
    insight:
      '1 imprévu non compensé. Visible honnêtement dans le bilan, sans message culpabilisant.',
  },
];

export function ShowcaseLanding({ onOpenApp, onOpenSurvey }: ShowcaseLandingProps): JSX.Element {
  const [stageTab, setStageTab] = useState<StageTabId>('planb');
  const [demoOutcome, setDemoOutcome] = useState<DemoSessionOutcome>('planned');
  const [activeFlow, setActiveFlow] = useState<SankeyPreviewId | null>('adapted');
  const [boostSent, setBoostSent] = useState(false);

  const completedCount = demoOutcome === 'planned' ? 2 : 3;
  const pct = Math.round((completedCount / 4) * 100);
  const selectedBranch = SANKEY_PREVIEW_BRANCHES.find((branch) => branch.id === activeFlow) ?? null;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="proto-landing"
      data-myrte-screen="Site Vitrine"
    >
      <section className="proto-hero" aria-labelledby="showcase-hero-title">
        <h1
          id="showcase-hero-title"
          className="proto-hero__title"
          data-myrte-type="titre"
          data-myrte-label="Titre principal Vitrine"
        >
          Gardez le rythme, même quand la semaine déraille.
        </h1>
        <p className="proto-hero__subtitle">
          L’application sportive pensée autour des imprévus du quotidien : Plan de secours en un
          geste, lecture honnête de vos séances adaptées et soutien discret d’un cercle proche.
        </p>

        <div className="proto-hero__cta">
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRightIcon size={17} />}
            onClick={() => onOpenApp('desktop')}
            data-myrte-type="bouton"
            data-myrte-label="Vitrine : Ouvrir l'application"
          >
            Ouvrir l’application
          </Button>
          <Button
            variant="secondary"
            size="lg"
            icon={<SmartphoneIcon size={17} />}
            onClick={() => onOpenApp('mobile')}
            data-myrte-type="bouton"
            data-myrte-label="Vitrine : Aperçu Mobile"
          >
            Format mobile
          </Button>
        </div>
      </section>

      <section
        className="proto-stage"
        aria-label="Aperçu interactif de l'application Myrte"
        data-myrte-type="carte"
        data-myrte-label="Vitrine : Scène interactive produit"
      >
        <div className="proto-stage__bar">
          <div
            className="proto-stage__tabs"
            role="tablist"
            aria-label="Choisir un aperçu interactif"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === 'planb'}
              className={`proto-stage__tab ${stageTab === 'planb' ? 'proto-stage__tab--active' : ''}`.trim()}
              onClick={() => setStageTab('planb')}
              data-myrte-type="onglet"
              data-myrte-label="Vitrine tab : Plan B en 1 geste"
            >
              <ZapIcon size={15} />
              <span>Plan B en 1 geste</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === 'sankey'}
              className={`proto-stage__tab ${stageTab === 'sankey' ? 'proto-stage__tab--active' : ''}`.trim()}
              onClick={() => setStageTab('sankey')}
              data-myrte-type="onglet"
              data-myrte-label="Vitrine tab : Bilan Sankey"
            >
              <BarChartIcon size={15} />
              <span>Bilan Sankey</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === 'circle'}
              className={`proto-stage__tab ${stageTab === 'circle' ? 'proto-stage__tab--active' : ''}`.trim()}
              onClick={() => setStageTab('circle')}
              data-myrte-type="onglet"
              data-myrte-label="Vitrine tab : Cercle proche"
            >
              <UsersIcon size={15} />
              <span>Cercle proche</span>
            </button>
          </div>
          <span className="proto-stage__hint">Aperçu interactif · Données fictives</span>
        </div>

        <div key={stageTab} className="proto-stage__panel">
          {stageTab === 'planb' ? (
            <div className="proto-demo-planb">
              <div className="proto-demo-planb__top">
                <div className="proto-demo-planb__meta">
                  <div className="proto-demo-planb__heading">
                    <h2>
                      {demoOutcome === 'plan_b'
                        ? 'Plan B · 25 min en aisance respiratoire'
                        : 'Fractionné souple 45 min'}
                    </h2>
                    {demoOutcome === 'validated' ? (
                      <StatusBadge tone="success">Maintenue · 45 min</StatusBadge>
                    ) : null}
                    {demoOutcome === 'plan_b' ? (
                      <StatusBadge tone="warning">Sauvée · 25 min</StatusBadge>
                    ) : null}
                  </div>
                  <p className="proto-demo-planb__line">
                    {demoOutcome === 'plan_b'
                      ? 'Jeudi · Retard travail · 3,5 km préservés au lieu de 0 km'
                      : 'Course à pied · Jeudi après le travail · 45 min · 7 km'}
                  </p>
                </div>

                <div className="proto-demo-meter" aria-label="Régularité hebdomadaire de démo">
                  <div className="proto-demo-meter__head">
                    <span>Semaine S4</span>
                    <strong>
                      {completedCount} / 4 · {pct} %
                    </strong>
                  </div>
                  <div className="proto-progress-track">
                    <div
                      className="proto-progress-fill"
                      style={{
                        width: `${pct}%`,
                        background:
                          demoOutcome === 'plan_b'
                            ? 'var(--color-warning)'
                            : demoOutcome === 'validated'
                              ? 'var(--color-success)'
                              : 'var(--color-brand)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="proto-demo-planb__actions">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<CheckCircleIcon size={15} />}
                  disabled={demoOutcome === 'validated'}
                  onClick={() => setDemoOutcome('validated')}
                >
                  Valider comme prévu
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="proto-planb-demo-btn"
                  icon={<ZapIcon size={15} />}
                  disabled={demoOutcome === 'plan_b'}
                  onClick={() => setDemoOutcome('plan_b')}
                >
                  Activer le Plan B · 25 min souples
                </Button>
                {demoOutcome !== 'planned' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<RotateCcwIcon size={14} />}
                    onClick={() => setDemoOutcome('planned')}
                  >
                    Rejouer
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {stageTab === 'sankey' ? (
            <div className="proto-demo-sankey">
              <div className="proto-demo-sankey__visual">
                <svg
                  className="proto-demo-sankey__svg"
                  viewBox="0 0 600 216"
                  role="img"
                  aria-label="Diagramme Sankey interactif de 12 séances prévues vers leurs issues réelles"
                >
                  <rect
                    x="14"
                    y="66"
                    width="134"
                    height="84"
                    rx="12"
                    fill="var(--color-brand-soft)"
                    stroke="var(--color-brand)"
                    strokeWidth="1.25"
                  />
                  <text
                    x="81"
                    y="102"
                    textAnchor="middle"
                    fill="var(--color-brand)"
                    fontSize="13"
                    fontWeight="700"
                  >
                    12 prévues
                  </text>
                  <text
                    x="81"
                    y="122"
                    textAnchor="middle"
                    fill="var(--color-text-secondary)"
                    fontSize="11.5"
                  >
                    Contrat initial S4
                  </text>

                  {SANKEY_PREVIEW_BRANCHES.map((branch) => {
                    const dimmed = activeFlow !== null && activeFlow !== branch.id;
                    return (
                      <g
                        key={branch.id}
                        className="proto-demo-sankey__branch"
                        style={{ opacity: dimmed ? 0.28 : 1 }}
                        onMouseEnter={() => setActiveFlow(branch.id)}
                        onClick={() => setActiveFlow(branch.id)}
                      >
                        <path
                          d={branch.pathD}
                          fill="none"
                          stroke={branch.color}
                          strokeWidth={branch.strokeWidth}
                          strokeLinecap="round"
                        />
                        <circle cx="362" cy={branch.endY} r="5" fill={branch.color} />
                        <text
                          x="374"
                          y={branch.endY + 4}
                          fill="var(--color-text-primary)"
                          fontSize="12"
                          fontWeight="600"
                        >
                          {branch.count} · {branch.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="proto-demo-sankey__controls">
                <div
                  className="proto-chip-row"
                  role="group"
                  aria-label="Filtrer une branche du bilan"
                >
                  {SANKEY_PREVIEW_BRANCHES.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      className={`proto-chip ${activeFlow === branch.id ? 'proto-chip--active' : ''}`.trim()}
                      onClick={() => setActiveFlow(branch.id)}
                    >
                      {branch.label} ({branch.count})
                    </button>
                  ))}
                </div>
                <p className="proto-demo-sankey__insight">
                  {selectedBranch
                    ? selectedBranch.insight
                    : 'Cliquez sur une branche pour lire comment Myrte distingue adaptation utile et abandon.'}
                </p>
              </div>
            </div>
          ) : null}

          {stageTab === 'circle' ? (
            <div className="proto-demo-circle">
              <div className="proto-demo-circle__alert">
                <div className="proto-demo-circle__head">
                  <div className="proto-inline-label">
                    <span className="proto-avatar proto-avatar--sage" aria-hidden="true">
                      PB
                    </span>
                    <strong>Prisca · Amis proches</strong>
                  </div>
                  <span className="proto-text-muted">Il y a 18 min</span>
                </div>
                <p>
                  « Fin de journée chargée, j’hésite à sortir pour mes 30 min souples ce soir… »
                </p>
              </div>

              <div className="proto-demo-circle__footer">
                {boostSent ? (
                  <div className="proto-inline-between">
                    <StatusBadge tone="success">
                      Boost envoyé · Réponse bienveillante sans classement
                    </StatusBadge>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<RotateCcwIcon size={14} />}
                      onClick={() => setBoostSent(false)}
                    >
                      Rejouer
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<HeartHandshakeIcon size={15} />}
                    onClick={() => setBoostSent(true)}
                  >
                    Envoyer un boost : « 20 min en EF comptent autant »
                  </Button>
                )}
                <p className="proto-demo-circle__note">
                  Sorties locales filtrées par ville + rayon km, sans suivi GPS continu.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <ul className="proto-trust-strip" aria-label="Principes fondamentaux de Myrte">
        <li>
          <ShieldCheckIcon size={15} />
          <span>Zéro suivi GPS continu</span>
        </li>
        <li>
          <SparklesIcon size={15} />
          <span>Zéro classement punitif</span>
        </li>
        <li>
          <LockIcon size={15} />
          <span>Données fictives · RGPD</span>
        </li>
      </ul>

      <details
        className="proto-native-details"
        data-myrte-type="accordéon"
        data-myrte-label="Vitrine : Appuis scientifiques UX"
      >
        <summary className="proto-native-details__summary">
          <span>Appuis scientifiques UX &amp; comportementaux</span>
          <ChevronDownIcon size={16} className="proto-native-details__chevron" />
        </summary>
        <div className="proto-native-details__content">
          <ol className="proto-refs-list">
            <li>
              <strong>Plans Si-Alors &amp; Coping Planning</strong> — Gollwitzer (1999,
              doi:10.1037/0003-066X.54.7.493) et Sniehotta et al. (2005, doi:10.1002/ejsp.258).
            </li>
            <li>
              <strong>Soutien proche &amp; continuité de pratique</strong> — Stevens et al. (2019,
              doi:10.1080/17437199.2019.1604982) et Carron et al. (1996, doi:10.1123/jsep.18.1.1).
            </li>
            <li>
              <strong>Autonomie et lecture non punitive</strong> — Deci &amp; Ryan (2000,
              doi:10.1207/S15327965PLI1104_01) et Ajzen (1991, doi:10.1016/0749-5978(91)90020-T).
            </li>
          </ol>
        </div>
      </details>

      <footer className="proto-landing__footer">
        <span>Testez l’application complète puis partagez votre retour en 3 minutes.</span>
        <Button
          variant="ghost"
          size="sm"
          icon={<MessageSquareIcon size={15} />}
          onClick={onOpenSurvey}
          data-myrte-type="bouton"
          data-myrte-label="Vitrine : Donner mon avis (3 min)"
        >
          Donner mon avis (3 min)
        </Button>
      </footer>
    </main>
  );
}
