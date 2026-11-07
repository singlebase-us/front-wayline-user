import { useTranslation } from 'react-i18next';
import type { ChangeStatus, DeliveryStatus, TaskStatus } from '@/domain/workbench';
import { cn } from '@/lib/utils';

type Status = DeliveryStatus | TaskStatus | ChangeStatus;

export function StatusMark({ status }: { status: Status }) {
  const { t } = useTranslation();
  return (
    <span className={cn('wl-status', `wl-status--${status}`)}>
      {(status === 'completed' || status === 'applied' || status === 'changes_requested') && <span aria-hidden="true">{status === 'changes_requested' ? '!' : '✓'}</span>}
      {t(`status.${status}`)}
    </span>
  );
}

