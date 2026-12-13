import { useState, type JSX } from 'react';
import {
  BellIcon,
  Button,
  CheckCircleIcon,
  ChevronDownIcon,
  LockIcon,
  PauseCircleIcon,
  RotateCcwIcon,
  SendIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StatusBadge,
  UserPlusIcon,
  ZapIcon,
} from '@myrte/ui';
import type { SankeyOutcomeId } from '../analytics/bilan-metrics';
import type { ViewportMode } from '../state/prototype-state';
import type { AuthModalMode } from './AuthFlowModal';
import type { LegalDocTabId } from './LegalDocsModal';
import { MemberAvatar } from './MemberAvatar';
import { ShowcaseD3Sankey } from './SankeyChart';

export interface ShowcaseLandingProps {
  onOpenApp: (viewport?: ViewportMode) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onOpenLegalDoc: (doc: LegalDocTabId) => void;
}

type HeroDemoState = 'planned' | 'plan_b' | 'rest';

const SANKEY_OUTCOME_INSIGHTS: Record<
  SankeyOutcomeId,
  { title: string; detail: string; tone: 'success' | 'info' | 'warning' | 'neutral' | 'danger' }
> = {
  maintained: {
    title: '7 séances maintenues comme prévu',
    detail:
      'Six séances issues du contrat initial et une sortie bonus spontanée se sont déroulées sans obstacle.',
    tone: 'success',
  },
  plan_b_rescheduled: {
    title: '2 séances sauvées via le Plan B',
    detail:
      'Un imprévu professionnel ou météo a bloqué le créneau initial : le Plan B préparé à froid a préservé 45 minutes actives.',
    tone: 'info',
  },
  adapted: {
    title: '1 séance adaptée sur le moment',
    detail: 'Intensité allégée en aisance respiratoire au lieu de forcer ou de déclarer forfait.',
    tone: 'warning',
  },
  rest: {
    title: '1 repos choisi sans pénalité',
    detail:
      'Un repos assumé en phase de fatigue est neutralisé du dénominateur actif : zéro flamme brisée.',
    tone: 'neutral',
  },
  cancelled: {
    title: '1 séance annulée comptée honnêtement',
    detail: 'Visible dans le flux mensuel sans message culpabilisant ni compteur rouge punitif.',
    tone: 'danger',
  },
};

export function ShowcaseLanding({
  onOpenApp,
  onOpenAuth,
  onOpenLegalDoc,
}: ShowcaseLandingProps): JSX.Element {
  const [heroDemo, setHeroDemo] = useState<HeroDemoState>('planned');
  const [selectedOutcome, setSelectedOutcome] = useState<SankeyOutcomeId | null>(
    'plan_b_rescheduled',
  );
  const [demoReply, setDemoReply] = useState('');
  const [sentDemoReply, setSentDemoReply] = useState<string | null>(null);

  const heroStats =
    heroDemo === 'plan_b'
      ? {
          heading: 'Plan B activé : 20 min de marche active ou footing souple',
          statusLabel: 'Séance préservée · +20 min sauvées',
          statusTone: 'info' as const,
          ratioLabel: '3 / 4 cette semaine',
          pct: 75,
          barColor: 'var(--color-info)',
        }
      : heroDemo === 'rest'
        ? {
            heading: 'Repos choisi ce soir · dénominateur ajusté',
            statusLabel: 'Repos assumé · aucune pénalité',
            statusTone: 'neutral' as const,
            ratioLabel: '2 / 3 actives · 67 %',
            pct: 67,
            barColor: 'var(--color-text-muted)',
          }
        : {
            heading: 'Course en aisance respiratoire · 45 min',
            statusLabel: 'Créneau prévu à 18h30',
            statusTone: 'neutral' as const,
            ratioLabel: '2 / 4 réalisées',
            pct: 50,
            barColor: 'var(--color-brand)',
          };

  const activeInsight = selectedOutcome ? SANKEY_OUTCOME_INSIGHTS[selectedOutcome] : null;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="proto-landing"
      data-myrte-screen="Site Vitrine"
    >
      {/* 1. Asymmetric Editorial Hero */}
      <section className="proto-vitrine-hero" aria-labelledby="showcase-hero-title">
        <div className="proto-vitrine-hero__copy">
          <h1
            id="showcase-hero-title"
            className="proto-vitrine-title"
            data-myrte-type="titre"
            data-myrte-label="Titre principal Vitrine"
          >
            Continuer à bouger quand la semaine déraille.
          </h1>
          <p className="proto-vitrine-lead">
            Myrte aide à tenir un rythme physique régulier sans perfectionnisme. Vous préparez à
            l’avance un Plan B court de 15 à 25 minutes : quand la météo, le travail ou la fatigue
            bousculent votre programme, vous adaptez la séance en un geste au lieu de tout laisser
            tomber.
          </p>

          <div className="proto-vitrine-actions">
            <div className="proto-vitrine-cta-row">
              <Button
                variant="primary"
                size="lg"
                onClick={() => onOpenApp('desktop')}
                data-myrte-type="bouton"
                data-myrte-label="Vitrine : Tester la maquette"
              >
                Tester la maquette
              </Button>
              <span className="proto-desktop-only">
                <Button
                  variant="secondary"
                  size="lg"
                  icon={<SmartphoneIcon size={17} />}
                  onClick={() => onOpenApp('mobile')}
                  data-myrte-type="bouton"
                  data-myrte-label="Vitrine : Tester en format mobile"
                >
                  Format mobile
                </Button>
              </span>
            </div>

            <div className="proto-vitrine-auth-row">
              <Button
                variant="secondary"
                size="sm"
                icon={<LockIcon size={15} />}
                onClick={() => onOpenAuth('signin')}
                data-myrte-type="bouton"
                data-myrte-label="Vitrine : Se connecter"
              >
                Se connecter
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<UserPlusIcon size={15} />}
                onClick={() => onOpenAuth('signup')}
                data-myrte-type="bouton"
                data-myrte-label="Vitrine : Créer un compte"
              >
                Créer un compte
              </Button>
            </div>

            <div className="proto-study-status" data-myrte-label="Accès étude désactivé">
              <LockIcon size={14} aria-hidden="true" />
              <span id="vitrine-study-unavailable">
                Étude pilote de 4 semaines : ouverture prévue après cette phase de tests sur la
                maquette.
              </span>
            </div>
          </div>
        </div>

        <aside
          className="proto-vitrine-artifact"
          aria-label="Démonstration en direct du Plan B Myrte"
          data-myrte-type="carte"
          data-myrte-label="Vitrine : Carte live Plan B"
        >
          <div className="proto-vitrine-artifact__head">
            <span className="proto-day-badge">MAR 18:30</span>
            <StatusBadge tone={heroStats.statusTone}>{heroStats.statusLabel}</StatusBadge>
          </div>

          <h2 className="proto-vitrine-artifact__title">{heroStats.heading}</h2>

          <div className="proto-demo-meter proto-vitrine-artifact__meter">
            <div className="proto-demo-meter__head">
              <span>Régularité active</span>
              <strong>{heroStats.ratioLabel}</strong>
            </div>
            <div className="proto-progress-track">
              <div
                className="proto-progress-fill"
                style={{ width: `${heroStats.pct}%`, background: heroStats.barColor }}
              />
            </div>
          </div>

          <div
            className="proto-vitrine-artifact__controls"
            role="group"
            aria-label="Simuler la séance"
          >
            <button
              type="button"
              className={`proto-vitrine-choice ${heroDemo === 'planned' ? 'proto-vitrine-choice--active' : ''}`.trim()}
              onClick={() => setHeroDemo('planned')}
            >
              <CheckCircleIcon size={15} />
              <span>Créneau prévu</span>
            </button>
            <button
              type="button"
              className={`proto-vitrine-choice ${heroDemo === 'plan_b' ? 'proto-vitrine-choice--active' : ''}`.trim()}
              onClick={() => setHeroDemo('plan_b')}
            >
              <ZapIcon size={15} />
              <span>Activer le Plan B (20 min)</span>
            </button>
            <button
              type="button"
              className={`proto-vitrine-choice ${heroDemo === 'rest' ? 'proto-vitrine-choice--active' : ''}`.trim()}
              onClick={() => setHeroDemo('rest')}
            >
              <PauseCircleIcon size={15} />
              <span>Choisir du repos</span>
            </button>
          </div>
        </aside>
      </section>

      {/* 2. Honest Flow Reading */}
      <section
        className="proto-vitrine-section"
        aria-labelledby="vitrine-sankey-title"
        data-myrte-type="chart"
        data-myrte-label="Vitrine : Diagramme de flux"
      >
        <div className="proto-vitrine-section__head">
          <h2 id="vitrine-sankey-title" className="proto-vitrine-h2">
            Lire vos vraies semaines plutôt qu’un score binaire.
          </h2>
          <p className="proto-vitrine-copy">
            Les applications classiques écrasent tout entre « réussi » et « raté ». Le diagramme de
            Sankey ci-dessous distingue ce qui s’est déroulé comme prévu de ce que votre Plan B a
            permis de préserver face aux imprévus.
          </p>
        </div>

        <div className="proto-vitrine-sankey-card">
          <ShowcaseD3Sankey
            selectedOutcome={selectedOutcome}
            onSelectOutcome={setSelectedOutcome}
          />

          <div className="proto-vitrine-insight" role="status" aria-live="polite">
            {activeInsight ? (
              <>
                <StatusBadge tone={activeInsight.tone}>{activeInsight.title}</StatusBadge>
                <p>{activeInsight.detail}</p>
              </>
            ) : (
              <p>Cliquez sur une colonne de droite pour explorer le détail d’une branche.</p>
            )}
          </div>
        </div>
      </section>

      {/* 3. Authentic Peer Support without Canned Messages */}
      <section
        className="proto-vitrine-section proto-vitrine-split"
        aria-labelledby="vitrine-circle-title"
      >
        <div className="proto-vitrine-split__copy">
          <h2 id="vitrine-circle-title" className="proto-vitrine-h2">
            Un cercle choisi, sans messages préfabriqués.
          </h2>
          <p className="proto-vitrine-copy">
            Lorsqu’un coup de mou arrive avant une séance, un bouton discret prévient uniquement vos
            proches choisis. Pas de réponses automatiques à un clic : quelques mots sincères
            suffisent souvent à enfiler ses chaussures pour vingt minutes.
          </p>
          <p className="proto-vitrine-copy proto-vitrine-copy--muted">
            Les défis collectifs comparent la fidélité à votre propre objectif hebdomadaire, jamais
            le nombre brut de kilomètres ni une vitesse au kilomètre.
          </p>
        </div>

        <div
          className="proto-demo-circle proto-vitrine-circle-card"
          data-myrte-type="carte"
          data-myrte-label="Vitrine : Cercle authentique"
        >
          <div className="proto-demo-circle__alert">
            <div className="proto-demo-circle__head">
              <div className="proto-inline-label">
                <MemberAvatar memberId="prisca" name="Prisca M." size="md" />
                <div>
                  <strong>Prisca M.</strong>
                  <div className="proto-history-meta">Course souple · 30 min · Ce soir</div>
                </div>
              </div>
              <StatusBadge tone="danger" icon={<ZapIcon size={12} />}>
                Coup de mou
              </StatusBadge>
            </div>
            <p>« Fin de journée chargée, j’hésite à sortir pour mes 30 min souples ce soir… »</p>
          </div>

          <div className="proto-demo-circle__footer">
            {sentDemoReply !== null ? (
              <div className="proto-inline-between">
                <StatusBadge tone="success">Envoyé : « {sentDemoReply} »</StatusBadge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RotateCcwIcon size={14} />}
                  onClick={() => {
                    setSentDemoReply(null);
                    setDemoReply('');
                  }}
                >
                  Effacer
                </Button>
              </div>
            ) : (
              <form
                className="proto-sos-reply-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = demoReply.trim();
                  if (!trimmed) return;
                  setSentDemoReply(trimmed);
                }}
              >
                <input
                  type="text"
                  className="proto-input"
                  aria-label="Écrire quelques mots libres à Prisca"
                  placeholder="Votre propre message à Prisca…"
                  value={demoReply}
                  onChange={(e) => setDemoReply(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<SendIcon size={14} />}
                  disabled={!demoReply.trim()}
                >
                  Envoyer
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 4. Architectural Commitments & Scientific Foundation */}
      <section className="proto-vitrine-section" aria-labelledby="vitrine-pledges-title">
        <h2 id="vitrine-pledges-title" className="proto-vitrine-h2">
          Ce que Myrte s’interdit par conception
        </h2>
        <div className="proto-pledges-grid">
          <div className="proto-pledge-item">
            <ShieldCheckIcon size={18} />
            <div>
              <strong>Aucune géolocalisation continue</strong>
              <p>
                Les sorties locales fonctionnent sur une ville repère et un rayon choisi à la main.
              </p>
            </div>
          </div>
          <div className="proto-pledge-item">
            <BellIcon size={18} />
            <div>
              <strong>Aucune relance de série brisée</strong>
              <p>
                Pas de notifications culpabilisantes chaque soir, ni de flamme remise à zéro après
                un repos.
              </p>
            </div>
          </div>
          <div className="proto-pledge-item">
            <LockIcon size={18} />
            <div>
              <strong>Compte et recherche séparés</strong>
              <p>
                La participation à l’étude pilote est facultative, pseudonymisée et révocable en
                deux clics.
              </p>
            </div>
          </div>
          <div className="proto-pledge-item">
            <ZapIcon size={18} />
            <div>
              <strong>Un outil pour agir vite</strong>
              <p>
                La maquette sert d’abord à valider la clarté des écrans avant le lancement public de
                l’étude.
              </p>
            </div>
          </div>
        </div>
      </section>

      <details
        className="proto-native-details"
        data-myrte-type="accordéon"
        data-myrte-label="Vitrine : Références scientifiques"
      >
        <summary className="proto-native-details__summary">
          <span>
            Ancrage scientifique du dispositif (Plans Si-Alors, autodétermination, maintien social)
          </span>
          <ChevronDownIcon size={16} className="proto-native-details__chevron" />
        </summary>
        <div className="proto-native-details__content">
          <ol className="proto-refs-list">
            <li>
              <strong>Implementation Intentions &amp; Coping Planning :</strong> Gollwitzer (1999,
              doi:10.1037/0003-066X.54.7.493) et Sniehotta et al. (2005, doi:10.1002/ejsp.258).
            </li>
            <li>
              <strong>Soutien social choisi &amp; adhérence :</strong> Stevens et al. (2019,
              doi:10.1080/17437199.2019.1604982) et Carron et al. (1996, doi:10.1123/jsep.18.1.1).
            </li>
            <li>
              <strong>Autonomie et lecture non punitive :</strong> Deci &amp; Ryan (2000,
              doi:10.1207/S15327965PLI1104_01) et Ajzen (1991, doi:10.1016/0749-5978(91)90020-T).
            </li>
          </ol>
        </div>
      </details>

      <footer className="proto-vitrine-footer" aria-label="Liens légaux et information">
        <div className="proto-vitrine-footer__links">
          <button
            type="button"
            className="proto-link-action"
            onClick={() => onOpenLegalDoc('mentions')}
          >
            Mentions légales
          </button>
          <button
            type="button"
            className="proto-link-action"
            onClick={() => onOpenLegalDoc('privacy')}
          >
            Confidentialité &amp; RGPD
          </button>
          <button
            type="button"
            className="proto-link-action"
            onClick={() => onOpenLegalDoc('terms')}
          >
            CGU
          </button>
          <button
            type="button"
            className="proto-link-action"
            onClick={() => onOpenLegalDoc('notice')}
          >
            Notice d’information étude
          </button>
          <button
            type="button"
            className="proto-link-action"
            onClick={() => onOpenLegalDoc('help')}
          >
            Aide / FAQ
          </button>
        </div>
        <p className="proto-history-meta">
          Myrte · Axel Momper (MBA2 EPITECH) · Contact RGPD :{' '}
          <a href="mailto:momper.axel.99@gmail.com">momper.axel.99@gmail.com</a>
        </p>
      </footer>
    </main>
  );
}
