// CollisionSystem — 碰撞系統
// 設定與處理所有碰撞邏輯：子彈擊中敵機、敵機碰撞主角

// 延遲取得全域依賴的輔助函式
function _getCollisionDeps() {
  const config = (typeof window !== 'undefined' && window.CONFIG) || (typeof CONFIG !== 'undefined' ? CONFIG : null) || (typeof require !== 'undefined' ? require('./config.js').CONFIG : null);
  const handleCollisionFn = (typeof window !== 'undefined' && window.handleCollision) || (typeof handleCollision !== 'undefined' ? handleCollision : null) || (typeof require !== 'undefined' ? require('./utils.js').handleCollision : null);
  return { config, handleCollisionFn };
}

/**
 * CollisionSystem 碰撞系統
 * 負責註冊 Phaser arcade physics 的 overlap 碰撞回呼，
 * 並處理碰撞後的邏輯（銷毀、加分、遊戲結束）
 */
class CollisionSystem {
  constructor() {
    // HUD 抬頭顯示器參考
    this.hud = null;
    // 遊戲結束回呼函式
    this.gameOverCallback = null;
  }

  /**
   * setup — 註冊碰撞回呼
   * @param {object} scene - Phaser 場景物件
   * @param {object} bulletGroup - 子彈群組（Phaser.Physics.Arcade.Group）
   * @param {object} enemyGroup - 敵機群組（Phaser.Physics.Arcade.Group）
   * @param {object} playerSprite - 主角精靈（Phaser.Physics.Arcade.Sprite）
   * @param {object} hud - HUD 抬頭顯示器實例
   * @param {function} gameOverCallback - 遊戲結束回呼函式
   */
  setup(scene, bulletGroup, enemyGroup, playerSprite, hud, gameOverCallback) {
    // 儲存 HUD 與遊戲結束回呼參考
    this.hud = hud;
    this.gameOverCallback = gameOverCallback;

    // 註冊子彈-敵機碰撞偵測
    scene.physics.add.overlap(
      bulletGroup,
      enemyGroup,
      this.onBulletHitEnemy,
      null,
      this
    );

    // 註冊主角-敵機碰撞偵測
    scene.physics.add.overlap(
      playerSprite,
      enemyGroup,
      this.onEnemyHitPlayer,
      null,
      this
    );
  }

  /**
   * onBulletHitEnemy — 處理子彈擊中敵機
   * 使用 handleCollision 將雙方設為非活躍，隱藏精靈，停止速度，並加分
   * @param {object} bullet - 子彈精靈
   * @param {object} enemy - 敵機精靈
   */
  onBulletHitEnemy(bullet, enemy) {
    const { handleCollisionFn, config } = _getCollisionDeps();

    // 使用 utils.js 的 handleCollision 將雙方標記為非活躍
    handleCollisionFn(bullet, enemy);

    // 隱藏雙方精靈
    bullet.setVisible(false);
    enemy.setVisible(false);

    // 停止雙方速度
    if (bullet.body) {
      bullet.body.setVelocityX(0);
    }
    if (enemy.body) {
      enemy.body.setVelocityX(0);
    }

    // 呼叫 HUD 加分
    if (this.hud) {
      this.hud.addScore(config.SCORE_PER_KILL);
    }
  }

  /**
   * onEnemyHitPlayer — 處理敵機碰撞主角
   * 呼叫遊戲結束回呼
   * @param {object} player - 主角精靈
   * @param {object} enemy - 敵機精靈
   */
  onEnemyHitPlayer(player, enemy) {
    // 呼叫遊戲結束回呼
    if (this.gameOverCallback) {
      this.gameOverCallback();
    }
  }
}

// 掛載到全域，供其他模組與 index.html 使用
if (typeof window !== 'undefined') {
  window.CollisionSystem = CollisionSystem;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CollisionSystem };
}
