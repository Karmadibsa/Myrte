import { describe, expect, it } from 'vitest';
import { isRecordedOfflineMutation } from './verify-unconfirmed';

const userId='11111111-1111-4111-8111-111111111111';
const otherUser='22222222-2222-4222-8222-222222222222';
const requestId='33333333-3333-4333-8333-333333333333';
const anotherRequest='44444444-4444-4444-8444-444444444444';
const sessionId='55555555-5555-4555-8555-555555555555';
const activityId='66666666-6666-4666-8666-666666666666';

const planned={
  kind:'create_planned_session' as const,
  payload:{clientRequestId:requestId,activityTypeId:activityId,
    planningPrecision:'date' as const,plannedDate:'2026-10-15'},
};
const spontaneous={
  kind:'create_spontaneous_session' as const,
  payload:{clientRequestId:requestId,activityTypeId:activityId,
    actualStartedAt:'2026-10-15T16:00:00+02:00'},
};
const result={
  kind:'record_session_result' as const,
  payload:{clientRequestId:requestId,sessionId,
    expectedUpdatedAt:'2026-10-15T09:00:00+02:00',
    resultStatus:'completed_as_planned' as const,secondaryReasonIds:[]},
};
const review={
  kind:'submit_weekly_review' as const,
  payload:{clientRequestId:requestId,weekStart:'2026-10-12',
    wantsChange:'unsure' as const,helpedOrComplicatedText:'',
    expectedUpdatedAt:null},
};

describe('read-only verification of a stored offline write',()=>{
  it('recognizes a matching planned or spontaneous activity from the same account',()=>{
    expect(isRecordedOfflineMutation(planned,{
      id:sessionId,user_id:userId,origin:'planned',client_request_id:requestId,
    },userId)).toBe(true);
    expect(isRecordedOfflineMutation(spontaneous,{
      id:sessionId,user_id:userId,origin:'spontaneous',client_request_id:requestId,
    },userId)).toBe(true);
  });

  it('requires both the recorded result status and its exact request UUID',()=>{
    const row={id:sessionId,user_id:userId,result_status:'completed_as_planned',
      result_client_request_id:requestId};
    expect(isRecordedOfflineMutation(result,row,userId)).toBe(true);
    expect(isRecordedOfflineMutation(result,{
      ...row,result_client_request_id:anotherRequest,
    },userId)).toBe(false);
    expect(isRecordedOfflineMutation(result,{
      ...row,result_status:'cancelled',
    },userId)).toBe(false);
  });

  it('requires exact week and most recent request ID in the returned review',()=>{
    const row={id:sessionId,user_id:userId,week_start:'2026-10-12',
      last_client_request_id:requestId};
    expect(isRecordedOfflineMutation(review,row,userId)).toBe(true);
    expect(isRecordedOfflineMutation(review,{...row,week_start:'2026-10-05'},userId)).toBe(false);
    expect(isRecordedOfflineMutation(review,{
      ...row,last_client_request_id:anotherRequest,
    },userId)).toBe(false);
  });

  it('refuses another account, missing data or ambiguous responses',()=>{
    for(const item of [planned,spontaneous,result,review]){
      const row={id:sessionId,user_id:otherUser,origin:'planned',
        client_request_id:requestId,result_status:'completed_as_planned',
        result_client_request_id:requestId,week_start:'2026-10-12',
        last_client_request_id:requestId};
      expect(isRecordedOfflineMutation(item,row,userId)).toBe(false);
      expect(isRecordedOfflineMutation(item,null,userId)).toBe(false);
      expect(isRecordedOfflineMutation(item,[row],userId)).toBe(false);
      expect(isRecordedOfflineMutation(item,{...row,user_id:userId},'')).toBe(false);
    }
  });
});
