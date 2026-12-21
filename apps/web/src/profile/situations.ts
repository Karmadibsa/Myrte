import type { MyrtePracticeProfile } from './read-contract';

export type PracticeProfileRow = MyrtePracticeProfile;

export const SITUATIONS: readonly {
  id: PracticeProfileRow['current_situation'];
  label: string;
}[] = [
  { id: 'starting', label: 'Je commence' },
  { id: 'restarting', label: 'Je reprends' },
  { id: 'irregular', label: 'Ma pratique est irrégulière' },
  { id: 'stable', label: 'Ma pratique est plutôt stable' },
  { id: 'other', label: 'Autre' },
];
