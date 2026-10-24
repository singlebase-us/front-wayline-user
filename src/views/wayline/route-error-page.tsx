import { useTranslation } from 'react-i18next';

export default function RouteErrorPage() {
  const { t } = useTranslation();

  return (
    <main className="wl-centered-page wl-route-error" role="alert">
      <div className="wl-route-error__mark" aria-hidden="true">!</div>
      <div className="wl-eyebrow">{t('routeError.eyebrow')}</div>
      <h1>{t('routeError.title')}</h1>
      <p>{t('routeError.description')}</p>
      <div className="wl-route-error__actions">
        <button type="button" className="wl-primary-button" onClick={() => window.location.reload()}>{t('routeError.reload')}</button>
        <button type="button" className="wl-route-error__secondary" onClick={() => window.location.assign('/')}>{t('routeError.home')}</button>
      </div>
    </main>
  );
}
