import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AuthNetworkArt } from '@/components/wayline/auth-network-art';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';

export default function AuthLayout() {
  const { t } = useTranslation();
  return (
    <main className="wl-auth-shell">
      <LanguageSwitcher floating />
      <section className="wl-auth-aside" aria-label={t('authLayout.aria')}>
        <Brand />
        <div className="wl-auth-aside__art"><AuthNetworkArt /></div>
        <p className="wl-auth-aside__content">{t('authLayout.description')}</p>
      </section>
      <section className="wl-auth-panel"><Outlet /></section>
    </main>
  );
}

