/**
 * Visual Effects System - Particle Engine, Screen Shake, Score Popups & Weather Effects
 */

class Particle {
    constructor(x, y, vx, vy, color, size, life, decay, type = 'generic') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.size = size;
        this.maxSize = size;
        this.life = life; // 0 to 1
        this.decay = decay;
        this.type = type;
        this.rotation = Math.random() * Math.PI * 2;
        this.vRot = (Math.random() - 0.5) * 0.2;
    }

    update(dt) {
        this.x += this.vx * dt * 60;
        this.y += this.vy * dt * 60;
        this.life -= this.decay * dt * 60;
        this.rotation += this.vRot;

        if (this.type === 'smoke') {
            this.size = this.maxSize * (1 + (1 - this.life) * 1.5);
            this.vy -= 0.05 * dt * 60; // Float upwards slightly
        } else if (this.type === 'fire') {
            this.size = this.maxSize * this.life;
        } else if (this.type === 'spark') {
            this.vx *= 0.94;
            this.vy *= 0.94;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        if (this.type === 'debris') {
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 0.6);
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.1, this.size), 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }

        ctx.restore();
    }
}

class FloatingText {
    constructor(text, x, y, color = '#ffeb3b', fontSize = 20) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.fontSize = fontSize;
        this.life = 1.0;
        this.decay = 0.02;
    }

    update(dt) {
        this.y -= 1.2 * dt * 60;
        this.life -= this.decay * dt * 60;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.font = `bold ${this.fontSize}px 'Orbitron', 'Rajdhani', sans-serif`;
        ctx.fillStyle = this.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 6;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

class Bird {
    constructor(canvasWidth, canvasHeight) {
        this.reset(canvasWidth, canvasHeight, true);
    }

    reset(canvasWidth, canvasHeight, initial = false) {
        this.x = initial ? Math.random() * canvasWidth : -50;
        this.y = Math.random() * (canvasHeight * 0.4) + 50;
        this.speed = 1.5 + Math.random() * 1.5;
        this.wingAngle = 0;
        this.wingSpeed = 0.1 + Math.random() * 0.1;
        this.size = 4 + Math.random() * 4;
    }

    update(dt, canvasWidth, canvasHeight) {
        this.x += this.speed * dt * 60;
        this.wingAngle += this.wingSpeed * dt * 60;
        if (this.x > canvasWidth + 50) {
            this.reset(canvasWidth, canvasHeight);
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.strokeStyle = 'rgba(20, 25, 45, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const wingY = Math.sin(this.wingAngle) * this.size;
        ctx.moveTo(this.x - this.size, this.y + wingY);
        ctx.quadraticCurveTo(this.x - this.size / 2, this.y - wingY, this.x, this.y);
        ctx.quadraticCurveTo(this.x + this.size / 2, this.y - wingY, this.x + this.size, this.y + wingY);
        ctx.stroke();
        ctx.restore();
    }
}

class EffectsManager {
    constructor() {
        this.particles = [];
        this.floatingTexts = [];
        this.birds = [];
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.flashAlpha = 0;
        this.flashColor = 'rgba(255, 0, 0, 0.4)';
        this.lightningTimer = Math.random() * 500 + 400;
        this.lightningAlpha = 0;

        // Initialize background birds
        for (let i = 0; i < 5; i++) {
            this.birds.push(new Bird(window.innerWidth || 800, window.innerHeight || 600));
        }
    }

    triggerShake(intensity = 10, duration = 0.3) {
        this.shakeIntensity = intensity;
        this.shakeTime = duration;
    }

    triggerFlash(color = 'rgba(255, 50, 50, 0.4)') {
        this.flashColor = color;
        this.flashAlpha = 0.5;
    }

    addFloatingText(text, x, y, color = '#ffeb3b', fontSize = 20) {
        this.floatingTexts.push(new FloatingText(text, x, y, color, fontSize));
    }

    createExplosion(x, y, count = 35, isLarge = false) {
        // Fire particles
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (Math.random() * 5 + 2) * (isLarge ? 1.8 : 1);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const colors = ['#ffcc00', '#ff6600', '#ff3300', '#ffffff'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 8 + (isLarge ? 6 : 4);
            const life = 1.0;
            const decay = Math.random() * 0.03 + 0.02;

            this.particles.push(new Particle(x, y, vx, vy, color, size, life, decay, 'fire'));
        }

        // Smoke cloud
        for (let i = 0; i < Math.floor(count * 0.6); i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 2 + 0.5;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const size = Math.random() * 12 + 8;
            const decay = Math.random() * 0.015 + 0.01;
            const color = 'rgba(80, 80, 90, 0.7)';

            this.particles.push(new Particle(x, y, vx, vy, color, size, 1.0, decay, 'smoke'));
        }

        // Debris bits
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 7 + 3;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const color = '#8899aa';

            this.particles.push(new Particle(x, y, vx, vy, color, 4, 1.0, 0.025, 'debris'));
        }

        this.triggerShake(isLarge ? 16 : 8, isLarge ? 0.4 : 0.25);
    }

    createSparks(x, y, count = 10, color = '#00f0ff') {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 2;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const size = Math.random() * 3 + 1;
            const decay = Math.random() * 0.06 + 0.04;

            this.particles.push(new Particle(x, y, vx, vy, color, size, 1.0, decay, 'spark'));
        }
    }

    createEngineFlame(x, y, isPlayer = true, thrust = 1.0) {
        const vx = (Math.random() - 0.5) * 0.8;
        const vy = isPlayer ? (Math.random() * 2 + 3) * thrust : -(Math.random() * 2 + 3);
        const color = isPlayer ? (Math.random() > 0.3 ? '#00f0ff' : '#0077ff') : (Math.random() > 0.3 ? '#ff6600' : '#ffcc00');
        const size = (Math.random() * 4 + 3) * thrust;

        this.particles.push(new Particle(x, y, vx, vy, color, size, 1.0, 0.08 * (1 / Math.max(0.5, thrust)), 'fire'));
    }

    createSmokeTrail(x, y) {
        const vx = (Math.random() - 0.5) * 0.5;
        const vy = Math.random() * 1 + 0.5;
        const size = Math.random() * 5 + 4;
        const color = 'rgba(120, 120, 130, 0.5)';

        this.particles.push(new Particle(x, y, vx, vy, color, size, 0.8, 0.03, 'smoke'));
    }

    update(dt, canvasWidth, canvasHeight) {
        // Update Shake
        if (this.shakeTime > 0) {
            this.shakeTime -= dt;
        }

        // Update Flash
        if (this.flashAlpha > 0) {
            this.flashAlpha -= dt * 2;
        }

        // Lightning effect
        this.lightningTimer -= dt * 60;
        if (this.lightningTimer <= 0) {
            this.lightningAlpha = 0.7;
            this.lightningTimer = Math.random() * 800 + 600;
        }
        if (this.lightningAlpha > 0) {
            this.lightningAlpha -= dt * 3;
        }

        // Update Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update(dt);
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Update Floating Texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.update(dt);
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }

        // Update Birds
        this.birds.forEach(b => b.update(dt, canvasWidth, canvasHeight));
    }

    applyCameraTransform(ctx) {
        ctx.save();
        if (this.shakeTime > 0) {
            const dx = (Math.random() - 0.5) * this.shakeIntensity * 2;
            const dy = (Math.random() - 0.5) * this.shakeIntensity * 2;
            ctx.translate(dx, dy);
        }
    }

    restoreCameraTransform(ctx) {
        ctx.restore();
    }

    draw(ctx, canvasWidth, canvasHeight) {
        // Lightning Flash BG
        if (this.lightningAlpha > 0) {
            ctx.fillStyle = `rgba(220, 235, 255, ${Math.max(0, this.lightningAlpha)})`;
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        // Draw Birds
        this.birds.forEach(b => b.draw(ctx));

        // Draw Particles
        this.particles.forEach(p => p.draw(ctx));

        // Draw Floating Text
        this.floatingTexts.forEach(ft => ft.draw(ctx));

        // Red Screen Damage Flash
        if (this.flashAlpha > 0) {
            ctx.save();
            ctx.fillStyle = this.flashColor;
            ctx.globalAlpha = Math.max(0, this.flashAlpha);
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
            ctx.restore();
        }
    }
}

// Global instance export
window.effectsManager = new EffectsManager();
