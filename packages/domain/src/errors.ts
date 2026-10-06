export const appErrorCodes = [
  'auth_invalid_credentials',
  'auth_email_not_verified',
  'auth_reset_failed',
  'auth_mfa_required',
  'auth_admin_forbidden',
  'conflict',
  'not_found',
  'network',
  'validation',
  'unknown',
] as const;

export type AppErrorCode = (typeof appErrorCodes)[number];

export type AppError = {
  code: AppErrorCode;
  retryable: boolean;
  technicalId?: string;
};
