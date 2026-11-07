import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return <>{!compact && <span>WAYLINE</span>}<span className="wl-brand__line" aria-hidden="true" /></>;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn('wl-brand', compact && 'wl-brand--compact')} aria-label={`Wayline ${t('nav.overview')}`}>
      <BrandWordmark compact={compact} />
    </Link>
  );
}

