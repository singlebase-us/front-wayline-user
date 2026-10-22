import { Link } from 'react-router';
import { Route } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn('wl-brand', compact && 'wl-brand--compact')} aria-label={`Wayline ${t('nav.overview')}`}>
      <span className="wl-brand__mark"><Route aria-hidden="true" /></span>
      {!compact && <span>WAYLINE<span className="wl-brand__cursor">_</span></span>}
    </Link>
  );
}

