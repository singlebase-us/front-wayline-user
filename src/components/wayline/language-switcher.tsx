import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { SupportedLanguage } from '@/i18n';

export function LanguageSwitcher({ floating = false }: { floating?: boolean }) {
  const { i18n, t } = useTranslation();
  const currentLanguage: SupportedLanguage = i18n.resolvedLanguage === 'en' ? 'en' : 'zh-CN';

  return (
    <div className={cn('wl-language-switcher', floating && 'wl-language-switcher--floating')} role="group" aria-label={t('language.label')}>
      <button type="button" className={cn(currentLanguage === 'zh-CN' && 'is-active')} aria-pressed={currentLanguage === 'zh-CN'} onClick={() => void i18n.changeLanguage('zh-CN')}>{t('language.chinese')}</button>
      <button type="button" className={cn(currentLanguage === 'en' && 'is-active')} aria-pressed={currentLanguage === 'en'} onClick={() => void i18n.changeLanguage('en')}>{t('language.english')}</button>
    </div>
  );
}
