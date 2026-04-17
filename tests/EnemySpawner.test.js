// EnemySpawner 敵機生成器測試
// 測試敵機群組的建立、生成時機、超出畫面清理與全部清空邏輯
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EnemySpawner } from '../src/EnemySpawner.js';
import { CONFIG } from '../src/config.js';

/**
 * 建立模擬的敵機精靈
 */
function createMockEnemy(x = 0, y = 0) {
  return {
    x,
    y,
    active: true,
    visible: true,
    body: {
      setAllowGravity: () => {},
      setVelocityX: function (vx) { this._vx = vx; },
      _vx: 0,
    },
    setActive(val) { this.active = val; },
    setVisible(val) { this.visible = val; },
  };
}

/**
 * 建立模擬的 Phaser Scene 物件
 * 提供 physics.add.group() 介面
 */
function createMockScene() {
  const children = [];

  return {
    physics: {
      add: {
        group: (config) => ({
          defaultKey: config.defaultKey,
          _children: children,
          get: (x, y) => {
            // 嘗試重用非活躍的敵機
            let enemy = children.find((e) => !e.active);
            if (!enemy) {
              enemy = createMockEnemy(x, y);
              children.push(enemy);
            } else {
              enemy.x = x;
              enemy.y = y;
            }
            return enemy;
          },
          getChildren: () => children,
        }),
      },
    },
  };
}

describe('EnemySpawner — 敵機生成器', () => {
  let spawner;
  let scene;

  beforeEach(() => {
    spawner = new EnemySpawner();
    scene = createMockScene();
  });

  describe('create — 初始化敵機群組', () => {
    it('應建立群組並設定 defaultKey 為 enemy', () => {
      spawner.create(scene);

      expect(spawner.group).toBeDefined();
      expect(spawner.group.defaultKey).toBe('enemy');
    });

    it('初始 nextSpawnTime 應為 0', () => {
      spawner.create(scene);
      expect(spawner.nextSpawnTime).toBe(0);
    });
  });

  describe('update — 根據時間生成敵機', () => {
    it('時間到達 nextSpawnTime 時應生成敵機', () => {
      spawner.create(scene);

      // nextSpawnTime 初始為 0，time=0 應觸發生成
      spawner.update(0);

      const enemies = spawner.group.getChildren();
      expect(enemies.length).toBe(1);
    });

    it('時間未到達 nextSpawnTime 時不應生成敵機', () => {
      spawner.create(scene);

      // 先觸發一次生成，設定 nextSpawnTime
      spawner.update(0);
      const countAfterFirst = spawner.group.getChildren().length;

      // 立即再呼叫 update，時間不足，不應生成新敵機
      spawner.update(1);
      expect(spawner.group.getChildren().filter(e => e.active).length).toBe(countAfterFirst);
    });

    it('生成後應更新 nextSpawnTime', () => {
      spawner.create(scene);

      spawner.update(0);

      // nextSpawnTime 應在 [ENEMY_SPAWN_MIN, ENEMY_SPAWN_MAX] 範圍內
      expect(spawner.nextSpawnTime).toBeGreaterThanOrEqual(CONFIG.ENEMY_SPAWN_MIN);
      expect(spawner.nextSpawnTime).toBeLessThanOrEqual(CONFIG.ENEMY_SPAWN_MAX);
    });
  });

  describe('spawn — 生成敵機', () => {
    it('敵機應生成在畫面右側外', () => {
      spawner.create(scene);

      spawner.spawn();

      const enemy = spawner.group.getChildren()[0];
      expect(enemy.x).toBeGreaterThanOrEqual(CONFIG.GAME_WIDTH);
    });

    it('敵機 Y 座標應在 [0, GAME_HEIGHT] 範圍內', () => {
      spawner.create(scene);

      spawner.spawn();

      const enemy = spawner.group.getChildren()[0];
      expect(enemy.y).toBeGreaterThanOrEqual(0);
      expect(enemy.y).toBeLessThanOrEqual(CONFIG.GAME_HEIGHT);
    });

    it('敵機速度應為負值（向左移動）', () => {
      spawner.create(scene);

      spawner.spawn();

      const enemy = spawner.group.getChildren()[0];
      expect(enemy.body._vx).toBe(-CONFIG.ENEMY_SPEED);
    });

    it('敵機應設為活躍與可見', () => {
      spawner.create(scene);

      spawner.spawn();

      const enemy = spawner.group.getChildren()[0];
      expect(enemy.active).toBe(true);
      expect(enemy.visible).toBe(true);
    });
  });

  describe('cleanup — 清理超出畫面的敵機', () => {
    it('超出左邊界的敵機應被停用', () => {
      spawner.create(scene);

      spawner.spawn();
      const enemy = spawner.group.getChildren()[0];

      // 模擬敵機移動到畫面左側外（x < -50）
      enemy.x = -60;

      spawner.cleanup();

      expect(enemy.active).toBe(false);
      expect(enemy.visible).toBe(false);
    });

    it('未超出邊界的敵機應保持活躍', () => {
      spawner.create(scene);

      spawner.spawn();
      const enemy = spawner.group.getChildren()[0];

      // 敵機仍在畫面內
      enemy.x = 100;

      spawner.cleanup();

      expect(enemy.active).toBe(true);
      expect(enemy.visible).toBe(true);
    });

    it('已停用的敵機不應被重複處理', () => {
      spawner.create(scene);

      spawner.spawn();
      const enemy = spawner.group.getChildren()[0];

      // 手動停用
      enemy.setActive(false);
      enemy.x = -60;

      // cleanup 不應對已停用的敵機做任何事
      spawner.cleanup();
      expect(enemy.active).toBe(false);
    });
  });

  describe('clearAll — 清空所有敵機', () => {
    it('應停用所有敵機', () => {
      spawner.create(scene);

      // 生成多隻敵機
      spawner.spawn();
      spawner.spawn();
      spawner.spawn();

      spawner.clearAll();

      spawner.group.getChildren().forEach((enemy) => {
        expect(enemy.active).toBe(false);
        expect(enemy.visible).toBe(false);
      });
    });

    it('應重置 nextSpawnTime 為 0', () => {
      spawner.create(scene);

      // 觸發 update 設定 nextSpawnTime
      spawner.update(0);
      expect(spawner.nextSpawnTime).toBeGreaterThan(0);

      spawner.clearAll();
      expect(spawner.nextSpawnTime).toBe(0);
    });
  });
});
