/**
 * Powerup & Coin Collectible System - Floating Drops, Magnetic Attraction, & Buffs
 */

class Powerup {
    constructor(x, y, type = 'rapidfire') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 16;
        this.active = true;
        this.vy = 1.8;
        this.floatOffset = Math.random() * Math.PI * 2;
        this.timeAlive = 0;
    }

    update(dt, playerInstance, canvasWidth, canvasHeight) {
        if (!this.active) return;

        this.timeAlive += dt;
        this.y += this.vy * dt * 60;
        this.x += Math.sin(this.timeAlive * 4 + this.floatOffset) * 0.8;

        // Magnetic attraction towards player
        if (playerInstance && playerInstance.active) {
            const dx = playerInstance.x - this.x;
            const dy = playerInstance.y - this.y;
            const dist = Math.hypot(dx, dy);

            if (dist < 140) {
                const pull = (140 - dist) / 140;
                this.x += (dx / dist) * pull * 6 * dt * 60;
                this.y += (dy / dist) * pull * 6 * dt * 60;
            }
        }

        if (this.y > canvasHeight + 40) {
            this.active = false;
        }
    }

    applyEffect(playerInstance) {
        if (!playerInstance || !playerInstance.active) return;

        if (window.soundEngine) window.soundEngine.playPowerup();

        switch (this.type) {
            case 'rapidfire':
                playerInstance.rapidFireTimer = 8.0;
                if (window.effectsManager) window.effectsManager.addFloatingText('RAPID FIRE!', this.x, this.y, '#00f0ff', 22);
                break;
            case 'shield':
                playerInstance.shieldActive = true;
                if (window.effectsManager) window.effectsManager.addFloatingText('SHIELD ACTIVATED!', this.x, this.y, '#00f0ff', 22);
                break;
            case 'doubledamage':
                playerInstance.doubleDamageTimer = 8.0;
                if (window.effectsManager) window.effectsManager.addFloatingText('DOUBLE LASERS!', this.x, this.y, '#ff3366', 22);
                break;
            case 'repair':
                if (playerInstance.lives < playerInstance.maxLives) {
                    playerInstance.lives++;
                    if (window.effectsManager) window.effectsManager.addFloatingText('+1 LIFE', this.x, this.y, '#00ff66', 22);
                } else {
                    if (window.effectsManager) window.effectsManager.addFloatingText('MAX LIVES!', this.x, this.y, '#00ff66', 20);
                }
                break;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Glow ring
        let glowColor = '#00f0ff';
        let symbol = '⚡';

        if (this.type === 'shield') { glowColor = '#0088ff'; symbol = '🛡'; }
        else if (this.type === 'doubledamage') { glowColor = '#ff0055'; symbol = '💥'; }
        else if (this.type === 'repair') { glowColor = '#00ff66'; symbol = '❤'; }

        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 12;

        ctx.fillStyle = 'rgba(20, 25, 40, 0.85)';
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, 0, 0);

        ctx.restore();
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.active = true;
        this.vy = 2.2;
        this.rotation = Math.random() * Math.PI;
    }

    update(dt, playerInstance, canvasWidth, canvasHeight) {
        if (!this.active) return;

        this.y += this.vy * dt * 60;
        this.rotation += 0.1 * dt * 60;

        // Magnet effect
        if (playerInstance && playerInstance.active) {
            const dx = playerInstance.x - this.x;
            const dy = playerInstance.y - this.y;
            const dist = Math.hypot(dx, dy);

            if (dist < 180) {
                const pull = (180 - dist) / 180;
                this.x += (dx / dist) * pull * 9 * dt * 60;
                this.y += (dy / dist) * pull * 9 * dt * 60;
            }
        }

        if (this.y > canvasHeight + 30) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(Math.sin(this.rotation), 1);

        ctx.shadowColor = '#ffcc00';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffcc00';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }
}

// Global powerups container
window.powerups = [];
window.coins = [];
window.PowerupClass = Powerup;
window.CoinClass = Coin;
