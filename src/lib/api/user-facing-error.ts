import type { TFunction } from 'i18next';
import { ApiError } from './errors';

const codeKeys: Record<string, string> = {
  'UI_PREVIEW': 'preview.readOnly',
  '410002': 'common.emailRegistered',
  '410003': 'common.signInFailed',
  '410004': 'common.accountDisabled',
  '410010': 'common.oauthFailed',
  '410011': 'common.serviceUnavailable',
  '410012': 'common.verifiedEmailRequired',
  '410015': 'forgotPassword.rateLimited',
  '410016': 'forgotPassword.unavailable',
  '410017': 'resetPassword.linkInvalid',
  '410018': 'signUp.inviteCodeInvalid',
  '422001': 'common.invitationEmailInvalid',
  '422002': 'common.invitationQuotaExceeded',
  '422003': 'common.invitationNotAcceptable',
  '422004': 'common.invitationAlreadyMember',
  '422005': 'common.invitationResendTooSoon',
};

export function userFacingError(error: unknown, t: TFunction): string {
  if (!(error instanceof ApiError)) return t('common.requestFailed');

  const codeKey = error.code === undefined ? undefined : codeKeys[String(error.code)];
  if (codeKey) return t(codeKey);

  switch (error.status) {
    case 400:
      return t('common.invalidInput');
    case 401:
      return t('common.signInFailed');
    case 403:
      return t('common.forbidden');
    case 404:
      return t('common.notFound');
    case 409:
      return t('common.conflict');
    case 503:
      return t('common.serviceUnavailable');
    default:
      return t('common.requestFailed');
  }
}
