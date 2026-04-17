// CollisionSystem 碰撞系統測試
// 測試碰撞回呼的註冊、子彈擊中敵機處理、敵機碰撞主角處理
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CollisionSystem } from '../src/CollisionSystem.js';
import { CONFIG } from '../src/config.js';
import { handleCollision } from '../src/utils.js';

/**
 * 建立模擬的遊戲精靈（子彈或敵機）
 */
function createMockSprite(x = 0, y = 0) {
  return {
    x,
    y,
    active: true,
    visible: true,
    body: {
      setVelocityX: vi.fn(),
    },
    setActive(val) { this.active = val; },
    setVisible(val) { this.visible = val; },
  };
}

/**
 * 建立模擬的 Phaser Scene 物件
 * 記錄 overlap 呼叫以便驗證
 */
function createMockScene() {
  const overlaps = [];
  return {
    physics: {
      add: {
        overlap: vi.fn((a, b, callback, processCallback, context) => {
          overlaps.push({ a, b, callback, processCallback, context });
        }),
      },
    },
    _overlaps: overlaps,
  };
}

/**
 * 建立模擬的 HUD 物件
 */
function createMockHud() {
  return {
    addScore: vi.fn(),
  };
}

describe('CollisionSystem — 碰撞系統', () => {
  let system;
  let scene;
  let bulletGroup;
  let enemyGroup;
  let playerSprite;
  let hud;
  let gameOverCallback;

  beforeEach(() => {
    system = new CollisionSystem();
    scene = createMockScene();
    bulletGroup = { type: 'bulletGroup' };
    enemyGroup = { type: 'enemyGroup' };
    playerSprite = createMockSprite(50, 300);
    hud = createMockHud();
    gameOverCallback = vi.fn();
  });

  describe('setup — 註冊碰撞回呼', () => {
    it('應呼叫 scene.physics.add.overlap 兩次', () => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);

      expect(scene.physics.add.overlap).toHaveBeenCalledTimes(2);
    });

    it('應註冊子彈-敵機碰撞偵測', () => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);

      const firstCall = scene.physics.add.overlap.mock.calls[0];
      expect(firstCall[0]).toBe(bulletGroup);
      expect(firstCall[1]).toBe(enemyGroup);
      expect(firstCall[2]).toBe(system.onBulletHitEnemy);
      expect(firstCall[3]).toBeNull();
      expect(firstCall[4]).toBe(system);
    });

    it('應註冊主角-敵機碰撞偵測', () => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);

      const secondCall = scene.physics.add.overlap.mock.calls[1];
      expect(secondCall[0]).toBe(playerSprite);
      expect(secondCall[1]).toBe(enemyGroup);
      expect(secondCall[2]).toBe(system.onEnemyHitPlayer);
      expect(secondCall[3]).toBeNull();
      expect(secondCall[4]).toBe(system);
    });

    it('應儲存 hud 參考', () => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);

      expect(system.hud).toBe(hud);
    });

    it('應儲存 gameOverCallback 參考', () => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);

      expect(system.gameOverCallback).toBe(gameOverCallback);
    });
  });

  describe('onBulletHitEnemy — 子彈擊中敵機', () => {
    beforeEach(() => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);
    });

    it('應將子彈與敵機設為非活躍（active = false）', () => {
      const bullet = createMockSprite(200, 300);
      const enemy = createMockSprite(200, 300);

      system.onBulletHitEnemy(bullet, enemy);

      expect(bullet.active).toBe(false);
      expect(enemy.active).toBe(false);
    });

    it('應隱藏子彈與敵機精靈（visible = false）', () => {
      const bullet = createMockSprite(200, 300);
      const enemy = createMockSprite(200, 300);

      system.onBulletHitEnemy(bullet, enemy);

      expect(bullet.visible).toBe(false);
      expect(enemy.visible).toBe(false);
    });

    it('應停止子彈與敵機的速度', () => {
      const bullet = createMockSprite(200, 300);
      const enemy = createMockSprite(200, 300);

      system.onBulletHitEnemy(bullet, enemy);

      expect(bullet.body.setVelocityX).toHaveBeenCalledWith(0);
      expect(enemy.body.setVelocityX).toHaveBeenCalledWith(0);
    });

    it('應呼叫 hud.addScore 並傳入 SCORE_PER_KILL', () => {
      const bullet = createMockSprite(200, 300);
      const enemy = createMockSprite(200, 300);

      system.onBulletHitEnemy(bullet, enemy);

      expect(hud.addScore).toHaveBeenCalledWith(CONFIG.SCORE_PER_KILL);
    });

    it('應呼叫 hud.addScore 恰好一次', () => {
      const bullet = createMockSprite(200, 300);
      const enemy = createMockSprite(200, 300);

      system.onBulletHitEnemy(bullet, enemy);

      expect(hud.addScore).toHaveBeenCalledTimes(1);
    });
  });

  describe('onEnemyHitPlayer — 敵機碰撞主角', () => {
    beforeEach(() => {
      system.setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback);
    });

    it('應呼叫 gameOverCallback', () => {
      const enemy = createMockSprite(50, 300);

      system.onEnemyHitPlayer(playerSprite, enemy);

      expect(gameOverCallback).toHaveBeenCalledTimes(1);
    });

    it('gameOverCallback 未設定時不應拋出錯誤', () => {
      system.gameOverCallback = null;
      const enemy = createMockSprite(50, 300);

      expect(() => {
        system.onEnemyHitPlayer(playerSprite, enemy);
      }).not.toThrow();
    });
  });
});
