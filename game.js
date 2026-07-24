/**
 * Core Game Engine - Main Loop, Canvas Scaling, Parallax Sky, Level Progression, & Input
 */

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.state = 'MENU'; // 'MENU', 'PLAYING', 'PAUSED', 'GAMEOVER'
        this.lastTime = 0;
        this.fps = 60;
        this.frameCount = 0;
        this.fpsTimer = 0;

        // Key states
        this.keys = {};
        this.mouseX = this.width / 2;
        this.mouseY = this.height - 120;
        this.isMouseDown = false;

        // Game State Variables
        this.score = 0;
        this.timeSurvived = 0;
        this.coinsCollected = 0;
        this.comboKills = 0;
        this.comboTimer = 0;
        this.speedMultiplier = 1.0;
        this.enemySpawnTimer = 0;
        this.baseEnemySpawnInterval = 1.6; // Seconds between enemy spawns
        this.bossLevel = 0;
        this.nextBossScore = 100;

        // Parallax Background Layers
        this.bgScrollY = 0;
        this.clouds = [];
        this.mountains = [];
        this.stars = [];

        this.initCanvas();
        this.initParallaxAssets();
        this.setupInputListeners();

        // Instantiate Player
        if (window.PlayerClass) {
            this.player = new window.PlayerClass(this.width, this.height);
        }

        // Start Loop
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    initCanvas() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        // DPI Scaling support
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;

        this.ctx.scale(dpr, dpr);
    }

    initParallaxAssets() {
        // Clouds
        this.clouds = [];
        for (let i = 0; i < 8; i++) {
            this.clouds.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 60 + 40,
                speed: Math.random() * 0.8 + 0.4,
                alpha: Math.random() * 0.25 + 0.15
            });
        }

        // Stars
        this.stars = [];
        for (let i = 0; i < 45; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 1.8 + 0.6,
                speed: Math.random() * 0.35 + 0.08,
                alpha: Math.random() * 0.85 + 0.15
            });
        }
    }

    setupInputListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape') {
                this.togglePause();
            }
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Touch Control Listeners for Mobile Overlay
        const touchBtns = [
            { id: 'btnTouchUp', key: 'KeyW' },
            { id: 'btnTouchDown', key: 'KeyS' },
            { id: 'btnTouchLeft', key: 'KeyA' },
            { id: 'btnTouchRight', key: 'KeyD' },
            { id: 'btnTouchFire', key: 'Space' }
        ];

        touchBtns.forEach(b => {
            const el = document.getElementById(b.id);
            if (el) {
                el.addEventListener('touchstart', (e) => { e.preventDefault(); this.keys[b.key] = true; });
                el.addEventListener('touchend', (e) => { e.preventDefault(); this.keys[b.key] = false; });
            }
        });

        // Mouse Controls
        window.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        window.addEventListener('mousedown', (e) => {
            // Check that we aren't clicking UI overlays
            const isClickingOverlay = e.target.closest('.ui-overlay') || e.target.closest('.modal-overlay');
            if (this.state === 'PLAYING' && !isClickingOverlay) {
                this.isMouseDown = true;
            }
        });

        window.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        window.addEventListener('mouseleave', () => {
            this.isMouseDown = false;
        });
    }

    startGame() {
        this.score = 0;
        this.timeSurvived = 0;
        this.coinsCollected = 0;
        this.comboKills = 0;
        this.comboTimer = 0;
        this.speedMultiplier = 1.0;
        this.enemySpawnTimer = 0;
        this.bossLevel = 0;
        this.nextBossScore = 100;

        window.bullets = [];
        window.enemies = [];
        window.powerups = [];
        window.coins = [];

        if (this.player) {
            this.player.reset(this.width, this.height);
            if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                this.player.nickname = window.multiplayerManager.localNickname;
            } else {
                this.player.nickname = '';
            }
        }

        if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
            if (window.multiplayerManager.remotePlayer) {
                window.multiplayerManager.remotePlayer.reset(this.width, this.height);
                window.multiplayerManager.remotePlayer.nickname = window.multiplayerManager.remoteNickname;
            }
        } else {
            if (window.multiplayerManager) {
                window.multiplayerManager.remotePlayer = null;
            }
        }

        if (window.uiManager) {
            window.uiManager.showScreen('playing');
        }

        if (window.soundEngine) {
            window.soundEngine.startEngineSound();
            window.soundEngine.startBgm();
        }

        this.state = 'PLAYING';
    }

    togglePause() {
        if (this.state === 'PLAYING') {
            this.state = 'PAUSED';
            if (window.uiManager) window.uiManager.showScreen('pause');
            if (window.soundEngine) window.soundEngine.stopBgm();
        } else if (this.state === 'PAUSED') {
            this.state = 'PLAYING';
            if (window.uiManager) window.uiManager.showScreen('playing');
            if (window.soundEngine) window.soundEngine.startBgm();
        }
    }

    gameOver() {
        this.state = 'GAMEOVER';

        if (window.soundEngine) {
            window.soundEngine.stopEngineSound();
            window.soundEngine.playGameOver();
        }

        const result = window.storageManager ? window.storageManager.saveScore(this.score, this.timeSurvived, this.coinsCollected) : { isNewRecord: false, bestScore: this.score };

        if (window.uiManager) {
            window.uiManager.showGameOverScreen(this.score, this.timeSurvived, this.coinsCollected, result);
        }
    }

    update(dt) {
        if (this.state !== 'PLAYING') return;

        // Tick multiplayer manager sync
        if (window.multiplayerManager) {
            window.multiplayerManager.tick(dt);
        }

        const isHostOrSingle = !window.multiplayerManager || !window.multiplayerManager.isMultiplayer || window.multiplayerManager.isHost;

        // 1. Update Survival Timer & Difficulty Speed System
        if (isHostOrSingle) {
            this.timeSurvived += dt;
            this.speedMultiplier = 1.0 + (this.score / 100) * 0.25 + (this.timeSurvived / 120) * 0.15;
        }

        // Update Combo Timer
        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboKills = 0;
            }
        }

        // 2. Parallax background scrolling
        this.bgScrollY += 1.5 * this.speedMultiplier * dt * 60;

        this.clouds.forEach(c => {
            c.y += c.speed * this.speedMultiplier * dt * 60;
            if (c.y > this.height + 50) {
                c.y = -50;
                c.x = Math.random() * this.width;
            }
        });

        // Update Stars
        if (this.stars) {
            this.stars.forEach(s => {
                s.y += s.speed * this.speedMultiplier * dt * 60;
                if (s.y > this.height) {
                    s.y = 0;
                    s.x = Math.random() * this.width;
                }
            });
        }

        // 3. Boss Spawning Logic (Every 100 points)
        const hasBoss = window.enemies.some(e => e.type === 'boss' && e.active);
        if (isHostOrSingle && this.score >= this.nextBossScore && !hasBoss) {
            this.bossLevel++;
            this.nextBossScore += 100;
            if (window.BossClass) {
                window.enemies.push(new window.BossClass(this.width, this.bossLevel));
            }
            if (window.effectsManager) {
                window.effectsManager.addFloatingText('⚠️ WARNING: BOSS APPROACHING!', this.width / 2, this.height * 0.25, '#ff0033', 28);
                window.effectsManager.triggerShake(15, 0.5);
            }
        }

        // 4. Enemy Spawning Logic
        if (isHostOrSingle && !hasBoss) {
            this.enemySpawnTimer -= dt;
            const spawnInterval = Math.max(0.5, this.baseEnemySpawnInterval / this.speedMultiplier);

            if (this.enemySpawnTimer <= 0) {
                this.spawnEnemy();
                this.enemySpawnTimer = spawnInterval;
            }
        }

        // 5. Update Entities
        if (this.player) {
            this.player.update(dt, this.keys, this.width, this.height);
            if (!this.player.active && this.player.lives <= 0) {
                this.gameOver();
            }
        }

        if (window.multiplayerManager && window.multiplayerManager.isMultiplayer && window.multiplayerManager.remotePlayer) {
            window.multiplayerManager.remotePlayer.update(dt, {}, this.width, this.height);
        }

        // Update Bullets
        if (window.bullets) {
            for (let i = window.bullets.length - 1; i >= 0; i--) {
                const b = window.bullets[i];
                b.update(dt, this.width, this.height);
                if (!b.active) window.bullets.splice(i, 1);
            }
        }

        // Update Enemies
        if (window.enemies) {
            for (let i = window.enemies.length - 1; i >= 0; i--) {
                const e = window.enemies[i];
                e.update(dt, this.player, this.width, this.height);
                if (!e.active) window.enemies.splice(i, 1);
            }
        }

        // Update Powerups
        if (window.powerups) {
            for (let i = window.powerups.length - 1; i >= 0; i--) {
                const p = window.powerups[i];
                p.update(dt, this.player, this.width, this.height);
                if (!p.active) window.powerups.splice(i, 1);
            }
        }

        // Update Coins
        if (window.coins) {
            for (let i = window.coins.length - 1; i >= 0; i--) {
                const c = window.coins[i];
                c.update(dt, this.player, this.width, this.height);
                if (!c.active) window.coins.splice(i, 1);
            }
        }

        // 6. Collision System
        if (isHostOrSingle && window.CollisionDetector) {
            window.CollisionDetector.processCollisions(
                this.player, window.enemies, window.bullets, window.powerups, window.coins, this
            );
        }

        // 7. Update Visual Effects Engine
        if (window.effectsManager) {
            window.effectsManager.update(dt, this.width, this.height);
        }

        // 8. Update HUD UI
        if (window.uiManager) {
            window.uiManager.updateHUD(this, this.player);
        }
    }

    spawnEnemy() {
        if (!window.EnemyClass) return;

        const x = Math.random() * (this.width - 80) + 40;
        const types = ['scout', 'interceptor', 'bomber', 'stealth'];
        const type = types[Math.floor(Math.random() * types.length)];

        window.enemies.push(new window.EnemyClass(x, -40, type, this.speedMultiplier));
    }

    draw() {
        // Clear screen
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 1. Draw Multi-layered Parallax Sky (Sunset Sunset Orange -> Deep Navy Atmosphere)
        const skyGrad = this.ctx.createLinearGradient(0, 0, 0, this.height);
        skyGrad.addColorStop(0, '#0c1526');
        skyGrad.addColorStop(0.5, '#1e2d4a');
        skyGrad.addColorStop(0.85, '#5c324c');
        skyGrad.addColorStop(1, '#a84a32');

        this.ctx.fillStyle = skyGrad;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw Stars
        if (this.stars) {
            this.ctx.save();
            this.ctx.fillStyle = '#ffffff';
            this.stars.forEach(s => {
                this.ctx.globalAlpha = s.alpha;
                this.ctx.fillRect(s.x, s.y, s.size, s.size);
            });
            this.ctx.restore();
        }

        // Draw Multi-layered parallax mountains (Far -> Mid -> Near)
        this.drawMountains(this.ctx, 0.05, 0.12, '#152136', 45);
        this.drawMountains(this.ctx, 0.18, 0.18, '#0d1624', 32);
        this.drawMountains(this.ctx, 0.40, 0.25, '#060a12', 22);

        // Clouds
        this.clouds.forEach(c => {
            this.ctx.save();
            this.ctx.fillStyle = `rgba(255, 220, 200, ${c.alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
            this.ctx.arc(c.x + c.size * 0.5, c.y - c.size * 0.2, c.size * 0.7, 0, Math.PI * 2);
            this.ctx.arc(c.x - c.size * 0.5, c.y - c.size * 0.2, c.size * 0.7, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        });

        // 2. Camera Shake Context
        if (window.effectsManager) {
            window.effectsManager.applyCameraTransform(this.ctx);
        }

        // 3. Draw Game Entities
        if (window.coins) window.coins.forEach(c => c.draw(this.ctx));
        if (window.powerups) window.powerups.forEach(p => p.draw(this.ctx));
        if (window.bullets) window.bullets.forEach(b => b.draw(this.ctx));
        if (window.enemies) window.enemies.forEach(e => e.draw(this.ctx));
        
        // Draw remote player in multiplayer
        if (window.multiplayerManager && window.multiplayerManager.isMultiplayer && window.multiplayerManager.remotePlayer) {
            window.multiplayerManager.remotePlayer.draw(this.ctx);
        }
        
        if (this.player) this.player.draw(this.ctx);

        // 4. Draw Effects Layer
        if (window.effectsManager) {
            window.effectsManager.draw(this.ctx, this.width, this.height);
            window.effectsManager.restoreCameraTransform(this.ctx);
        }
    }

    drawMountains(ctx, speedMult = 0.1, heightScale = 0.2, fillStyle = '#0a101d', sinAmp = 35) {
        ctx.save();
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.moveTo(0, this.height);

        const mountainHeight = this.height * heightScale;
        const step = 80;
        for (let x = 0; x <= this.width + step; x += step) {
            const y = this.height - mountainHeight + Math.sin(x * 0.01 + this.bgScrollY * speedMult * 0.005) * sinAmp;
            ctx.lineTo(x, y);
        }

        ctx.lineTo(this.width, this.height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    gameLoop(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
        this.lastTime = timestamp;

        // FPS Calculation
        this.frameCount++;
        this.fpsTimer += dt;
        if (this.fpsTimer >= 1.0) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.fpsTimer = 0;
        }

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}

// Initialize on DOM load
window.addEventListener('load', () => {
    window.gameEngine = new GameEngine();
});
