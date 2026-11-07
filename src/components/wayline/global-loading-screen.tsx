import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { BrandWordmark } from '@/components/wayline/brand';
import { useWorkbench } from '@/context/workbench-context';
import { finishBootLoading, useGlobalLoadingStore } from '@/stores/global-loading-store';
import '@/css/global-loading.css';

/** Mounted once at the root. Driven by `runGlobalTransition` / `finishBootLoading`. */
export function GlobalLoadingScreen() {
  const { t } = useTranslation();
  const phase = useGlobalLoadingStore((state) => state.phase);
  const boot = useGlobalLoadingStore((state) => state.boot);
  // Render one frame with an empty bar so it can animate from zero.
  const [armed, setArmed] = useState(false);
  const active = phase !== 'idle';

  useEffect(() => {
    if (!active) { setArmed(false); return; }
    const frame = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(frame);
  }, [active]);

  const visiblePhase = armed ? phase : 'covering';
  const done = visiblePhase === 'complete' || visiblePhase === 'leaving';

  return (
    <Dialog open={active}>
      <DialogContent className="wl-global-loading" overlayClassName="wl-global-loading-backdrop" data-phase={visiblePhase}
        data-boot={boot || undefined} showCloseButton={false} aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t('common.loading')}</DialogTitle>
        <div className="wl-global-loading__content" aria-busy={!done}>
          <span className="wl-brand"><BrandWordmark /></span>
          <div className="wl-global-loading__bar" role="progressbar" aria-label={t('common.loading')}
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ? 100 : undefined}>
            <span />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Ends the first-load screen once the session (and, when signed in, the organizations) are known. */
export function BootLoadingSignal() {
  const { ready, user, organizationsLoaded } = useWorkbench();
  const settled = ready && (!user || organizationsLoaded);
  useEffect(() => { if (settled) void finishBootLoading(); }, [settled]);
  return null;
}
