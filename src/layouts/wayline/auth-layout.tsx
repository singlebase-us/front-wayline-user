import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';

export default function AuthLayout() {
  const { t } = useTranslation();
  return (
    <main className="wl-auth-shell">
      <LanguageSwitcher floating />
      <section className="wl-auth-aside" aria-label={t('authLayout.aria')}>
        <Brand />
        <div className="wl-auth-aside__content">
          <div className="wl-eyebrow">{t('authLayout.eyebrow')}</div>
          <h1>{t('authLayout.headlineLine1')}<br />{t('authLayout.headlineLine2')}</h1>
          <p>{t('authLayout.description')}</p>
        </div>
        <div className="wl-terminal-lines" aria-hidden="true"><span>{t('authLayout.requestReceived')}</span><span>{t('authLayout.planReady')}</span><span>{t('authLayout.deliveryRunning')}</span></div>
      </section>
      <section className="wl-auth-panel"><Outlet /></section>
    </main>
  );
}

