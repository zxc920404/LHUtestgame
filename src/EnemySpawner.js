// EnemySpawner — 敵機生成器
// 使用 Phaser.Physics.Arcade.Group 管理敵機的隨機生成與清理

// 延遲取得全域依賴的輔助函式
function _getEnemySpawnerDeps() {
  const config = (typeof window !== 'undefined' && window.CONFIG) || (typeof CONFIG !== 'undefined' ? CONFIG : null) || (typeof require !== 'undefined' ? require('./config.js').CONFIG : null);
  const getDelayFn = (typeof window !== 'undefined' && window.getRandomSpawnDelay) || (typeof getRandomSpawnDelay !== 'undefined' ? getRandomSpawnDelay : null) || (typeof require !== 'undefined' ? require('./utils.js').getRandomSpawnDelay : null);
  const createParams = (typeof window !== 'undefined' && window.createEnemyParams) || (typeof createEnemyParams !== 'undefined' ? createEnemyParams : null) || (typeof require !== 'undefined' ? require('./utils.js').createEnemyParams : null);
  const isOutFn = (typeof window !== 'undefined' && window.isOutOfBoundsLeft) || (typeof isOutOfBoundsLeft !== 'undefined' ? isOutOfBoundsLeft : null) || (typeof require !== 'undefined' ? require('./utils.js').isOutOfBoundsLeft : null);
  return { config, getDelayFn, createParams, isOutFn };
}

class EnemySpawner {
  constructor() {
    // Phaser 群組參考
    this.group = null;
    // 下次生成時間戳
    this.nextSpawnTime = 0;
    // 場景參考
    this._scene = null;
  }

  /**
   * create — 初始化敵機群組
   * @param {Phaser.Scene} scene - 遊戲場景
   */
  create(scene) {
    this._scene = scene;

    // 建立 Phaser.Physics.Arcade.Group，設定 defaultKey 為 'enemy'
    this.group = scene.physics.add.group({
      defaultKey: 'enemy',
    });

    // 初始化下次生成時間為 0，讓第一隻敵機立即生成
    this.nextSpawnTime = 0;
  }

  /**
   * update — 根據時間判斷是否生成新敵機，並清理超出畫面的敵機
   * @param {number} time - 目前時間（毫秒）
   */
  update(time) {
    const { config, getDelayFn } = _getEnemySpawnerDeps();

    // 判斷是否到達生成時間
    if (time >= this.nextSpawnTime) {
      this.spawn();
      // 更新下次生成時間
      this.nextSpawnTime = time + getDelayFn(config.ENEMY_SPAWN_MIN, config.ENEMY_SPAWN_MAX);
    }

    // 清理超出畫面的敵機
    this.cleanup();
  }

  /**
   * spawn — 在隨機 Y 位置生成敵機
   * 使用 createEnemyParams 取得敵機參數，從群組取得或建立敵機精靈
   */
  spawn() {
    const { config, createParams } = _getEnemySpawnerDeps();

    // 使用 createEnemyParams 取得敵機生成參數
    const params = createParams(config.GAME_WIDTH, config.GAME_HEIGHT, config.ENEMY_SPEED);

    // 從群組取得或建立敵機精靈
    const enemy = this.group.get(params.x, params.y);

    if (!enemy) {
      return;
    }

    // 設定敵機為活躍與可見
    enemy.setActive(true);
    enemy.setVisible(true);
    enemy.body.setAllowGravity(false);

    // 設定敵機速度（向左移動）
    enemy.body.setVelocityX(params.velocityX);
  }

  /**
   * cleanup — 清理超出畫面左側的敵機
   * 使用 isOutOfBoundsLeft 判斷是否超出畫面
   */
  cleanup() {
    const { isOutFn } = _getEnemySpawnerDeps();

    // 遍歷群組中所有活躍敵機
    this.group.getChildren().forEach((enemy) => {
      if (enemy.active && isOutFn(enemy.x, 50)) {
        // 超出左邊界，停用敵機
        enemy.setActive(false);
        enemy.setVisible(false);
        enemy.body.setVelocityX(0);
      }
    });
  }

  /**
   * clearAll — 清空所有敵機（供遊戲重新開始使用）
   * 停用所有敵機並重置 nextSpawnTime
   */
  clearAll() {
    this.group.getChildren().forEach((enemy) => {
      enemy.setActive(false);
      enemy.setVisible(false);
      enemy.body.setVelocityX(0);
    });
    this.nextSpawnTime = 0;
  }
}

// 掛載到全域，供其他模組使用
if (typeof window !== 'undefined') {
  window.EnemySpawner = EnemySpawner;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EnemySpawner };
}
