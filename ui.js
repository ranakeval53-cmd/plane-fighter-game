/**
 * UI Manager - Handles HUD updates, Menu overlays, Modal dialogs, and Stats
 */

class UIManager {
    constructor() {
        // HUD DOM Elements
        this.elTimer = document.getElementById('hudTimer');
        this.elScore = document.getElementById('hudScore');
        this.elBestScore = document.getElementById('hudBestScore');
        this.elLives = document.getElementById('hudLives');
        this.elCoins = document.getElementById('hudCoins');
        this.elFps = document.getElementById('hudFps');
        this.elCombo = document.getElementById('hudCombo');

        // Boss Bar
        this.elBossContainer = document.getElementById('bossHealthContainer');
        this.elBossFill = document.getElementById('bossHealthFill');

        // Menus
        this.elMainMenu = document.getElementById('mainMenuOverlay');
        this.elPauseMenu = document.getElementById('pauseMenuOverlay');
        this.elGameOverMenu = document.getElementById('gameOverOverlay');
        this.elInstructionsModal = document.getElementById('instructionsModal');
        this.elStatsModal = document.getElementById('statsModal');
        this.elSettingsModal = document.getElementById('settingsModal');

        // Game Over fields
        this.elFinalScore = document.getElementById('finalScore');
        this.elFinalBestScore = document.getElementById('finalBestScore');
        this.elFinalTime = document.getElementById('finalTime');
        this.elFinalCoins = document.getElementById('finalCoins');
        this.elNewRecordBanner = document.getElementById('newRecordBanner');

        // Touch Controls
        this.elTouchOverlay = document.getElementById('touchOverlay');

        this.setupEventListeners();
        this.showScreen('main');
    }

    setupEventListeners() {
        // Close modal when clicking dark backdrop
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.hideModals();
            });
        });
        // Main Menu Buttons
        const btnStart = document.getElementById('btnStart');
        const btnInstructions = document.getElementById('btnInstructions');
        const btnStats = document.getElementById('btnStats');
        const btnSettings = document.getElementById('btnSettings');

        if (btnStart) btnStart.addEventListener('click', () => window.gameEngine && window.gameEngine.startGame());
        if (btnInstructions) btnInstructions.addEventListener('click', () => this.showModal('instructions'));
        if (btnStats) btnStats.addEventListener('click', () => this.showModal('stats'));
        if (btnSettings) btnSettings.addEventListener('click', () => this.showModal('settings'));

        // Pause Menu Buttons
        const btnResume = document.getElementById('btnResume');
        const btnPauseRestart = document.getElementById('btnPauseRestart');
        const btnPauseMenu = document.getElementById('btnPauseMenu');
        const btnMuteToggle = document.getElementById('btnMuteToggle');

        if (btnResume) btnResume.addEventListener('click', () => window.gameEngine && window.gameEngine.togglePause());
        if (btnPauseRestart) btnPauseRestart.addEventListener('click', () => window.gameEngine && window.gameEngine.startGame());
        if (btnPauseMenu) btnPauseMenu.addEventListener('click', () => this.showScreen('main'));
        if (btnMuteToggle) btnMuteToggle.addEventListener('click', () => {
            if (window.soundEngine) {
                window.soundEngine.setMuted(!window.soundEngine.isMuted);
                this.updateMuteBtnText(btnMuteToggle);
            }
        });

        // Game Over Buttons
        const btnRestart = document.getElementById('btnRestart');
        const btnGameOverMenu = document.getElementById('btnGameOverMenu');

        if (btnRestart) btnRestart.addEventListener('click', () => window.gameEngine && window.gameEngine.startGame());
        if (btnGameOverMenu) btnGameOverMenu.addEventListener('click', () => this.showScreen('main'));

        // Modal Close Buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => this.hideModals());
        });

        // Settings Controls
        const sliderSfx = document.getElementById('sliderSfx');
        const sliderBgm = document.getElementById('sliderBgm');
        const chkShowFps = document.getElementById('chkShowFps');
        const chkTouchControls = document.getElementById('chkTouchControls');

        if (sliderSfx) {
            sliderSfx.addEventListener('input', (e) => {
                if (window.soundEngine) window.soundEngine.setSfxVolume(parseFloat(e.target.value));
            });
        }
        if (sliderBgm) {
            sliderBgm.addEventListener('input', (e) => {
                if (window.soundEngine) window.soundEngine.setBgmVolume(parseFloat(e.target.value));
            });
        }
        if (chkShowFps) {
            chkShowFps.addEventListener('change', (e) => {
                const settings = window.storageManager.getSettings();
                settings.showFps = e.target.checked;
                window.storageManager.saveSettings(settings);
                this.elFps.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        if (chkTouchControls) {
            chkTouchControls.addEventListener('change', (e) => {
                const settings = window.storageManager.getSettings();
                settings.touchControls = e.target.checked;
                window.storageManager.saveSettings(settings);
                if (this.elTouchOverlay) this.elTouchOverlay.style.display = e.target.checked ? 'flex' : 'none';
            });
        }
        
        const selectControlMode = document.getElementById('selectControlMode');
        if (selectControlMode) {
            selectControlMode.addEventListener('change', (e) => {
                const settings = window.storageManager.getSettings();
                settings.controlMode = e.target.value;
                window.storageManager.saveSettings(settings);
            });
        }
    }

    showScreen(screenName) {
        if (this.elMainMenu) this.elMainMenu.classList.toggle('hidden', screenName !== 'main');
        if (this.elPauseMenu) this.elPauseMenu.classList.toggle('hidden', screenName !== 'pause');
        if (this.elGameOverMenu) this.elGameOverMenu.classList.toggle('hidden', screenName !== 'gameover');
        
        const elMpOverlay = document.getElementById('multiplayerOverlay');
        if (elMpOverlay) elMpOverlay.classList.toggle('hidden', screenName !== 'mp_lobby');

        this.hideModals();

        if (screenName === 'main') {
            if (window.soundEngine) {
                window.soundEngine.stopEngineSound();
                window.soundEngine.stopBgm();
            }
        }
    }

    showModal(modalName) {
        this.hideModals();
        if (modalName === 'instructions' && this.elInstructionsModal) this.elInstructionsModal.classList.remove('hidden');
        if (modalName === 'stats' && this.elStatsModal) {
            this.populateStatsModal();
            this.elStatsModal.classList.remove('hidden');
        }
        if (modalName === 'settings' && this.elSettingsModal) {
            this.populateSettingsModal();
            this.elSettingsModal.classList.remove('hidden');
        }
    }

    hideModals() {
        if (this.elInstructionsModal) this.elInstructionsModal.classList.add('hidden');
        if (this.elStatsModal) this.elStatsModal.classList.add('hidden');
        if (this.elSettingsModal) this.elSettingsModal.classList.add('hidden');
    }

    populateStatsModal() {
        if (!window.storageManager) return;
        const stats = window.storageManager.getStats();
        const best = window.storageManager.getBestScore();

        const elBest = document.getElementById('statBestScore');
        const elKills = document.getElementById('statTotalKills');
        const elTime = document.getElementById('statTotalTime');
        const elCoins = document.getElementById('statTotalCoins');
        const elGames = document.getElementById('statGamesPlayed');
        const elBosses = document.getElementById('statBossesDefeated');

        if (elBest) elBest.textContent = best;
        if (elKills) elKills.textContent = stats.totalKills;
        if (elTime) elTime.textContent = this.formatTime(stats.totalTime);
        if (elCoins) elCoins.textContent = stats.totalCoins;
        if (elGames) elGames.textContent = stats.gamesPlayed;
        if (elBosses) elBosses.textContent = stats.bossesDefeated || 0;
    }

    populateSettingsModal() {
        if (!window.storageManager) return;
        const settings = window.storageManager.getSettings();

        const sliderSfx = document.getElementById('sliderSfx');
        const sliderBgm = document.getElementById('sliderBgm');
        const chkShowFps = document.getElementById('chkShowFps');
        const chkTouchControls = document.getElementById('chkTouchControls');
        const selectControlMode = document.getElementById('selectControlMode');

        if (sliderSfx) sliderSfx.value = settings.sfxVolume;
        if (sliderBgm) sliderBgm.value = settings.bgmVolume;
        if (chkShowFps) chkShowFps.checked = !!settings.showFps;
        if (chkTouchControls) chkTouchControls.checked = !!settings.touchControls;
        if (selectControlMode) selectControlMode.value = settings.controlMode || 'keyboard';
    }

    updateHUD(gameState, player) {
        // Timer display (MM:SS)
        if (this.elTimer) {
            this.elTimer.textContent = `Time ${this.formatTime(gameState.timeSurvived)}`;
        }

        // Score
        if (this.elScore) {
            this.elScore.textContent = `Score : ${gameState.score}`;
        }

        // Best Score
        if (this.elBestScore && window.storageManager) {
            this.elBestScore.textContent = `BEST : ${window.storageManager.getBestScore()}`;
        }

        // Lives Hearts
        if (this.elLives && player) {
            let hearts = '';
            for (let i = 0; i < player.maxLives; i++) {
                hearts += i < player.lives ? '❤ ' : '🖤 ';
            }
            this.elLives.textContent = hearts.trim();
        }

        // Coins
        if (this.elCoins) {
            this.elCoins.textContent = `🪙 ${gameState.coinsCollected}`;
        }

        // Combo Kills Meter
        if (this.elCombo) {
            if (gameState.comboKills > 1 && gameState.comboTimer > 0) {
                this.elCombo.textContent = `COMBO x${gameState.comboKills}!`;
                this.elCombo.style.opacity = '1';
            } else {
                this.elCombo.style.opacity = '0';
            }
        }

        // Boss Health Bar
        if (this.elBossContainer && this.elBossFill) {
            const activeBoss = window.enemies && window.enemies.find(e => e.type === 'boss' && e.active);
            if (activeBoss) {
                this.elBossContainer.style.display = 'block';
                const pct = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100);
                this.elBossFill.style.width = `${pct}%`;
            } else {
                this.elBossContainer.style.display = 'none';
            }
        }

        // FPS
        if (this.elFps) {
            this.elFps.textContent = `FPS: ${gameState.fps}`;
        }
    }

    showGameOverScreen(score, timeSurvived, coinsCollected, result) {
        this.showScreen('gameover');

        if (this.elFinalScore) this.elFinalScore.textContent = score;
        if (this.elFinalBestScore) this.elFinalBestScore.textContent = result.bestScore;
        if (this.elFinalTime) this.elFinalTime.textContent = this.formatTime(timeSurvived);
        if (this.elFinalCoins) this.elFinalCoins.textContent = coinsCollected;

        if (this.elNewRecordBanner) {
            if (result.isNewRecord) {
                this.elNewRecordBanner.classList.remove('hidden');
                if (window.soundEngine) window.soundEngine.playVictory();
            } else {
                this.elNewRecordBanner.classList.add('hidden');
            }
        }
    }

    updateMuteBtnText(btn) {
        if (!btn || !window.soundEngine) return;
        btn.textContent = window.soundEngine.isMuted ? 'UNMUTE AUDIO' : 'MUTE AUDIO';
    }

    formatTime(totalSeconds) {
        const mins = Math.floor(totalSeconds / 60);
        const secs = Math.floor(totalSeconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
}

// Global UI instance
window.uiManager = new UIManager();
