import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatMultiplier,
  formatPointsNumber,
  formatSignedPoints,
  splitServiceMinutes,
  type ServiceRate,
} from '@/domain/service-points';
import { cn } from '@/lib/utils';

export interface ServiceTimeFormat {
  /** 分钟 → "12h 30m" / "12 小时 30 分钟"；负数带减号。 */
  duration: (minutes: number) => string;
  /** 点数 → "750 points" / "750 点"。 */
  points: (points: number) => string;
  /** 带符号的流水点数 → "+1,800" / "-90"。 */
  signedPoints: (points: number) => string;
}

export function useServiceTimeFormat(): ServiceTimeFormat {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  return useMemo(() => ({
    duration: (value: number) => {
      const { negative, hours, minutes } = splitServiceMinutes(value);
      const text = hours === 0
        ? t('serviceTime.durationMinutes', { minutes })
        : minutes === 0
          ? t('serviceTime.durationHours', { hours: formatPointsNumber(hours, locale) })
          : t('serviceTime.durationHoursMinutes', { hours: formatPointsNumber(hours, locale), minutes });
      return negative ? `-${text}` : text;
    },
    points: (value: number) => Math.abs(value) === 1
      ? t('serviceTime.pointOne', { formatted: formatPointsNumber(value, locale) })
      : t('serviceTime.points', { formatted: formatPointsNumber(value, locale) }),
    signedPoints: (value: number) => formatSignedPoints(value, locale),
  }), [locale, t]);
}

/** 计费类型标签；周末倍率必须直接可见，不能只写"周末"。 */
export function ServiceRateTag({ rate }: { rate: ServiceRate }) {
  const { t } = useTranslation();
  return (
    <span className={cn('wl-rate-tag', rate.type === 'weekend' && 'is-weekend')}>
      {t(rate.type === 'weekend' ? 'serviceTime.rateWeekend' : 'serviceTime.rateWorkday')} {formatMultiplier(rate.multiplierBp)}
    </span>
  );
}
