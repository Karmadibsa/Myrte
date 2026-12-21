import { useState } from 'react';
import { SegmentedControl } from '@myrte/ui';
import { FeedTab } from './FeedTab';
import { OutingsTab } from './OutingsTab';
import { ChallengesTab } from './ChallengesTab';
import './circle-feed.css';

type Tab = 'feed' | 'challenges' | 'outings';

/** Fil du Cercle : publications, défis équilibrés et sorties locales (CDC V2 §5). */
export function CircleFeedPage() {
  const [tab, setTab] = useState<Tab>('feed');
  return (
    <section className="ak-page cf-page" aria-labelledby="cf-title">
      <header className="ak-head">
        <h1 id="cf-title" className="h1">
          Fil, défis et sorties
        </h1>
      </header>
      <SegmentedControl<Tab>
        label="Rubrique du Cercle"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'feed', label: 'Fil' },
          { id: 'challenges', label: 'Défis' },
          { id: 'outings', label: 'Sorties' },
        ]}
      />
      {tab === 'feed' ? <FeedTab /> : null}
      {tab === 'challenges' ? <ChallengesTab /> : null}
      {tab === 'outings' ? <OutingsTab /> : null}
    </section>
  );
}
