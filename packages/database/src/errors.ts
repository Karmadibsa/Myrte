import type { PostgrestError } from '@supabase/supabase-js';
import type { AppError } from '@myrte/domain';

export function mapPostgrestError(error: PostgrestError): AppError {
  if (error.code === '40001') return { code: 'conflict', retryable: true };
  if (error.code === 'PGRST116') return { code: 'not_found', retryable: false };
  return { code: 'unknown', retryable: false };
}
