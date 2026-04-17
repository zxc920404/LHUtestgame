// 純邏輯工具函式模組
// 所有函式皆為純函式，不依賴 Phaser，可在 Node.js 環境中直接測試

/**
 * 邊界夾持 — 將座標限制在指定範圍內
 * @param {number} x - 水平座標
 * @param {number} y - 垂直座標
 * @param {number} width - 畫面寬度上限
 * @param {number} height - 畫面高度上限
 * @returns {{ x: number, y: number }} 夾持後的座標
 */
function clampPosition(x, y, width, height) {
  return {
    x: Math.max(0, Math.min(x, width)),
    y: Math.max(0, Math.min(y, height)),
  };
}

/**
 * 觸控位移計算 — 將位移向量套用至位置
 * @param {{ x: number, y: number }} pos - 目前位置
 * @param {{ dx: number, dy: number }} delta - 位移向量
 * @returns {{ x: number, y: number }} 新位置
 */
function applyTouchDelta(pos, delta) {
  return {
    x: pos.x + delta.dx,
    y: pos.y + delta.dy,
  };
}

/**
 * 射擊冷卻判斷 — 判斷是否可以發射子彈
 * @param {number} currentTime - 目前時間（毫秒）
 * @param {number} lastFired - 上次發射時間（毫秒）
 * @param {number} interval - 冷卻間隔（毫秒）
 * @returns {boolean} 是否可以發射
 */
function canFire(currentTime, lastFired, interval) {
  return currentTime - lastFired >= interval;
}

/**
 * 子彈初始化參數 — 根據主角位置產生子彈參數
 * @param {number} playerX - 主角 x 座標
 * @param {number} playerY - 主角 y 座標
 * @param {number} bulletSpeed - 子彈速度
 * @returns {{ x: number, y: number, velocityX: number }} 子彈參數
 */
function createBulletParams(playerX, playerY, bulletSpeed) {
  return {
    x: playerX + 20, // 生成於主角前方（小偏移量）
    y: playerY,
    velocityX: bulletSpeed,
  };
}

/**
 * 子彈超出右邊界判斷
 * @param {number} x - 子彈 x 座標
 * @param {number} boundary - 右邊界值
 * @returns {boolean} 是否超出右邊界
 */
function isOutOfBoundsRight(x, boundary) {
  return x > boundary;
}

/**
 * 敵機超出左邊界判斷
 * @param {number} x - 敵機 x 座標
 * @param {number} margin - 邊距值
 * @returns {boolean} 是否超出左邊界
 */
function isOutOfBoundsLeft(x, margin) {
  return x < -margin;
}

/**
 * 隨機生成間隔 — 回傳 [min, max] 範圍內的隨機數
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {number} 隨機間隔
 */
function getRandomSpawnDelay(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * 敵機生成參數 — 根據遊戲畫面尺寸產生敵機參數
 * @param {number} gameWidth - 遊戲畫面寬度
 * @param {number} gameHeight - 遊戲畫面高度
 * @param {number} enemySpeed - 敵機速度（正值）
 * @returns {{ x: number, y: number, velocityX: number }} 敵機參數
 */
function createEnemyParams(gameWidth, gameHeight, enemySpeed) {
  return {
    x: gameWidth,
    y: Math.random() * gameHeight,
    velocityX: -enemySpeed,
  };
}

/**
 * 分數計算 — 回傳累加後的分數
 * @param {number} currentScore - 目前分數
 * @param {number} points - 增加的分數
 * @returns {number} 新分數
 */
function calculateScore(currentScore, points) {
  return currentScore + points;
}

/**
 * 碰撞處理 — 將子彈與敵機標記為非活躍
 * @param {{ active: boolean }} bullet - 子彈物件
 * @param {{ active: boolean }} enemy - 敵機物件
 */
function handleCollision(bullet, enemy) {
  bullet.active = false;
  enemy.active = false;
}

// 瀏覽器環境：將所有函式掛載到全域，供其他模組存取
if (typeof window !== 'undefined') {
  window.clampPosition = clampPosition;
  window.applyTouchDelta = applyTouchDelta;
  window.canFire = canFire;
  window.createBulletParams = createBulletParams;
  window.isOutOfBoundsRight = isOutOfBoundsRight;
  window.isOutOfBoundsLeft = isOutOfBoundsLeft;
  window.getRandomSpawnDelay = getRandomSpawnDelay;
  window.createEnemyParams = createEnemyParams;
  window.calculateScore = calculateScore;
  window.handleCollision = handleCollision;
}

// 支援 Node.js 環境匯出（供測試使用）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    clampPosition,
    applyTouchDelta,
    canFire,
    createBulletParams,
    isOutOfBoundsRight,
    isOutOfBoundsLeft,
    getRandomSpawnDelay,
    createEnemyParams,
    calculateScore,
    handleCollision,
  };
}
