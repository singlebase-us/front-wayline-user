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

  it('keeps password reset failures about the reset flow rather than the sign-in form', async () => {
    await i18n.changeLanguage('zh-CN');
    expect(userFacingError(new ApiError('too many password reset requests', 409, 410015), i18n.t)).toBe(
      '刚刚已经发送过一次，请稍后再试。',
    );
    expect(userFacingError(new ApiError('password reset is unavailable', 503, 410016), i18n.t)).toBe(
      '暂时无法发送重置邮件，请稍后再试。',
    );

    await i18n.changeLanguage('en');
    expect(userFacingError(new ApiError('invalid or expired password reset link', 401, 410017), i18n.t)).toBe(
      'This reset link is invalid or has expired.',
    );
  });

  it('explains an invalid registration invite code', async () => {
    await i18n.changeLanguage('en');
    expect(userFacingError(new ApiError('invalid invite code', 403, 410018), i18n.t)).toBe(
      'This invite code is invalid. Check it and try again.',
    );

    await i18n.changeLanguage('zh-CN');
    expect(userFacingError(new ApiError('invalid invite code', 403, 410018), i18n.t)).toBe('邀请码无效，请检查后重试。');
  });
});
