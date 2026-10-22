import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Brand } from '@/components/wayline/brand';
import { LanguageSwitcher } from '@/components/wayline/language-switcher';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return <main className="wl-centered-page"><LanguageSwitcher floating /><Brand /><div className="wl-error-code">404</div><h1>{t('notFound.title')}</h1><p>{t('notFound.description')}</p><Link className="wl-primary-link" to="/">{t('notFound.back')}</Link></main>;
}

