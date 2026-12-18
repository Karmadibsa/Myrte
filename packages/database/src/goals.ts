import type { SupabaseClient } from '@supabase/supabase-js';

export type GoalCategory = 'regularity' | 'sport_cap' | 'wellbeing';
export type GoalStatus = 'active' | 'achieved' | 'archived';
export type GoalDeadlineMode = 'own_pace' | 'flexible_period' | 'fixed_date';
export type GoalFlexiblePeriod = 'this_month' | 'three_months' | 'six_months' | 'this_summer';

export interface GoalRow {
  id: string;
  category: GoalCategory;
  title: string;
  unit: string | null;
  start_value: number | null;
  current_value: number | null;
  target_value: number | null;
  deadline_mode: GoalDeadlineMode;
  flexible_period: GoalFlexiblePeriod | null;
  due_on: string | null;
  status: GoalStatus;
  created_at: string;
  entries: { value: number; recorded_on: string }[];
}

export interface GoalInput {
  category: GoalCategory;
  title: string;
  unit?: string | null;
  currentValue?: number | null;
  targetValue?: number | null;
  deadlineMode?: GoalDeadlineMode;
  flexiblePeriod?: GoalFlexiblePeriod | null;
  dueOn?: string | null;
}

/** Lists the goals of the signed-in person, with their progress entries. */
export async function getMyGoals(client: SupabaseClient) {
  return client.rpc('get_my_goals');
}

export async function createMyGoal(client: SupabaseClient, input: GoalInput) {
  return client.rpc('create_my_goal', {
    p_category: input.category,
    p_title: input.title,
    p_unit: input.unit ?? null,
    p_current_value: input.currentValue ?? null,
    p_target_value: input.targetValue ?? null,
    p_deadline_mode: input.deadlineMode ?? 'own_pace',
    p_flexible_period: input.flexiblePeriod ?? null,
    p_due_on: input.dueOn ?? null,
  });
}

export async function recordMyGoalProgress(client: SupabaseClient, goalId: string, value: number) {
  return client.rpc('record_my_goal_progress', { p_goal_id: goalId, p_value: value });
}

export async function setMyGoalStatus(client: SupabaseClient, goalId: string, status: GoalStatus) {
  return client.rpc('set_my_goal_status', { p_goal_id: goalId, p_status: status });
}

export async function deleteMyGoal(client: SupabaseClient, goalId: string) {
  return client.rpc('delete_my_goal', { p_goal_id: goalId });
}
