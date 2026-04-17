// 純邏輯工具函式屬性測試
// 使用 fast-check 進行屬性基礎測試（Property-Based Testing）
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  clampPosition,
  applyTouchDelta,
  canFire,
  createBulletParams,
  isOutOfBoundsRight,
  isOutOfBoundsLeft,
  getRandomSpawnDelay,
  createEnemyParams,
  calculateScore,
  handleCollision,
} from '../src/utils.js';

describe('純邏輯工具函式 — 屬性測試', () => {
  // Feature: side-scrolling-shooter, Property 1: 主角邊界夾持
  // **Validates: Requirements 2.2**
  it('Property 1：對任意座標值，clampPosition 結果應在 [0, width] 與 [0, height] 範圍內', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),  // x
        fc.double({ min: -1e6, max: 1e6, noNaN: true }),  // y
        fc.double({ min: 1, max: 1e4, noNaN: true }),     // width（正值）
        fc.double({ min: 1, max: 1e4, noNaN: true }),     // height（正值）
        (x, y, width, height) => {
          const result = clampPosition(x, y, width, height);
          expect(result.x).toBeGreaterThanOrEqual(0);
          expect(result.x).toBeLessThanOrEqual(width);
          expect(result.y).toBeGreaterThanOrEqual(0);
          expect(result.y).toBeLessThanOrEqual(height);
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 2: 觸控相對位移
  // **Validates: Requirements 2.4**
  it('Property 2：對任意位移向量與合法初始位置，applyTouchDelta 結果應等於初始位置加上位移', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // pos.x
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // pos.y
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // delta.dx
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // delta.dy
        (px, py, dx, dy) => {
          const pos = { x: px, y: py };
          const delta = { dx, dy };
          const result = applyTouchDelta(pos, delta);
          expect(result.x).toBeCloseTo(px + dx, 5);
          expect(result.y).toBeCloseTo(py + dy, 5);
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 3: 自動射擊冷卻
  // **Validates: Requirements 3.1**
  it('Property 3：對任意 currentTime 與 lastFired，canFire 當且僅當間隔 >= interval 時回傳 true', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e8, noNaN: true }),   // currentTime
        fc.double({ min: 0, max: 1e8, noNaN: true }),   // lastFired
        fc.double({ min: 1, max: 1e4, noNaN: true }),   // interval（正值）
        (currentTime, lastFired, interval) => {
          const result = canFire(currentTime, lastFired, interval);
          const elapsed = currentTime - lastFired;
          if (elapsed >= interval) {
            expect(result).toBe(true);
          } else {
            expect(result).toBe(false);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 4: 子彈初始化不變量
  // **Validates: Requirements 3.2, 3.4**
  it('Property 4：對任意主角位置，createBulletParams 的 x >= playerX、y === playerY、速度 === bulletSpeed', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e4, noNaN: true }),   // playerX
        fc.double({ min: 0, max: 1e4, noNaN: true }),   // playerY
        fc.double({ min: 1, max: 1e4, noNaN: true }),   // bulletSpeed
        (playerX, playerY, bulletSpeed) => {
          const result = createBulletParams(playerX, playerY, bulletSpeed);
          expect(result.x).toBeGreaterThanOrEqual(playerX);
          expect(result.y).toBe(playerY);
          expect(result.velocityX).toBe(bulletSpeed);
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 5: 子彈超出畫面清理
  // **Validates: Requirements 3.3**
  it('Property 5：對任意子彈 x 座標，isOutOfBoundsRight 當 x > boundary 時回傳 true', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // x
        fc.double({ min: 0, max: 1e4, noNaN: true }),     // boundary
        (x, boundary) => {
          const result = isOutOfBoundsRight(x, boundary);
          if (x > boundary) {
            expect(result).toBe(true);
          } else {
            expect(result).toBe(false);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 6: 敵機生成不變量
  // **Validates: Requirements 4.1, 4.2, 4.3**
  it('Property 6：對任意生成參數，createEnemyParams 的 x >= gameWidth、y 在 [0, gameHeight]、速度 === -enemySpeed', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 100, max: 2000, noNaN: true }),  // gameWidth
        fc.double({ min: 100, max: 2000, noNaN: true }),  // gameHeight
        fc.double({ min: 1, max: 1e4, noNaN: true }),     // enemySpeed
        (gameWidth, gameHeight, enemySpeed) => {
          const result = createEnemyParams(gameWidth, gameHeight, enemySpeed);
          expect(result.x).toBeGreaterThanOrEqual(gameWidth);
          expect(result.y).toBeGreaterThanOrEqual(0);
          expect(result.y).toBeLessThanOrEqual(gameHeight);
          expect(result.velocityX).toBe(-enemySpeed);
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 7: 敵機超出畫面清理
  // **Validates: Requirements 4.4**
  it('Property 7：對任意敵機 x 座標，isOutOfBoundsLeft 當 x < -margin 時回傳 true', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1e4, max: 1e4, noNaN: true }),  // x
        fc.double({ min: 0, max: 1e4, noNaN: true }),     // margin
        (x, margin) => {
          const result = isOutOfBoundsLeft(x, margin);
          if (x < -margin) {
            expect(result).toBe(true);
          } else {
            expect(result).toBe(false);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 8: 碰撞雙方銷毀
  // **Validates: Requirements 5.1**
  it('Property 8：對任意碰撞事件，handleCollision 處理後子彈與敵機的 active 皆為 false', () => {
    fc.assert(
      fc.property(
        fc.boolean(),  // bullet 初始 active 狀態
        fc.boolean(),  // enemy 初始 active 狀態
        (bulletActive, enemyActive) => {
          const bullet = { active: bulletActive };
          const enemy = { active: enemyActive };
          handleCollision(bullet, enemy);
          expect(bullet.active).toBe(false);
          expect(enemy.active).toBe(false);
        }
      ),
      { numRuns: 200 }
    );
  });

  // Feature: side-scrolling-shooter, Property 9: 分數系統一致性
  // **Validates: Requirements 5.2, 7.2**
  it('Property 9：對任意非負整數分數 s，calculateScore(s, points) === s + points', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 1e6 }),   // currentScore（非負整數）
        fc.nat({ max: 1e4 }),   // points（非負整數）
        (currentScore, points) => {
          const result = calculateScore(currentScore, points);
          expect(result).toBe(currentScore + points);
        }
      ),
      { numRuns: 200 }
    );
  });
});
