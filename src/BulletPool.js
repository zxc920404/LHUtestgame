// BulletPool — 子彈物件池
// 使用 Phaser.Physics.Arcade.Group 管理子彈，避免頻繁建立/銷毀物件

// 延遲取得全域依賴的輔助函式
function _getBulletPoolDeps() {
  const config = (typeof window !== 'undefined' && window.CONFIG) || (typeof CONFIG !== 'undefined' ? CONFIG : null) || (typeof require !== 'undefined' ? require('./config.js').CONFIG : null);
  const canFireFn = (typeof window !== 'undefined' && window.canFire) || (typeof canFire !== 'undefined' ? canFire : null) || (typeof require !== 'undefined' ? require('./utils.js').canFire : null);
  const createParams = (typeof window !== 'undefined' && window.createBulletParams) || (typeof createBulletParams !== 'undefined' ? createBulletParams : null) || (typeof require !== 'undefined' ? require('./utils.js').createBulletParams : null);
  const isOutFn = (typeof window !== 'undefined' && window.isOutOfBoundsRight) || (typeof isOutOfBoundsRight !== 'undefined' ? isOutOfBoundsRight : null) || (typeof require !== 'undefined' ? require('./utils.js').isOutOfBoundsRight : null);
  return { config, canFireFn, createParams, isOutFn };
}

class BulletPool {
  constructor() {
    // Phaser 群組參考
    this.group = null;
    // 上次發射時間戳
    this.lastFired = 0;
    // 場景參考
    this._scene = null;
  }

  /**
   * create — 初始化子彈群組
   * @param {Phaser.Scene} scene - 遊戲場景
   */
  create(scene) {
    this._scene = scene;

    // 建立 Phaser.Physics.Arcade.Group，設定 defaultKey 為 'bullet'
    this.group = scene.physics.add.group({
      defaultKey: 'bullet',
    });
  }

  /**
   * fire — 從指定位置發射子彈（受冷卻時間限制）
   * @param {number} x - 發射 x 座標
   * @param {number} y - 發射 y 座標
   * @param {number} time - 目前時間（毫秒）
   * @returns {boolean} 是否成功發射
   */
  fire(x, y, time) {
    const { config, canFireFn, createParams } = _getBulletPoolDeps();

    // 使用 canFire 判斷冷卻
    if (!canFireFn(time, this.lastFired, config.BULLET_INTERVAL)) {
      return false;
    }

    // 使用 createBulletParams 取得子彈參數
    const params = createParams(x, y, config.BULLET_SPEED);

    // 從群組取得或建立子彈精靈
    const bullet = this.group.get(params.x, params.y);

    if (!bullet) {
      return false;
    }

    // 設定子彈為活躍與可見
    bullet.setActive(true);
    bullet.setVisible(true);
    bullet.body.setAllowGravity(false);

    // 設定子彈速度（向右移動）
    bullet.body.setVelocityX(params.velocityX);

    // 更新上次發射時間
    this.lastFired = time;

    return true;
  }

  /**
   * update — 清理超出畫面的子彈
   */
  update() {
    const { config, isOutFn } = _getBulletPoolDeps();

    // 遍歷群組中所有活躍子彈
    this.group.getChildren().forEach((bullet) => {
      if (bullet.active && isOutFn(bullet.x, config.GAME_WIDTH)) {
        // 超出右邊界，停用子彈
        bullet.setActive(false);
        bullet.setVisible(false);
        bullet.body.setVelocityX(0);
      }
    });
  }

  /**
   * clearAll — 清空所有子彈（供遊戲重新開始使用）
   */
  clearAll() {
    this.group.getChildren().forEach((bullet) => {
      bullet.setActive(false);
      bullet.setVisible(false);
      bullet.body.setVelocityX(0);
    });
    this.lastFired = 0;
  }
}

// 掛載到全域，供其他模組使用
if (typeof window !== 'undefined') {
  window.BulletPool = BulletPool;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BulletPool };
}
