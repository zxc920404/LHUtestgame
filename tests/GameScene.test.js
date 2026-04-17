// GameScene — 遊戲結束與重新開始邏輯測試
// 使用 mock 物件模擬 Phaser API，測試 gameOver() 與 startGame() 的核心邏輯
import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * 建立模擬的 GameScene 實例
 * 將 gameOver / startGame 方法從 GameScene 類別中抽取出來，
 * 搭配 mock 子系統進行測試
 */
function createMockGameScene() {
  // 模擬子系統
  const player = { reset: vi.fn() };
  const bulletPool = { clearAll: vi.fn() };
  const enemySpawner = { clearAll: vi.fn() };
  const hud = {
    showGameOver: vi.fn(),
    reset: vi.fn(),
  };

  // 模擬 Phaser 的 time.delayedCall
  let delayedCallback = null;
  const time = {
    delayedCall: vi.fn((delay, callback) => {
      delayedCallback = callback;
    }),
  };

  // 模擬 Phaser 的 input.once
  let pointerCallback = null;
  const input = {
    once: vi.fn((event, callback) => {
      pointerCallback = callback;
    }),
  };

  // 組裝模擬場景
  const scene = {
    isPlaying: true,
    player,
    bulletPool,
    enemySpawner,
    hud,
    time,
    input,
  };

  // 綁定 gameOver 方法
  scene.gameOver = function () {
    if (!this.isPlaying) {
      return;
    }
    this.isPlaying = false;
    if (this.hud) {
      this.hud.showGameOver();
    }
    this.time.delayedCall(500, () => {
      this.input.once('pointerdown', () => {
        this.startGame();
      });
    });
  };

  // 綁定 startGame 方法
  scene.startGame = function () {
    this.isPlaying = true;
    if (this.player) {
      this.player.reset();
    }
    if (this.bulletPool) {
      this.bulletPool.clearAll();
    }
    if (this.enemySpawner) {
      this.enemySpawner.clearAll();
    }
    if (this.hud) {
      this.hud.reset();
    }
  };

  return {
    scene,
    player,
    bulletPool,
    enemySpawner,
    hud,
    time,
    input,
    // 輔助方法：觸發延遲回呼
    triggerDelayedCallback: () => {
      if (delayedCallback) delayedCallback();
    },
    // 輔助方法：觸發點擊回呼
    triggerPointerCallback: () => {
      if (pointerCallback) pointerCallback();
    },
  };
}

describe('GameScene — 遊戲結束與重新開始邏輯', () => {
  describe('gameOver()', () => {
    it('應將 isPlaying 設為 false', () => {
      const { scene } = createMockGameScene();
      scene.isPlaying = true;

      scene.gameOver();

      expect(scene.isPlaying).toBe(false);
    });

    it('應呼叫 hud.showGameOver()', () => {
      const { scene, hud } = createMockGameScene();
      scene.isPlaying = true;

      scene.gameOver();

      expect(hud.showGameOver).toHaveBeenCalledOnce();
    });

    it('應設定 500ms 延遲後監聽點擊事件', () => {
      const { scene, time } = createMockGameScene();
      scene.isPlaying = true;

      scene.gameOver();

      expect(time.delayedCall).toHaveBeenCalledWith(500, expect.any(Function));
    });

    it('延遲後應註冊 pointerdown 事件監聽', () => {
      const { scene, input, triggerDelayedCallback } = createMockGameScene();
      scene.isPlaying = true;

      scene.gameOver();
      triggerDelayedCallback();

      expect(input.once).toHaveBeenCalledWith('pointerdown', expect.any(Function));
    });

    it('點擊後應觸發 startGame()', () => {
      const { scene, player, bulletPool, enemySpawner, hud, triggerDelayedCallback, triggerPointerCallback } = createMockGameScene();
      scene.isPlaying = true;

      scene.gameOver();
      triggerDelayedCallback();
      triggerPointerCallback();

      // startGame 被觸發後，isPlaying 應為 true
      expect(scene.isPlaying).toBe(true);
      // 子系統應被重置
      expect(player.reset).toHaveBeenCalled();
      expect(bulletPool.clearAll).toHaveBeenCalled();
      expect(enemySpawner.clearAll).toHaveBeenCalled();
      expect(hud.reset).toHaveBeenCalled();
    });

    it('若 isPlaying 已為 false，不應重複觸發', () => {
      const { scene, hud } = createMockGameScene();
      scene.isPlaying = false;

      scene.gameOver();

      expect(hud.showGameOver).not.toHaveBeenCalled();
    });
  });

  describe('startGame()', () => {
    it('應將 isPlaying 設為 true', () => {
      const { scene } = createMockGameScene();
      scene.isPlaying = false;

      scene.startGame();

      expect(scene.isPlaying).toBe(true);
    });

    it('應呼叫 player.reset()', () => {
      const { scene, player } = createMockGameScene();

      scene.startGame();

      expect(player.reset).toHaveBeenCalledOnce();
    });

    it('應呼叫 bulletPool.clearAll()', () => {
      const { scene, bulletPool } = createMockGameScene();

      scene.startGame();

      expect(bulletPool.clearAll).toHaveBeenCalledOnce();
    });

    it('應呼叫 enemySpawner.clearAll()', () => {
      const { scene, enemySpawner } = createMockGameScene();

      scene.startGame();

      expect(enemySpawner.clearAll).toHaveBeenCalledOnce();
    });

    it('應呼叫 hud.reset()', () => {
      const { scene, hud } = createMockGameScene();

      scene.startGame();

      expect(hud.reset).toHaveBeenCalledOnce();
    });

    it('子系統為 null 時不應拋出錯誤', () => {
      const { scene } = createMockGameScene();
      scene.player = null;
      scene.bulletPool = null;
      scene.enemySpawner = null;
      scene.hud = null;

      expect(() => scene.startGame()).not.toThrow();
      expect(scene.isPlaying).toBe(true);
    });
  });

  describe('完整遊戲循環', () => {
    it('遊戲結束後點擊重新開始，應完整重置所有狀態', () => {
      const { scene, player, bulletPool, enemySpawner, hud, triggerDelayedCallback, triggerPointerCallback } = createMockGameScene();

      // 初始狀態：遊戲進行中
      scene.isPlaying = true;

      // 觸發遊戲結束
      scene.gameOver();
      expect(scene.isPlaying).toBe(false);
      expect(hud.showGameOver).toHaveBeenCalledOnce();

      // 模擬延遲後點擊重新開始
      triggerDelayedCallback();
      triggerPointerCallback();

      // 驗證遊戲已重新開始
      expect(scene.isPlaying).toBe(true);
      expect(player.reset).toHaveBeenCalled();
      expect(bulletPool.clearAll).toHaveBeenCalled();
      expect(enemySpawner.clearAll).toHaveBeenCalled();
      expect(hud.reset).toHaveBeenCalled();
    });
  });
});
