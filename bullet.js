/**
 * Bullet Systems - Player Plasma Bullets, Enemy Lasers, and Boss Homing Missiles
 */

class Bullet {
    constructor(x, y, vx, vy, isPlayer = false, damage = 1) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.isPlayer = isPlayer;
        this.damage = damage;
        this.active = true;
        this.radius = 4;
    }

    update(dt, canvasWidth, canvasHeight) {
        this.x += this.vx * dt * 60;
        this.y += this.vy * dt * 60;

        // Particle trail
        if (Math.random() > 0.4 && window.effectsManager) {
            window.effectsManager.particles.push(new Particle(
                this.x, this.y,
                (Math.random() - 0.5) * 0.5,
                this.isPlayer ? 1 : -1,
                this.isPlayer ? 'rgba(0, 240, 255, 0.6)' : 'rgba(255, 50, 50, 0.6)',
                this.isPlayer ? 2.5 : 2,
                0.6, 0.08, 'spark'
            ));
        }

        // Out of bounds check
        if (this.x < -50 || this.x > canvasWidth + 50 || this.y < -50 || this.y > canvasHeight + 50) {
            this.active = false;
        }
    }

    draw(ctx) {
        ctx.save();
        if (this.isPlayer) {
            // Player Neon Laser
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.ellipse(this.x, this.y, 4, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            // Enemy Red Laser
            ctx.shadowColor = '#ff0033';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#ffcc00';
            ctx.strokeStyle = '#ff0033';
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.ellipse(this.x, this.y, 4, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }
}

class HomingMissile extends Bullet {
    constructor(x, y, targetPlayer) {
        super(x, y, 0, 3, false, 2);
        this.targetPlayer = targetPlayer;
        this.speed = 4.5;
        this.radius = 6;
        this.rotation = Math.PI / 2; // facing down
        this.turnRate = 0.03;
    }

    update(dt, canvasWidth, canvasHeight) {
        if (this.targetPlayer && this.targetPlayer.active) {
            const dx = this.targetPlayer.x - this.x;
            const dy = this.targetPlayer.y - this.y;
            const targetAngle = Math.atan2(dy, dx);

            // Smooth turn toward player
            let diff = targetAngle - this.rotation;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;

            this.rotation += Math.sign(diff) * Math.min(Math.abs(diff), this.turnRate);
        }

        this.vx = Math.cos(this.rotation) * this.speed;
        this.vy = Math.sin(this.rotation) * this.speed;

        this.x += this.vx * dt * 60;
        this.y += this.vy * dt * 60;

        // Smoke trail
        if (window.effectsManager) {
            window.effectsManager.createSmokeTrail(this.x, this.y);
        }

        if (this.x < -50 || this.x > canvasWidth + 50 || this.y < -50 || this.y > canvasHeight + 50) {
            this.active = false;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Missile Body
        ctx.fillStyle = '#444';
        ctx.fillRect(-8, -3, 16, 6);

        // Red tip
        ctx.fillStyle = '#f00';
        ctx.beginPath();
        ctx.moveTo(8, -3);
        ctx.lineTo(14, 0);
        ctx.lineTo(8, 3);
        ctx.fill();

        // Fins
        ctx.fillStyle = '#222';
        ctx.fillRect(-8, -5, 4, 10);

        ctx.restore();
    }
}

// Global bullet pool array
window.bullets = [];
