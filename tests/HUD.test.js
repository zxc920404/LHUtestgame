// HUD 抬頭顯示器測試
// 測試分數顯示、遊戲結束畫面、重置功能
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { HUD } from '../src/HUD.js';
import { CONFIG } from '../src/config.js';
import { calculateScore } from '../src/utils.js';

/**
 * 建立模擬的 Phaser Text 物件
 */
function createMockText(x, y, text, style) {
  return {
    x,
    y,
    text,
    style,
    visible: true,
    depth: 0,
    originX: 0,
    originY: 0,
    setText(newText) { this.text = newText; },
    setDepth(d) { this.depth = d; },
    setVisible(val) { this.visible = val; },
    setOrigin(ox, oy) {
      this.originX = ox;
      this.originY = oy !== undefined ? oy : ox;
    },
  };
}

/**
 * 建立模擬的 Phaser Scene 物件
 */
function createMockScene() {
  return {
    add: {
      text: vi.fn((x, y, text, style) => createMockText(x, y, text, style)),
    },
  };
}

describe('HUD — 抬頭顯示器', () => {
  let hud;
  let scene;

  beforeEach(() => {
    hud = new HUD();
    scene = createMockScene();
  });

  describe('constructor — 初始化', () => {
    it('初始分數應為 0', () => {
      expect(hud.score).toBe(0);
    });

    it('初始文字物件應為 null', () => {
      expect(hud.scoreText).toBeNull();
      expect(hud.gameOverText).toBeNull();
      expect(hud.finalScoreText).toBeNull();
      expect(hud.restartText).toBeNull();
    });
  });

  describe('create — 建立 HUD 文字物件', () => {
    beforeEach(() => {
      hud.create(scene);
    });

    it('應呼叫 scene.add.text 四次（分數、遊戲結束、最終分數、重新開始）', () => {
      expect(scene.add.text).toHaveBeenCalledTimes(4);
    });

    it('分數文字應建立在左上角 (16, 16)', () => {
      const firstCall = scene.add.text.mock.calls[0];
      expect(firstCall[0]).toBe(16);
      expect(firstCall[1]).toBe(16);
      expect(firstCall[2]).toBe('分數: 0');
    });

    it('分數文字的 depth 應設為高值', () => {
      expect(hud.scoreText.depth).toBe(100);
    });

    it('遊戲結束文字應初始隱藏', () => {
      expect(hud.gameOverText.visible).toBe(false);
    });

    it('最終分數文字應初始隱藏', () => {
      expect(hud.finalScoreText.visible).toBe(false);
    });

    it('重新開始提示文字應初始隱藏', () => {
      expect(hud.restartText.visible).toBe(false);
    });

    it('遊戲結束文字應置中（origin 0.5）', () => {
      expect(hud.gameOverText.originX).toBe(0.5);
    });

    it('create 後分數應為 0', () => {
      expect(hud.score).toBe(0);
    });
  });

  describe('addScore — 增加分數', () => {
    beforeEach(() => {
      hud.create(scene);
    });

    it('應正確累加分數', () => {
      hud.addScore(10);
      expect(hud.score).toBe(10);

      hud.addScore(20);
      expect(hud.score).toBe(30);
    });

    it('應更新分數文字顯示', () => {
      hud.addScore(10);
      expect(hud.scoreText.text).toBe('分數: 10');
    });

    it('使用 SCORE_PER_KILL 加分後分數應正確', () => {
      hud.addScore(CONFIG.SCORE_PER_KILL);
      expect(hud.score).toBe(CONFIG.SCORE_PER_KILL);
      expect(hud.scoreText.text).toBe('分數: ' + CONFIG.SCORE_PER_KILL);
    });

    it('多次加分後分數文字應反映累計值', () => {
      hud.addScore(10);
      hud.addScore(10);
      hud.addScore(10);
      expect(hud.scoreText.text).toBe('分數: 30');
    });
  });

  describe('showGameOver — 顯示遊戲結束畫面', () => {
    beforeEach(() => {
      hud.create(scene);
    });

    it('應顯示遊戲結束文字', () => {
      hud.showGameOver();
      expect(hud.gameOverText.visible).toBe(true);
    });

    it('應顯示最終分數文字', () => {
      hud.showGameOver();
      expect(hud.finalScoreText.visible).toBe(true);
    });

    it('應顯示重新開始提示文字', () => {
      hud.showGameOver();
      expect(hud.restartText.visible).toBe(true);
    });

    it('最終分數文字應包含目前分數', () => {
      hud.addScore(50);
      hud.showGameOver();
      expect(hud.finalScoreText.text).toBe('最終分數: 50');
    });

    it('分數為 0 時最終分數文字應顯示 0', () => {
      hud.showGameOver();
      expect(hud.finalScoreText.text).toBe('最終分數: 0');
    });
  });

  describe('reset — 重置', () => {
    beforeEach(() => {
      hud.create(scene);
      hud.addScore(100);
      hud.showGameOver();
    });

    it('應將分數重置為 0', () => {
      hud.reset();
      expect(hud.score).toBe(0);
    });

    it('應更新分數文字為初始值', () => {
      hud.reset();
      expect(hud.scoreText.text).toBe('分數: 0');
    });

    it('應隱藏遊戲結束文字', () => {
      hud.reset();
      expect(hud.gameOverText.visible).toBe(false);
    });

    it('應隱藏最終分數文字', () => {
      hud.reset();
      expect(hud.finalScoreText.visible).toBe(false);
    });

    it('應隱藏重新開始提示文字', () => {
      hud.reset();
      expect(hud.restartText.visible).toBe(false);
    });

    it('重置後可重新加分', () => {
      hud.reset();
      hud.addScore(25);
      expect(hud.score).toBe(25);
      expect(hud.scoreText.text).toBe('分數: 25');
    });
  });

  describe('getScore — 取得分數', () => {
    beforeEach(() => {
      hud.create(scene);
    });

    it('初始分數應回傳 0', () => {
      expect(hud.getScore()).toBe(0);
    });

    it('加分後應回傳正確分數', () => {
      hud.addScore(10);
      expect(hud.getScore()).toBe(10);
    });

    it('重置後應回傳 0', () => {
      hud.addScore(50);
      hud.reset();
      expect(hud.getScore()).toBe(0);
    });
  });
});
