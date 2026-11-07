import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return <>{!compact && <span>WAYLINE</span>}<span className="wl-brand__line" aria-hidden="true" /></>;
}

/** Outlined from public/fonts/dm-sans-700.ttf so the loading logo never swaps fonts. */
export function LoadingWordmark() {
  return (
    <svg className="wl-global-loading__logo" viewBox="0 0 254 34" role="img" aria-label="Wayline" focusable="false" fill="currentColor">
      <path transform="translate(0 -5.2)" d="M7.14 34 .884 10.2H5.78L9.928 28.798L14.824 10.2H19.89L24.65 28.798L28.832 10.2H33.762L27.336 34H21.862L17.306 16.66L12.58 34Z M41.36 34 50.064 10.2H55.266L63.936 34H59.074L52.648 15.436L46.188 34ZM45.202 28.594 46.426 25.024H58.53L59.72 28.594Z M79.218 34V25.636L71.194 10.2H76.396L82.006 21.964H81.088L86.664 10.2H91.832L83.808 25.636V34Z M100.654 34V10.2H105.244V30.43H115.682V34Z M125.626 34V10.2H130.216V34Z M140.874 34V10.2H145.464L156.412 26.622V10.2H161.002V34H156.412L145.464 17.612V34Z M171.66 34V10.2H187.3V13.906H176.25V20.128H186.28V23.698H176.25V30.294H187.3V34Z" />
      <path d="M219 9h34l-1.732 3h-34zM211.494 22h34l-1.732 3h-34z" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className={cn('wl-brand', compact && 'wl-brand--compact')} aria-label={`Wayline ${t('nav.overview')}`}>
      <BrandWordmark compact={compact} />
    </Link>
  );
}

