import { describe, expect, it } from 'vitest';
import { roundClip } from '../lib/battle-sound';

describe('Raund elanları', () => {
  it('ikinci və üçüncü raund ayrı səs hissələrini oynadır', () => {
    expect(roundClip(2)).toEqual([2.13, 3.65]);
    expect(roundClip(3)).toEqual([4.13, 5.84]);
  });
  it('olmayan raundda başqa raundu təkrar səsləndirmir', () => {
    expect(roundClip(0)).toBeNull();
    expect(roundClip(11)).toBeNull();
    expect(roundClip(1.5)).toBeNull();
  });
});