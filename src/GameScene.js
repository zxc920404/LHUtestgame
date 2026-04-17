// GameScene — 遊戲主場景
// 繼承 Phaser.Scene，負責遊戲主要生命週期管理

class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });

    // 遊戲狀態：是否正在進行中
    this.isPlaying = false;

    // 捲動背景參考
    this.background = null;

    // === 子系統參考（後續任務會初始化） ===
    this.inputHandler = null;
    this.player = null;
    this.bulletPool = null;
    this.enemySpawner = null;
    this.collisionSystem = null;
    this.hud = null;
  }

  /**
   * preload — 載入/生成遊戲素材
   * 使用 Phaser Graphics 繪製幾何圖形並生成紋理，不依賴外部圖片
   */
  preload() {
    // --- 主角戰機紋理（三角形，朝右） ---
    this._generatePlayerTexture();

    // --- 子彈紋理（小矩形） ---
    this._generateBulletTexture();

    // --- 敵機紋理（菱形） ---
    this._generateEnemyTexture();

    // --- 背景星空紋理 ---
    this._generateBackgroundTexture();
  }

  /**
   * create — 初始化遊戲物件與子系統
   */
  create() {
    // 建立捲動背景（使用 tileSprite 實現無限捲動效果）
    this.background = this.add.tileSprite(
      CONFIG.GAME_WIDTH / 2,
      CONFIG.GAME_HEIGHT / 2,
      CONFIG.GAME_WIDTH,
      CONFIG.GAME_HEIGHT,
      'background'
    );

    // === 子系統初始化 ===

    // 1. 建立輸入處理器並設定鍵盤/觸控監聽
    this.inputHandler = new InputHandler();
    this.inputHandler.setup(this);

    // 2. 建立主角戰機並設定物理屬性與初始位置
    this.player = new Player();
    this.player.create(this);

    // 3. 建立子彈物件池
    this.bulletPool = new BulletPool();
    this.bulletPool.create(this);

    // 4. 建立敵機生成器
    this.enemySpawner = new EnemySpawner();
    this.enemySpawner.create(this);

    // 5. 建立 HUD 抬頭顯示器（需在 CollisionSystem 之前，因碰撞系統需要 HUD 參考）
    this.hud = new HUD();
    this.hud.create(this);

    // 6. 建立碰撞系統並註冊碰撞回呼
    this.collisionSystem = new CollisionSystem();
    this.collisionSystem.setup(
      this,
      this.bulletPool.group,
      this.enemySpawner.group,
      this.player.sprite,
      this.hud,
      this.gameOver.bind(this)
    );

    // 開始遊戲
    this.startGame();
  }

  /**
   * update — 每幀更新遊戲邏輯
   * @param {number} time - 遊戲啟動後的累計時間（毫秒）
   * @param {number} delta - 距離上一幀的時間差（毫秒）
   */
  update(time, delta) {
    // 捲動背景（無論遊戲狀態都持續捲動，增加視覺效果）
    if (this.background) {
      this.background.tilePositionX += 1;
    }

    // 若遊戲未在進行中，不執行遊戲邏輯
    if (!this.isPlaying) {
      return;
    }

    // === 子系統更新 ===

    // 1. 根據輸入更新主角戰機位置
    if (this.player) {
      this.player.update(this.inputHandler);
    }

    // 2. 自動射擊：從主角位置發射子彈（受冷卻時間限制）
    if (this.bulletPool && this.player && this.player.sprite) {
      this.bulletPool.fire(this.player.sprite.x, this.player.sprite.y, time);
    }

    // 3. 清理超出畫面右側的子彈
    if (this.bulletPool) {
      this.bulletPool.update();
    }

    // 4. 生成敵機與清理超出畫面左側的敵機
    if (this.enemySpawner) {
      this.enemySpawner.update(time);
    }
  }

  /**
   * startGame — 開始或重新開始遊戲
   * 重置所有子系統狀態
   */
  startGame() {
    // 設定遊戲為進行中
    this.isPlaying = true;

    // 重置主角戰機位置
    if (this.player) {
      this.player.reset();
    }

    // 清空子彈物件池
    if (this.bulletPool) {
      this.bulletPool.clearAll();
    }

    // 清空敵機生成器
    if (this.enemySpawner) {
      this.enemySpawner.clearAll();
    }

    // 重置 HUD 分數與隱藏遊戲結束畫面
    if (this.hud) {
      this.hud.reset();
    }
  }

  /**
   * gameOver — 處理遊戲結束邏輯
   * 停止遊戲邏輯並顯示結束畫面
   */
  gameOver() {
    // 防止重複觸發
    if (!this.isPlaying) {
      return;
    }

    // 停止所有遊戲邏輯
    this.isPlaying = false;

    // 顯示遊戲結束畫面
    if (this.hud) {
      this.hud.showGameOver();
    }

    // 延遲 500ms 後監聽點擊/觸控事件，避免誤觸立即重新開始
    this.time.delayedCall(500, () => {
      // 使用 once 確保只觸發一次
      this.input.once('pointerdown', () => {
        this.startGame();
      });
    });
  }

  // === 紋理生成私有方法 ===

  /**
   * 生成主角戰機紋理 — 朝右的三角形
   */
  _generatePlayerTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0x00ff88, 1);
    // 繪製朝右的三角形（寬 32、高 24）
    graphics.fillTriangle(
      0, 0,     // 左上
      32, 12,   // 右中（尖端朝右）
      0, 24     // 左下
    );
    graphics.generateTexture('player', 32, 24);
    graphics.destroy();
  }

  /**
   * 生成子彈紋理 — 小矩形
   */
  _generateBulletTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xffff00, 1);
    // 繪製小矩形（寬 12、高 4）
    graphics.fillRect(0, 0, 12, 4);
    graphics.generateTexture('bullet', 12, 4);
    graphics.destroy();
  }

  /**
   * 生成敵機紋理 — 菱形
   */
  _generateEnemyTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xff4444, 1);
    // 繪製菱形（寬 24、高 24）
    graphics.fillTriangle(
      12, 0,    // 上
      24, 12,   // 右
      12, 24    // 下
    );
    graphics.fillTriangle(
      12, 0,    // 上
      0, 12,    // 左
      12, 24    // 下
    );
    graphics.generateTexture('enemy', 24, 24);
    graphics.destroy();
  }

  /**
   * 生成背景星空紋理 — 深色背景加上隨機星點
   */
  _generateBackgroundTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    // 深色太空背景
    graphics.fillStyle(0x0a0a1e, 1);
    graphics.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    // 隨機繪製星點
    for (let i = 0; i < 80; i++) {
      const starX = Math.random() * CONFIG.GAME_WIDTH;
      const starY = Math.random() * CONFIG.GAME_HEIGHT;
      const brightness = Math.random() * 0.5 + 0.5;
      const size = Math.random() * 2 + 1;
      graphics.fillStyle(0xffffff, brightness);
      graphics.fillCircle(starX, starY, size);
    }
    graphics.generateTexture('background', CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    graphics.destroy();
  }
}

// 掛載到全域，供其他模組與 index.html 使用
if (typeof window !== 'undefined') {
  window.GameScene = GameScene;
}
