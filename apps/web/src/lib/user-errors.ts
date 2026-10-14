// Compatibility re-export: Web and Admin now share a single safe error contract.
export {
  classifyPublicError,
  publicErrorMessage,
  toPublicActionError,
} from '@myrte/domain';
export type { PublicAction, PublicActionError, PublicErrorCode } from '@myrte/domain';
