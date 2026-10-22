import { describe, expect, it } from 'vitest';
import { formatDuration } from './workbench';

describe('formatDuration', () => {
  it('formats missing, minute, integer-hour and decimal-hour estimates', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(null, 'Pending estimate')).toBe('Pending estimate');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(120)).toBe('2h');
    expect(formatDuration(90)).toBe('1.5h');
  });
});

