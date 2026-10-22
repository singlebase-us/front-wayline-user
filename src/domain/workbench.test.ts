import { describe, expect, it } from 'vitest';
import { formatDuration } from './workbench';

describe('formatDuration', () => {
  it('matches the admin minute, hour and day display rules', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(null, 'Pending estimate')).toBe('Pending estimate');
    expect(formatDuration(45)).toBe('45 MIN');
    expect(formatDuration(60)).toBe('60 MIN');
    expect(formatDuration(90)).toBe('1.5 HOUR');
    expect(formatDuration(1_440)).toBe('24.0 HOUR');
    expect(formatDuration(1_500)).toBe('1.0 DAY');
  });
});

