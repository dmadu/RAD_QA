import { AuthError, BrowserAuthError, InteractionRequiredAuthError } from '@azure/msal-browser';

export const SIGN_IN_CANCELLED_MESSAGE = 'Sign-in was cancelled. Please sign in to continue.';
export const SESSION_INVALID_MESSAGE = 'Your session is no longer valid. Please sign in again.';
export const GENERIC_SIGN_IN_MESSAGE = 'Sign-in failed. Please try again or contact IT support.';

/** Maps MSAL errors to safe, human-readable messages. Never exposes raw details. */
export function mapAuthError(error: unknown): string {
  if (error instanceof AuthError && error.errorCode === 'user_cancelled') {
    return SIGN_IN_CANCELLED_MESSAGE;
  }
  if (error instanceof InteractionRequiredAuthError) {
    return 'Sign-in needs to be completed again. Please sign in.';
  }
  if (error instanceof BrowserAuthError) {
    return 'Sign-in could not be completed in this browser. Please try again.';
  }
  return GENERIC_SIGN_IN_MESSAGE;
}
