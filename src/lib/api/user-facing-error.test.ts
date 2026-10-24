import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { ApiError } from './errors';
import { userFacingError } from './user-facing-error';

describe('userFacingError', () => {
  it('turns backend codes into product copy without exposing internal messages', async () => {
    await i18n.changeLanguage('en');
    expect(userFacingError(new ApiError('invalid email or password', 401, 410003), i18n.t)).toBe(
      'The email or password is incorrect.',
    );
    expect(userFacingError(new ApiError('task resource conflict', 409, 421005), i18n.t)).toBe(
      'This content has changed. Refresh the page and try again.',
    );
  });

  it('uses localized fallback copy for unexpected errors', async () => {
    await i18n.changeLanguage('zh-CN');
    expect(userFacingError(new Error('leaseRequired'), i18n.t)).toBe('操作失败，请稍后重试。');
  });

  it('names invitation failures instead of a generic conflict', async () => {
    await i18n.changeLanguage('en');
    expect(userFacingError(new ApiError('invitation is not acceptable', 409, 422003), i18n.t)).toBe(
      'This invitation link can no longer be used.',
    );
    expect(userFacingError(new ApiError('user is already a member', 409, 422004), i18n.t)).toBe(
      'You are already a member of this workspace.',
    );
    expect(userFacingError(new ApiError('sent too recently', 409, 422005), i18n.t)).toBe(
      'This invitation was just resent. Please try again in a minute.',
    );

    await i18n.changeLanguage('zh-CN');
    expect(userFacingError(new ApiError('invalid invitation email', 400, 422001), i18n.t)).toBe(
      '这个邮箱地址看起来不太对，请检查后重试。',
    );
  });
});
