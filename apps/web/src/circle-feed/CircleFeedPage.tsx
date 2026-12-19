import { useState } from 'react';
import { Link } from 'react-router';
import { LargeTitle, SegmentedControl } from '@myrte/ui';
import { FeedTab } from './FeedTab';
import { OutingsTab } from './OutingsTab';
import { ChallengesTab } from './ChallengesTab';
import './circle-feed.css';

type Tab = 'feed' | 'challenges' | 'outings';

/** Fil du Cercle : publications, défis équilibrés et sorties locales (CDC V2 §5). */
export function CircleFeedPage() {
  const [tab, setTab] = useState<Tab>('feed');
  return (
    <main className="cf-page" id="main">
      <LargeTitle eyebrow="Cercle">Fil, défis et sorties</LargeTitle>
      <p>
        <Link to="/cercle">Mes amis et demandes</Link>
      </p>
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
    </main>
  );
}
