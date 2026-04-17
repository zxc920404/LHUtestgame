// 遊戲全域配置常數
// 集中管理所有可調參數，方便統一調整遊戲平衡性
const CONFIG = {
  // 畫面尺寸
  GAME_WIDTH: 480,
  GAME_HEIGHT: 640,

  // 主角戰機
  PLAYER_SPEED: 300,
  PLAYER_START_X_RATIO: 0.15, // 畫面寬度的 15%

  // 子彈
  BULLET_SPEED: 400,
  BULLET_INTERVAL: 300, // 毫秒

  // 敵機
  ENEMY_SPEED: 200,
  ENEMY_SPAWN_MIN: 500,  // 最小生成間隔（毫秒）
  ENEMY_SPAWN_MAX: 1500, // 最大生成間隔（毫秒）

  // 分數
  SCORE_PER_KILL: 10,
};

// 瀏覽器環境：掛載到全域
if (typeof window !== 'undefined') {
  window.CONFIG = CONFIG;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONFIG };
}
