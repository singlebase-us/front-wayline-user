import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import i18n, { defaultLanguage, resolveLanguage } from './index';

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('i18n resources', () => {
  afterAll(async () => {
    await i18n.changeLanguage('zh-CN');
  });

  it('defaults to English while honoring a stored language preference', () => {
    expect(defaultLanguage).toBe('en');
    expect(resolveLanguage(null)).toBe('en');
    expect(resolveLanguage('fr-FR')).toBe('en');
    expect(resolveLanguage('zh-CN')).toBe('zh-CN');
  });

  it('provides Chinese and English interface translations', async () => {
    await i18n.changeLanguage('zh-CN');
    expect(i18n.t('requests.title')).toBe('交付需求');

    await i18n.changeLanguage('en');
    expect(i18n.t('requests.title')).toBe('Delivery requests');
  });

  it('describes pending plan review as awaiting both sides without assigning blame', async () => {
    await i18n.changeLanguage('zh-CN');
    expect(i18n.t('requestDetail.reviewTitle')).toBe('交付计划更新等待双方确认');
    expect(i18n.t('review.confirmedToast')).toBe('计划已确认');

    await i18n.changeLanguage('en');
    expect(i18n.t('requestDetail.reviewTitle')).toBe('An updated delivery plan is awaiting confirmation from both sides');
    expect(i18n.t('review.confirmedToast')).toBe('Plan confirmed');
  });

  it('localizes existing mock business content', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('mock.requests.request-checkout.title')).toBe('Refactor subscription checkout and invoicing');
    expect(i18n.t('mock.nodes.n_contract.title')).toBe('Define the payment state contract');
  });

  it('keeps Chinese and English resource keys in sync', () => {
    const flatten = (value: unknown, prefix = ''): string[] => {
      if (!value || typeof value !== 'object') return [prefix];
      return Object.entries(value).flatMap(([key, child]) => flatten(child, prefix ? `${prefix}.${key}` : key));
    };
    const chinese = i18n.getResourceBundle('zh-CN', 'translation');
    const english = i18n.getResourceBundle('en', 'translation');

    expect(flatten(english).sort()).toEqual(flatten(chinese).sort());
  });

  it('interpolates every placeholder with i18next syntax', () => {
    // 单花括号不会被 i18next 替换，界面上会原样显示 {date} 这样的占位符。
    const strings = (value: unknown): string[] =>
      typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings);
    for (const language of ['zh-CN', 'en']) {
      for (const text of strings(i18n.getResourceBundle(language, 'translation'))) {
        expect(text).not.toMatch(/(^|[^{])\{[a-zA-Z]\w*\}(?![}])/u);
      }
    }
  });

  it('words the invitation landing page honestly in both languages', async () => {
    const keys = [
      'invitation.expiredTitle', 'invitation.expiredDescription',
      'invitation.acceptedTitle', 'invitation.acceptedDescription',
      'invitation.revokedTitle', 'invitation.revokedDescription',
      'invitation.memberAlreadyDescription',
      'organization.invitationState.pending', 'organization.invitationState.accepted',
      'organization.invitationState.expired', 'organization.invitationState.revoked',
      'organization.emailSentNotice', 'organization.emailFailedNotice', 'organization.emailQueuedNotice',
      'organization.deliveryState.sent', 'organization.deliveryState.failed', 'organization.deliveryState.queued',
    ];
    for (const language of ['zh-CN', 'en']) {
      for (const key of keys) {
        expect(i18n.exists(key, { lng: language }), `missing ${language} key: ${key}`).toBe(true);
      }
    }

    await i18n.changeLanguage('en');
    expect(i18n.t('organization.emailQueuedNotice')).toContain('no email delivery');
    expect(i18n.t('organization.emailSentNotice', { email: 'a***@corp.com' })).toBe(
      'We emailed the invitation to a***@corp.com.',
    );

    await i18n.changeLanguage('zh-CN');
    expect(i18n.t('organization.emailFailedNotice')).toBe('邮件发送失败，请把下面的链接直接发给对方。');
    expect(i18n.t('organization.deliveryState.queued')).toBe('未通过邮件投递');
  });

  it('defines every static translation key used by product components', () => {
    const files = [
      ...sourceFiles(join(process.cwd(), 'src/components/wayline')),
      ...sourceFiles(join(process.cwd(), 'src/layouts/wayline')),
      ...sourceFiles(join(process.cwd(), 'src/views/wayline')),
      join(process.cwd(), 'src/components/ui/dialog.tsx'),
    ];
    const keys = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)].map((match) => match[1]));

    for (const key of new Set(keys)) {
      expect(i18n.exists(key, { lng: 'zh-CN' }), `missing zh-CN key: ${key}`).toBe(true);
      expect(i18n.exists(key, { lng: 'en' }), `missing en key: ${key}`).toBe(true);
    }
  });
});
