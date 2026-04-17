// 測試環境驗證 — 確認 vitest 與 fast-check 可正常運作
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

describe('測試環境驗證', () => {
  it('vitest 可正常執行', () => {
    expect(1 + 1).toBe(2);
  });

  it('fast-check 可正常執行屬性測試', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        // 加法交換律
        return a + b === b + a;
      })
    );
  });

  it('可匯入 src/config.js 的 CONFIG 常數', async () => {
    const { CONFIG } = await import('../src/config.js');
    expect(CONFIG).toBeDefined();
    expect(CONFIG.GAME_WIDTH).toBe(480);
    expect(CONFIG.GAME_HEIGHT).toBe(640);
  });
});
