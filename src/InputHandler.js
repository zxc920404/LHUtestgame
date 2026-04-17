// InputHandler — 輸入處理器
// 統一處理鍵盤方向鍵與觸控拖曳輸入，回傳正規化的移動向量

class InputHandler {
  constructor() {
    // Phaser 方向鍵物件
    this.cursors = null;

    // 觸控狀態追蹤
    this._touchActive = false;
    this._lastPointerX = 0;
    this._lastPointerY = 0;
    this._touchDeltaX = 0;
    this._touchDeltaY = 0;

    // 場景參考
    this._scene = null;
  }

  /**
   * setup — 初始化鍵盤與觸控監聽
   * @param {Phaser.Scene} scene - 遊戲場景
   */
  setup(scene) {
    this._scene = scene;

    // 建立鍵盤方向鍵監聽
    this.cursors = scene.input.keyboard.createCursorKeys();

    // 設定觸控事件監聽
    scene.input.on('pointerdown', this._onPointerDown, this);
    scene.input.on('pointermove', this._onPointerMove, this);
    scene.input.on('pointerup', this._onPointerUp, this);
  }

  /**
   * 觸控開始 — 記錄起始位置
   * @param {Phaser.Input.Pointer} pointer
   */
  _onPointerDown(pointer) {
    this._touchActive = true;
    this._lastPointerX = pointer.x;
    this._lastPointerY = pointer.y;
    this._touchDeltaX = 0;
    this._touchDeltaY = 0;
  }

  /**
   * 觸控移動 — 計算與上一幀的相對位移
   * @param {Phaser.Input.Pointer} pointer
   */
  _onPointerMove(pointer) {
    if (!this._touchActive) {
      return;
    }

    // 計算相對位移（delta）
    this._touchDeltaX = pointer.x - this._lastPointerX;
    this._touchDeltaY = pointer.y - this._lastPointerY;

    // 更新上一幀位置，供下次計算使用
    this._lastPointerX = pointer.x;
    this._lastPointerY = pointer.y;
  }

  /**
   * 觸控結束 — 清除觸控狀態
   */
  _onPointerUp() {
    this._touchActive = false;
    this._touchDeltaX = 0;
    this._touchDeltaY = 0;
    this._lastPointerX = 0;
    this._lastPointerY = 0;
  }

  /**
   * isTouchActive — 判斷觸控是否活躍
   * @returns {boolean}
   */
  isTouchActive() {
    return this._touchActive;
  }

  /**
   * getMovement — 回傳正規化的移動向量
   * 優先使用觸控輸入，否則使用鍵盤輸入
   * @returns {{ dx: number, dy: number }} 移動向量
   */
  getMovement() {
    // 優先使用觸控輸入
    if (this._touchActive) {
      const dx = this._touchDeltaX;
      const dy = this._touchDeltaY;

      // 消耗觸控位移，避免重複套用
      this._touchDeltaX = 0;
      this._touchDeltaY = 0;

      return { dx, dy };
    }

    // 使用鍵盤輸入
    if (this.cursors) {
      let dx = 0;
      let dy = 0;

      if (this.cursors.left.isDown) {
        dx = -1;
      } else if (this.cursors.right.isDown) {
        dx = 1;
      }

      if (this.cursors.up.isDown) {
        dy = -1;
      } else if (this.cursors.down.isDown) {
        dy = 1;
      }

      return { dx, dy };
    }

    // 無輸入時回傳零向量
    return { dx: 0, dy: 0 };
  }
}

// 掛載到全域，供其他模組使用
if (typeof window !== 'undefined') {
  window.InputHandler = InputHandler;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InputHandler };
}
