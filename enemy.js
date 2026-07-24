/**
 * Enemy AI & Aircraft Engine - Standard Enemies, Patterns, Crashing Rotation, & Boss Fight
 */

class Enemy {
    constructor(x, y, type = 'scout', difficultyMultiplier = 1.0) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.isCrashing = false;
        this.crashAngle = 0;
        this.crashRotSpeed = (Math.random() - 0.5) * 0.3;

        // Difficulty scaling
        this.difficulty = difficultyMultiplier;

        // Pattern selection: 'straight', 'zigzag', 'circular', 'dive'
        const patterns = ['straight', 'zigzag', 'circular', 'dive'];
        this.pattern = patterns[Math.floor(Math.random() * patterns.length)];

        // Base attributes by type
        this.initTypeAttributes();

        this.initialX = x;
        this.timeAlive = 0;
        this.shootTimer = Math.random() * this.shootInterval;
    }

    initTypeAttributes() {
        switch (this.type) {
            case 'interceptor':
                this.hp = 2;
                this.maxHp = 2;
                this.speed = (2.8 + Math.random() * 0.8) * this.difficulty;
                this.radius = 20;
                this.color = '#ff3366';
                this.shootInterval = 1.6 / this.difficulty;
                this.scoreValue = 10;
                break;
            case 'bomber':
                this.hp = 4;
                this.maxHp = 4;
                this.speed = (1.8 + Math.random() * 0.5) * this.difficulty;
                this.radius = 28;
                this.color = '#cc00ff';
                this.shootInterval = 2.0 / this.difficulty;
                this.scoreValue = 20;
                break;
            case 'stealth':
                this.hp = 2;
                this.maxHp = 2;
                this.speed = (3.5 + Math.random() * 1.0) * this.difficulty;
                this.radius = 18;
                this.color = '#445566';
                this.shootInterval = 1.2 / this.difficulty;
                this.scoreValue = 15;
                this.pattern = 'dive';
                break;
            case 'scout':
            default:
                this.hp = 1;
                this.maxHp = 1;
                this.speed = (3.0 + Math.random() * 0.8) * this.difficulty;
                this.radius = 16;
                this.color = '#ff9900';
                this.shootInterval = 2.2 / this.difficulty;
                this.scoreValue = 10;
                break;
        }
    }

    takeDamage(amount = 1) {
        if (!this.active || this.isCrashing) return false;

        this.hp -= amount;

        if (window.effectsManager) {
            window.effectsManager.createSparks(this.x, this.y, 8, '#ffcc00');
        }

        if (this.hp <= 0) {
            // Trigger crash state
            this.isCrashing = true;
            this.crashAngle = 0;
            return true;
        }
        return false;
    }

    update(dt, playerInstance, canvasWidth, canvasHeight) {
        if (!this.active) return;

        this.timeAlive += dt;

        if (this.isCrashing) {
            // Crashing physics: spins, falls fast, leaves smoke trail
            this.y += 6 * dt * 60;
            this.x += Math.sin(this.timeAlive * 10) * 2;
            this.crashAngle += this.crashRotSpeed * dt * 60;

            if (window.effectsManager) {
                window.effectsManager.createSmokeTrail(this.x, this.y);
            }

            if (this.y > canvasHeight + 40 || Math.random() < 0.05) {
                this.active = false;
                if (window.effectsManager) {
                    window.effectsManager.createExplosion(this.x, this.y, 30, false);
                }
                if (window.soundEngine) {
                    window.soundEngine.playExplosion(false);
                }
            }
            return;
        }

        // Movement Patterns
        switch (this.pattern) {
            case 'zigzag':
                this.y += this.speed * dt * 60;
                this.x = this.initialX + Math.sin(this.timeAlive * 3) * 80;
                break;

            case 'circular':
                this.y += (this.speed * 0.7) * dt * 60;
                this.x = this.initialX + Math.cos(this.timeAlive * 2.5) * 60;
                break;

            case 'dive':
                this.y += (this.speed * 1.3) * dt * 60;
                if (playerInstance && playerInstance.active) {
                    const dx = playerInstance.x - this.x;
                    this.x += Math.sign(dx) * Math.min(Math.abs(dx), 1.5) * dt * 60;
                }
                break;

            case 'straight':
            default:
                this.y += this.speed * dt * 60;
                break;
        }

        // Shooting logic
        this.shootTimer -= dt;
        if (this.shootTimer <= 0 && this.y > 50 && this.y < canvasHeight * 0.75) {
            this.shoot(playerInstance);
            this.shootInterval = (1.5 + Math.random()) / this.difficulty;
            this.shootTimer = this.shootInterval;
        }

        // Out of bounds check
        if (this.y > canvasHeight + 50) {
            this.active = false;
        }
    }

    shoot(playerInstance) {
        if (!window.bullets || !this.active) return;

        const bulletSpeed = (5 + this.difficulty * 1.5);

        if (this.type === 'bomber') {
            // Triple spray
            window.bullets.push(new Bullet(this.x, this.y + 15, -2, bulletSpeed, false));
            window.bullets.push(new Bullet(this.x, this.y + 15, 0, bulletSpeed, false));
            window.bullets.push(new Bullet(this.x, this.y + 15, 2, bulletSpeed, false));
        } else {
            // Single targeted bullet towards player
            let vx = 0;
            let vy = bulletSpeed;
            if (playerInstance && playerInstance.active) {
                const angle = Math.atan2(playerInstance.y - this.y, playerInstance.x - this.x);
                vx = Math.cos(angle) * bulletSpeed;
                vy = Math.sin(angle) * bulletSpeed;
            }
            window.bullets.push(new Bullet(this.x, this.y + 15, vx, vy, false));
        }

        if (window.soundEngine) {
            window.soundEngine.playEnemyShoot();
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        if (this.isCrashing) {
            ctx.rotate(this.crashAngle);
        }

        // Draw shadow
        ctx.save();
        ctx.translate(10, 15);
        ctx.scale(0.8, 0.8);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.drawEnemyBody(ctx, '#000000');
        ctx.restore();

        // Draw main body
        this.drawEnemyBody(ctx, this.color);

        ctx.restore();
    }

    drawEnemyBody(ctx, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        // Downward facing jet fuselage
        ctx.moveTo(0, 22); // nose facing down
        ctx.lineTo(6, 6);
        ctx.lineTo(24, -10);
        ctx.lineTo(24, -18);
        ctx.lineTo(8, -14);
        ctx.lineTo(0, -20);
        ctx.lineTo(-8, -14);
        ctx.lineTo(-24, -18);
        ctx.lineTo(-24, -10);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();

        // Cockpit window
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.ellipse(0, 2, 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

class BossEnemy extends Enemy {
    constructor(canvasWidth, level = 1) {
        super(canvasWidth / 2, -100, 'boss', 1.0 + level * 0.2);
        this.maxHp = 30 + level * 15;
        this.hp = this.maxHp;
        this.radius = 50;
        this.targetY = 120;
        this.scoreValue = 100;
        this.phase = 'entering';
        this.shootTimer = 1.0;
        this.missileTimer = 3.0;
        this.hoverAngle = 0;
    }

    takeDamage(amount = 1) {
        if (this.phase === 'entering') return false;

        this.hp -= amount;

        if (window.effectsManager) {
            window.effectsManager.createSparks(this.x, this.y, 12, '#ff0033');
            window.effectsManager.triggerShake(4, 0.15);
        }

        if (this.hp <= 0) {
            this.active = false;
            if (window.effectsManager) {
                window.effectsManager.createExplosion(this.x, this.y, 100, true);
                window.effectsManager.triggerShake(25, 0.6);
                window.effectsManager.addFloatingText('BOSS DESTROYED!', this.x, this.y, '#ffcc00', 32);
            }
            if (window.soundEngine) {
                window.soundEngine.playExplosion(true);
                window.soundEngine.playVictory();
            }
            if (window.storageManager) {
                window.storageManager.recordBossDefeat();
            }
            return true;
        }
        return false;
    }

    update(dt, playerInstance, canvasWidth, canvasHeight) {
        if (!this.active) return;

        this.timeAlive += dt;

        if (this.phase === 'entering') {
            this.y += 2 * dt * 60;
            if (this.y >= this.targetY) {
                this.y = this.targetY;
                this.phase = 'fighting';
            }
            return;
        }

        // Hover side to side
        this.hoverAngle += 1.2 * dt;
        this.x = (canvasWidth / 2) + Math.sin(this.hoverAngle) * (canvasWidth * 0.35);

        // Firing lasers
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
            this.shootLaserBarrage(playerInstance);
            this.shootTimer = 1.8;
        }

        // Launching homing missiles
        this.missileTimer -= dt;
        if (this.missileTimer <= 0) {
            this.launchMissile(playerInstance);
            this.missileTimer = 4.5;
        }
    }

    shootLaserBarrage(playerInstance) {
        if (!window.bullets) return;

        for (let i = -2; i <= 2; i++) {
            const vx = i * 1.5;
            window.bullets.push(new Bullet(this.x + i * 15, this.y + 35, vx, 6, false, 1));
        }

        if (window.soundEngine) {
            window.soundEngine.playEnemyShoot();
        }
    }

    launchMissile(playerInstance) {
        if (!window.bullets) return;

        window.bullets.push(new HomingMissile(this.x - 30, this.y + 20, playerInstance));
        window.bullets.push(new HomingMissile(this.x + 30, this.y + 20, playerInstance));

        if (window.effectsManager) {
            window.effectsManager.addFloatingText('MISSILE ALERT!', this.x, this.y + 50, '#ff3333', 18);
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Boss Heavy Fuselage
        ctx.fillStyle = '#221133';
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(0, 45);
        ctx.lineTo(25, 20);
        ctx.lineTo(65, -10);
        ctx.lineTo(55, -35);
        ctx.lineTo(20, -25);
        ctx.lineTo(0, -35);
        ctx.lineTo(-20, -25);
        ctx.lineTo(-55, -35);
        ctx.lineTo(-65, -10);
        ctx.lineTo(-25, 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing red core
        ctx.fillStyle = '#ff0033';
        ctx.shadowColor = '#ff0033';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// Global enemy container
window.enemies = [];
window.EnemyClass = Enemy;
window.BossClass = BossEnemy;
