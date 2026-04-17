// InputHandler 輸入處理器測試
// 測試鍵盤方向鍵與觸控拖曳輸入邏輯
import { describe, it, expect, beforeEach } from 'vitest';
import { InputHandler } from '../src/InputHandler.js';

/**
 * 建立模擬的 Phaser Scene 物件
 * 提供 input.keyboard.createCursorKeys() 與 input.on() 介面
 */
function createMockScene(cursorState = {}) {
  // 預設所有方向鍵未按下
  const cursors = {
    left: { isDown: cursorState.left || false },
    right: { isDown: cursorState.right || false },
    up: { isDown: cursorState.up || false },
    down: { isDown: cursorState.down || false },
  };

  // 儲存事件監聽器，方便測試時觸發
  const listeners = {};

  return {
    cursors,
    listeners,
    input: {
      keyboard: {
        createCursorKeys: () => cursors,
      },
      on: (event, callback, context) => {
        listeners[event] = { callback, context };
      },
    },
    // 輔助方法：模擬觸發事件
    emit(event, pointer) {
      if (listeners[event]) {
        listeners[event].callback.call(listeners[event].context, pointer);
      }
    },
  };
}

describe('InputHandler — 輸入處理器', () => {
  let handler;

  beforeEach(() => {
    handler = new InputHandler();
  });

  describe('初始化', () => {
    it('setup 後應正確設定 cursors', () => {
      const scene = createMockScene();
      handler.setup(scene);
      expect(handler.cursors).toBe(scene.cursors);
    });

    it('setup 應註冊 pointerdown、pointermove、pointerup 事件', () => {
      const scene = createMockScene();
      handler.setup(scene);
      expect(scene.listeners.pointerdown).toBeDefined();
      expect(scene.listeners.pointermove).toBeDefined();
      expect(scene.listeners.pointerup).toBeDefined();
    });
  });

  describe('鍵盤輸入', () => {
    it('無按鍵時回傳 { dx: 0, dy: 0 }', () => {
      const scene = createMockScene();
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement).toEqual({ dx: 0, dy: 0 });
    });

    it('按下左鍵時回傳 dx = -1', () => {
      const scene = createMockScene({ left: true });
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement.dx).toBe(-1);
      expect(movement.dy).toBe(0);
    });

    it('按下右鍵時回傳 dx = 1', () => {
      const scene = createMockScene({ right: true });
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement.dx).toBe(1);
      expect(movement.dy).toBe(0);
    });

    it('按下上鍵時回傳 dy = -1', () => {
      const scene = createMockScene({ up: true });
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement.dx).toBe(0);
      expect(movement.dy).toBe(-1);
    });

    it('按下下鍵時回傳 dy = 1', () => {
      const scene = createMockScene({ down: true });
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement.dx).toBe(0);
      expect(movement.dy).toBe(1);
    });

    it('同時按下左鍵與上鍵時回傳 dx = -1, dy = -1', () => {
      const scene = createMockScene({ left: true, up: true });
      handler.setup(scene);
      const movement = handler.getMovement();
      expect(movement.dx).toBe(-1);
      expect(movement.dy).toBe(-1);
    });
  });

  describe('觸控輸入', () => {
    it('觸控開始後 isTouchActive 應為 true', () => {
      const scene = createMockScene();
      handler.setup(scene);
      scene.emit('pointerdown', { x: 100, y: 200 });
      expect(handler.isTouchActive()).toBe(true);
    });

    it('觸控結束後 isTouchActive 應為 false', () => {
      const scene = createMockScene();
      handler.setup(scene);
      scene.emit('pointerdown', { x: 100, y: 200 });
      scene.emit('pointerup', {});
      expect(handler.isTouchActive()).toBe(false);
    });

    it('觸控移動應回傳相對位移（delta）', () => {
      const scene = createMockScene();
      handler.setup(scene);

      // 觸控開始於 (100, 200)
      scene.emit('pointerdown', { x: 100, y: 200 });
      // 移動到 (130, 180)，位移為 (30, -20)
      scene.emit('pointermove', { x: 130, y: 180 });

      const movement = handler.getMovement();
      expect(movement.dx).toBe(30);
      expect(movement.dy).toBe(-20);
    });

    it('觸控位移在 getMovement 後應被消耗（歸零）', () => {
      const scene = createMockScene();
      handler.setup(scene);

      scene.emit('pointerdown', { x: 100, y: 200 });
      scene.emit('pointermove', { x: 130, y: 180 });

      // 第一次取得位移
      handler.getMovement();

      // 第二次應為零（位移已消耗）
      const movement = handler.getMovement();
      expect(movement.dx).toBe(0);
      expect(movement.dy).toBe(0);
    });

    it('連續觸控移動應計算每次的相對位移', () => {
      const scene = createMockScene();
      handler.setup(scene);

      scene.emit('pointerdown', { x: 100, y: 200 });

      // 第一次移動到 (120, 210)
      scene.emit('pointermove', { x: 120, y: 210 });
      const m1 = handler.getMovement();
      expect(m1.dx).toBe(20);
      expect(m1.dy).toBe(10);

      // 第二次移動到 (115, 220)，相對於上次位置 (120, 210)
      scene.emit('pointermove', { x: 115, y: 220 });
      const m2 = handler.getMovement();
      expect(m2.dx).toBe(-5);
      expect(m2.dy).toBe(10);
    });

    it('未觸控時的 pointermove 不應產生位移', () => {
      const scene = createMockScene();
      handler.setup(scene);

      // 未觸控就移動
      scene.emit('pointermove', { x: 200, y: 300 });

      const movement = handler.getMovement();
      expect(movement.dx).toBe(0);
      expect(movement.dy).toBe(0);
    });

    it('觸控結束後 getMovement 應回傳零向量', () => {
      const scene = createMockScene();
      handler.setup(scene);

      scene.emit('pointerdown', { x: 100, y: 200 });
      scene.emit('pointermove', { x: 130, y: 180 });
      scene.emit('pointerup', {});

      const movement = handler.getMovement();
      expect(movement.dx).toBe(0);
      expect(movement.dy).toBe(0);
    });
  });

  describe('輸入優先順序', () => {
    it('觸控活躍時應優先使用觸控輸入，忽略鍵盤', () => {
      const scene = createMockScene({ right: true, down: true });
      handler.setup(scene);

      // 觸控開始並移動
      scene.emit('pointerdown', { x: 100, y: 200 });
      scene.emit('pointermove', { x: 110, y: 205 });

      const movement = handler.getMovement();
      // 應回傳觸控位移，而非鍵盤的 (1, 1)
      expect(movement.dx).toBe(10);
      expect(movement.dy).toBe(5);
    });

    it('觸控結束後應回退到鍵盤輸入', () => {
      const scene = createMockScene({ right: true });
      handler.setup(scene);

      // 觸控開始再結束
      scene.emit('pointerdown', { x: 100, y: 200 });
      scene.emit('pointerup', {});

      const movement = handler.getMovement();
      // 觸控結束，應使用鍵盤輸入
      expect(movement.dx).toBe(1);
      expect(movement.dy).toBe(0);
    });
  });

  describe('未初始化', () => {
    it('未呼叫 setup 時 getMovement 應回傳零向量', () => {
      const movement = handler.getMovement();
      expect(movement).toEqual({ dx: 0, dy: 0 });
    });

    it('未呼叫 setup 時 isTouchActive 應為 false', () => {
      expect(handler.isTouchActive()).toBe(false);
    });
  });
});
