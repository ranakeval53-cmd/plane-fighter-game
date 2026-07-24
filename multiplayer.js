/**
 * Multiplayer Manager - Handles PeerJS matchmaking, state serialization, and sync loop
 */

class MultiplayerManager {
    constructor() {
        this.isMultiplayer = false;
        this.isHost = false;
        this.peer = null;
        this.conn = null;
        this.roomId = '';
        this.localNickname = '';
        this.remoteNickname = '';
        this.remotePlayer = null;
        this.isConnected = false;
        this.isGameStarted = false;

        // UI screen overlays
        this.elOverlay = null;
        this.elSetup = null;
        this.elHostLobby = null;
        this.elJoinLobby = null;
        this.elClientWait = null;

        // Sync throttle timer
        this.lastSyncTime = 0;
        this.syncInterval = 1 / 45; // Sync at 45Hz for smooth gameplay
    }

    init() {
        this.elOverlay = document.getElementById('multiplayerOverlay');
        this.elSetup = document.getElementById('mpSetupSection');
        this.elHostLobby = document.getElementById('mpHostLobbySection');
        this.elJoinLobby = document.getElementById('mpJoinLobbySection');
        this.elClientWait = document.getElementById('mpClientWaitingSection');

        // Nickname initialization
        const savedNick = localStorage.getItem('mp_pilot_nickname');
        const txtNick = document.getElementById('txtPilotNickname');
        if (txtNick) {
            txtNick.value = savedNick || 'PILOT_' + Math.floor(Math.random() * 900 + 100);
        }

        // Setup Main Menu Action
        const btnMp = document.getElementById('btnMultiplayer');
        if (btnMp) {
            btnMp.addEventListener('click', () => this.showMultiplayerSetup());
        }

        // Setup Screen Action Listeners
        const btnMpBack = document.getElementById('btnMpBack');
        if (btnMpBack) btnMpBack.addEventListener('click', () => this.hideMultiplayerOverlay());

        const btnHostLobby = document.getElementById('btnHostLobby');
        if (btnHostLobby) btnHostLobby.addEventListener('click', () => this.hostRoom());

        const btnJoinLobby = document.getElementById('btnJoinLobby');
        if (btnJoinLobby) btnJoinLobby.addEventListener('click', () => this.showJoinLobby());

        const btnCancelHost = document.getElementById('btnCancelHost');
        if (btnCancelHost) btnCancelHost.addEventListener('click', () => this.disconnect());

        const btnCancelJoin = document.getElementById('btnCancelJoin');
        if (btnCancelJoin) btnCancelJoin.addEventListener('click', () => this.showSetupScreen());

        const btnConnectToHost = document.getElementById('btnConnectToHost');
        if (btnConnectToHost) btnConnectToHost.addEventListener('click', () => this.joinRoom());

        const btnDisconnectClient = document.getElementById('btnDisconnectClient');
        if (btnDisconnectClient) btnDisconnectClient.addEventListener('click', () => this.disconnect());

        const btnStartMpGame = document.getElementById('btnStartMpGame');
        if (btnStartMpGame) btnStartMpGame.addEventListener('click', () => this.launchGame());

        const btnCopyCode = document.getElementById('btnCopyCode');
        if (btnCopyCode) {
            btnCopyCode.addEventListener('click', () => {
                const code = document.getElementById('lblHostRoomCode').textContent;
                navigator.clipboard.writeText(code).then(() => {
                    btnCopyCode.textContent = 'COPIED!';
                    setTimeout(() => { btnCopyCode.textContent = 'COPY CODE'; }, 1500);
                });
            });
        }
    }

    showMultiplayerSetup() {
        if (window.uiManager) window.uiManager.showScreen('mp_lobby');
        this.elOverlay.classList.remove('hidden');
        this.showSetupScreen();
    }

    hideMultiplayerOverlay() {
        this.elOverlay.classList.add('hidden');
        if (window.uiManager) window.uiManager.showScreen('main');
    }

    showSetupScreen() {
        this.elSetup.classList.remove('hidden');
        this.elHostLobby.classList.add('hidden');
        this.elJoinLobby.classList.add('hidden');
        this.elClientWait.classList.add('hidden');
    }

    showJoinLobby() {
        this.elSetup.classList.add('hidden');
        this.elJoinLobby.classList.remove('hidden');
        document.getElementById('mpJoinStatus').textContent = '';
        document.getElementById('txtJoinRoomCode').value = '';
    }

    generateCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 5; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    saveNickname() {
        const txtNick = document.getElementById('txtPilotNickname');
        this.localNickname = txtNick.value.trim() || 'PILOT_' + Math.floor(Math.random() * 900 + 100);
        localStorage.setItem('mp_pilot_nickname', this.localNickname);
    }

    hostRoom() {
        this.saveNickname();
        this.roomId = this.generateCode();
        document.getElementById('lblHostRoomCode').textContent = this.roomId;
        document.getElementById('lblHostPlayer1Name').textContent = this.localNickname;
        document.getElementById('lblHostPlayer2Name').textContent = 'Waiting for wingman...';
        document.getElementById('lblHostPlayer2Name').style.color = '#88aacc';
        document.getElementById('btnStartMpGame').classList.add('hidden');

        this.elSetup.classList.add('hidden');
        this.elHostLobby.classList.remove('hidden');

        this.isHost = true;
        this.isMultiplayer = true;
        this.isGameStarted = false;

        this.initPeer('skystrike-' + this.roomId);
    }

    joinRoom() {
        this.saveNickname();
        const codeInput = document.getElementById('txtJoinRoomCode').value.trim().toUpperCase();
        if (codeInput.length !== 5) {
            document.getElementById('mpJoinStatus').textContent = 'ENTER A VALID 5-DIGIT CODE.';
            return;
        }

        this.roomId = codeInput;
        document.getElementById('mpJoinStatus').textContent = 'Connecting to signaling server...';
        
        this.isHost = false;
        this.isMultiplayer = true;
        this.isGameStarted = false;

        this.initPeer(null); // Client gets random peer ID
    }

    initPeer(customId) {
        if (this.peer) {
            this.peer.destroy();
        }

        // Initialize PeerJS
        this.peer = new Peer(customId, {
            debug: 1
        });

        this.peer.on('open', (id) => {
            console.log('Peer connected with ID:', id);
            if (!this.isHost) {
                // Client connects to host ID
                document.getElementById('mpJoinStatus').textContent = 'Locating Pilot Leader...';
                const connection = this.peer.connect('skystrike-' + this.roomId, {
                    reliable: true
                });
                this.setupConnection(connection);
            }
        });

        this.peer.on('connection', (connection) => {
            if (this.isHost) {
                this.setupConnection(connection);
            }
        });

        this.peer.on('error', (err) => {
            console.error('PeerJS error:', err);
            if (err.type === 'unavailable-id' && this.isHost) {
                // ID collision, retry hosting with new code
                this.hostRoom();
            } else {
                this.handleDisconnect('CONNECTION ERROR: ' + err.type.toUpperCase());
            }
        });
    }

    setupConnection(connection) {
        this.conn = connection;
        this.isConnected = true;

        this.conn.on('open', () => {
            console.log('Data connection opened with peer.');
            // Send pilot handshake info
            this.send('handshake', { nickname: this.localNickname });
        });

        this.conn.on('data', (data) => {
            this.handleIncomingData(data);
        });

        this.conn.on('close', () => {
            this.handleDisconnect('WINGMAN DISCONNECTED.');
        });

        this.conn.on('error', (err) => {
            this.handleDisconnect('CONNECTION FAULT.');
        });
    }

    send(type, payload) {
        if (this.conn && this.conn.open) {
            this.conn.send({ type, payload });
        }
    }

    handleIncomingData(data) {
        const { type, payload } = data;

        switch (type) {
            case 'handshake':
                this.remoteNickname = payload.nickname;
                if (this.isHost) {
                    // Update host lobby screen
                    const elPlayer2 = document.getElementById('lblHostPlayer2Name');
                    elPlayer2.textContent = this.remoteNickname + ' (READY)';
                    elPlayer2.style.color = '#39ff14';
                    document.getElementById('btnStartMpGame').classList.remove('hidden');

                    // Confirm handshake to client
                    this.send('handshake_ack', { nickname: this.localNickname });
                } else {
                    // Update client lobby screen
                    document.getElementById('lblClientHostName').textContent = this.remoteNickname;
                    document.getElementById('lblClientPlayerName').textContent = this.localNickname;
                    this.elJoinLobby.classList.add('hidden');
                    this.elClientWait.classList.remove('hidden');
                }
                break;

            case 'handshake_ack':
                this.remoteNickname = payload.nickname;
                document.getElementById('lblClientHostName').textContent = this.remoteNickname;
                document.getElementById('lblClientPlayerName').textContent = this.localNickname;
                this.elJoinLobby.classList.add('hidden');
                this.elClientWait.classList.remove('hidden');
                break;

            case 'launch':
                this.isGameStarted = true;
                this.elOverlay.classList.add('hidden');
                if (window.gameEngine) {
                    window.gameEngine.startGame();
                }
                break;

            case 'client_sync':
                // Host receives client position
                this.updateRemotePlayerState(payload);
                break;

            case 'host_sync':
                // Client receives general game state & remote player position
                this.processHostSync(payload);
                break;

            case 'shoot':
                // Spawn a player bullet locally on behalf of remote player
                if (window.gameEngine && window.gameEngine.state === 'PLAYING') {
                    if (window.Bullet) {
                        const b = new window.Bullet(payload.x, payload.y, payload.vx, payload.vy, true, payload.damage);
                        b.isRemoteBullet = true; // Mark as remote shot
                        window.bullets.push(b);
                        
                        if (window.soundEngine) {
                            window.soundEngine.playPlayerShoot();
                        }
                    }
                }
                break;

            case 'damage_effect':
                // Trigger flash or sparks on target entity on client screen
                if (window.effectsManager) {
                    window.effectsManager.createSparks(payload.x, payload.y, 8, payload.color || '#ffcc00');
                }
                break;

            case 'trigger_shake':
                if (window.effectsManager) {
                    window.effectsManager.triggerShake(payload.amt, payload.dur);
                }
                break;

            case 'floating_text':
                if (window.effectsManager) {
                    window.effectsManager.addFloatingText(payload.text, payload.x, payload.y, payload.color, payload.size);
                }
                break;
        }
    }

    launchGame() {
        if (!this.isHost) return;
        this.send('launch', {});
        this.isGameStarted = true;
        this.elOverlay.classList.add('hidden');
        if (window.gameEngine) {
            window.gameEngine.startGame();
        }
    }

    disconnect() {
        this.handleDisconnect(null);
    }

    handleDisconnect(message) {
        this.isMultiplayer = false;
        this.isConnected = false;
        this.isGameStarted = false;

        if (this.peer) {
            this.peer.destroy();
            this.peer = null;
        }
        this.conn = null;
        this.remotePlayer = null;

        if (window.gameEngine && window.gameEngine.state === 'PLAYING') {
            window.gameEngine.gameOver();
        }

        this.showSetupScreen();
        if (message) {
            alert(message);
        }
        this.hideMultiplayerOverlay();
    }

    // Called inside the game's tick loops
    tick(dt) {
        if (!this.isMultiplayer || !this.isConnected || !this.isGameStarted) return;

        const now = performance.now() / 1000;
        if (now - this.lastSyncTime < this.syncInterval) return;
        this.lastSyncTime = now;

        if (this.isHost) {
            this.sendHostSync();
        } else {
            this.sendClientSync();
        }
    }

    // Host sends complete game state down to client
    sendHostSync() {
        if (!window.gameEngine || !window.gameEngine.player) return;

        const p = window.gameEngine.player;
        
        // Sync enemies
        const enemiesData = window.enemies.map(e => ({
            id: e.id || (e.id = Math.random().toString(36).substr(2, 9)),
            x: e.x,
            y: e.y,
            type: e.type,
            hp: e.hp,
            maxHp: e.maxHp,
            active: e.active,
            isCrashing: e.isCrashing,
            crashAngle: e.crashAngle,
            color: e.color
        }));

        // Sync powerups
        const powerupsData = window.powerups.map(pw => ({
            id: pw.id || (pw.id = Math.random().toString(36).substr(2, 9)),
            x: pw.x,
            y: pw.y,
            type: pw.type,
            active: pw.active
        }));

        // Sync coins
        const coinsData = window.coins.map(c => ({
            id: c.id || (c.id = Math.random().toString(36).substr(2, 9)),
            x: c.x,
            y: c.y,
            active: c.active
        }));

        // Sync enemy bullets
        const enemyBulletsData = window.bullets.filter(b => !b.isPlayer).map(b => ({
            x: b.x,
            y: b.y,
            vx: b.vx,
            vy: b.vy,
            active: b.active
        }));

        const cp = window.multiplayerManager.remotePlayer;
        const clientPlayerPayload = cp ? {
            lives: cp.lives,
            active: cp.active,
            shieldActive: cp.shieldActive,
            rapidFireTimer: cp.rapidFireTimer,
            doubleDamageTimer: cp.doubleDamageTimer
        } : {
            lives: 3,
            active: true,
            shieldActive: false,
            rapidFireTimer: 0,
            doubleDamageTimer: 0
        };

        const payload = {
            hostPlayer: {
                x: p.x,
                y: p.y,
                lives: p.lives,
                active: p.active,
                shieldActive: p.shieldActive,
                tilt: p.tilt,
                invincible: p.invincibleTimer > 0,
                hitFlash: p.hitFlashTimer > 0,
                rapidFireTimer: p.rapidFireTimer,
                doubleDamageTimer: p.doubleDamageTimer
            },
            clientPlayer: clientPlayerPayload,
            game: {
                score: window.gameEngine.score,
                coinsCollected: window.gameEngine.coinsCollected,
                timeSurvived: window.gameEngine.timeSurvived,
                speedMultiplier: window.gameEngine.speedMultiplier,
                nextBossScore: window.gameEngine.nextBossScore
            },
            enemies: enemiesData,
            powerups: powerupsData,
            coins: coinsData,
            enemyBullets: enemyBulletsData
        };

        this.send('host_sync', payload);
    }

    // Client sends plane position to host
    sendClientSync() {
        if (!window.gameEngine || !window.gameEngine.player) return;

        const p = window.gameEngine.player;
        const payload = {
            x: p.x,
            y: p.y,
            lives: p.lives,
            active: p.active,
            shieldActive: p.shieldActive,
            tilt: p.tilt,
            invincible: p.invincibleTimer > 0,
            hitFlash: p.hitFlashTimer > 0,
            rapidFireTimer: p.rapidFireTimer,
            doubleDamageTimer: p.doubleDamageTimer
        };

        this.send('client_sync', payload);
    }

    updateRemotePlayerState(data) {
        if (!this.remotePlayer && window.PlayerClass) {
            this.remotePlayer = new window.PlayerClass(window.gameEngine.width, window.gameEngine.height);
            this.remotePlayer.isRemote = true;
            this.remotePlayer.nickname = this.remoteNickname;
        }

        if (this.remotePlayer) {
            const oldLives = this.remotePlayer.lives;
            const newLives = data.lives;

            this.remotePlayer.x = data.x;
            this.remotePlayer.y = data.y;
            this.remotePlayer.lives = newLives;
            this.remotePlayer.active = data.active;
            this.remotePlayer.shieldActive = data.shieldActive;
            this.remotePlayer.tilt = data.tilt;
            this.remotePlayer.invincibleTimer = data.invincible ? 0.1 : 0;
            this.remotePlayer.hitFlashTimer = data.hitFlash ? 0.1 : 0;
            this.remotePlayer.rapidFireTimer = data.rapidFireTimer || 0;
            this.remotePlayer.doubleDamageTimer = data.doubleDamageTimer || 0;

            if (newLives < oldLives && newLives >= 0 && this.isGameStarted) {
                // Play explosion effects for remote wingman locally
                if (window.soundEngine) {
                    window.soundEngine.playHit();
                    window.soundEngine.playExplosion(false);
                }
                if (window.effectsManager) {
                    window.effectsManager.createExplosion(this.remotePlayer.x, this.remotePlayer.y, 25, false);
                    window.effectsManager.addFloatingText('-1 LIFE', this.remotePlayer.x, this.remotePlayer.y - 30, '#ff3333', 24);
                }
            }
        }
    }

    processHostSync(data) {
        if (!window.gameEngine) return;

        // 1. Update Game States
        window.gameEngine.score = data.game.score;
        window.gameEngine.coinsCollected = data.game.coinsCollected;
        window.gameEngine.timeSurvived = data.game.timeSurvived;
        window.gameEngine.speedMultiplier = data.game.speedMultiplier;
        window.gameEngine.nextBossScore = data.game.nextBossScore;

        // Update local player from host authoritative data
        if (window.gameEngine.player && data.clientPlayer) {
            const oldLives = window.gameEngine.player.lives;
            const newLives = data.clientPlayer.lives;

            window.gameEngine.player.lives = newLives;
            window.gameEngine.player.active = data.clientPlayer.active;
            window.gameEngine.player.shieldActive = data.clientPlayer.shieldActive;
            window.gameEngine.player.rapidFireTimer = data.clientPlayer.rapidFireTimer || 0;
            window.gameEngine.player.doubleDamageTimer = data.clientPlayer.doubleDamageTimer || 0;

            if (newLives < oldLives && newLives >= 0 && this.isGameStarted) {
                // Local player took damage, play hit effects instantly
                window.gameEngine.player.hitFlashTimer = 0.25;
                window.gameEngine.player.invincibleTimer = window.gameEngine.player.invincibleDuration;
                if (window.soundEngine) {
                    window.soundEngine.playHit();
                    window.soundEngine.playExplosion(false);
                }
                if (window.effectsManager) {
                    window.effectsManager.createExplosion(window.gameEngine.player.x, window.gameEngine.player.y, 25, false);
                    window.effectsManager.triggerFlash('rgba(255, 0, 0, 0.45)');
                    window.effectsManager.addFloatingText('-1 LIFE', window.gameEngine.player.x, window.gameEngine.player.y - 30, '#ff3333', 24);
                }
            }
        }

        // 2. Update Remote Player (Host)
        this.updateRemotePlayerState(data.hostPlayer);

        // 3. Reconcile Enemies
        const hostEnemies = data.enemies;
        const localEnemies = window.enemies || [];
        const newEnemiesList = [];

        hostEnemies.forEach(he => {
            let le = localEnemies.find(e => e.id === he.id);
            if (!le) {
                if (he.type === 'boss' && window.BossClass) {
                    le = new window.BossClass(window.gameEngine.width, 1);
                } else if (window.EnemyClass) {
                    le = new window.EnemyClass(he.x, he.y, he.type);
                }
                if (le) {
                    le.id = he.id;
                    le.color = he.color;
                }
            }
            if (le) {
                le.x = he.x;
                le.y = he.y;
                le.hp = he.hp;
                le.maxHp = he.maxHp;
                le.active = he.active;
                le.isCrashing = he.isCrashing;
                le.crashAngle = he.crashAngle;
                newEnemiesList.push(le);
            }
        });
        window.enemies = newEnemiesList;

        // 4. Reconcile Powerups
        const hostPowerups = data.powerups;
        const localPowerups = window.powerups || [];
        const newPowerupsList = [];

        hostPowerups.forEach(hp => {
            let lp = localPowerups.find(p => p.id === hp.id);
            if (!lp && window.PowerupClass) {
                lp = new window.PowerupClass(hp.x, hp.y, hp.type);
                lp.id = hp.id;
            }
            if (lp) {
                lp.x = hp.x;
                lp.y = hp.y;
                lp.active = hp.active;
                newPowerupsList.push(lp);
            }
        });
        window.powerups = newPowerupsList;

        // 5. Reconcile Coins
        const hostCoins = data.coins;
        const localCoins = window.coins || [];
        const newCoinsList = [];

        hostCoins.forEach(hc => {
            let lc = localCoins.find(c => c.id === hc.id);
            if (!lc && window.CoinClass) {
                lc = new window.CoinClass(hc.x, hc.y);
                lc.id = hc.id;
            }
            if (lc) {
                lc.x = hc.x;
                lc.y = hc.y;
                lc.active = hc.active;
                newCoinsList.push(lc);
            }
        });
        window.coins = newCoinsList;

        // 6. Overwrite Enemy Bullets (preserving local player bullets)
        const hostEnemyBullets = data.enemyBullets;
        const playerBullets = window.bullets.filter(b => b.isPlayer);
        
        const newBulletsList = [...playerBullets];
        if (window.Bullet) {
            hostEnemyBullets.forEach(hb => {
                const b = new window.Bullet(hb.x, hb.y, hb.vx, hb.vy, false);
                b.active = hb.active;
                newBulletsList.push(b);
            });
        }
        window.bullets = newBulletsList;
    }
}

// Global instance
window.multiplayerManager = new MultiplayerManager();
window.addEventListener('load', () => {
    window.multiplayerManager.init();
});
