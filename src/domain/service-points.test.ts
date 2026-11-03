import { describe, expect, it } from 'vitest';
import { appendUniqueById, formatMultiplier, formatSignedPoints, splitServiceMinutes } from './service-points';

describe('service time display rules', () => {
  it('splits whole minutes into hours and minutes', () => {
    expect(splitServiceMinutes(750)).toEqual({ negative: false, hours: 12, minutes: 30 });
    expect(splitServiceMinutes(45)).toEqual({ negative: false, hours: 0, minutes: 45 });
    expect(splitServiceMinutes(1_800)).toEqual({ negative: false, hours: 30, minutes: 0 });
    expect(splitServiceMinutes(0)).toEqual({ negative: false, hours: 0, minutes: 0 });
  });

  it('keeps the sign of a debit separate from its duration', () => {
    expect(splitServiceMinutes(-135)).toEqual({ negative: true, hours: 2, minutes: 15 });
  });

  it('shows the server multiplier snapshot instead of a hard-coded rate', () => {
    expect(formatMultiplier(10_000)).toBe('×1.0');
    expect(formatMultiplier(15_000)).toBe('×1.5');
    expect(formatMultiplier(12_500)).toBe('×1.25');
  });

  it('signs ledger points for credits and debits', () => {
    expect(formatSignedPoints(1_800, 'en')).toBe('+1,800');
    expect(formatSignedPoints(-90, 'en')).toBe('-90');
    expect(formatSignedPoints(0, 'en')).toBe('0');
  });

  it('appends the next page without repeating entries at the cursor boundary', () => {
    const merged = appendUniqueById([{ id: 'a' }, { id: 'b' }], [{ id: 'b' }, { id: 'c' }]);
    expect(merged.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });
});
