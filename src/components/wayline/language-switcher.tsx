import { useEffect, useId, useRef, useState } from 'react';
import { Globe2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SupportedLanguage } from '@/i18n';
import { runGlobalTransition } from '@/stores/global-loading-store';

/** `onBrand`: white variant for the blue workspace bar. */
export function LanguageSwitcher({ floating = false, onBrand = false }: { floating?: boolean; onBrand?: boolean }) {
  const { i18n, t } = useTranslation();
  const currentLanguage: SupportedLanguage = i18n.resolvedLanguage === 'en' ? 'en' : 'zh-CN';
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const optionsId = useId();

  useEffect(() => {
    if (!open) return;
    options.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const close = () => { setOpen(false); trigger.current?.focus(); };
  const select = async (language: SupportedLanguage) => {
    close();
    if (language === currentLanguage) return;
    try {
      await runGlobalTransition(() => i18n.changeLanguage(language));
    } catch {
      toast.error(i18n.t('language.failed'));
    }
  };

  return (
    <div ref={root} className={cn('wl-language-control', floating && 'wl-language-control--floating', onBrand && 'wl-language-control--on-brand')} data-open={open}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } }}>
      <div className="wl-language-morph" data-open={open}>
        <Button ref={trigger} type="button" variant="ghost" size="icon" className="wl-language-globe"
          aria-label={t('language.label')} aria-expanded={open} aria-controls={optionsId}
          aria-hidden={open} tabIndex={open ? -1 : 0} onClick={() => setOpen(true)}>
          <Globe2 aria-hidden="true" />
        </Button>
        <div ref={options} id={optionsId} className="wl-language-options" role="group" aria-label={t('language.label')} inert={!open}>
          <button type="button" lang="zh-CN" aria-pressed={currentLanguage === 'zh-CN'} onClick={() => void select('zh-CN')}>{t('language.chinese')}</button>
          <button type="button" lang="en" aria-pressed={currentLanguage === 'en'} onClick={() => void select('en')}>{t('language.english')}</button>
        </div>
      </div>
    </div>
  );
}
