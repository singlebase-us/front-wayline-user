/** 服务工时：1 点 = 1 分钟，全部以整数分钟计算，页面只负责换算成"x 小时 y 分钟"展示。 */
export type ServicePointEntryKind = 'grant' | 'adjustment' | 'task_deduction';
export type ServiceRateType = 'workday' | 'weekend';

/** 计费倍率快照；`multiplierBp` 以基点表示，10000 = ×1.0。 */
export interface ServiceRate {
  type: ServiceRateType;
  multiplierBp: number;
}

export interface ServicePointAccount {
  organizationId: string;
  balancePoints: number;
  /** 尚未发生过任何充值或扣除时为 null。 */
  updatedAt: string | null;
}

export interface ServicePointEntry {
  id: string;
  kind: ServicePointEntryKind;
  /** 带符号：入账为正，扣除为负。 */
  points: number;
  requestId: string | null;
  nodeRef: string | null;
  workMinutes: number | null;
  rate: ServiceRate | null;
  note: string;
  createdAt: string;
}

export interface ServicePointDeduction {
  id: string;
  requestId: string;
  nodeRef: string;
  workMinutes: number;
  rate: ServiceRate;
  /** 本次扣掉的点数，始终为正。 */
  chargedPoints: number;
  note: string;
  createdAt: string;
}

export interface ServicePointUsageNode {
  nodeRef: string;
  estimatedMinutes: number | null;
  deductedMinutes: number;
  remainingMinutes: number | null;
  deductedPoints: number;
  deductible: boolean;
  /** 正式版本把预估改小后，已发生的扣除可能超过当前预估；历史扣除仍然有效。 */
  overEstimate: boolean;
}

export interface ServicePointUsage {
  requestId: string;
  publishedVersionId: string;
  account: ServicePointAccount;
  nodes: ServicePointUsageNode[];
  totals: {
    estimatedMinutes: number;
    /** 含已从当前计划移除的任务上的历史扣除。 */
    deductedMinutes: number;
    deductedPoints: number;
  };
  /** 已从当前计划移除的任务上的历史扣除分钟数，用于解释合计与逐项之和的差额。 */
  removedTaskMinutes: number;
}

export interface CursorList<T> {
  items: T[];
  nextCursor: string | null;
}

export const servicePointEntryKinds: readonly ServicePointEntryKind[] = ['grant', 'adjustment', 'task_deduction'];

export interface ServiceDurationParts {
  negative: boolean;
  hours: number;
  minutes: number;
}

export function splitServiceMinutes(totalMinutes: number): ServiceDurationParts {
  const absolute = Math.abs(Math.trunc(totalMinutes));
  return {
    negative: totalMinutes < 0 && absolute > 0,
    hours: Math.floor(absolute / 60),
    minutes: absolute % 60,
  };
}

/** 10000 → "×1.0"，15000 → "×1.5"；倍率由服务端快照，不在前端写死。 */
export function formatMultiplier(multiplierBp: number): string {
  const value = multiplierBp / 10_000;
  const text = Number.isInteger(value * 10) ? value.toFixed(1) : String(Number(value.toFixed(4)));
  return `×${text}`;
}

export function formatPointsNumber(points: number, locale?: string): string {
  return new Intl.NumberFormat(locale).format(points);
}

export function formatSignedPoints(points: number, locale?: string): string {
  return new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' }).format(points);
}

/** 追加下一页时按 id 去重，防止游标边界上的重复记录被渲染两次。 */
export function appendUniqueById<T extends { id: string }>(items: T[], incoming: T[]): T[] {
  const seen = new Set(items.map((item) => item.id));
  return [...items, ...incoming.filter((item) => !seen.has(item.id))];
}
