// Appearance only; never changes battle damage or health.
export function isWounded(hp: number, maxHp: number): boolean {
  return hp > 0 && maxHp > 0 && hp < maxHp * 0.5;
}