// HUD — 抬頭顯示器
// 管理遊戲 UI 文字顯示：分數、遊戲結束畫面

// 延遲取得全域依賴的輔助函式
function _getHUDDeps() {
  const config = (typeof window !== 'undefined' && window.CONFIG) || (typeof CONFIG !== 'undefined' ? CONFIG : null) || (typeof require !== 'undefined' ? require('./config.js').CONFIG : null);
  const calculateScoreFn = (typeof window !== 'undefined' && window.calculateScore) || (typeof calculateScore !== 'undefined' ? calculateScore : null) || (typeof require !== 'undefined' ? require('./utils.js').calculateScore : null);
  return { config, calculateScoreFn };
}

/**
 * HUD 抬頭顯示器
 * 負責在畫面上顯示分數文字、遊戲結束畫面與最終分數
 */
class HUD {
  constructor() {
    // 分數文字物件
    this.scoreText = null;
    // 遊戲結束文字物件
    this.gameOverText = null;
    // 最終分數文字物件
    this.finalScoreText = null;
    // 重新開始提示文字物件
    this.restartText = null;
    // 目前分數
    this.score = 0;
  }

  /**
   * create — 建立 HUD 文字物件
   * @param {object} scene - Phaser 場景物件
   */
  create(scene) {
    const { config } = _getHUDDeps();

    // 在畫面左上角建立分數文字
    this.scoreText = scene.add.text(16, 16, '分數: 0', {
      fontSize: '24px',
      fill: '#fff',
    });
    // 設定高 depth 確保顯示在最上層
    this.scoreText.setDepth(100);

    const centerX = config.GAME_WIDTH / 2;
    const centerY = config.GAME_HEIGHT / 2;

    // 建立「遊戲結束」大字（置中，初始隱藏）
    this.gameOverText = scene.add.text(centerX, centerY - 50, '遊戲結束', {
      fontSize: '48px',
      fill: '#ff0000',
    });
    this.gameOverText.setOrigin(0.5);
    this.gameOverText.setDepth(100);
    this.gameOverText.setVisible(false);

    // 建立最終分數文字（置中，初始隱藏）
    this.finalScoreText = scene.add.text(centerX, centerY + 10, '最終分數: 0', {
      fontSize: '28px',
      fill: '#fff',
    });
    this.finalScoreText.setOrigin(0.5);
    this.finalScoreText.setDepth(100);
    this.finalScoreText.setVisible(false);

    // 建立「點擊重新開始」提示文字（置中，初始隱藏）
    this.restartText = scene.add.text(centerX, centerY + 60, '點擊重新開始', {
      fontSize: '20px',
      fill: '#aaaaaa',
    });
    this.restartText.setOrigin(0.5);
    this.restartText.setDepth(100);
    this.restartText.setVisible(false);

    // 初始化分數
    this.score = 0;
  }

  /**
   * addScore — 增加分數並更新顯示
   * @param {number} points - 增加的分數
   */
  addScore(points) {
    const { calculateScoreFn } = _getHUDDeps();

    // 使用 calculateScore 計算新分數
    this.score = calculateScoreFn(this.score, points);
    // 更新分數文字顯示
    if (this.scoreText) {
      this.scoreText.setText('分數: ' + this.score);
    }
  }

  /**
   * showGameOver — 顯示遊戲結束畫面與最終分數
   */
  showGameOver() {
    // 顯示遊戲結束文字群組
    if (this.gameOverText) {
      this.gameOverText.setVisible(true);
    }
    if (this.finalScoreText) {
      this.finalScoreText.setText('最終分數: ' + this.score);
      this.finalScoreText.setVisible(true);
    }
    if (this.restartText) {
      this.restartText.setVisible(true);
    }
  }

  /**
   * reset — 重置分數與隱藏遊戲結束文字
   */
  reset() {
    // 重置分數為零
    this.score = 0;
    // 更新分數文字
    if (this.scoreText) {
      this.scoreText.setText('分數: 0');
    }
    // 隱藏遊戲結束文字群組
    if (this.gameOverText) {
      this.gameOverText.setVisible(false);
    }
    if (this.finalScoreText) {
      this.finalScoreText.setVisible(false);
    }
    if (this.restartText) {
      this.restartText.setVisible(false);
    }
  }

  /**
   * getScore — 回傳目前分數
   * @returns {number} 目前分數
   */
  getScore() {
    return this.score;
  }
}

// 掛載到全域，供其他模組與 index.html 使用
if (typeof window !== 'undefined') {
  window.HUD = HUD;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { HUD };
}
