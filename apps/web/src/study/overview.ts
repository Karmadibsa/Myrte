import { getMyStudyOverview } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { requireStudyOverview, type StudyOverview } from './questionnaire';

export async function loadStudyOverview(): Promise<StudyOverview> {
  const result = await getMyStudyOverview(supabase);
  if (result.error) throw result.error;
  return requireStudyOverview(result.data);
}
export const studyError = (cause: unknown) => publicErrorMessage(cause, 'study');
