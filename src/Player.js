// Player — 主角戰機
// 封裝主角精靈的建立、移動與邊界限制邏輯

// 延遲取得全域依賴的輔助函式
function _getPlayerDeps() {
  const config = (typeof window !== 'undefined' && window.CONFIG) || (typeof CONFIG !== 'undefined' ? CONFIG : null) || (typeof require !== 'undefined' ? require('./config.js').CONFIG : null);
  const clamp = (typeof window !== 'undefined' && window.clampPosition) || (typeof clampPosition !== 'undefined' ? clampPosition : null) || (typeof require !== 'undefined' ? require('./utils.js').clampPosition : null);
  const touchDelta = (typeof window !== 'undefined' && window.applyTouchDelta) || (typeof applyTouchDelta !== 'undefined' ? applyTouchDelta : null) || (typeof require !== 'undefined' ? require('./utils.js').applyTouchDelta : null);
  return { config, clamp, touchDelta };
}

class Player {
  constructor() {
    // Phaser 精靈參考
    this.sprite = null;

    // 初始位置（由 CONFIG 計算）
    this._startX = 0;
    this._startY = 0;

    // 場景參考
    this._scene = null;
  }

  /**
   * create — 建立主角精靈並設定物理屬性
   * @param {Phaser.Scene} scene - 遊戲場景
   */
  create(scene) {
    this._scene = scene;

    const { config } = _getPlayerDeps();

    // 計算初始位置：畫面左側 15% 中央
    this._startX = config.GAME_WIDTH * config.PLAYER_START_X_RATIO;
    this._startY = config.GAME_HEIGHT / 2;

    // 建立物理精靈，使用 'player' 紋理
    this.sprite = scene.physics.add.sprite(this._startX, this._startY, 'player');

    // 設定精靈不受世界重力影響
    this.sprite.body.setAllowGravity(false);

    // 設定碰撞體積（使用精靈原始尺寸）
    this.sprite.setCollideWorldBounds(false);
  }

  /**
   * update — 根據輸入處理器的移動向量更新主角位置
   * @param {InputHandler} inputHandler - 輸入處理器實例
   */
  update(inputHandler) {
    if (!this.sprite || !this.sprite.active) {
      return;
    }

    const { config, clamp, touchDelta } = _getPlayerDeps();

    // 取得移動向量
    const movement = inputHandler.getMovement();

    if (inputHandler.isTouchActive()) {
      // 觸控輸入：直接使用像素級位移
      const newPos = touchDelta(
        { x: this.sprite.x, y: this.sprite.y },
        movement
      );
      this.sprite.x = newPos.x;
      this.sprite.y = newPos.y;
    } else {
      // 鍵盤輸入：移動向量乘以速度
      this.sprite.x += movement.dx * config.PLAYER_SPEED * (1 / 60);
      this.sprite.y += movement.dy * config.PLAYER_SPEED * (1 / 60);
    }

    // 邊界夾持：限制主角在畫面範圍內
    const clamped = clamp(this.sprite.x, this.sprite.y, config.GAME_WIDTH, config.GAME_HEIGHT);
    this.sprite.x = clamped.x;
    this.sprite.y = clamped.y;
  }

  /**
   * reset — 重置主角到初始位置
   */
  reset() {
    if (!this.sprite) {
      return;
    }

    this.sprite.x = this._startX;
    this.sprite.y = this._startY;
    this.sprite.setActive(true);
    this.sprite.setVisible(true);
  }
}

// 掛載到全域，供其他模組使用
if (typeof window !== 'undefined') {
  window.Player = Player;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Player };
}
