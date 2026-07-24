/**
 * Collision System - Calculates precise hitboxes and collision resolutions
 */

class CollisionDetector {
    static circleCollision(obj1, obj2) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        const distance = Math.hypot(dx, dy);
        return distance < (obj1.radius + obj2.radius);
    }

    static processCollisions(player, enemies, bullets, powerups, coins, gameState) {
        const players = [player];
        if (window.multiplayerManager && window.multiplayerManager.isMultiplayer && window.multiplayerManager.remotePlayer) {
            players.push(window.multiplayerManager.remotePlayer);
        }

        players.forEach(p => {
            if (!p || !p.active) return;

            // 2. Enemy Bullet ↔ Player Plane
            bullets.filter(b => !b.isPlayer && b.active).forEach(bullet => {
                if (CollisionDetector.circleCollision(bullet, p)) {
                    bullet.active = false;
                    p.takeDamage();
                    if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                        window.multiplayerManager.send('damage_effect', { x: p.x, y: p.y, color: '#ff3333' });
                    }
                }
            });

            // 3. Player Plane ↔ Enemy Plane / Boss direct collision
            enemies.filter(e => e.active && !e.isCrashing).forEach(enemy => {
                if (CollisionDetector.circleCollision(p, enemy)) {
                    enemy.takeDamage(5); // Ram damage to enemy
                    p.takeDamage();  // Damage to player
                    if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                        window.multiplayerManager.send('damage_effect', { x: p.x, y: p.y, color: '#ff3333' });
                    }
                }
            });

            // 4. Player ↔ Powerups
            powerups.filter(pw => pw.active).forEach(pw => {
                if (CollisionDetector.circleCollision(p, pw)) {
                    pw.active = false;
                    pw.applyEffect(p);
                    if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                        window.multiplayerManager.send('floating_text', { text: pw.type.toUpperCase(), x: pw.x, y: pw.y, color: '#00f0ff', size: 18 });
                    }
                }
            });

            // 5. Player ↔ Coins
            coins.filter(c => c.active).forEach(c => {
                if (CollisionDetector.circleCollision(p, c)) {
                    c.active = false;
                    gameState.coinsCollected++;
                    gameState.score += 5;
                    if (window.soundEngine) window.soundEngine.playCoin();
                    if (window.effectsManager) window.effectsManager.addFloatingText('+5', c.x, c.y, '#ffcc00', 16);
                    if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                        window.multiplayerManager.send('floating_text', { text: '+5', x: c.x, y: c.y, color: '#ffcc00', size: 16 });
                    }
                }
            });
        });

        // 1. Player Bullet ↔ Enemy Planes / Boss
        bullets.filter(b => b.isPlayer && b.active).forEach(bullet => {
            enemies.filter(e => e.active && !e.isCrashing).forEach(enemy => {
                if (CollisionDetector.circleCollision(bullet, enemy)) {
                    bullet.active = false;
                    const destroyed = enemy.takeDamage(bullet.damage);

                    if (destroyed) {
                        gameState.score += enemy.scoreValue;
                        gameState.comboKills++;
                        gameState.comboTimer = 2.5;

                        // Spawn powerup drop chance (20%)
                        if (Math.random() < 0.20 && window.PowerupClass) {
                            const types = ['rapidfire', 'shield', 'doubledamage', 'repair'];
                            const type = types[Math.floor(Math.random() * types.length)];
                            window.powerups.push(new window.PowerupClass(enemy.x, enemy.y, type));
                        }

                        // Spawn coin drop (50%)
                        if (Math.random() < 0.50 && window.CoinClass) {
                            window.coins.push(new window.CoinClass(enemy.x, enemy.y));
                        }

                        // Score floating text popup
                        if (window.effectsManager) {
                            const bonusText = gameState.comboKills > 2 ? `+${enemy.scoreValue} COMBO x${gameState.comboKills}` : `+${enemy.scoreValue}`;
                            window.effectsManager.addFloatingText(bonusText, enemy.x, enemy.y, '#ffeb3b', 20);
                            if (window.multiplayerManager && window.multiplayerManager.isMultiplayer) {
                                window.multiplayerManager.send('floating_text', { text: bonusText, x: enemy.x, y: enemy.y, color: '#ffeb3b', size: 20 });
                            }
                        }
                    }
                }
            });
        });
    }
}

// Global export
window.CollisionDetector = CollisionDetector;
