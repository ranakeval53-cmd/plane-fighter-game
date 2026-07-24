/**
 * Player Fighter Jet Class - Controls, Movement, Weapons, Engine Flames, & Health
 */

class Player {
    constructor(canvasWidth, canvasHeight) {
        this.width = 54;
        this.height = 64;
        this.radius = 22; // Collision radius

        this.x = canvasWidth / 2;
        this.y = canvasHeight - 120;
        this.vx = 0;
        this.vy = 0;
        this.speed = 7.5;
        this.friction = 0.88;

        this.lives = 3;
        this.maxLives = 3;
        this.active = true;

        // Invincibility frame (2 seconds)
        this.invincibleTimer = 0;
        this.invincibleDuration = 2.0;
        this.blinkTimer = 0;

        // Firing state
        this.fireCooldown = 0;
        this.baseFireRate = 0.15; // Seconds per shot

        // Banking tilt
        this.tilt = 0;

        // Powerups
        this.shieldActive = false;
        this.rapidFireTimer = 0;
        this.doubleDamageTimer = 0;

        // Visual flash
        this.hitFlashTimer = 0;
    }

    reset(canvasWidth, canvasHeight) {
        this.x = canvasWidth / 2;
        this.y = canvasHeight - 120;
        this.vx = 0;
        this.vy = 0;
        this.lives = 3;
        this.active = true;
        this.invincibleTimer = 0;
        this.shieldActive = false;
        this.rapidFireTimer = 0;
        this.doubleDamageTimer = 0;
    }

    takeDamage() {
        if (!this.active || this.invincibleTimer > 0) return false;

        // Shield absorption check
        if (this.shieldActive) {
            this.shieldActive = false;
            this.invincibleTimer = 1.0; // Short 1s grace period after shield breaks
            if (window.soundEngine) window.soundEngine.playHit();
            if (window.effectsManager) {
                window.effectsManager.createSparks(this.x, this.y, 20, '#00f0ff');
                window.effectsManager.addFloatingText('SHIELD BROKEN!', this.x, this.y - 30, '#00f0ff', 18);
            }
            return false;
        }

        this.lives--;
        this.hitFlashTimer = 0.25;
        this.invincibleTimer = this.invincibleDuration;

        if (window.soundEngine) {
            window.soundEngine.playHit();
            window.soundEngine.playExplosion(false);
        }

        if (window.effectsManager) {
            window.effectsManager.createExplosion(this.x, this.y, 25, false);
            window.effectsManager.triggerFlash('rgba(255, 0, 0, 0.45)');
            window.effectsManager.addFloatingText('-1 LIFE', this.x, this.y - 30, '#ff3333', 24);
        }

        if (this.lives <= 0) {
            this.active = false;
            if (window.effectsManager) {
                window.effectsManager.createExplosion(this.x, this.y, 60, true);
            }
        }

        return true;
    }

    update(dt, keys, canvasWidth, canvasHeight) {
        if (!this.active) return;

        // Decrement timers
        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
            this.blinkTimer += dt * 20;
        }

        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer -= dt;
        }

        if (this.rapidFireTimer > 0) this.rapidFireTimer -= dt;
        if (this.doubleDamageTimer > 0) this.doubleDamageTimer -= dt;

        // Movement input selection
        const settings = window.storageManager.getSettings();
        const controlMode = settings.controlMode || 'keyboard';

        if (controlMode === 'mouse' && window.gameEngine) {
            const targetX = window.gameEngine.mouseX;
            const targetY = window.gameEngine.mouseY;

            const dx = targetX - this.x;
            const dy = targetY - this.y;

            // Smooth movement to target
            this.vx = dx * 0.15;
            this.vy = dy * 0.15;

            this.x += this.vx * dt * 60 * 0.7;
            this.y += this.vy * dt * 60 * 0.7;

            // Keep tilt banking responsive
            this.tilt = Math.max(-0.45, Math.min(0.45, (this.vx / this.speed) * 0.35));
        } else {
            let moveX = 0;
            let moveY = 0;

            if (keys['ArrowLeft'] || keys['KeyA']) moveX -= 1;
            if (keys['ArrowRight'] || keys['KeyD']) moveX += 1;
            if (keys['ArrowUp'] || keys['KeyW']) moveY -= 1;
            if (keys['ArrowDown'] || keys['KeyS']) moveY += 1;

            // Normalize diagonal movement speed
            if (moveX !== 0 && moveY !== 0) {
                moveX *= 0.7071;
                moveY *= 0.7071;
            }

            // Apply velocity with acceleration & friction
            this.vx += moveX * this.speed * dt * 60 * 0.2;
            this.vy += moveY * this.speed * dt * 60 * 0.2;

            this.vx *= Math.pow(this.friction, dt * 60);
            this.vy *= Math.pow(this.friction, dt * 60);

            this.x += this.vx * dt * 60;
            this.y += this.vy * dt * 60;

            // Smooth visual tilt when banking horizontally
            this.tilt = (this.vx / this.speed) * 0.35;
        }

        // Boundary constraints
        const pad = 30;
        if (this.x < pad) { this.x = pad; this.vx = 0; }
        if (this.x > canvasWidth - pad) { this.x = canvasWidth - pad; this.vx = 0; }
        if (this.y < pad + 40) { this.y = pad + 40; this.vy = 0; }
        if (this.y > canvasHeight - pad) { this.y = canvasHeight - pad; this.vy = 0; }

        // Continuous shooting (Space or Mouse Click)
        this.fireCooldown -= dt;
        const currentFireRate = this.rapidFireTimer > 0 ? (this.baseFireRate * 0.5) : this.baseFireRate;

        const isFiring = keys['Space'] || (controlMode === 'mouse' && window.gameEngine && window.gameEngine.isMouseDown);

        if (isFiring && this.fireCooldown <= 0) {
            this.shoot();
            this.fireCooldown = currentFireRate;
        }

        // Emit engine flame particles behind twin jet nozzles
        if (window.effectsManager) {
            const cosT = Math.cos(this.tilt);
            const sinT = Math.sin(this.tilt);

            // Dynamic flame size scaling based on vertical acceleration (moving up/down)
            let thrust = 1.0;
            if (this.vy < -0.5) {
                thrust = 1.6; // Boost flame on up movement
            } else if (this.vy > 0.5) {
                thrust = 0.55; // Fade flame on deceleration
            }

            // Left engine
            const lx = this.x + (-12 * cosT - 25 * sinT);
            const ly = this.y + (-12 * sinT + 25 * cosT);
            window.effectsManager.createEngineFlame(lx, ly, true, thrust);

            // Right engine
            const rx = this.x + (12 * cosT - 25 * sinT);
            const ry = this.y + (12 * sinT + 25 * cosT);
            window.effectsManager.createEngineFlame(rx, ry, true, thrust);

            // Emit wingtip condensation vapor trails when banking sharply
            if (Math.abs(this.tilt) > 0.15) {
                const wlx = this.x + (-28 * cosT - 10 * sinT);
                const wly = this.y + (-28 * sinT + 10 * cosT);

                const wrx = this.x + (28 * cosT - 10 * sinT);
                const wry = this.y + (28 * sinT + 10 * cosT);

                window.effectsManager.particles.push(new Particle(
                    wlx, wly,
                    -this.vx * 0.15, Math.random() * 0.5 + 1.2,
                    'rgba(240, 245, 255, 0.35)',
                    Math.random() * 2 + 1,
                    0.8, 0.05, 'smoke'
                ));
                window.effectsManager.particles.push(new Particle(
                    wrx, wry,
                    -this.vx * 0.15, Math.random() * 0.5 + 1.2,
                    'rgba(240, 245, 255, 0.35)',
                    Math.random() * 2 + 1,
                    0.8, 0.05, 'smoke'
                ));
            }
        }
    }

    shoot() {
        if (!window.bullets) return;

        const isDouble = this.doubleDamageTimer > 0;
        const damageVal = isDouble ? 2 : 1;

        if (isDouble) {
            // Dual parallel lasers
            window.bullets.push(new Bullet(this.x - 14, this.y - 15, 0, -18, true, damageVal));
            window.bullets.push(new Bullet(this.x + 14, this.y - 15, 0, -18, true, damageVal));
            if (window.multiplayerManager && window.multiplayerManager.isMultiplayer && !this.isRemote) {
                window.multiplayerManager.send('shoot', { x: this.x - 14, y: this.y - 15, vx: 0, vy: -18, damage: damageVal });
                window.multiplayerManager.send('shoot', { x: this.x + 14, y: this.y - 15, vx: 0, vy: -18, damage: damageVal });
            }
        } else {
            // Standard central laser
            window.bullets.push(new Bullet(this.x, this.y - 25, 0, -18, true, damageVal));
            if (window.multiplayerManager && window.multiplayerManager.isMultiplayer && !this.isRemote) {
                window.multiplayerManager.send('shoot', { x: this.x, y: this.y - 25, vx: 0, vy: -18, damage: damageVal });
            }
        }

        if (window.soundEngine) {
            window.soundEngine.playPlayerShoot();
        }
    }

    draw(ctx) {
        if (!this.active) return;

        // Blinking opacity effect during invincibility
        if (this.invincibleTimer > 0 && Math.floor(this.blinkTimer) % 2 === 0) {
            return;
        }

        const themeColor = this.isRemote ? '#ff0077' : '#00f0ff';
        const cockpitGradEnd = this.isRemote ? '#660022' : '#004466';

        ctx.save();
        ctx.translate(this.x, this.y);

        // Render Nickname above jet (unrotated, but translated to center)
        if (this.nickname) {
            ctx.save();
            ctx.font = "bold 13px 'Orbitron', sans-serif";
            ctx.textAlign = 'center';
            ctx.fillStyle = themeColor;
            ctx.shadowColor = themeColor;
            ctx.shadowBlur = 8;
            ctx.fillText(this.nickname.toUpperCase(), 0, -45);
            ctx.restore();
        }

        ctx.rotate(this.tilt);

        // Flash white on hit
        if (this.hitFlashTimer > 0) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
        }

        // Dynamic jet plane body rendering (Modern Metallic Fighter Aircraft)
        const rollFactor = Math.sin(this.tilt); // ranges from -0.35 to 0.35
        const leftWingScale = 1 + rollFactor * 0.45;
        const rightWingScale = 1 - rollFactor * 0.45;
        const cx = -rollFactor * 6; // 3D canopy parallax shift

        // Shadow under jet
        ctx.save();
        ctx.translate(12, 18);
        ctx.scale(0.85, 0.85);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        this.drawJetSilhouette(ctx);
        ctx.restore();

        // Main Metallic Wings
        const wingGradient = ctx.createLinearGradient(-30, 0, 30, 0);
        if (this.isRemote) {
            wingGradient.addColorStop(0, '#421a2d');
            wingGradient.addColorStop(0.3, '#6e3a54');
            wingGradient.addColorStop(0.5, '#b57093');
            wingGradient.addColorStop(0.7, '#6e3a54');
            wingGradient.addColorStop(1, '#421a2d');
        } else {
            wingGradient.addColorStop(0, '#1c2d3d');
            wingGradient.addColorStop(0.3, '#3a546e');
            wingGradient.addColorStop(0.5, '#7093b5');
            wingGradient.addColorStop(0.7, '#3a546e');
            wingGradient.addColorStop(1, '#1c2d3d');
        }

        // Wings Path with 3D roll banking scaling
        ctx.fillStyle = wingGradient;
        ctx.beginPath();
        ctx.moveTo(0, -32); // Nose tip
        ctx.lineTo(8 * rightWingScale, -12);
        ctx.lineTo(28 * rightWingScale, 10);
        ctx.lineTo(28 * rightWingScale, 22);
        ctx.lineTo(12 * rightWingScale, 18);
        ctx.lineTo(14 * rightWingScale, 28);
        ctx.lineTo(0, 24);
        ctx.lineTo(-14 * leftWingScale, 28);
        ctx.lineTo(-12 * leftWingScale, 18);
        ctx.lineTo(-28 * leftWingScale, 22);
        ctx.lineTo(-28 * leftWingScale, 10);
        ctx.lineTo(-8 * leftWingScale, -12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = themeColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Cockpit Glass Canopy (Glowing Cyan/Blue or Pink/Red) with 3D shift
        const cockpitGrad = ctx.createLinearGradient(cx, -20, cx, 5);
        cockpitGrad.addColorStop(0, '#ffffff');
        cockpitGrad.addColorStop(0.4, themeColor);
        cockpitGrad.addColorStop(1, cockpitGradEnd);

        ctx.fillStyle = cockpitGrad;
        ctx.beginPath();
        ctx.ellipse(cx, -5, 5, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Wing Tip Missile Rails / Neon accents
        ctx.fillStyle = themeColor;
        ctx.fillRect(-28 * leftWingScale, 8, 2, 12);
        ctx.fillRect((28 * rightWingScale) - 2, 8, 2, 12);

        // Forcefield Shield Overlay
        if (this.shieldActive) {
            ctx.save();
            ctx.shadowColor = themeColor;
            ctx.shadowBlur = 15;
            ctx.strokeStyle = this.isRemote ? 'rgba(255, 0, 119, 0.8)' : 'rgba(0, 240, 255, 0.8)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 36, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = this.isRemote ? 'rgba(255, 0, 119, 0.12)' : 'rgba(0, 240, 255, 0.12)';
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    drawJetSilhouette(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.lineTo(28, 10);
        ctx.lineTo(28, 22);
        ctx.lineTo(0, 24);
        ctx.lineTo(-28, 22);
        ctx.lineTo(-28, 10);
        ctx.closePath();
        ctx.fill();
    }
}

// Global player instance holder
window.PlayerClass = Player;
