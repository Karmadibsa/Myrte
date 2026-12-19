import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  activateSessionPlanB,
  createCustomTag,
  deleteCustomTag,
  getAdminFeedbackReports,
  getMyCustomTags,
  getMyFeedbackReports,
  getMySessionFlowSummary,
  setSessionPlanB,
  submitFeedbackReport,
  updateAdminFeedbackReportStatus,
} from './v2';

function makeRpcClient() {
  const rpc = vi.fn().mockResolvedValue({ data: { ok: true }, error: null });
  return {
    client: { rpc } as unknown as SupabaseClient,
    rpc,
  };
}

describe('V2 database RPC wrappers', () => {
  it('calls set_session_plan_b and activate_session_plan_b with normalized parameters', async () => {
    const { client, rpc } = makeRpcClient();

    await setSessionPlanB(client, {
      sessionId: 'sess-1',
      planBDescription: 'Marche 15 min',
    });
    expect(rpc).toHaveBeenCalledWith('set_session_plan_b', {
      p_session_id: 'sess-1',
      p_plan_b_description: 'Marche 15 min',
    });

    await activateSessionPlanB(client, {
      sessionId: 'sess-1',
      dayConditions: ['fatigue', 'weather'],
      markCompleted: true,
      counterfactualAnswer: 'cancelled',
    });
    expect(rpc).toHaveBeenCalledWith('activate_session_plan_b', {
      p_session_id: 'sess-1',
      p_day_conditions: ['fatigue', 'weather'],
      p_mark_completed: true,
      p_counterfactual_answer: 'cancelled',
    });
  });

  it('calls activate_session_plan_b with defaults when optional fields are omitted', async () => {
    const { client, rpc } = makeRpcClient();
    await activateSessionPlanB(client, { sessionId: 'sess-2' });

    expect(rpc).toHaveBeenCalledWith('activate_session_plan_b', {
      p_session_id: 'sess-2',
      p_day_conditions: null,
      p_mark_completed: false,
      p_counterfactual_answer: null,
    });
  });

  it('calls get_my_session_flow_summary with default and explicit window days', async () => {
    const { client, rpc } = makeRpcClient();

    await getMySessionFlowSummary(client);
    expect(rpc).toHaveBeenCalledWith('get_my_session_flow_summary', { p_days: 28 });

    await getMySessionFlowSummary(client, 14);
    expect(rpc).toHaveBeenCalledWith('get_my_session_flow_summary', { p_days: 14 });
  });

  it('calls feedback report RPCs with explicit defaults', async () => {
    const { client, rpc } = makeRpcClient();

    await submitFeedbackReport(client, {
      kind: 'idea',
      routePath: '/suivi/tendances',
      category: 'Graphique',
      severity: 'suggestion',
      summary: 'Ajouter le total sur la légende',
    });
    expect(rpc).toHaveBeenCalledWith('submit_feedback_report', {
      p_kind: 'idea',
      p_route_path: '/suivi/tendances',
      p_category: 'Graphique',
      p_severity: 'suggestion',
      p_summary: 'Ajouter le total sur la légende',
      p_metadata: {},
    });

    await getMyFeedbackReports(client);
    expect(rpc).toHaveBeenCalledWith('get_my_feedback_reports', { p_limit: 20 });
  });

  it('calls custom tag CRUD RPCs', async () => {
    const { client, rpc } = makeRpcClient();

    await createCustomTag(client, { label: 'Sous la pluie' });
    expect(rpc).toHaveBeenCalledWith('create_custom_tag', {
      p_label: 'Sous la pluie',
      p_tone: 'plum',
    });

    await getMyCustomTags(client);
    expect(rpc).toHaveBeenCalledWith('get_my_custom_tags');

    await deleteCustomTag(client, 'tag-1');
    expect(rpc).toHaveBeenCalledWith('delete_custom_tag', { p_tag_id: 'tag-1' });
  });

  it('calls admin feedback triage RPCs with defaults and explicit filters', async () => {
    const { client, rpc } = makeRpcClient();

    await getAdminFeedbackReports(client);
    expect(rpc).toHaveBeenCalledWith('admin_list_feedback_reports', {
      p_status: null,
      p_limit: 50,
    });

    await getAdminFeedbackReports(client, { status: 'triaged', limit: 25 });
    expect(rpc).toHaveBeenCalledWith('admin_list_feedback_reports', {
      p_status: 'triaged',
      p_limit: 25,
    });

    await updateAdminFeedbackReportStatus(client, {
      reportId: 'rep-1',
      status: 'resolved',
    });
    expect(rpc).toHaveBeenCalledWith('admin_update_feedback_report_status', {
      p_report_id: 'rep-1',
      p_status: 'resolved',
    });
  });
});
