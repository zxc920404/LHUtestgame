// Player 主角戰機測試
// 測試主角精靈的建立、移動、邊界限制與重置邏輯
import { describe, it, expect, beforeEach } from 'vitest';
import { Player } from '../src/Player.js';
import { CONFIG } from '../src/config.js';
import { clampPosition, applyTouchDelta } from '../src/utils.js';

/**
 * 建立模擬的 Phaser Scene 物件
 * 提供 physics.add.sprite() 介面
 */
function createMockScene() {
  return {
    physics: {
      add: {
        sprite: (x, y, texture) => ({
          x,
          y,
          texture,
          active: true,
          visible: true,
          body: {
            setAllowGravity: () => {},
          },
          setCollideWorldBounds: () => {},
          setActive(val) { this.active = val; },
          setVisible(val) { this.visible = val; },
        }),
      },
    },
  };
}

/**
 * 建立模擬的 InputHandler
 * @param {{ dx: number, dy: number }} movement - 移動向量
 * @param {boolean} touchActive - 觸控是否活躍
 */
function createMockInputHandler(movement = { dx: 0, dy: 0 }, touchActive = false) {
  return {
    getMovement: () => movement,
    isTouchActive: () => touchActive,
  };
}

describe('Player — 主角戰機', () => {
  let player;
  let scene;

  beforeEach(() => {
    player = new Player();
    scene = createMockScene();
  });

  describe('create — 建立主角精靈', () => {
    it('應建立精靈並設定初始位置（畫面左側 15% 中央）', () => {
      player.create(scene);

      const expectedX = CONFIG.GAME_WIDTH * CONFIG.PLAYER_START_X_RATIO;
      const expectedY = CONFIG.GAME_HEIGHT / 2;

      expect(player.sprite).toBeDefined();
      expect(player.sprite.x).toBe(expectedX);
      expect(player.sprite.y).toBe(expectedY);
    });

    it('應使用 player 紋理', () => {
      player.create(scene);
      expect(player.sprite.texture).toBe('player');
    });

    it('應記錄初始位置供 reset 使用', () => {
      player.create(scene);
      expect(player._startX).toBe(CONFIG.GAME_WIDTH * CONFIG.PLAYER_START_X_RATIO);
      expect(player._startY).toBe(CONFIG.GAME_HEIGHT / 2);
    });
  });

  describe('update — 鍵盤輸入移動', () => {
    it('無輸入時位置不變', () => {
      player.create(scene);
      const startX = player.sprite.x;
      const startY = player.sprite.y;

      const input = createMockInputHandler({ dx: 0, dy: 0 }, false);
      player.update(input);

      expect(player.sprite.x).toBe(startX);
      expect(player.sprite.y).toBe(startY);
    });

    it('按右鍵時 x 座標應增加', () => {
      player.create(scene);
      const startX = player.sprite.x;

      const input = createMockInputHandler({ dx: 1, dy: 0 }, false);
      player.update(input);

      expect(player.sprite.x).toBeGreaterThan(startX);
    });

    it('按左鍵時 x 座標應減少（但不低於 0）', () => {
      player.create(scene);
      // 先把主角移到中間位置，確保有空間向左移動
      player.sprite.x = CONFIG.GAME_WIDTH / 2;

      const input = createMockInputHandler({ dx: -1, dy: 0 }, false);
      player.update(input);

      expect(player.sprite.x).toBeLessThan(CONFIG.GAME_WIDTH / 2);
    });

    it('按下鍵時 y 座標應增加', () => {
      player.create(scene);
      const startY = player.sprite.y;

      const input = createMockInputHandler({ dx: 0, dy: 1 }, false);
      player.update(input);

      expect(player.sprite.y).toBeGreaterThan(startY);
    });

    it('按上鍵時 y 座標應減少', () => {
      player.create(scene);
      const startY = player.sprite.y;

      const input = createMockInputHandler({ dx: 0, dy: -1 }, false);
      player.update(input);

      expect(player.sprite.y).toBeLessThan(startY);
    });
  });

  describe('update — 觸控輸入移動', () => {
    it('觸控位移應直接套用到位置', () => {
      player.create(scene);
      const startX = player.sprite.x;
      const startY = player.sprite.y;

      // 觸控位移 (10, -5)
      const input = createMockInputHandler({ dx: 10, dy: -5 }, true);
      player.update(input);

      expect(player.sprite.x).toBe(startX + 10);
      expect(player.sprite.y).toBe(startY - 5);
    });

    it('觸控位移後應經過邊界夾持', () => {
      player.create(scene);
      // 嘗試移到畫面外
      player.sprite.x = CONFIG.GAME_WIDTH - 5;

      const input = createMockInputHandler({ dx: 100, dy: 0 }, true);
      player.update(input);

      // 應被夾持在畫面寬度內
      expect(player.sprite.x).toBeLessThanOrEqual(CONFIG.GAME_WIDTH);
    });
  });

  describe('update — 邊界夾持', () => {
    it('x 座標不應低於 0', () => {
      player.create(scene);
      player.sprite.x = 5;

      const input = createMockInputHandler({ dx: -100, dy: 0 }, true);
      player.update(input);

      expect(player.sprite.x).toBe(0);
    });

    it('x 座標不應超過 GAME_WIDTH', () => {
      player.create(scene);
      player.sprite.x = CONFIG.GAME_WIDTH - 5;

      const input = createMockInputHandler({ dx: 100, dy: 0 }, true);
      player.update(input);

      expect(player.sprite.x).toBe(CONFIG.GAME_WIDTH);
    });

    it('y 座標不應低於 0', () => {
      player.create(scene);
      player.sprite.y = 5;

      const input = createMockInputHandler({ dx: 0, dy: -100 }, true);
      player.update(input);

      expect(player.sprite.y).toBe(0);
    });

    it('y 座標不應超過 GAME_HEIGHT', () => {
      player.create(scene);
      player.sprite.y = CONFIG.GAME_HEIGHT - 5;

      const input = createMockInputHandler({ dx: 0, dy: 100 }, true);
      player.update(input);

      expect(player.sprite.y).toBe(CONFIG.GAME_HEIGHT);
    });
  });

  describe('reset — 重置位置', () => {
    it('應將主角重置到初始位置', () => {
      player.create(scene);

      // 移動主角到其他位置
      player.sprite.x = 400;
      player.sprite.y = 100;

      player.reset();

      expect(player.sprite.x).toBe(CONFIG.GAME_WIDTH * CONFIG.PLAYER_START_X_RATIO);
      expect(player.sprite.y).toBe(CONFIG.GAME_HEIGHT / 2);
    });

    it('應將精靈設為活躍與可見', () => {
      player.create(scene);
      player.sprite.active = false;
      player.sprite.visible = false;

      player.reset();

      expect(player.sprite.active).toBe(true);
      expect(player.sprite.visible).toBe(true);
    });

    it('未建立精靈時呼叫 reset 不應拋出錯誤', () => {
      expect(() => player.reset()).not.toThrow();
    });
  });

  describe('未初始化', () => {
    it('未呼叫 create 時 update 不應拋出錯誤', () => {
      const input = createMockInputHandler({ dx: 1, dy: 0 }, false);
      expect(() => player.update(input)).not.toThrow();
    });
  });
});
