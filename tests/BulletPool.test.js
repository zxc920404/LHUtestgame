// BulletPool 子彈物件池測試
// 測試子彈群組的建立、發射冷卻、超出畫面清理與全部清空邏輯
import { describe, it, expect, beforeEach } from 'vitest';
import { BulletPool } from '../src/BulletPool.js';
import { CONFIG } from '../src/config.js';

/**
 * 建立模擬的子彈精靈
 */
function createMockBullet(x = 0, y = 0) {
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
            // 嘗試重用非活躍的子彈
            let bullet = children.find((b) => !b.active);
            if (!bullet) {
              bullet = createMockBullet(x, y);
              children.push(bullet);
            } else {
              bullet.x = x;
              bullet.y = y;
            }
            return bullet;
          },
          getChildren: () => children,
        }),
      },
    },
  };
}

describe('BulletPool — 子彈物件池', () => {
  let pool;
  let scene;

  beforeEach(() => {
    pool = new BulletPool();
    scene = createMockScene();
  });

  describe('create — 初始化子彈群組', () => {
    it('應建立群組並設定 defaultKey 為 bullet', () => {
      pool.create(scene);

      expect(pool.group).toBeDefined();
      expect(pool.group.defaultKey).toBe('bullet');
    });

    it('初始 lastFired 應為 0', () => {
      pool.create(scene);
      expect(pool.lastFired).toBe(0);
    });
  });

  describe('fire — 發射子彈', () => {
    it('冷卻時間內不應發射子彈', () => {
      pool.create(scene);

      // 第一發：時間 300，lastFired 預設 0，間隔 300 → 可發射
      const result1 = pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      expect(result1).toBe(true);

      // 第二發：時間差 100 不足冷卻間隔 300
      const result2 = pool.fire(100, 200, CONFIG.BULLET_INTERVAL + 100);
      expect(result2).toBe(false);
    });

    it('冷卻結束後應成功發射子彈', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      const result = pool.fire(100, 200, CONFIG.BULLET_INTERVAL * 2);
      expect(result).toBe(true);
    });

    it('發射後應更新 lastFired', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      expect(pool.lastFired).toBe(CONFIG.BULLET_INTERVAL);
    });

    it('子彈應生成在 createBulletParams 計算的位置', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);

      const bullets = pool.group.getChildren();
      expect(bullets.length).toBe(1);
      // createBulletParams 會在 playerX + 20 的位置生成
      expect(bullets[0].x).toBe(120);
      expect(bullets[0].y).toBe(200);
    });

    it('子彈應設為活躍與可見', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);

      const bullet = pool.group.getChildren()[0];
      expect(bullet.active).toBe(true);
      expect(bullet.visible).toBe(true);
    });

    it('子彈速度應等於 BULLET_SPEED', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);

      const bullet = pool.group.getChildren()[0];
      expect(bullet.body._vx).toBe(CONFIG.BULLET_SPEED);
    });
  });

  describe('update — 清理超出畫面的子彈', () => {
    it('超出右邊界的子彈應被停用', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      const bullet = pool.group.getChildren()[0];

      // 模擬子彈移動到畫面外
      bullet.x = CONFIG.GAME_WIDTH + 10;

      pool.update();

      expect(bullet.active).toBe(false);
      expect(bullet.visible).toBe(false);
    });

    it('未超出邊界的子彈應保持活躍', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      const bullet = pool.group.getChildren()[0];

      // 子彈仍在畫面內
      bullet.x = CONFIG.GAME_WIDTH - 10;

      pool.update();

      expect(bullet.active).toBe(true);
      expect(bullet.visible).toBe(true);
    });

    it('已停用的子彈不應被重複處理', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      const bullet = pool.group.getChildren()[0];

      // 手動停用
      bullet.setActive(false);
      bullet.x = CONFIG.GAME_WIDTH + 10;

      // update 不應對已停用的子彈做任何事
      pool.update();
      expect(bullet.active).toBe(false);
    });
  });

  describe('clearAll — 清空所有子彈', () => {
    it('應停用所有子彈', () => {
      pool.create(scene);

      // 發射多顆子彈（每次間隔需 >= BULLET_INTERVAL）
      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      pool.fire(100, 200, CONFIG.BULLET_INTERVAL * 2);
      pool.fire(100, 200, CONFIG.BULLET_INTERVAL * 3);

      pool.clearAll();

      pool.group.getChildren().forEach((bullet) => {
        expect(bullet.active).toBe(false);
        expect(bullet.visible).toBe(false);
      });
    });

    it('應重置 lastFired 為 0', () => {
      pool.create(scene);

      pool.fire(100, 200, CONFIG.BULLET_INTERVAL);
      expect(pool.lastFired).toBe(CONFIG.BULLET_INTERVAL);

      pool.clearAll();
      expect(pool.lastFired).toBe(0);
    });
  });
});
