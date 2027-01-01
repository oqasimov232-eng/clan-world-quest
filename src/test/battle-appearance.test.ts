import { describe, expect, it } from 'vitest';
import { isWounded } from '../lib/battle-appearance';

describe('Yaralı döyüşçü görünüşü', () => {
  it('yalnız can 50%-dən aşağı olduqda aktivdir', () => {
    expect(isWounded(599, 1200)).toBe(true);
    expect(isWounded(600, 1200)).toBe(false);
    expect(isWounded(601, 1200)).toBe(false);
    expect(isWounded(0, 1200)).toBe(false);
  });
});